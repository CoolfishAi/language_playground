import { afterEach, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { CharacterIllustration, characterCatalog } from '@/components/characters';
afterEach(cleanup);
it.each(['family-sister', 'family-father', 'family-grandmother', 'family-brother', 'family-grandfather', 'kindergarten-friend-a', 'kindergarten-friend-b', 'kindergarten-teacher'] as const)('renders the new supporting character %s', characterId => {
 render(<CharacterIllustration characterId={characterId} />);
 const image = screen.getByRole('img');
 expect(image.getAttribute('alt')).toBeTruthy();
 expect(decodeURIComponent(image.getAttribute('src') ?? '')).toContain(`/assets/characters/${characterId}-v1.png`);
 expect(characterCatalog.defaultChild).toBe('child-girl');
});
it('retains the provided family facts and leaves kindergarten details pending', () => {
 expect(characterCatalog.characters['family-sister'].facts).toEqual(['10岁', '小学五年级']);
 expect(characterCatalog.characters['family-father'].facts).toEqual(['38岁', '职业：程序员']);
 expect(characterCatalog.characters['family-grandmother'].facts).toEqual(['50多岁', '情商高', '为人亲切']);
 expect(characterCatalog.characters['family-brother'].facts).toEqual(['平时她叫他“尼尼”', '小学一年级']);
 expect(characterCatalog.characters['family-grandfather'].facts).toEqual(['平时话不多', '对孩子们很好']);
 for (const id of ['kindergarten-friend-a','kindergarten-friend-b','kindergarten-teacher'] as const) {
  expect(characterCatalog.characters[id]).toMatchObject({ detailsStatus: 'pending', facts: [], group: 'kindergarten' });
 }
});
it.each([
 ['animal-cat', '小猫', 'l001-cat-gpt-v1.png'],
 ['animal-dog', '小狗', 'l001-dog-gpt-v1.png'],
 ['animal-rabbit', '小兔', 'l001-rabbit-gpt-v1.png'],
] as const)('reuses the existing generated portrait for %s', (characterId, name, filename) => {
 render(<CharacterIllustration characterId={characterId} />);
 expect(decodeURIComponent(screen.getByRole('img', { name: new RegExp(name) }).getAttribute('src') ?? '')).toContain(`/assets/demo/${filename}`);
 expect(characterCatalog.defaultChild).toBe('child-girl');
});
it('supports the cat sleeping scene and decorative animal illustrations', () => {
 const { rerender } = render(<CharacterIllustration characterId="animal-cat" pose="sleeping" />);
 const image = screen.getByRole('img', { name: '橘色小猫蜷在浅蓝色沙发上睡觉' });
 expect(decodeURIComponent(image.getAttribute('src') ?? '')).toContain('/assets/demo/s001-sleeping-cat-gpt-v1.png');
 expect(image).toHaveAttribute('width', '1448');
 expect(image).toHaveAttribute('height', '1086');
 rerender(<CharacterIllustration characterId="animal-rabbit" decorative />);
 expect(screen.queryByRole('img')).not.toBeInTheDocument();
});
it('supports an adult companion without changing the default girl', () => {
 const { rerender } = render(<CharacterIllustration characterId="parent-mother" />);
 expect(characterCatalog.characters['parent-mother'].ageGroup).toBe('adult');
 expect(decodeURIComponent(screen.getByRole('img', { name: /妈妈/ }).getAttribute('src') ?? '')).toContain('/assets/characters/parent-mother-v1.png');
 rerender(<CharacterIllustration pose="jump-rope" />);
 expect(decodeURIComponent(screen.getByRole('img', { name: /跳绳/ }).getAttribute('src') ?? '')).toContain('/assets/demo/l009-girl-jump-gpt-v1.png');
 expect(characterCatalog.defaultChild).toBe('child-girl');
});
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
