import { expect, it } from 'vitest';
import { artworkCatalogSchema, artworkProvenance, matchesRegisteredArtwork } from '@/lib/content/artwork';
import { manifestSchema } from '@/lib/content/schema';

it('registers reference-based raster art without inventing an SVG source', () => {
  const catalog = artworkCatalogSchema.parse({ version: 1, generator: 'built-in-image_gen', model: null, images: [{
    key: 'story.STX101.card1.v1', src: '/assets/coverage-2026-11-15/story.STX101.card1.v1.png', width: 1448, height: 1086,
    referenceImages: ['/assets/characters/child-girl-v1.png'], prompt: 'A child preparing breakfast', sha256: 'a'.repeat(64),
  }] });
  const image = catalog.images[0];
  const proof = artworkProvenance(catalog, image);
  expect(proof.sourceSvg).toBeUndefined();
  const registered = manifestSchema.parse({ version: 1, images: { [image.key]: {
    src: image.src, alt: '准备早餐', width: image.width, height: image.height, version: 1, status: 'draft', artwork: proof,
  } }, audio: {}, animations: {} }).images[image.key];
  expect(matchesRegisteredArtwork(registered, image, catalog)).toBe(true);
  expect(matchesRegisteredArtwork(registered, { ...image, referenceImages: ['/assets/characters/other.png'] }, catalog)).toBe(false);
  expect(artworkCatalogSchema.safeParse({ ...catalog, images: [{ ...image, referenceImages: [] }] }).success).toBe(false);
  expect(artworkCatalogSchema.safeParse({ ...catalog, images: [{ ...image, referenceImages: ['/assets/../private.png'] }] }).success).toBe(false);
  expect(artworkCatalogSchema.safeParse({ ...catalog, images: [{ ...image, src: '/assets/coverage-2026-11-15/../private.png' }] }).success).toBe(false);
});
