import { copyFileSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

export interface DatabaseLocationInput {
  isPackaged: boolean;
  execPath: string;
  userDataDir: string;
  overrideDir?: string | null;
}

export interface DatabaseLocation {
  directory: string;
  filePath: string;
  isPortable: boolean;
  legacyFilePath: string | null;
}

function isDirectoryWritable(directory: string): boolean {
  try {
    mkdirSync(directory, { recursive: true });
    const probePath = join(directory, '.miao-write-test');
    writeFileSync(probePath, 'ok');
    rmSync(probePath, { force: true });
    return true;
  } catch {
    return false;
  }
}

export function resolveDatabaseLocation(input: DatabaseLocationInput): DatabaseLocation {
  const overrideDir = input.overrideDir?.trim();
  if (overrideDir) {
    return {
      directory: overrideDir,
      filePath: join(overrideDir, 'miao-time.db'),
      isPortable: false,
      legacyFilePath: null,
    };
  }

  if (input.isPackaged) {
    const portableDir = join(dirname(input.execPath), 'data');
    if (isDirectoryWritable(portableDir)) {
      const legacyPath = join(input.userDataDir, 'miao-time.db');
      return {
        directory: portableDir,
        filePath: join(portableDir, 'miao-time.db'),
        isPortable: true,
        legacyFilePath: existsSync(legacyPath) ? legacyPath : null,
      };
    }
  }

  return {
    directory: input.userDataDir,
    filePath: join(input.userDataDir, 'miao-time.db'),
    isPortable: false,
    legacyFilePath: null,
  };
}

export function migrateLegacyDatabase(
  legacyFilePath: string | null,
  targetFilePath: string,
): boolean {
  if (!legacyFilePath || existsSync(targetFilePath) || !existsSync(legacyFilePath)) {
    return false;
  }
  try {
    mkdirSync(dirname(targetFilePath), { recursive: true });
    copyFileSync(legacyFilePath, targetFilePath);
    return true;
  } catch {
    return false;
  }
}
