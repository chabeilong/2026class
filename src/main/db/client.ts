import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import initSqlJs, { type Database as SqlJsDatabase, type SqlJsStatic, type SqlValue } from 'sql.js';

export type DbRow = Record<string, SqlValue | undefined>;

export interface OpenDatabaseOptions {
  filePath?: string;
  wasmPath?: string;
}

export interface OpenDatabaseResult {
  database: AppDatabase;
  recoveredFromCorruption: boolean;
}

export class AppDatabase {
  private readonly sql: SqlJsDatabase;
  private readonly filePath: string | null;
  private closed = false;

  constructor(sql: SqlJsDatabase, filePath: string | null) {
    this.sql = sql;
    this.filePath = filePath;
  }

  exec(sqlText: string): void {
    this.assertOpen();
    this.sql.exec(sqlText);
  }

  run(sqlText: string, params: SqlValue[] = []): void {
    this.assertOpen();
    this.sql.run(sqlText, params);
  }

  query(sqlText: string, params: SqlValue[] = []): DbRow[] {
    this.assertOpen();
    const statement = this.sql.prepare(sqlText);
    try {
      statement.bind(params);
      const rows: DbRow[] = [];
      while (statement.step()) {
        rows.push(statement.getAsObject());
      }
      return rows;
    } finally {
      statement.free();
    }
  }

  transaction<T>(work: () => T): T {
    this.exec('BEGIN');
    try {
      const result = work();
      this.exec('COMMIT');
      return result;
    } catch (error) {
      this.exec('ROLLBACK');
      throw error instanceof Error ? error : new Error(String(error));
    }
  }

  persist(): void {
    if (!this.filePath) {
      return;
    }
    this.assertOpen();
    const bytes = this.sql.export();
    mkdirSync(dirname(this.filePath), { recursive: true });
    const tempPath = `${this.filePath}.tmp`;
    writeFileSync(tempPath, Buffer.from(bytes));
    renameSync(tempPath, this.filePath);
  }

  close(): void {
    if (this.closed) {
      return;
    }
    this.sql.close();
    this.closed = true;
  }

  private assertOpen(): void {
    if (this.closed) {
      throw new Error('数据库连接已关闭');
    }
  }
}

function defaultWasmPath(): string {
  return join(process.cwd(), 'node_modules', 'sql.js', 'dist', 'sql-wasm.wasm');
}

function backupCorruptFile(filePath: string): void {
  try {
    const backupPath = `${filePath}.bak`;
    if (existsSync(backupPath)) {
      rmSync(backupPath, { force: true });
    }
    renameSync(filePath, backupPath);
  } catch (error) {
    console.error('[miao-db] 备份损坏的数据库文件失败', error);
  }
}

export async function openDatabase(options: OpenDatabaseOptions = {}): Promise<OpenDatabaseResult> {
  const wasmPath = options.wasmPath ?? defaultWasmPath();
  const SQL: SqlJsStatic = await initSqlJs({ locateFile: () => wasmPath });
  const filePath = options.filePath ?? null;
  let recoveredFromCorruption = false;
  let sqlInstance: SqlJsDatabase | null = null;

  if (filePath && existsSync(filePath)) {
    try {
      const fileBytes = new Uint8Array(readFileSync(filePath));
      sqlInstance = new SQL.Database(fileBytes);
      sqlInstance.exec('SELECT 1');
    } catch (error) {
      console.error('[miao-db] 数据库文件损坏，已备份为 .bak 并准备重建', error);
      sqlInstance = null;
      recoveredFromCorruption = true;
      backupCorruptFile(filePath);
    }
  }

  if (!sqlInstance) {
    sqlInstance = new SQL.Database();
  }

  return {
    database: new AppDatabase(sqlInstance, filePath),
    recoveredFromCorruption,
  };
}
