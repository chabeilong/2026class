// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';

import { createPreviewBridge } from '../src/renderer/src/lib/bridge';

beforeEach(() => {
  window.location.hash = '#/pet';
});

describe('浏览器预览导航栈', () => {
  it('从统计面板进入设置后返回统计面板，再返回小猫视图', async () => {
    const bridge = createPreviewBridge();

    await bridge.openDashboard();
    await bridge.openSettings();
    expect(window.location.hash).toBe('#/settings');

    await bridge.goBack();
    expect(window.location.hash).toBe('#/dashboard');

    await bridge.goBack();
    expect(window.location.hash).toBe('#/pet');
  });

  it('直接打开设置时，返回回到小猫视图', async () => {
    window.location.hash = '#/settings';
    const bridge = createPreviewBridge();

    await bridge.goBack();

    expect(window.location.hash).toBe('#/pet');
  });
});
