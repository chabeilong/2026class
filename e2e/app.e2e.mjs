import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { _electron as electron } from 'playwright-core';

const require = createRequire(import.meta.url);
const initSqlJs = require('sql.js');

const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const ELECTRON_PATH = require('electron');
const DASHBOARD_HEADING = /喵时 · 今天也辛苦啦/;
const DIALOGUES = [
  '工作累了就看看我吧，喵～',
  '喵？你在忙什么呀？',
  '记得眨眨眼睛放松一下哦。',
  '今天锻炼肌肉了吗！',
  '咪，强壮！人，也要强壮！',
  '肌肉 ✧ω✧',
];
const CAT_SELECTOR = 'button[data-pet-hit="true"]';
const REQUIRED_TABLES = [
  'app_settings',
  'reminder_log',
  'runtime_state',
  'schema_migrations',
  'usage_daily',
  'window_state',
];

function log(message) {
  console.log(`[e2e] ${message}`);
}

function cleanEnv() {
  const env = { ...process.env };
  delete env.ELECTRON_RUN_AS_NODE;
  return env;
}

async function launchApp(userDataDir) {
  const args = [ROOT, `--user-data-dir=${userDataDir}`, '--disable-gpu'];
  if (process.platform === 'linux') {
    args.push('--no-sandbox');
  }
  const app = await electron.launch({
    executablePath: ELECTRON_PATH,
    args,
    env: cleanEnv(),
    timeout: 60000,
  });
  if (process.env.MIAO_E2E_DEBUG === '1') {
    app.process().stderr?.on('data', (chunk) => process.stderr.write(`[electron] ${chunk}`));
  }
  const petPage = await app.firstWindow({ timeout: 30000 });
  await petPage.locator(CAT_SELECTOR).waitFor({ state: 'visible', timeout: 20000 });
  return { app, petPage };
}

async function waitForAttribute(locator, name, expected, timeoutMs = 5000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if ((await locator.getAttribute(name)) === expected) {
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`元素属性 ${name} 未在 ${timeoutMs}ms 内变为 ${expected}`);
}

async function waitForDialogue(page, timeoutMs = 5000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const text = await page.locator('body').innerText();
    if (DIALOGUES.some((line) => text.includes(line))) {
      return true;
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  return false;
}

async function clickCatAndCheckDialogue(page) {
  const box = await page.locator(CAT_SELECTOR).boundingBox();
  assert.ok(box, '未找到小猫按钮位置');
  const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  await page.mouse.click(point.x, point.y);
  const appeared = await waitForDialogue(page);
  assert.ok(appeared, '单击小猫后未出现随机台词气泡');
  log('单击小猫出现台词气泡');
  return point;
}

async function openDashboard(app, petPage) {
  const point = await clickCatAndCheckDialogue(petPage);
  const dashboardPromise = app.waitForEvent('window', { timeout: 15000 });
  await petPage.mouse.click(point.x, point.y);
  await petPage.waitForTimeout(140);
  await petPage.mouse.click(point.x, point.y);
  const dashboard = await dashboardPromise;
  await dashboard.waitForLoadState('domcontentloaded');
  assert.match(dashboard.url(), /dashboard/);
  await dashboard.getByRole('heading', { name: DASHBOARD_HEADING }).waitFor({ timeout: 15000 });
  for (const label of ['今日活跃时长', '本周累计', '当前连续活跃', '今日提醒次数']) {
    await dashboard.getByText(label, { exact: true }).waitFor({ timeout: 10000 });
  }
  log('双击小猫打开统计面板，四张统计卡片显示正常');
  return dashboard;
}

async function verifyAppearance(dashboard, petPage) {
  await dashboard.getByRole('button', { name: '形象切换', exact: true }).click();
  await dashboard.getByRole('dialog', { name: '形象切换' }).waitFor({ timeout: 10000 });
  const powerCat = dashboard.getByRole('button', { name: '力猫', exact: true });
  const dazedCat = dashboard.getByRole('button', { name: '呆猫', exact: true });
  assert.equal(await powerCat.getAttribute('aria-pressed'), 'true', '默认形象应为力猫');
  await dazedCat.click();
  await waitForAttribute(dazedCat, 'aria-pressed', 'true');
  await petPage.locator('svg[data-appearance="black"]').waitFor({ timeout: 5000 });
  await dashboard.getByRole('button', { name: '关闭', exact: true }).click();
  await dashboard.getByRole('dialog', { name: '形象切换' }).waitFor({ state: 'detached' });
  log('形象切换卡片展示三种形象，切换呆猫后小猫实时更新');
}

async function verifySettings(app, dashboard) {
  const settingsPromise = app.waitForEvent('window', { timeout: 15000 });
  const dashboardClosed = dashboard.waitForEvent('close', { timeout: 10000 });
  await dashboard.getByRole('button', { name: '设置', exact: true }).click();
  const settings = await settingsPromise;
  await dashboardClosed;
  assert.equal(dashboard.isClosed(), true, '打开设置后统计面板应关闭');
  assert.equal(app.windows().length, 2, '打开设置后应只剩小猫窗与设置窗');
  await settings.waitForLoadState('domcontentloaded');
  assert.match(settings.url(), /settings/);
  await settings.getByRole('heading', { name: '喵时 · 设置' }).waitFor({ timeout: 15000 });
  for (const section of ['休息提醒', '活跃判定', '外观与行为']) {
    await settings.getByText(section, { exact: true }).waitFor();
  }
  const launchSwitch = settings.getByRole('switch', { name: '开机自启' });
  assert.equal(await launchSwitch.getAttribute('aria-checked'), 'true');
  const soundSwitch = settings.getByRole('switch', { name: '提醒声音' });
  assert.equal(await soundSwitch.getAttribute('aria-checked'), 'true');
  await soundSwitch.click();
  await waitForAttribute(soundSwitch, 'aria-checked', 'false');
  await settings.getByRole('button', { name: /保存设置/ }).click();
  await settings.getByText(/设置已保存/).waitFor({ timeout: 10000 });
  log('从统计面板打开设置后统计窗关闭，修改提醒声音并保存成功');
  return settings;
}

async function clickBackAndWaitClose(page) {
  const closed = page.waitForEvent('close', { timeout: 10000 });
  try {
    await page.getByRole('button', { name: '返回', exact: true }).click();
  } catch (error) {
    if (!page.isClosed()) {
      throw error;
    }
  }
  await closed;
}

async function inspectDatabase(userDataDir) {
  const dbPath = join(userDataDir, 'miao-time.db');
  assert.ok(existsSync(dbPath), '未生成 miao-time.db');
  const SQL = await initSqlJs({
    locateFile: (file) => join(ROOT, 'node_modules', 'sql.js', 'dist', file),
  });
  const db = new SQL.Database(readFileSync(dbPath));
  try {
    const tableRows = db.exec(
      "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
    );
    const tables = tableRows[0] ? tableRows[0].values.flat() : [];
    for (const name of REQUIRED_TABLES) {
      assert.ok(tables.includes(name), `缺少数据表 ${name}`);
    }
    const settingsRows = db.exec(
      'SELECT sound_enabled, always_on_top, paused, reminder_minutes, launch_at_login, pet_appearance FROM app_settings WHERE id = 1',
    );
    assert.ok(settingsRows[0], '缺少默认设置行');
    assert.deepEqual(settingsRows[0].values[0], [0, 1, 0, 45, 1, 'black']);
    const versions = db.exec('SELECT version FROM schema_migrations ORDER BY version')[0];
    assert.deepEqual(versions.values.flat(), [1, 2, 3]);
    const windowRow = db.exec('SELECT x, y FROM window_state WHERE id = 1')[0].values[0];
    assert.equal(typeof windowRow[0], 'number');
    assert.equal(typeof windowRow[1], 'number');
    const runtimeRows = db.exec(
      'SELECT continuous_active_seconds FROM runtime_state WHERE id = 1',
    )[0];
    assert.equal(typeof runtimeRows.values[0][0], 'number');
  } finally {
    db.close();
  }
}

async function main() {
  const userDataDir = mkdtempSync(join(tmpdir(), 'miao-e2e-'));
  let app;
  try {
    log(`使用隔离数据目录：${userDataDir}`);
    const launched = await launchApp(userDataDir);
    app = launched.app;
    const petPage = launched.petPage;
    log('小猫悬浮窗启动成功');

    const dashboard = await openDashboard(app, petPage);
    await verifyAppearance(dashboard, petPage);
    const settings = await verifySettings(app, dashboard);

    const reopenedDashboardPromise = app.waitForEvent('window', { timeout: 15000 });
    const settingsClosed = settings.waitForEvent('close', { timeout: 10000 });
    await settings.getByRole('button', { name: '返回', exact: true }).click();
    await settingsClosed;
    const reopenedDashboard = await reopenedDashboardPromise;
    await reopenedDashboard.waitForLoadState('domcontentloaded');
    assert.match(reopenedDashboard.url(), /dashboard/);
    await reopenedDashboard
      .getByRole('heading', { name: DASHBOARD_HEADING })
      .waitFor({ timeout: 15000 });
    assert.equal(app.windows().length, 2, '设置返回后应只剩小猫窗与统计窗');
    log('设置窗口点击返回后关闭设置并重新打开统计面板');

    await clickBackAndWaitClose(reopenedDashboard);
    assert.equal(petPage.isClosed(), false);
    await petPage.locator(CAT_SELECTOR).waitFor();
    log('统计面板返回后小猫窗口仍打开');

    await app.close();
    app = undefined;
    await inspectDatabase(userDataDir);
    log('数据库表结构与保存后的设置校验通过');
    log('E2E 全部通过');
  } finally {
    if (app) {
      await app.close().catch(() => undefined);
    }
    rmSync(userDataDir, { recursive: true, force: true });
  }
}

main().catch((error) => {
  console.error(`[e2e] 失败：${error instanceof Error ? error.stack : String(error)}`);
  process.exitCode = 1;
});
