import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { AppIllustration, illustrationLibrary } from '@/components/illustrations';
import { isValidPublicAsset } from '@/lib/content/file-validation';

afterEach(cleanup);
it('loads five family scenes and five UI illustrations from real generated files', () => {
 const entries = Object.values(illustrationLibrary.images);
 expect(entries.filter(item => item.category === 'family')).toHaveLength(5);
 expect(entries.filter(item => item.category === 'ui')).toHaveLength(5);
 for (const entry of entries) {
  expect(entry.status).toBe('draft');
  expect(isValidPublicAsset(entry.src, 'images')).toBe(true);
  expect(createHash('sha256').update(readFileSync(`public${entry.src}`)).digest('hex')).toBe(entry.sha256);
  expect(entry.prompt.length).toBeGreaterThan(100);
 }
});
it('describes gallery artwork and hides decorative artwork from screen readers', () => {
 const { rerender, container } = render(<AppIllustration illustrationId="ui-mascot" />);
 expect(screen.getByRole('img', { name: /小兔芽芽/ })).toBeInTheDocument();
 rerender(<AppIllustration illustrationId="ui-mascot" decorative />);
 expect(screen.queryByRole('img')).not.toBeInTheDocument();
 expect(container.querySelector('img')).toHaveAttribute('alt', '');
});
