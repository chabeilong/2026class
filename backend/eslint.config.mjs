import js from '@eslint/js';
import eslintConfigPrettier from 'eslint-config-prettier';
import simpleImportSort from 'eslint-plugin-simple-import-sort';
import globals from 'globals';
import tseslint from 'typescript-eslint';

// 新增玩法时只需在 GAME_IDS 里加一个目录名，下面的边界规则会自动覆盖它。
// 注意：这里的规则只是编辑器内的即时提示；权威边界校验是 test/boundaries.test.cjs
// （自动发现 src/ 下的游戏目录，不依赖这份清单）。
const GAME_IDS = ['blackjack', 'running-fast', 'doudizhu'];

const restrictedImports = (patterns, message) => [
  'error',
  { patterns: patterns.map((pattern) => ({ group: [pattern], message })) },
];

const gameGlob = (id) => `**/${id}/**`;
const otherGameGlobs = (self) => GAME_IDS.filter((id) => id !== self).map(gameGlob);

const gameBoundaryBlocks = GAME_IDS.map((id) => ({
  files: [`src/${id}/**/*.ts`],
  rules: {
    'no-restricted-imports': restrictedImports(
      otherGameGlobs(id),
      '游戏业务模块之间禁止互相依赖',
    ),
  },
}));

export default tseslint.config(
  { ignores: ['dist', 'node_modules', 'eslint.config.mjs'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.ts'],
    languageOptions: {
      globals: { ...globals.node },
      parserOptions: { ecmaVersion: 2023, sourceType: 'module' },
    },
    plugins: { 'simple-import-sort': simpleImportSort },
    rules: {
      // 通用卫生：这些规则不需要类型信息，先在所有 ts 上生效
      'no-var': 'error',
      'prefer-const': 'error',
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      'no-param-reassign': ['error', { props: false }],
      'no-return-await': 'error',
      'no-throw-literal': 'error',
      'no-console': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { prefer: 'type-imports', fixStyle: 'inline-type-imports' },
      ],
      '@typescript-eslint/consistent-type-definitions': ['error', 'interface'],
      // 命名：类/接口/类型/枚举 PascalCase；函数与变量 camelCase（常量允许 UPPER_CASE）
      '@typescript-eslint/naming-convention': [
        'error',
        { selector: 'class', format: ['PascalCase'] },
        { selector: 'interface', format: ['PascalCase'] },
        { selector: 'typeAlias', format: ['PascalCase'] },
        { selector: 'enum', format: ['PascalCase'] },
        { selector: 'function', format: ['camelCase', 'PascalCase'] },
        { selector: 'variable', format: ['camelCase', 'UPPER_CASE', 'PascalCase'] },
        { selector: 'parameter', format: ['camelCase'], leadingUnderscore: 'allow' },
      ],
      // 导入排序：分组顺序 + 组内字母序，避免同一文件的 import 顺序反复漂移
      'simple-import-sort/imports': 'error',
      'simple-import-sort/exports': 'error',
      'max-lines': ['error', { max: 450, skipBlankLines: true, skipComments: true }],
      complexity: ['error', 20],
      'max-depth': ['error', 5],
    },
  },
  {
    // 类型感知规则：只覆盖 src，测试是 .cjs 不进 tsconfig
    files: ['src/**/*.ts'],
    extends: [...tseslint.configs.recommendedTypeChecked],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      '@typescript-eslint/no-misused-promises': ['error', { checksVoidReturn: false }],
      '@typescript-eslint/restrict-template-expressions': [
        'error',
        { allowNumber: true, allowBoolean: true },
      ],
    },
  },
  ...gameBoundaryBlocks,
  {
    files: ['src/common/**/*.ts'],
    rules: {
      'no-restricted-imports': restrictedImports(
        [...GAME_IDS.map(gameGlob), '**/game-record/**'],
        'common 不得反向依赖业务模块',
      ),
    },
  },
  {
    files: ['src/game-record/**/*.ts'],
    rules: {
      'no-restricted-imports': restrictedImports(
        GAME_IDS.map(gameGlob),
        'game-record 不得依赖具体游戏模块',
      ),
    },
  },
  {
    // 项目不变量：表结构只由迁移管理，禁止打开 synchronize
    files: ['src/**/*.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: 'Property[key.name="synchronize"][value.value=true]',
          message: '表结构只由迁移脚本管理，不要打开 TypeORM synchronize',
        },
      ],
    },
  },
  {
    // process.env 只允许在启动入口与配置/数据库装配处读取
    files: ['src/**/*.ts'],
    // health 只读 npm_package_version 这类构建期元数据，不属于应用配置
    ignores: [
      'src/main.ts',
      'src/common/config/**',
      'src/common/database/**',
      'src/common/health/**',
    ],
    rules: {
      'no-restricted-properties': [
        'error',
        {
          object: 'process',
          property: 'env',
          message: '除启动入口 / common/config / common/database 外，请通过配置对象注入环境变量',
        },
      ],
    },
  },
  {
    // 牌型识别 / 枚举天然分支多，单独放宽复杂度上限，其余文件仍按 20
    files: ['src/**/patterns.ts'],
    rules: {
      complexity: ['error', 30],
    },
  },
  {
    files: ['test/**/*.cjs'],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'commonjs',
      globals: { ...globals.node },
    },
    rules: {
      // 测试用 Node 原生 test runner + CommonJS，require 是预期写法
      '@typescript-eslint/no-require-imports': 'off',
    },
  },
  // 必须放最后：关闭与 prettier 冲突的格式类规则，格式交给 prettier --check
  eslintConfigPrettier,
);
