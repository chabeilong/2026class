import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  copyFileSync,
  createWriteStream,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { get } from 'node:https';
import { join } from 'node:path';

import * as ResEdit from 'resedit';

import { createZipFromDirectory } from './zip-writer.mjs';

const ROOT = join(import.meta.dirname, '..');
const RELEASE_DIR = join(ROOT, 'release');
const CACHE_DIR = join(RELEASE_DIR, '.cache');
const APP_NAME = 'MiaoTime';
const BUNDLE_DIR = join(RELEASE_DIR, `${APP_NAME}-win32-x64`);
const ZIP_PATH = join(RELEASE_DIR, `${APP_NAME}-win32-x64.zip`);
const MIN_ELECTRON_ZIP_BYTES = 50 * 1024 * 1024;

function log(message) {
  console.log(`[pack-win] ${message}`);
}

function run(command, args) {
  const result = spawnSync(command, args, { cwd: ROOT, stdio: 'inherit' });
  if (result.error) {
    throw result.error;
  }
  if (result.status !== 0) {
    throw new Error(`${command} ${args.join(' ')} 失败，退出码 ${result.status ?? 'unknown'}`);
  }
}

function copyDirectory(source, destination) {
  mkdirSync(destination, { recursive: true });
  for (const entry of readdirSync(source, { withFileTypes: true })) {
    const sourcePath = join(source, entry.name);
    const destinationPath = join(destination, entry.name);
    if (entry.isDirectory()) {
      copyDirectory(sourcePath, destinationPath);
    } else if (entry.isFile()) {
      copyFileSync(sourcePath, destinationPath);
    }
  }
}

function readElectronVersion() {
  const packagePath = join(ROOT, 'node_modules', 'electron', 'package.json');
  if (!existsSync(packagePath)) {
    throw new Error('未找到 node_modules/electron，请先执行 npm install');
  }
  return JSON.parse(readFileSync(packagePath, 'utf8')).version;
}

function download(url, destination, redirects = 0) {
  return new Promise((resolve, reject) => {
    const request = get(url, { headers: { 'User-Agent': 'miao-time-pack' } }, (response) => {
      const status = response.statusCode ?? 0;
      if ([301, 302, 303, 307, 308].includes(status) && response.headers.location) {
        response.resume();
        if (redirects >= 5) {
          reject(new Error(`重定向次数过多：${url}`));
          return;
        }
        const nextUrl = new URL(response.headers.location, url).toString();
        resolve(download(nextUrl, destination, redirects + 1));
        return;
      }
      if (status !== 200) {
        response.resume();
        reject(new Error(`下载失败 HTTP ${status}：${url}`));
        return;
      }
      const tempPath = `${destination}.download`;
      const output = createWriteStream(tempPath);
      let received = 0;
      const total = Number(response.headers['content-length'] ?? 0);
      let lastLog = Date.now();
      response.on('data', (chunk) => {
        received += chunk.length;
        if (Date.now() - lastLog > 5000) {
          lastLog = Date.now();
          const percent = total > 0 ? ((received / total) * 100).toFixed(0) : '?';
          log(`下载 Electron ${percent}% (${(received / 1048576).toFixed(1)} MiB)`);
        }
      });
      response.pipe(output);
      output.on('finish', () => {
        output.close(() => {
          renameSync(tempPath, destination);
          resolve(received);
        });
      });
      output.on('error', (error) => {
        rmSync(tempPath, { force: true });
        reject(error);
      });
    });
    request.on('error', (error) => {
      reject(error);
    });
    request.setTimeout(120000, () => {
      request.destroy(new Error('下载超时'));
    });
  });
}

async function ensureElectronZip(version) {
  mkdirSync(CACHE_DIR, { recursive: true });
  const zipName = `electron-v${version}-win32-x64.zip`;
  const destination = join(CACHE_DIR, zipName);
  if (existsSync(destination) && statSync(destination).size >= MIN_ELECTRON_ZIP_BYTES) {
    log(`复用已缓存的 Electron 包：${destination}`);
    return destination;
  }
  const urls = [
    `https://npmmirror.com/mirrors/electron/${version}/${zipName}`,
    `https://github.com/electron/electron/releases/download/v${version}/${zipName}`,
  ];
  for (const url of urls) {
    try {
      log(`下载 Electron ${version} win32-x64：${url}`);
      const bytes = await download(url, destination);
      if (bytes < MIN_ELECTRON_ZIP_BYTES) {
        throw new Error(`文件大小异常：${bytes}`);
      }
      log(`下载完成：${(bytes / 1048576).toFixed(1)} MiB`);
      return destination;
    } catch (error) {
      log(`下载源不可用：${error.message}`);
      rmSync(destination, { force: true });
    }
  }
  throw new Error('所有 Electron 下载源均失败');
}

function extractZip(zipPath, destination) {
  rmSync(destination, { recursive: true, force: true });
  mkdirSync(destination, { recursive: true });
  const attempts = [
    ['python3', ['-m', 'zipfile', '-e', zipPath, destination]],
    ['unzip', ['-q', zipPath, '-d', destination]],
    ['tar', ['-xf', zipPath, '-C', destination]],
  ];
  for (const [command, args] of attempts) {
    const result = spawnSync(command, args, { stdio: 'ignore' });
    if (result.status === 0) {
      log(`解压 Electron 包完成（${command}）`);
      return;
    }
  }
  throw new Error('解压 Electron 包失败，请安装 Python3、unzip 或支持 zip 的 tar');
}

function findElectronRoot(directory) {
  if (existsSync(join(directory, 'electron.exe'))) {
    return directory;
  }
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      const candidate = join(directory, entry.name);
      if (existsSync(join(candidate, 'electron.exe'))) {
        return candidate;
      }
    }
  }
  throw new Error(`未在解压目录中找到 electron.exe：${directory}`);
}

function copyRuntimeDependencies(appDir) {
  const sqlDir = join(appDir, 'node_modules', 'sql.js');
  mkdirSync(join(sqlDir, 'dist'), { recursive: true });
  copyFileSync(join(ROOT, 'node_modules', 'sql.js', 'package.json'), join(sqlDir, 'package.json'));
  copyFileSync(
    join(ROOT, 'node_modules', 'sql.js', 'dist', 'sql-wasm.js'),
    join(sqlDir, 'dist', 'sql-wasm.js'),
  );
  copyFileSync(
    join(ROOT, 'node_modules', 'sql.js', 'dist', 'sql-wasm.wasm'),
    join(sqlDir, 'dist', 'sql-wasm.wasm'),
  );
  copyDirectory(join(ROOT, 'node_modules', 'zod'), join(appDir, 'node_modules', 'zod'));
}

function writeUsageGuide(bundleDir) {
  const content = `喵时（${APP_NAME}）便携版使用说明

1. 请先将整个压缩包完整解压到任意目录，不要直接在压缩包内双击运行。
2. 双击 ${APP_NAME}.exe 启动桌面小猫，无需安装 Node.js 或其他运行环境。
3. 若 Windows SmartScreen 提示“Windows 已保护你的电脑”，点击“更多信息”→“仍要运行”。
4. 小猫会自动统计今日与本周整机活跃时长；双击小猫打开统计面板，点击页面左上角“返回”回到上一个页面；在统计面板打开设置时统计窗会关闭，设置页返回后重新显示统计面板。
5. 托盘图标菜单：打开统计、打开设置、暂停/恢复统计、显示/隐藏宠物、重置宠物位置、退出。
6. 若小猫被拖到看不见的位置，可在托盘菜单点击“重置宠物位置”。
7. 数据保存在本文件夹下的 data\\miao-time.db（便携模式，跟着 exe 文件夹走；若 exe 所在目录不可写则回退到 Windows 用户应用数据目录 miao-time\\miao-time.db）。想从全新统计开始，退出应用后删除 data 文件夹即可；分享压缩包时不会包含 data 数据目录。
8. 开机自启默认开启（Windows 打包版生效，可在设置页关闭）；需要把本文件夹放在固定位置，开机自启才能找到同一份数据。
9. 本程序完全离线运行，不联网、不需要管理员权限。
`;
  writeFileSync(join(bundleDir, '使用说明.txt'), content, 'utf8');
}

function applyExecutableIcon(exePath, iconPath) {
  const exe = ResEdit.NtExecutable.from(readFileSync(exePath), { ignoreCert: true });
  const resource = ResEdit.NtExecutableResource.from(exe);
  const iconGroups = ResEdit.Resource.IconGroupEntry.fromEntries(resource.entries);
  if (iconGroups.length === 0) {
    throw new Error('Electron 可执行文件中未找到图标资源组');
  }
  const iconFile = ResEdit.Data.IconFile.from(readFileSync(iconPath));
  const icons = iconFile.icons.map((item) => item.data);
  for (const group of iconGroups) {
    ResEdit.Resource.IconGroupEntry.replaceIconsForResource(
      resource.entries,
      group.id,
      group.lang,
      icons,
    );
  }
  resource.outputResource(exe);
  writeFileSync(exePath, Buffer.from(exe.generate()));
  log(`已写入可执行文件图标：${exePath}`);
}

function assembleBundle(electronRoot, rootPackage, electronVersion) {
  const versionFile = join(BUNDLE_DIR, 'version');
  const runtimeReady =
    existsSync(join(BUNDLE_DIR, `${APP_NAME}.exe`)) &&
    existsSync(versionFile) &&
    readFileSync(versionFile, 'utf8').trim() === electronVersion;

  if (!runtimeReady) {
    if (existsSync(BUNDLE_DIR)) {
      mkdirSync(CACHE_DIR, { recursive: true });
      const backupDir = join(CACHE_DIR, `previous-bundle-${Date.now()}`);
      renameSync(BUNDLE_DIR, backupDir);
      log(`旧便携目录已移入缓存备份：${backupDir}`);
    }
    copyDirectory(electronRoot, BUNDLE_DIR);
    const sourceExe = join(BUNDLE_DIR, 'electron.exe');
    if (!existsSync(sourceExe)) {
      throw new Error('Electron 运行时缺少 electron.exe');
    }
    renameSync(sourceExe, join(BUNDLE_DIR, `${APP_NAME}.exe`));
    rmSync(join(BUNDLE_DIR, 'resources', 'default_app.asar'), { force: true });
  } else {
    log('复用已组装的 Electron 运行时，仅更新应用资源');
  }

  applyExecutableIcon(join(BUNDLE_DIR, `${APP_NAME}.exe`), join(ROOT, 'resources', 'icon.ico'));

  const appDir = join(BUNDLE_DIR, 'resources', 'app');
  mkdirSync(appDir, { recursive: true });
  const appOutDir = join(appDir, 'out');
  if (existsSync(appOutDir)) {
    rmSync(appOutDir, { recursive: true, force: true });
  }
  copyDirectory(join(ROOT, 'out'), appOutDir);
  copyDirectory(join(ROOT, 'resources'), join(appDir, 'resources'));
  copyRuntimeDependencies(appDir);
  writeFileSync(
    join(appDir, 'package.json'),
    JSON.stringify(
      {
        name: rootPackage.name,
        version: rootPackage.version,
        description: rootPackage.description,
        author: rootPackage.author,
        private: true,
        main: './out/main/index.js',
      },
      null,
      2,
    ),
    'utf8',
  );
  writeUsageGuide(BUNDLE_DIR);
  log(`已组装绿色版目录：${BUNDLE_DIR}`);
}

function sha256(filePath) {
  return createHash('sha256').update(readFileSync(filePath)).digest('hex');
}

async function main() {
  const skipBuild = process.argv.includes('--skip-build');
  const rootPackage = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
  if (!skipBuild) {
    log('执行生产构建');
    run(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['run', 'build']);
  }
  log('生成图标资源');
  run(process.execPath, [join(ROOT, 'scripts', 'gen-icons.mjs')]);

  const electronVersion = readElectronVersion();
  const electronZip = await ensureElectronZip(electronVersion);
  const extractDir = join(CACHE_DIR, `extracted-win32-x64-${electronVersion}`);
  extractZip(electronZip, extractDir);
  const electronRoot = findElectronRoot(extractDir);
  assembleBundle(electronRoot, rootPackage, electronVersion);
  rmSync(extractDir, { recursive: true, force: true });

  rmSync(ZIP_PATH, { force: true });
  const zipResult = createZipFromDirectory(BUNDLE_DIR, ZIP_PATH, { exclude: ['data'] });
  const zipSize = statSync(ZIP_PATH).size;
  const digest = sha256(ZIP_PATH);
  writeFileSync(`${ZIP_PATH}.sha256`, `${digest}  ${APP_NAME}-win32-x64.zip\n`, 'utf8');
  log(`已生成压缩包：${ZIP_PATH}`);
  log(`包含 ${zipResult.entries} 个文件，大小 ${(zipSize / 1048576).toFixed(1)} MiB`);
  log(`SHA256：${digest}`);
}

main().catch((error) => {
  console.error(`[pack-win] 打包失败：${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
});
