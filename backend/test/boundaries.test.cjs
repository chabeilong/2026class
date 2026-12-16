// 架构边界守卫：自动发现 src/ 下的游戏模块，无需在新增玩法时改这个文件。
// 目的：把「新玩法不影响旧玩法」从口头约定变成可回归的断言。
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const backendRoot = path.resolve(__dirname, '..');
const srcRoot = path.join(backendRoot, 'src');
const projectRoot = path.resolve(backendRoot, '..');
const frontendSrcRoot = path.join(projectRoot, 'frontend', 'src');
const frontendGamesRoot = path.join(frontendSrcRoot, 'games');

/** 非游戏模块：基础设施与共享层，不参与「游戏之间互不依赖」的判定。 */
const INFRA_DIRS = new Set(['common', 'game-record']);

function listDirs(dir) {
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);
}

function listSourceFiles(dir) {
  const files = [];
  const stack = [dir];
  while (stack.length > 0) {
    const current = stack.pop();
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      if (entry.name === 'node_modules' || entry.name === 'dist') continue;
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) stack.push(full);
      else if (/\.(ts|tsx)$/.test(entry.name)) files.push(full);
    }
  }
  return files;
}

/** 抓取 import / import() / require() 的模块说明符。 */
function importSpecifiers(file) {
  const source = fs.readFileSync(file, 'utf8');
  const pattern = /(?:from\s*|import\s*\(\s*|require\s*\(\s*)['"]([^'"]+)['"]/g;
  const specs = [];
  let match;
  while ((match = pattern.exec(source)) !== null) specs.push(match[1]);
  return specs;
}

/** 把相对说明符解析成绝对路径；非相对说明符（npm 包）返回 null。 */
function resolveRelative(fromFile, specifier) {
  if (!specifier.startsWith('.')) return null;
  return path.resolve(path.dirname(fromFile), specifier);
}

/** 绝对路径属于 root 下的第几层目录，例如 src/doudizhu/engine.ts → 'doudizhu'。 */
function firstSegmentUnder(root, absolutePath) {
  const relative = path.relative(root, absolutePath);
  if (relative.startsWith('..') || path.isAbsolute(relative)) return null;
  return relative.split(path.sep)[0];
}

function display(file) {
  return path.relative(projectRoot, file);
}

function backendGameDirs() {
  return listDirs(srcRoot).filter((dir) => !INFRA_DIRS.has(dir));
}

function frontendGameDirs() {
  if (!fs.existsSync(frontendGamesRoot)) return [];
  return listDirs(frontendGamesRoot);
}

/** 找出 dir 下所有「指向 root/src/<other>/ 且 other !== selfDir」的引用。 */
function crossModuleReferences(root, selfDir, files) {
  const violations = [];
  for (const file of files) {
    for (const specifier of importSpecifiers(file)) {
      const target = resolveRelative(file, specifier);
      if (target === null) continue;
      const moduleName = firstSegmentUnder(root, target);
      if (moduleName === null || moduleName === selfDir) continue;
      violations.push(`${display(file)} → '${specifier}'（落在 ${moduleName}/）`);
    }
  }
  return violations;
}

test('游戏模块之间互不引用（自动发现 src/ 下所有游戏目录）', () => {
  const games = backendGameDirs();
  assert.ok(games.length >= 1, '未发现任何游戏模块，疑似目录结构变更');

  const violations = [];
  for (const game of games) {
    const files = listSourceFiles(path.join(srcRoot, game));
    for (const file of files) {
      for (const specifier of importSpecifiers(file)) {
        const target = resolveRelative(file, specifier);
        if (target === null) continue;
        const moduleName = firstSegmentUnder(srcRoot, target);
        if (moduleName === null || INFRA_DIRS.has(moduleName) || moduleName === game) continue;
        violations.push(`${display(file)} → '${specifier}'（跨到游戏模块 ${moduleName}/）`);
      }
    }
  }

  assert.deepEqual(violations, [], `游戏模块不得互相引用：\n${violations.join('\n')}`);
});

test('common 不得依赖任何游戏模块或 game-record', () => {
  const violations = crossModuleReferences(
    srcRoot,
    'common',
    listSourceFiles(path.join(srcRoot, 'common')),
  );
  assert.deepEqual(violations, [], `common 只能依赖自身：\n${violations.join('\n')}`);
});

test('game-record 不得依赖具体游戏模块', () => {
  const files = listSourceFiles(path.join(srcRoot, 'game-record'));
  const violations = [];
  for (const file of files) {
    for (const specifier of importSpecifiers(file)) {
      const target = resolveRelative(file, specifier);
      if (target === null) continue;
      const moduleName = firstSegmentUnder(srcRoot, target);
      if (moduleName === null || moduleName === 'game-record' || moduleName === 'common') continue;
      violations.push(`${display(file)} → '${specifier}'（落在 ${moduleName}/）`);
    }
  }
  assert.deepEqual(violations, [], `game-record 不得依赖游戏模块：\n${violations.join('\n')}`);
});

test('每个游戏模块都登记在大厅目录、注册在 AppModule，且有 module 文件', () => {
  const games = backendGameDirs();
  const catalogSource = fs.readFileSync(
    path.join(srcRoot, 'common', 'game-catalog', 'game-catalog.ts'),
    'utf8',
  );
  const catalogIds = new Set([...catalogSource.matchAll(/^\s*id:\s*'([^']+)'/gm)].map((m) => m[1]));
  const appModuleSource = fs.readFileSync(path.join(srcRoot, 'app.module.ts'), 'utf8');

  const problems = [];
  for (const game of games) {
    if (!catalogIds.has(game)) problems.push(`src/${game}/ 未在 GAME_CATALOG 登记`);
    if (!new RegExp(`from '\\./${game}/`).test(appModuleSource)) {
      problems.push(`src/${game}/ 未在 app.module.ts 注册`);
    }
    const hasModuleFile = fs
      .readdirSync(path.join(srcRoot, game))
      .some((name) => name.endsWith('.module.ts'));
    if (!hasModuleFile) problems.push(`src/${game}/ 缺少 *.module.ts`);
  }
  for (const id of catalogIds) {
    if (!games.includes(id)) problems.push(`GAME_CATALOG 的 '${id}' 没有对应的 src/${id}/ 目录`);
  }

  assert.deepEqual(problems, [], `装配不完整：\n${problems.join('\n')}`);
});

test('前端每个玩法都有独立页面目录，且页面之间互不引用', () => {
  const games = backendGameDirs();
  const pages = frontendGameDirs();
  const problems = [];

  for (const game of games) {
    if (!pages.includes(game))
      problems.push(`已有后端模块 ${game}/，但 frontend/src/games/${game}/ 不存在`);
  }
  for (const page of pages) {
    if (!games.includes(page))
      problems.push(`frontend/src/games/${page}/ 没有对应的后端模块 src/${page}/`);
  }

  for (const page of pages) {
    const files = listSourceFiles(path.join(frontendGamesRoot, page));
    for (const file of files) {
      for (const specifier of importSpecifiers(file)) {
        const target = resolveRelative(file, specifier);
        if (target === null) continue;
        const moduleName = firstSegmentUnder(frontendGamesRoot, target);
        if (moduleName === null || moduleName === page) continue;
        problems.push(`${display(file)} → '${specifier}'（跨到页面 ${moduleName}/）`);
      }
    }
  }

  assert.deepEqual(problems, [], `前端玩法页面装配/边界问题：\n${problems.join('\n')}`);
});

test('前端不得引用后端实现', () => {
  const violations = [];
  for (const file of listSourceFiles(frontendSrcRoot)) {
    for (const specifier of importSpecifiers(file)) {
      if (/(^|\/)backend(\/|$)/.test(specifier)) {
        violations.push(`${display(file)} → '${specifier}'`);
      }
    }
  }
  assert.deepEqual(violations, [], `前端不得 import 后端实现：\n${violations.join('\n')}`);
});

/** 这些是后端规则实现的名字，前端一旦出现就说明判定逻辑被复制了一份 */
const RULE_IMPLEMENTATION_TOKENS = [
  'identifyPattern',
  'comparePatterns',
  'handValue',
  'isBustPattern',
  'evaluateHand',
];

test('前端不得复制后端判定逻辑（只允许消费结果字段）', () => {
  const violations = [];
  for (const file of listSourceFiles(frontendSrcRoot)) {
    const source = fs.readFileSync(file, 'utf8');
    for (const token of RULE_IMPLEMENTATION_TOKENS) {
      if (source.includes(token)) violations.push(`${display(file)} 出现 ${token}`);
    }
  }

  assert.deepEqual(violations, [], `牌的判定只能在后端：\n${violations.join('\n')}`);
});

/**
 * 以下三条是「伪实现」的结构性守卫：
 * 生产代码一旦按测试环境分支、或者绕开统一装配，绿色结果就不再代表真实系统。
 */
const ENV_ALLOWED_PREFIXES = ['common/config/', 'common/database/'];

/** 只检查真实代码：注释里提到 process.env 不算违规 */
function stripComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
}

test('原始环境变量只允许在配置层与数据库装配处读取', () => {
  const violations = [];
  for (const file of listSourceFiles(srcRoot)) {
    const relative = path.relative(srcRoot, file).split(path.sep).join('/');
    if (ENV_ALLOWED_PREFIXES.some((prefix) => relative.startsWith(prefix))) continue;
    if (/process\.env/.test(stripComments(fs.readFileSync(file, 'utf8'))))
      violations.push(display(file));
  }

  assert.deepEqual(
    violations,
    [],
    `环境变量必须经配置层注入，以下文件直接读取了 process.env：\n${violations.join('\n')}`,
  );
});

test('生产代码不得为测试环境开分支', () => {
  const violations = [];
  for (const file of listSourceFiles(srcRoot)) {
    const source = stripComments(fs.readFileSync(file, 'utf8'));
    if (/NODE_ENV/.test(source)) violations.push(display(file));
  }

  assert.deepEqual(violations, [], `业务实现不得感知 test/e2e 环境：\n${violations.join('\n')}`);
});

test('应用装配只有一个入口（app-factory.ts）', () => {
  const appFactory = path.join(srcRoot, 'app-factory.ts');
  const problems = [];

  if (!fs.existsSync(appFactory)) {
    problems.push('缺少 src/app-factory.ts：E2E 与生产将无法共用同一份装配');
  }

  for (const file of listSourceFiles(srcRoot)) {
    if (file === appFactory) continue;
    const source = fs.readFileSync(file, 'utf8');
    if (/setGlobalPrefix\s*\(/.test(source)) problems.push(`${display(file)} 重复设置全局前缀`);
    if (/new\s+ValidationPipe\s*\(/.test(source))
      problems.push(`${display(file)} 重复装配校验管道`);
  }

  assert.deepEqual(problems, [], `应用装配出现分叉：\n${problems.join('\n')}`);
});
