import Image from 'next/image';
import { z } from 'zod';
import rawCatalog from '../../../content/characters/catalog.json';

const image = z.strictObject({ src: z.string().regex(/^\/assets\/(characters|demo)\/[A-Za-z0-9._-]+\.png$/), alt: z.string().min(1), width: z.number().int().positive(), height: z.number().int().positive() });
const catalogSchema = z.strictObject({ version: z.literal(1), defaultChild: z.literal('child-girl'), characters: z.strictObject({
 'child-girl': z.strictObject({ name: z.string().min(1), gender: z.literal('girl'), age: z.literal(6), traits: z.array(z.string().min(1)), poses: z.strictObject({ portrait: image, 'wash-start': image, 'wash-wet': image, 'wash-soap': image, 'wash-finish': image }) }),
}) });
export const characterCatalog = catalogSchema.parse(rawCatalog);
export type CharacterPose = keyof typeof characterCatalog.characters['child-girl']['poses'];
export function CharacterIllustration({ pose = 'portrait', decorative = false, className, priority = false }: { pose?: CharacterPose; decorative?: boolean; className?: string; priority?: boolean }): React.JSX.Element {
 const artwork = characterCatalog.characters[characterCatalog.defaultChild].poses[pose];
 return <Image src={artwork.src} alt={decorative ? '' : artwork.alt} width={artwork.width} height={artwork.height} className={className} priority={priority} sizes="(max-width: 600px) 90vw, 440px" />;
}
