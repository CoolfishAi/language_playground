import Image from 'next/image';
import { z } from 'zod';
import { withPublicPath } from '@/lib/public-path';
import rawLibrary from '../../../content/illustrations/library.json';

export const illustrationIds = ['family-sister-reading', 'family-nini-blocks', 'family-father-pictures', 'family-grandmother-listening', 'family-grandfather-watering', 'ui-mascot', 'ui-welcome', 'ui-empty', 'ui-error', 'ui-celebration', 'ui-preparing'] as const;
export type IllustrationId = typeof illustrationIds[number];
const artworkSchema = z.strictObject({
 src: z.string().regex(/^\/assets\/(scenes|ui)\/[A-Za-z0-9._-]+\.jpg$/),
 width: z.number().int().positive(), height: z.number().int().positive(),
 title: z.string().min(1), alt: z.string().min(1), category: z.enum(['family', 'ui']),
 characters: z.array(z.string().min(1)), status: z.literal('draft'),
 prompt: z.string().min(1), referenceImages: z.array(z.string().min(1)).min(1),
 sha256: z.string().regex(/^[a-f0-9]{64}$/), masterSha256: z.string().regex(/^[a-f0-9]{64}$/), encoding: z.string().min(1),
});
export const illustrationLibrary = z.strictObject({
 version: z.literal(1), generator: z.literal('built-in-image_gen'), model: z.string().nullable(),
 images: z.record(z.enum(illustrationIds), artworkSchema),
}).parse(rawLibrary);

export function AppIllustration({ illustrationId, decorative = false, className, priority = false }: {
 illustrationId: IllustrationId; decorative?: boolean; className?: string; priority?: boolean;
}): React.JSX.Element {
 const artwork = illustrationLibrary.images[illustrationId];
 return <Image src={withPublicPath(artwork.src)} width={artwork.width} height={artwork.height} alt={decorative ? '' : artwork.alt} className={className} priority={priority} sizes="(max-width: 767px) 90vw, 440px" />;
}
