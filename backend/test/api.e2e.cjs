/**
 * 接口级 E2E：从真实入口（HTTP + 全局前缀 + 校验管道 + 模块装配）验证系统承诺。
 *
 * 与单测的分工：单测证明局部决策正确，这里证明装配后的系统仍然兑现业务承诺。
 * 装配来自 dist/app-factory.js，与生产启动共用同一份代码。
 */
const assert = require('node:assert/strict');
const test = require('node:test');

// 让 E2E 与本机数据库状态无关：先占位空值，load-env 的 dotenv 不会覆盖已存在的键，
// DatabaseModule 因此稳定判定为「未配置」，战绩接口走持久化占位分支。
for (const key of ['DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USER', 'DB_PASSWORD']) {
  process.env[key] = '';
}

const { createApp } = require('../dist/app-factory.js');

const GAMES = ['blackjack', 'running-fast', 'doudizhu'];

let app;
let baseUrl;

test.before(async () => {
  app = await createApp({ silent: true });
  await app.listen(0, '127.0.0.1');
  const address = app.getHttpServer().address();
  assert.equal(typeof address, 'object', '测试服务器应监听在具体端口上');
  baseUrl = `http://127.0.0.1:${address.port}/api`;
});

test.after(async () => {
  await app.close();
});

const toResult = async (response) => ({ status: response.status, body: await response.json() });

const get = (path) => fetch(`${baseUrl}${path}`).then(toResult);

const post = (path, body) =>
  fetch(`${baseUrl}${path}`, {
    method: 'POST',
    headers: body === undefined ? undefined : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  }).then(toResult);

const startGame = async (gameId) => {
  const { status, body } = await post(`/${gameId}/games`);
  assert.equal(status, 201, `${gameId} 开局应返回 201`);
  assert.ok(body.id, `${gameId} 开局应返回对局 id`);
  return body;
};

/** 客户端犯错必须是 4xx：5xx 说明错误没有被归类，前端无法区分「我的错」和「服务坏了」 */
const assertClientError = (result, expectedStatus) => {
  if (expectedStatus === undefined) {
    assert.ok(
      result.status >= 400 && result.status < 500,
      `应为 4xx，实际 ${result.status}：${JSON.stringify(result.body)}`,
    );
  } else {
    assert.equal(result.status, expectedStatus, JSON.stringify(result.body));
  }
  assert.ok(result.body?.message, '错误响应应带 message');
};

test('健康检查在未配置数据库时返回 not-configured', async () => {
  const { status, body } = await get('/health');

  assert.equal(status, 200);
  assert.equal(body.status, 'ok');
  assert.equal(body.service, 'poker-playground-backend');
  assert.equal(body.database, 'not-configured');
  assert.equal(typeof body.uptime, 'number');
});

test('大厅目录与已交付玩法一致', async () => {
  const { status, body } = await get('/games');

  assert.equal(status, 200);
  assert.deepEqual(
    body.map((item) => item.id),
    GAMES,
  );
  for (const item of body) {
    assert.equal(item.status, 'available');
    assert.ok(item.name && item.description && item.players);
  }
});

test('三款规则接口返回完整契约', async () => {
  for (const gameId of GAMES) {
    const { status, body } = await get(`/${gameId}/rules`);

    assert.equal(status, 200, `${gameId} rules`);
    assert.equal(body.gameId, gameId);
    assert.equal(body.status, 'playable');
    assert.ok(Array.isArray(body.rules) && body.rules.length > 0, `${gameId} 应有规则条目`);
    assert.ok(body.displayOrder.ranks.length > 0, `${gameId} 应有牌面排序`);
    assert.ok(body.displayOrder.suits.length > 0, `${gameId} 应有花色排序`);
  }

  const doudizhu = await get('/doudizhu/rules');
  assert.equal(doudizhu.body.displayOrder.jokers.length, 2);
});

test('21 点开局快照符合契约', async () => {
  const snapshot = await startGame('blackjack');

  assert.equal(snapshot.phase, 'playing');
  assert.equal(snapshot.round, 1);
  assert.equal(snapshot.playerCards.length, 1);
  assert.equal(snapshot.dealerCards.length, 1);
  assert.equal(snapshot.remainingCards, 50);
  assert.equal(snapshot.outcome, null);
  assert.equal(snapshot.canBonusDraw, true);
  assert.equal(snapshot.canRedraw, true);
  assert.equal(snapshot.finishedAt, null);

  const reread = await get(`/blackjack/games/${snapshot.id}`);
  assert.equal(reread.status, 200);
  assert.equal(reread.body.id, snapshot.id);
});

test('未知对局与非法 id 返回 404 而不是 500', async () => {
  for (const gameId of GAMES) {
    const { status, body } = await get(`/${gameId}/games/not-exist`);

    assert.equal(status, 404, `${gameId} 未知对局应为 404`);
    assert.ok(body.message);
  }
});

test('请求体多余字段被白名单校验拒绝', async () => {
  const game = await startGame('doudizhu');
  const before = await get(`/doudizhu/games/${game.id}`);

  const rejected = await post(`/doudizhu/games/${game.id}/bid`, {
    score: 1,
    unexpected: 'should-be-removed',
  });
  assertClientError(rejected, 400);

  const after = await get(`/doudizhu/games/${game.id}`);
  assert.deepEqual(after.body, before.body, '被拒绝的请求不应改变对局状态');
});

test('叫分越界被拒绝', async () => {
  const game = await startGame('doudizhu');

  assertClientError(await post(`/doudizhu/games/${game.id}/bid`, { score: 4 }), 400);
  assertClientError(await post(`/doudizhu/games/${game.id}/bid`, { score: -1 }), 400);
  assertClientError(await post(`/doudizhu/games/${game.id}/bid`, { score: '2' }), 400);
});

test('斗地主开局三家各 17 张，叫分状态与底牌一致', async () => {
  const snapshot = await startGame('doudizhu');

  // 叫分从随机座位开始，电脑玩家会自动叫分；若已定庄则开局即为出牌阶段。
  assert.ok(['bidding', 'playing'].includes(snapshot.phase), `开局相位异常: ${snapshot.phase}`);
  assert.equal(snapshot.players.length, 3);
  assert.equal(snapshot.result, null);
  for (const [index, player] of snapshot.players.entries()) {
    assert.equal(player.hand === null, index !== 0, '只有本机玩家可见手牌');
    if (player.hand !== null) {
      assert.equal(player.hand.length, player.cardCount, '手牌张数必须与快照一致');
    }
  }

  const handTotal = snapshot.players.reduce((sum, player) => sum + player.cardCount, 0);

  if (snapshot.phase === 'bidding') {
    assert.equal(handTotal, 51, '叫分阶段三家共 51 张，底牌未发放');
    for (const player of snapshot.players) {
      assert.equal(player.cardCount, 17);
      assert.equal(player.isLandlord, false);
    }
    assert.equal(snapshot.landlordSeat, null);
    assert.equal(snapshot.bottomCards, null, '叫分阶段底牌不可见');
  } else {
    // 定庄后底牌并入地主；若地主是电脑且已经出过牌，手牌数会低于 20。
    assert.ok(snapshot.landlordSeat !== null, '出牌阶段必须有地主');
    assert.equal(snapshot.bottomCards.length, 3, '地主确定后底牌可见');
    assert.equal(snapshot.currentSeat, 0, '电脑行动结束后应轮到本机玩家');
    assert.ok(handTotal > 0 && handTotal <= 54, `在手牌数应在 (0, 54]，实际 ${handTotal}`);
    assert.equal(
      snapshot.players.filter((player) => player.isLandlord).length,
      1,
      '有且只有一名地主',
    );
  }
});

test('跑得快开局快照自洽（方块 3 先出，电脑会自动推进）', async () => {
  const snapshot = await startGame('running-fast');

  // 谁拿方块 3 谁先出；电脑先出时开局快照已经过若干电脑回合，手牌数不再恒为 16。
  assert.equal(snapshot.phase, 'playing');
  assert.equal(snapshot.players.length, 3);
  assert.equal(snapshot.currentSeat, 0, '电脑行动结束后必须轮到本机玩家');

  for (const [index, player] of snapshot.players.entries()) {
    assert.equal(player.hand === null, index !== 0, '只有本机玩家可见手牌');
    if (player.hand !== null) {
      assert.equal(player.hand.length, player.cardCount, '手牌张数必须与快照一致');
    }
  }

  const remaining = snapshot.players.reduce((sum, player) => sum + player.cardCount, 0);
  assert.ok(remaining > 0 && remaining <= 48, `剩余牌数应在 (0, 48]，实际 ${remaining}`);

  if (snapshot.lastPlay === null) {
    assert.equal(remaining, 48, '尚无人出牌时三家应各持 16 张');
  } else {
    assert.ok(snapshot.lastPlay.cards.length > 0, '出牌记录必须含具体牌面');
    assert.ok(remaining < 48, '有出牌记录时剩余牌数应少于 48');
  }
});

test('非法出牌被拒绝且不改变对局状态', async () => {
  const game = await startGame('running-fast');
  const before = await get(`/running-fast/games/${game.id}`);

  const rejected = await post(`/running-fast/games/${game.id}/play`, {
    cardIds: ['not-a-real-card'],
  });
  assertClientError(rejected, 400);

  const after = await get(`/running-fast/games/${game.id}`);
  assert.deepEqual(after.body, before.body, '非法出牌不应留下任何状态变化');
});

test('加抽机会只有一次，重复使用应被归类为 4xx', async () => {
  const game = await startGame('blackjack');

  const first = await post(`/blackjack/games/${game.id}/bonus-draw`);
  assert.equal(first.status, 201);

  const second = await post(`/blackjack/games/${game.id}/bonus-draw`);
  assertClientError(second);
});

test('同一玩法的两局对战互不影响', async () => {
  const first = await startGame('blackjack');
  const second = await startGame('blackjack');

  const advanced = await post(`/blackjack/games/${first.id}/draw`);
  assert.equal(advanced.status, 201);
  assert.equal(advanced.body.round, 2);

  const untouched = await get(`/blackjack/games/${second.id}`);
  assert.equal(untouched.body.round, 1);
  assert.equal(untouched.body.playerCards.length, 1);
});

test('未配置数据库时战绩接口返回持久化占位', async () => {
  const recent = await get('/game-records');
  assert.equal(recent.status, 200);
  assert.deepEqual(recent.body.items, []);
  assert.equal(recent.body.total, 0);
  assert.equal(recent.body.persisted, false);

  const stats = await get('/game-records/stats?gameId=blackjack');
  assert.equal(stats.status, 200);
  assert.equal(stats.body.gameId, 'blackjack');
  assert.equal(stats.body.total, 0);
  assert.equal(stats.body.persisted, false);
});

/**
 * 斗地主开局若仍在叫分，叫 3 分必然合法（最高分低于 3 才可能处于叫分阶段），
 * 借此确定性进入出牌阶段，避免依赖随机发牌。
 */
const startDoudizhuPlaying = async () => {
  const game = await startGame('doudizhu');
  if (game.phase !== 'bidding') return game;

  const bid = await post(`/doudizhu/games/${game.id}/bid`, { score: 3 });
  assert.equal(bid.status, 201, '叫 3 分应成功');
  assert.equal(bid.body.phase, 'playing', '叫到 3 分必须立即定庄进入出牌阶段');
  return bid.body;
};

test('斗地主叫 3 分立即成为地主并接收底牌', async () => {
  const game = await startGame('doudizhu');
  if (game.phase === 'playing') {
    // 电脑已叫到 3 分，本局不再是「本机叫 3 分」的场景
    assert.ok(game.landlordSeat !== null);
    return;
  }

  const bid = await post(`/doudizhu/games/${game.id}/bid`, { score: 3 });
  assert.equal(bid.status, 201);
  assert.equal(bid.body.landlordSeat, 0);
  assert.equal(bid.body.bottomCards.length, 3);
  assert.equal(bid.body.players[0].cardCount, 20, '地主手牌应为 17 + 3');
  assert.equal(
    bid.body.players.reduce((sum, player) => sum + player.cardCount, 0),
    54,
    '底牌必须并入地主手牌，不能凭空增减',
  );
});

test('斗地主非法出牌一律 400，且对局状态完全不变', async () => {
  const game = await startDoudizhuPlaying();
  assert.equal(game.phase, 'playing');
  const before = await get(`/doudizhu/games/${game.id}`);
  assert.equal(before.status, 200);

  const handId = before.body.players[0].hand[0].id;

  assertClientError(await post(`/doudizhu/games/${game.id}/play`, { cardIds: [] }), 400);
  assertClientError(
    await post(`/doudizhu/games/${game.id}/play`, { cardIds: ['not-a-real-card'] }),
    400,
  );
  assertClientError(
    await post(`/doudizhu/games/${game.id}/play`, { cardIds: [handId, handId] }),
    400,
  );
  assertClientError(
    await post(`/doudizhu/games/${game.id}/play`, {
      cardIds: Array.from({ length: 21 }, () => handId),
    }),
    400,
  );
  assertClientError(await post(`/doudizhu/games/${game.id}/play`, { cardIds: 'not-array' }), 400);

  const after = await get(`/doudizhu/games/${game.id}`);
  assert.deepEqual(after.body, before.body, '被拒绝的出牌不应改变任何状态');
});

test('斗地主进入出牌阶段后不能再叫分', async () => {
  const game = await startDoudizhuPlaying();
  const before = await get(`/doudizhu/games/${game.id}`);

  assertClientError(await post(`/doudizhu/games/${game.id}/bid`, { score: 1 }), 409);

  const after = await get(`/doudizhu/games/${game.id}`);
  assert.deepEqual(after.body, before.body, '阶段不符的请求不应改动对局');
});

test('跑得快非法出牌一律 400，且对局状态完全不变', async () => {
  const game = await startGame('running-fast');
  const before = await get(`/running-fast/games/${game.id}`);
  const handId = before.body.players[0].hand[0].id;

  assertClientError(await post(`/running-fast/games/${game.id}/play`, { cardIds: [] }), 400);
  assertClientError(
    await post(`/running-fast/games/${game.id}/play`, { cardIds: ['not-a-real-card'] }),
    400,
  );
  assertClientError(
    await post(`/running-fast/games/${game.id}/play`, { cardIds: [handId, handId] }),
    400,
  );
  assertClientError(
    await post(`/running-fast/games/${game.id}/play`, {
      cardIds: Array.from({ length: 17 }, () => handId),
    }),
    400,
  );

  const after = await get(`/running-fast/games/${game.id}`);
  assert.deepEqual(after.body, before.body, '被拒绝的出牌不应改变任何状态');
});

test('21 点走到终局后所有操作都被拒绝且状态冻结', async () => {
  const game = await startGame('blackjack');
  let snapshot = game;

  for (let round = 0; round < 30 && snapshot.phase === 'playing'; round += 1) {
    const drawn = await post(`/blackjack/games/${game.id}/draw`);
    assert.equal(drawn.status, 201, '未结束的对局应允许继续抽牌');
    snapshot = drawn.body;
  }

  assert.equal(snapshot.phase, 'finished', '牌堆耗尽或爆牌后必须进入终局');
  assert.ok(snapshot.outcome, '终局必须给出胜负结果');
  assert.equal(snapshot.canBonusDraw, false);
  assert.equal(snapshot.canRedraw, false);

  const frozen = await get(`/blackjack/games/${game.id}`);
  assert.deepEqual(frozen.body, snapshot);

  for (const action of ['draw', 'bonus-draw', 'redraw']) {
    assertClientError(await post(`/blackjack/games/${game.id}/${action}`), 409);
  }

  const after = await get(`/blackjack/games/${game.id}`);
  assert.deepEqual(after.body, frozen.body, '终局后的操作不应再改动战果');
});

test('21 点并发重复加抽只有一个成功', async () => {
  const game = await startGame('blackjack');

  const [first, second] = await Promise.all([
    post(`/blackjack/games/${game.id}/bonus-draw`),
    post(`/blackjack/games/${game.id}/bonus-draw`),
  ]);

  const statuses = [first.status, second.status].sort((left, right) => left - right);
  assert.deepEqual(statuses, [201, 409], `并发重复加抽应一成一败，实际 ${statuses.join('/')}`);

  const snapshot = await get(`/blackjack/games/${game.id}`);
  assert.equal(snapshot.body.playerCards.length, 2, '加抽只能生效一次');
});
