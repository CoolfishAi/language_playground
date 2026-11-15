import { z } from 'zod';
import type { Manifest } from './schema.ts';

const nonempty = z.string().trim().min(1);
export const generatedImagePathSchema = z.string().regex(/^\/assets\/(demo|coverage-\d{4}-\d{2}-\d{2})\/[A-Za-z0-9._-]+\.(png|jpe?g)$/);
const references = z.array(z.string().regex(/^\/assets\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_-][A-Za-z0-9._-]*\.(png|jpe?g)$/)).min(1);
const hasSource = (image: { sourceSvg?: string; referenceImages?: string[] }): boolean => !!image.sourceSvg || !!image.referenceImages?.length;
export const artworkProvenanceSchema = z.strictObject({
  generator: z.literal('built-in-image_gen'), model: nonempty.nullable(),
  sourceSvg: z.string().regex(/^\/assets\/images\/[A-Za-z0-9._-]+\.svg$/).optional(),
  referenceImages: references.optional(),
  prompt: nonempty, sha256: z.string().regex(/^[a-f0-9]{64}$/),
}).refine(hasSource, 'Missing artwork source or reference images');
export const artworkCatalogSchema = z.strictObject({
  version: z.literal(1), generator: z.literal('built-in-image_gen'), model: nonempty.nullable(),
  images: z.array(z.strictObject({
    key: nonempty, src: generatedImagePathSchema,
    width: z.number().int().positive(), height: z.number().int().positive(),
    sourceSvg: artworkProvenanceSchema.shape.sourceSvg, prompt: nonempty,
    referenceImages: references.optional(),
    sha256: artworkProvenanceSchema.shape.sha256,
  }).refine(hasSource, 'Missing artwork source or reference images')).refine(images => new Set(images.map(i => i.key)).size === images.length, 'Duplicate artwork keys'),
});
export type ArtworkCatalog = z.infer<typeof artworkCatalogSchema>;
export type Artwork = ArtworkCatalog['images'][number];
export function artworkProvenance(catalog: Pick<ArtworkCatalog, 'generator' | 'model'>, image: Artwork): z.infer<typeof artworkProvenanceSchema> {
  return { generator: catalog.generator, model: catalog.model, ...(image.sourceSvg ? { sourceSvg: image.sourceSvg } : {}), ...(image.referenceImages ? { referenceImages: image.referenceImages } : {}), prompt: image.prompt, sha256: image.sha256 };
}
export function matchesRegisteredArtwork(original: Manifest['images'][string], image: Artwork, catalog: ArtworkCatalog): boolean {
  const proof = original.artwork;
  return original.src === image.src && original.width === image.width && original.height === image.height && !!proof &&
    proof.generator === catalog.generator && proof.model === catalog.model && proof.sourceSvg === image.sourceSvg && JSON.stringify(proof.referenceImages) === JSON.stringify(image.referenceImages) && proof.prompt === image.prompt && proof.sha256 === image.sha256;
}
