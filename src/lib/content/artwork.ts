import { z } from 'zod';
import type { Manifest } from './schema.ts';

const nonempty = z.string().trim().min(1);
export const artworkProvenanceSchema = z.strictObject({
  generator: z.literal('built-in-image_gen'), model: nonempty.nullable(),
  sourceSvg: z.string().regex(/^\/assets\/images\/[A-Za-z0-9._-]+\.svg$/),
  prompt: nonempty, sha256: z.string().regex(/^[a-f0-9]{64}$/),
});
export const artworkCatalogSchema = z.strictObject({
  version: z.literal(1), generator: z.literal('built-in-image_gen'), model: nonempty.nullable(),
  images: z.array(z.strictObject({
    key: nonempty, src: z.string().regex(/^\/assets\/demo\/[A-Za-z0-9._-]+\.(png|jpe?g)$/),
    width: z.number().int().positive(), height: z.number().int().positive(),
    sourceSvg: artworkProvenanceSchema.shape.sourceSvg, prompt: nonempty,
    sha256: artworkProvenanceSchema.shape.sha256,
  })).refine(images => new Set(images.map(i => i.key)).size === images.length, 'Duplicate artwork keys'),
});
export type ArtworkCatalog = z.infer<typeof artworkCatalogSchema>;
export type Artwork = ArtworkCatalog['images'][number];
export function artworkProvenance(catalog: Pick<ArtworkCatalog, 'generator' | 'model'>, image: Artwork): z.infer<typeof artworkProvenanceSchema> {
  return { generator: catalog.generator, model: catalog.model, sourceSvg: image.sourceSvg, prompt: image.prompt, sha256: image.sha256 };
}
export function matchesRegisteredArtwork(original: Manifest['images'][string], image: Artwork, catalog: ArtworkCatalog): boolean {
  const proof = original.artwork;
  return original.src === image.src && original.width === image.width && original.height === image.height && !!proof &&
    proof.generator === catalog.generator && proof.model === catalog.model && proof.sourceSvg === image.sourceSvg && proof.prompt === image.prompt && proof.sha256 === image.sha256;
}
