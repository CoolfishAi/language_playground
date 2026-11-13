import { afterEach, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { CharacterIllustration, characterCatalog } from '@/components/characters';
afterEach(cleanup);
it('defaults to the six-year-old girl and preserves readable artwork descriptions', () => {
 render(<CharacterIllustration />);
 expect(characterCatalog.defaultChild).toBe('child-girl');
 expect(characterCatalog.characters['child-girl']).toMatchObject({ gender: 'girl', age: 6 });
 expect(decodeURIComponent(screen.getByRole('img', { name: /小女孩/ }).getAttribute('src') ?? '')).toContain('/assets/characters/child-girl-v1.png');
});
it('reuses the same girl across story poses and supports decorative use without duplicate reading', () => {
 const { rerender } = render(<CharacterIllustration pose="wash-soap" />);
 expect(decodeURIComponent(screen.getByRole('img', { name: /搓/ }).getAttribute('src') ?? '')).toContain('/assets/demo/st001-girl-card3-gpt-v1.png');
 rerender(<CharacterIllustration decorative />);
 expect(screen.queryByRole('img')).not.toBeInTheDocument();
});
