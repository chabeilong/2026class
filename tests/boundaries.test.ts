import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();

function listFiles(relativeDir: string): string[] {
  const absoluteDir = join(ROOT, relativeDir);
  if (!existsSync(absoluteDir)) {
    return [];
  }
  const entries = readdirSync(absoluteDir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const childRelative = join(relativeDir, entry.name);
    if (entry.isDirectory()) {
      files.push(...listFiles(childRelative));
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      files.push(relative(ROOT, join(ROOT, childRelative)));
    }
  }
  return files;
}

function extractImportSpecifiers(source: string): string[] {
  const specifiers: string[] = [];
  const fromPattern = /from\s+['"]([^'"]+)['"]/g;
  const sideEffectPattern = /import\s+['"]([^'"]+)['"]/g;
  const dynamicImportPattern = /\bimport\s*\(\s*['"]([^'"]+)['"]/g;
  const requirePattern = /\brequire\s*\(\s*['"]([^'"]+)['"]/g;
  const patterns = [fromPattern, sideEffectPattern, dynamicImportPattern, requirePattern];
  for (const pattern of patterns) {
    let match = pattern.exec(source);
    while (match) {
      if (match[1]) {
        specifiers.push(match[1]);
      }
      match = pattern.exec(source);
    }
  }
  return specifiers;
}

function collectViolations(files: string[], forbidden: RegExp[]): string[] {
  const violations: string[] = [];
  for (const file of files) {
    const source = readFileSync(join(ROOT, file), 'utf8');
    for (const specifier of extractImportSpecifiers(source)) {
      if (forbidden.some((pattern) => pattern.test(specifier))) {
        violations.push(`${file} -> ${specifier}`);
      }
    }
  }
  return violations;
}

const electronOrNode: RegExp[] = [/^electron(\/|$)/, /^node:/, /^(fs|path|os|child_process)$/];

describe('程序分层边界守卫', () => {
  it('shared 目录只允许纯逻辑依赖，不依赖 Electron/React/Node', () => {
    const files = listFiles('src/shared');
    expect(files.length).toBeGreaterThan(0);
    const violations = collectViolations(files, [
      ...electronOrNode,
      /^react($|\/)/,
      /^react-dom($|\/)/,
      /^@main\//,
      /^@renderer\//,
      /(^|\/)main\//,
      /(^|\/)renderer\//,
    ]);
    expect(violations).toEqual([]);
  });

  it('渲染层禁止依赖 Electron、Node 模块与主进程实现', () => {
    const files = listFiles('src/renderer/src');
    expect(files.length).toBeGreaterThan(0);
    const violations = collectViolations(files, [...electronOrNode, /^@main\//, /(^|\/)main\//]);
    expect(violations).toEqual([]);
  });

  it('主进程与 preload 禁止依赖渲染层与 React', () => {
    const files = [...listFiles('src/main'), ...listFiles('src/preload')];
    expect(files.length).toBeGreaterThan(0);
    const violations = collectViolations(files, [
      /^react($|\/)/,
      /^react-dom($|\/)/,
      /^@renderer\//,
      /(^|\/)renderer\//,
    ]);
    expect(violations).toEqual([]);
  });

  it('数据库层不依赖 Electron 或渲染层', () => {
    const files = listFiles('src/main/db');
    expect(files.length).toBeGreaterThan(0);
    const violations = collectViolations(files, [
      /^electron(\/|$)/,
      /^react($|\/)/,
      /^@renderer\//,
      /(^|\/)renderer\//,
    ]);
    expect(violations).toEqual([]);
  });
});
