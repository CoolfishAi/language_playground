import { describe, expect, it } from 'vitest';
import { focusGameRoutes } from '@/config/focus-game-catalog';
import { playableGameCards, playGameIds, type PlayCardArt } from '@/config/play-games';

describe('已完成游戏统一卡片注册表', () => {
  const artKinds: PlayCardArt[] = ['schulte', 'find', 'memory', 'ice', 'reverse', 'afterimage', 'stroke', 'hanzi', 'diff', 'traffic', 'brake', 'firefly', 'classroom', 'ball', 'matrix', 'lotus'];

  it('注册三个小游戏与十三个已接入选题，共十六张卡', () => {
    expect(playableGameCards).toHaveLength(16);
    expect(playableGameCards.map(card => card.id)).toEqual(['schulte', 'find', 'memory', 'a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'b1', 'b2', 'b3', 'b4', 'b5', 'c1', 'c2']);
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
  });
});
