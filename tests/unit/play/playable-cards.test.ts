import { describe, expect, it } from 'vitest';
import { focusGameRoutes } from '@/config/focus-game-catalog';
import { playableGameCards, playGameIds, type PlayCardArt } from '@/config/play-games';

describe('已完成游戏统一卡片注册表', () => {
  const artKinds: PlayCardArt[] = ['schulte', 'find', 'memory', 'ice', 'reverse', 'afterimage', 'stroke', 'hanzi', 'diff', 'traffic', 'brake', 'firefly', 'classroom', 'ball', 'matrix', 'lotus', 'lotusBack', 'puzzle', 'maze', 'numberMaze', 'tree', 'ear', 'word', 'sound', 'rhythm', 'colorWord', 'wordColor', 'sortTask', 'backpack', 'sequence', 'flash', 'nback'];

  it('注册三个小游戏与二十九个已接入选题，共三十二张卡', () => {
    expect(playableGameCards).toHaveLength(32);
    expect(playableGameCards.map(card => card.id)).toEqual(['schulte', 'find', 'memory', 'a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'b1', 'b2', 'b3', 'b4', 'b5', 'c1', 'c2', 'c3', 'c4', 'c5', 'd1', 'd2', 'd3', 'd4', 'd5', 'e1', 'e2', 'e3', 'e4', 'f1', 'f2', 'f3', 'f4']);
  });

  it('每张卡片的标题、玩法、训练重点、时长、配色与封面都非空', () => {
    for (const card of playableGameCards) {
      for (const field of ['title', 'tagline', 'focus', 'minutes', 'color'] as const) {
        expect(card[field].trim().length, `${card.id}.${field}`).toBeGreaterThan(0);
      }
      expect(artKinds).toContain(card.art);
    }
  });

  it('全部卡片路由唯一且都在 /child/play 下', () => {
    const routes = playableGameCards.map(card => card.route);
    expect(new Set(routes).size).toBe(routes.length);
    for (const route of routes) {
      expect(route.startsWith('/child/play/')).toBe(true);
    }
  });

  it('三个小游戏卡片沿用 playGames 元数据并指向动态路由', () => {
    for (const id of playGameIds) {
      const card = playableGameCards.find(item => item.id === id);
      expect(card).toBeDefined();
      expect(card?.route).toBe(`/child/play/${id}`);
      expect(card?.art).toBe(id);
    }
  });

  it('选题卡片与清单可玩路由映射一致', () => {
    for (const [code, route] of Object.entries(focusGameRoutes)) {
      const card = playableGameCards.find(item => item.route === route);
      expect(card, `${code} 应有统一卡片`).toBeDefined();
      expect(card?.id).toBe(code.toLowerCase());
      expect(card?.route).toBe(route);
    }
    expect(focusGameRoutes).toHaveProperty('A1');
    expect(focusGameRoutes).toHaveProperty('A2');
    expect(focusGameRoutes).toHaveProperty('A3');
    expect(focusGameRoutes).toHaveProperty('B1');
    expect(focusGameRoutes).toHaveProperty('B2');
    expect(focusGameRoutes).toHaveProperty('B3');
    expect(focusGameRoutes).toHaveProperty('B4');
    expect(focusGameRoutes).toHaveProperty('B5');
    expect(focusGameRoutes).toHaveProperty('C1');
    expect(focusGameRoutes).toHaveProperty('C2');
    expect(focusGameRoutes).toHaveProperty('C3');
    expect(focusGameRoutes).toHaveProperty('C4');
    expect(focusGameRoutes).toHaveProperty('C5');
    expect(focusGameRoutes).toHaveProperty('D1');
    expect(focusGameRoutes).toHaveProperty('D2');
    expect(focusGameRoutes).toHaveProperty('D3');
    expect(focusGameRoutes).toHaveProperty('D4');
    expect(focusGameRoutes).toHaveProperty('D5');
    expect(focusGameRoutes).toHaveProperty('E1');
    expect(focusGameRoutes).toHaveProperty('E2');
    expect(focusGameRoutes).toHaveProperty('E3');
    expect(focusGameRoutes).toHaveProperty('E4');
    expect(focusGameRoutes).toHaveProperty('F1');
    expect(focusGameRoutes).toHaveProperty('F2');
    expect(focusGameRoutes).toHaveProperty('F3');
    expect(focusGameRoutes).toHaveProperty('F4');
  });

  it('选题卡片信息来自清单原文', () => {
    const ice = playableGameCards.find(card => card.id === 'a1');
    expect(ice).toMatchObject({ title: '冰块舒尔特', focus: '选择性注意', minutes: '60-90 秒' });
    const reverse = playableGameCards.find(card => card.id === 'a2');
    expect(reverse).toMatchObject({ title: '倒序舒尔特', focus: '认知灵活性' });
    const afterimage = playableGameCards.find(card => card.id === 'a3');
    expect(afterimage).toMatchObject({ title: '残影舒尔特', focus: '工作记忆' });
    const stroke = playableGameCards.find(card => card.id === 'a4');
    expect(stroke).toMatchObject({ title: '数字划消·找 8', focus: '持续性注意' });
    const hanzi = playableGameCards.find(card => card.id === 'a5');
    expect(hanzi).toMatchObject({ title: '形近字划消', focus: '持续性注意' });
    const diff = playableGameCards.find(card => card.id === 'a6');
    expect(diff).toMatchObject({ title: '找不同·像素侦探', focus: '视觉辨别' });
    const traffic = playableGameCards.find(card => card.id === 'b1');
    expect(traffic).toMatchObject({ title: '红绿灯·反应刹车', focus: '抑制控制', minutes: '45-60 秒' });
    const brake = playableGameCards.find(card => card.id === 'b2');
    expect(brake).toMatchObject({ title: '急刹车·Stop-Signal', focus: '抑制控制', minutes: '60 秒' });
    const firefly = playableGameCards.find(card => card.id === 'b3');
    expect(firefly).toMatchObject({ title: '萤火虫追踪', focus: '注意分配', minutes: '60-90 秒' });
    const classroom = playableGameCards.find(card => card.id === 'b4');
    expect(classroom).toMatchObject({ title: '嘈杂教室·找目标', focus: '选择性注意', minutes: '60 秒' });
    const catchBall = playableGameCards.find(card => card.id === 'b5');
    expect(catchBall).toMatchObject({ title: '接住小球·视觉追踪', focus: '持续性注意', minutes: '60 秒' });
    const matrix = playableGameCards.find(card => card.id === 'c1');
    expect(matrix).toMatchObject({ title: '格子亮了·记忆矩阵', focus: '工作记忆', minutes: '60 秒' });
    const lotus = playableGameCards.find(card => card.id === 'c2');
    expect(lotus).toMatchObject({ title: '荷叶序列·青蛙跳', focus: '工作记忆', minutes: '60-90 秒' });
    const c3Reverse = playableGameCards.find(card => card.id === 'c3');
    expect(c3Reverse).toMatchObject({ title: '倒着跳·逆序复现', focus: '工作记忆', minutes: '60 秒' });
    const c4Flash = playableGameCards.find(card => card.id === 'c4');
    expect(c4Flash).toMatchObject({ title: '闪烁舒尔特·捕光', focus: '工作记忆', minutes: '90 秒' });
    const c5Nback = playableGameCards.find(card => card.id === 'c5');
    expect(c5Nback).toMatchObject({ title: '双流小侦探·n-back', focus: '工作记忆刷新', minutes: '90 秒' });
    const stroop = playableGameCards.find(card => card.id === 'd1');
    expect(stroop).toMatchObject({ title: '色词大作战·Stroop', focus: '抑制控制', minutes: '60 秒' });
    const reverseStroop = playableGameCards.find(card => card.id === 'd2');
    expect(reverseStroop).toMatchObject({ title: '反转 Stroop·读字', focus: '认知灵活性', minutes: '60 秒' });
    const taskSwitch = playableGameCards.find(card => card.id === 'd3');
    expect(taskSwitch).toMatchObject({ title: '颜色 / 形状裁判', focus: '认知灵活性', minutes: '60-90 秒' });
    const classify = playableGameCards.find(card => card.id === 'd4');
    expect(classify).toMatchObject({ title: '整理书包·多维分类', focus: '执行功能', minutes: '90 秒' });
    const sequence = playableGameCards.find(card => card.id === 'd5');
    expect(sequence).toMatchObject({ title: '找规律·数字接龙', focus: '选择性注意', minutes: '60 秒' });
    const auditoryCount = playableGameCards.find(card => card.id === 'e1');
    expect(auditoryCount).toMatchObject({ title: '听数报数·数字捕获', focus: '听觉注意', minutes: '60 秒' });
    const ruleReversal = playableGameCards.find(card => card.id === 'e2');
    expect(ruleReversal).toMatchObject({ title: '听词做动作·规则反转', focus: '听觉注意', minutes: '60 秒' });
    const soundLocalization = playableGameCards.find(card => card.id === 'e3');
    expect(soundLocalization).toMatchObject({ title: '声音在哪里·听声辨位', focus: '听觉空间注意', minutes: '45 秒' });
    const rhythm = playableGameCards.find(card => card.id === 'e4');
    expect(rhythm).toMatchObject({ title: '节奏模仿·拍手复刻', focus: '时间知觉', minutes: '45-60 秒' });
    const puzzle = playableGameCards.find(card => card.id === 'f1');
    expect(puzzle).toMatchObject({ title: '限时拼图·碎片复原', focus: '视空加工', minutes: '120 秒' });
    const treasure = playableGameCards.find(card => card.id === 'f2');
    expect(treasure).toMatchObject({ title: '迷宫寻宝', focus: '计划性', minutes: '90 秒' });
    const numberMaze = playableGameCards.find(card => card.id === 'f3');
    expect(numberMaze).toMatchObject({ title: '数字迷宫·按序通路', focus: '计划性', minutes: '90 秒' });
    const tree = playableGameCards.find(card => card.id === 'f4');
    expect(tree).toMatchObject({ title: '专注小树·番茄钟', focus: '专注习惯', minutes: '25 分钟' });
  });
});
