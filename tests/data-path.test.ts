import { chmodSync, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { migrateLegacyDatabase, resolveDatabaseLocation } from '../src/main/data-path';

const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'miao-path-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    chmodSync(dir, 0o755);
    rmSync(dir, { recursive: true, force: true });
  }
});

describe('数据库路径解析', () => {
  it('显式 --user-data-dir 覆盖优先', () => {
    const override = makeTempDir();
    const location = resolveDatabaseLocation({
      isPackaged: true,
      execPath: join(makeTempDir(), 'MiaoTime.exe'),
      userDataDir: join(makeTempDir(), 'user-data'),
      overrideDir: override,
    });
    expect(location.filePath).toBe(join(override, 'miao-time.db'));
    expect(location.legacyFilePath).toBeNull();
  });

  it('打包版默认使用 exe 同级 data 目录，并指向旧 AppData 数据用于迁移', () => {
    const root = makeTempDir();
    const execPath = join(root, 'MiaoTime.exe');
    writeFileSync(execPath, '');
    const userDataDir = join(root, 'user-data');
    mkdirSync(userDataDir, { recursive: true });
    const userDbFile = join(userDataDir, 'miao-time.db');
    writeFileSync(userDbFile, '');

    const location = resolveDatabaseLocation({
      isPackaged: true,
      execPath,
      userDataDir,
    });

    expect(location.isPortable).toBe(true);
    expect(location.directory).toBe(join(root, 'data'));
    expect(location.filePath).toBe(join(root, 'data', 'miao-time.db'));
    expect(location.legacyFilePath).toBe(userDbFile);
  });

  it('打包版 exe 所在目录不可写时回退到 userData', () => {
    const root = makeTempDir();
    const execPath = join(root, 'MiaoTime.exe');
    writeFileSync(execPath, '');
    chmodSync(root, 0o555);

    const location = resolveDatabaseLocation({
      isPackaged: true,
      execPath,
      userDataDir: join(root, 'user-data'),
    });

    expect(location.isPortable).toBe(false);
    expect(location.filePath).toBe(join(root, 'user-data', 'miao-time.db'));
  });

  it('开发模式使用 userData', () => {
    const userDataDir = makeTempDir();
    const location = resolveDatabaseLocation({
      isPackaged: false,
      execPath: '/usr/bin/electron',
      userDataDir,
    });
    expect(location.isPortable).toBe(false);
    expect(location.filePath).toBe(join(userDataDir, 'miao-time.db'));
  });
});

describe('旧数据库迁移', () => {
  it('目标不存在时复制旧数据，目标已存在时不覆盖', () => {
    const root = makeTempDir();
    const legacy = join(root, 'appdata', 'miao-time.db');
    const target = join(root, 'portable', 'data', 'miao-time.db');
    mkdirSync(join(root, 'appdata'), { recursive: true });
    writeFileSync(legacy, 'legacy-bytes');

    expect(migrateLegacyDatabase(legacy, target)).toBe(true);
    expect(existsSync(target)).toBe(true);

    writeFileSync(legacy, 'newer-bytes');
    expect(migrateLegacyDatabase(legacy, target)).toBe(false);
  });

  it('没有旧数据时返回 false', () => {
    const root = makeTempDir();
    expect(
      migrateLegacyDatabase(join(root, 'missing.db'), join(root, 'target', 'miao-time.db')),
    ).toBe(false);
    expect(migrateLegacyDatabase(null, join(root, 'target', 'miao-time.db'))).toBe(false);
  });
});
