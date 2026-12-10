import js from '@eslint/js';
import eslintConfigPrettier from 'eslint-config-prettier';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import simpleImportSort from 'eslint-plugin-simple-import-sort';
import globals from 'globals';
import tseslint from 'typescript-eslint';

// 新增玩法时只需在 GAME_IDS 里加一个目录名，下面的页面隔离规则会自动覆盖它。
// 权威边界校验是 backend/test/boundaries.test.cjs（自动发现目录）。
const GAME_IDS = ['blackjack', 'running-fast', 'doudizhu'];

const restrictedImports = (patterns) => ['error', { patterns }];

const NO_BACKEND = {
  group: ['**/backend/**', '../../backend/**'],
  message: '前端不得 import 后端实现',
};

const gamePageGlobs = (id) => [`**/${id}/**`, `**/games/${id}/**`];

const gamePageBlocks = GAME_IDS.map((id) => ({
  files: [`src/games/${id}/**/*.{ts,tsx}`],
  rules: {
    'no-restricted-imports': restrictedImports([
      NO_BACKEND,
      {
        group: GAME_IDS.filter((other) => other !== id).flatMap(gamePageGlobs),
        message: '游戏页面之间禁止互相依赖',
      },
    ]),
  },
}));

export default tseslint.config(
  { ignores: ['dist', 'node_modules'] },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      ...tseslint.configs.recommended,
      // react 推荐集（含 jsx-key / no-danger 等）；jsx-runtime 负责关掉旧版 React 的 scope 规则
      react.configs.flat.recommended,
      react.configs.flat['jsx-runtime'],
      // 可访问性：按钮语义、alt、aria 属性合法性等
      jsxA11y.flatConfigs.recommended,
    ],
    languageOptions: {
      ecmaVersion: 2022,
      globals: globals.browser,
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
      'simple-import-sort': simpleImportSort,
    },
    settings: { react: { version: '19.0' } },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': ['error', { allowConstantExport: true }],
      // 类型由 TS 保证，运行时 propTypes 无意义
      'react/prop-types': 'off',
      // 通用卫生
      'no-var': 'error',
      'prefer-const': 'error',
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      'no-param-reassign': ['error', { props: false }],
      'no-console': 'error',
      'no-alert': 'error',
      'no-debugger': 'error',
      'no-return-await': 'error',
      'no-throw-literal': 'error',
      // TypeScript 契约
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { prefer: 'type-imports', fixStyle: 'inline-type-imports' },
      ],
      '@typescript-eslint/consistent-type-definitions': ['error', 'interface'],
      '@typescript-eslint/naming-convention': [
        'error',
        { selector: 'interface', format: ['PascalCase'] },
        { selector: 'typeAlias', format: ['PascalCase'] },
        { selector: 'enum', format: ['PascalCase'] },
        // 组件是 PascalCase，普通函数是 camelCase
        { selector: 'function', format: ['camelCase', 'PascalCase'] },
        // 常量允许 UPPER_CASE（如 TONE_CLASS、GAME_IDS）
        { selector: 'variable', format: ['camelCase', 'UPPER_CASE', 'PascalCase'] },
        { selector: 'variable', modifiers: ['destructured'], format: null },
        { selector: 'parameter', format: ['camelCase'], leadingUnderscore: 'allow' },
      ],
      // 导入排序：分组 + 组内字母序
      'simple-import-sort/imports': 'error',
      'simple-import-sort/exports': 'error',
      'max-lines': ['error', { max: 450, skipBlankLines: true, skipComments: true }],
    },
  },
  {
    // 认知复杂度只约束非 JSX 逻辑：JSX 里的条件渲染会被逐个数成分支，
    // 对页面组件没有参考意义，页面改用 max-lines 兜底
    files: ['src/**/*.ts'],
    rules: {
      complexity: ['error', 20],
      'max-depth': ['error', 5],
    },
  },
  {
    // 类型感知规则：只覆盖有 tsconfig 的源码
    files: ['src/**/*.{ts,tsx}'],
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
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': restrictedImports([NO_BACKEND]),
      'no-restricted-syntax': [
        'error',
        {
          selector: 'JSXAttribute[name.name="dangerouslySetInnerHTML"]',
          message: '禁止 dangerouslySetInnerHTML，避免 XSS 风险',
        },
      ],
    },
  },
  ...gamePageBlocks,
  // 必须放最后：关闭与 prettier 冲突的格式类规则，格式交给 prettier --check
  eslintConfigPrettier,
);
