import { describe, expect, it } from 'vitest';
import { safeParentPath, summarizeToday } from '@/features/parent/model';
import type { TrainingSession } from '@/types/database';

describe('parent data', () => {
 it('only permits known parent destinations', () => {
  expect(safeParentPath('/parent/history')).toBe('/parent/history');
  expect(safeParentPath('//evil.test')).toBe('/parent');
  expect(safeParentPath('/parent/settings?next=https://evil.test')).toBe('/parent');
 });
 it('summarizes completed sessions on the local calendar day', () => {
  const session = (startedAt:string, status:TrainingSession['status'], moduleId:TrainingSession['moduleId'], activeDurationMs:number) => ({ startedAt, endedAt: startedAt, status, moduleId, activeDurationMs }) as TrainingSession;
  const today = new Date(2026, 10, 12, 12).toISOString();
  const yesterday = new Date(2026, 10, 11, 12).toISOString();
  const result = summarizeToday([session(today,'completed','listen',60000), session(today,'in_progress','story',30000), session(yesterday,'completed','speak',60000)], new Date(2026,10,12));
  expect(result.count).toBe(1);
  expect(result.durationMs).toBe(60000);
  expect(result.modules).toEqual({listen:1,speak:0,story:0});
 });
});
