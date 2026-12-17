import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryGame } from '@/features/play/memory';
import { PlayIconGlyph } from '@/features/play/icon-art';
import { playIcons } from '@/features/play/icons';
import { createEmojiDeck } from '@/features/play/logic';
import { renderToStaticMarkup } from 'react-dom/server';

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.useRealTimers(); });

function buttons(): HTMLButtonElement[] {
  return screen.getAllByRole('button') as HTMLButtonElement[];
}

function labels(): string[] {
  return buttons().map(button => button.getAttribute('aria-label') ?? '');
}

function advance(ms: number): void {
  act(() => { vi.advanceTimersByTime(ms); });
}

/** 按“记住翻过的牌”的方式把当前这一关配完；最后一对配完后再推进 700ms 进入下一关/结算。 */
function finishRound(): void {
  const total = buttons().length;
  const unpaired = new Set(Array.from({ length: total }, (_, index) => index));
  while (unpaired.size > 0) {
    const first = [...unpaired][0];
    let matchedIndex = -1;
    for (const candidate of [...unpaired]) {
      if (candidate === first) continue;
      fireEvent.click(buttons()[first]);
      fireEvent.click(buttons()[candidate]);
      if (labels()[candidate].includes('已配对')) { matchedIndex = candidate; break; }
      expect(labels()[candidate]).toContain('已翻开');
      advance(1000);
    }
    expect(matchedIndex, `第 ${first} 号卡片应能配到同类图标`).toBeGreaterThan(-1);
    advance(700);
    unpaired.delete(first);
    unpaired.delete(matchedIndex);
  }
}

/** 在固定随机源下按已知牌面直接翻出每一对，不产生额外配错。 */
function solveRound(pairs: number, random: () => number): void {
  const deck = createEmojiDeck(pairs, random);
  const positions = new Map<string, number[]>();
  deck.forEach((card, index) => {
    const list = positions.get(card.iconId) ?? [];
    list.push(index);
    positions.set(card.iconId, list);
  });
  for (const [first, second] of positions.values()) {
    fireEvent.click(buttons()[first]);
    fireEvent.click(buttons()[second]);
    expect(labels()[first]).toContain('已配对');
    expect(labels()[second]).toContain('已配对');
    advance(700);
  }
}

describe('MemoryGame 记忆翻翻乐', () => {
  it('第 4 关（8 对）16 张牌由 8 种图标各两张组成，可以全部配对通关', () => {
    const onDone = vi.fn();
    render(<MemoryGame onDone={onDone} motionEnabled={false} />);

    expect(labels()).toHaveLength(6);
    finishRound();
    expect(screen.getByText(/第 2 \/ 4 关 · 4 对/)).toBeInTheDocument();
    expect(labels()).toHaveLength(8);
    finishRound();
    expect(screen.getByText(/第 3 \/ 4 关 · 6 对/)).toBeInTheDocument();
    expect(labels()).toHaveLength(12);
    finishRound();
    expect(screen.getByText(/第 4 \/ 4 关 · 8 对/)).toBeInTheDocument();
    expect(labels()).toHaveLength(16);

    // 第 4 关：翻开全部 8 对，统计图标名称，必须恰好 8 种、每种两张
    const seen = new Map<string, number>();
    const total = buttons().length;
    const unpaired = new Set(Array.from({ length: total }, (_, index) => index));
    while (unpaired.size > 0) {
      const first = [...unpaired][0];
      let matchedIndex = -1;
      for (const candidate of [...unpaired]) {
        if (candidate === first) continue;
        fireEvent.click(buttons()[first]);
        fireEvent.click(buttons()[candidate]);
        const state = labels();
        if (state[candidate].includes('已配对')) {
          matchedIndex = candidate;
          const name = state[first].split('，')[0];
          seen.set(name, (seen.get(name) ?? 0) + 2);
          break;
        }
        advance(1000);
      }
      expect(matchedIndex, `第 ${first} 号卡片应能配到同类图标`).toBeGreaterThan(-1);
      advance(700);
      unpaired.delete(first);
      unpaired.delete(matchedIndex);
    }
    expect(seen.size).toBe(8);
    expect([...seen.values()].every(count => count === 2)).toBe(true);
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(onDone).toHaveBeenCalledWith(expect.objectContaining({ rounds: 4 }));
  });

  it('牌面用内联 SVG 图标渲染，翻开后是图形而不是文字 emoji', () => {
    render(<MemoryGame onDone={() => {}} motionEnabled={false} />);
    fireEvent.click(buttons()[0]);
    const opened = buttons()[0];
    expect(opened.getAttribute('aria-label')).toContain('已翻开');
    expect(opened.querySelector('svg')).not.toBeNull();
    expect(opened.querySelectorAll('svg')).toHaveLength(1);
  });

  it('图标清单 12 个 id 与名称唯一，每个 id 都能画出独立 SVG', () => {
    expect(playIcons).toHaveLength(12);
    expect(new Set(playIcons.map(icon => icon.id)).size).toBe(12);
    expect(new Set(playIcons.map(icon => icon.label)).size).toBe(12);
    const markup = playIcons.map(icon => renderToStaticMarkup(<PlayIconGlyph id={icon.id} />));
    expect(markup.every(html => html.startsWith('<svg') && html.includes('viewBox="0 0 64 64"'))).toBe(true);
    expect(new Set(markup).size).toBe(12);
  });

  it('本关翻牌/配错次数按关重置，结算时的配错次数按整局累计', () => {
    const onDone = vi.fn();
    const fixed = (): number => 0.5;
    vi.spyOn(Math, 'random').mockImplementation(fixed);
    render(<MemoryGame onDone={onDone} motionEnabled={false} />);

    // 固定随机序列下牌面已知：挑两张不同图标的牌，故意配错一次
    const expectedDeck = createEmojiDeck(3, fixed);
    const mismatchIndex = expectedDeck.findIndex((card, index) => index > 0 && card.iconId !== expectedDeck[0].iconId);
    fireEvent.click(buttons()[0]);
    fireEvent.click(buttons()[mismatchIndex]);
    advance(500);
    expect(screen.getByText(/本关翻牌 1 次 · 配错 1 次/)).toBeInTheDocument();

    solveRound(3, fixed);
    expect(screen.getByText(/第 2 \/ 4 关 · 4 对/)).toBeInTheDocument();
    expect(screen.getByText(/本关翻牌 0 次 · 配错 0 次/)).toBeInTheDocument();

    solveRound(4, fixed);
    solveRound(6, fixed);
    solveRound(8, fixed);
    expect(onDone).toHaveBeenCalledWith(expect.objectContaining({ rounds: 4, misses: 1 }));
  });

  it('配对停留期间点击其它牌无效，不会串牌或把已配对的牌盖回去', () => {
    render(<MemoryGame onDone={() => {}} motionEnabled={false} />);
    fireEvent.click(buttons()[0]);
    let partner = 1;
    while (partner < buttons().length && labels()[partner].includes('已配对')) partner++;
    fireEvent.click(buttons()[partner]);
    const matchedNow = labels()[partner].includes('已配对');
    // 停留计时还没到，点第三张牌应被忽略
    const third = [...buttons().keys()].find(index => index !== 0 && index !== partner);
    expect(third).toBeDefined();
    fireEvent.click(buttons()[third as number]);
    expect(labels()[third as number]).toContain('未翻开');
    advance(700);
    if (matchedNow) {
      expect(labels()[0]).toContain('已配对');
      expect(labels()[partner]).toContain('已配对');
    } else {
      // 配错时 400ms 后两张牌都盖回
      expect(labels()[0]).toContain('未翻开');
      expect(labels()[partner]).toContain('未翻开');
    }
  });

  it('同一批事件里连点两张牌会按一对来判定，不会丢掉第一张', () => {
    render(<MemoryGame onDone={() => {}} motionEnabled={false} />);
    const [first, second] = buttons();
    act(() => {
      first.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      second.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    const state = labels();
    const resolved = state.filter(label => label.includes('已翻开') || label.includes('已配对'));
    expect(resolved).toHaveLength(2);
  });

  it('换关后即使还有残留等待也不会把新关刚翻开的牌盖回去', () => {
    render(<MemoryGame onDone={() => {}} motionEnabled={false} />);
    finishRound();
    expect(screen.getByText(/第 2 \/ 4 关 · 4 对/)).toBeInTheDocument();
    fireEvent.click(buttons()[0]);
    expect(labels()[0]).toContain('已翻开');
    advance(3000);
    expect(labels()[0]).toContain('已翻开');
  });
});