import Image from 'next/image';
import { z } from 'zod';
import { withPublicPath } from '@/lib/public-path';
import rawCatalog from '../../../content/characters/catalog.json';

const image = z.strictObject({ src: z.string().regex(/^\/assets\/(characters|demo)\/[A-Za-z0-9._-]+\.png$/), alt: z.string().min(1), width: z.number().int().positive(), height: z.number().int().positive() });
export const familyCharacterIds = ['family-sister', 'family-father', 'family-grandmother', 'family-brother', 'family-grandfather'] as const;
export const kindergartenCharacterIds = ['kindergarten-friend-a', 'kindergarten-friend-b', 'kindergarten-teacher'] as const;
type SupportingCharacterId = typeof familyCharacterIds[number] | typeof kindergartenCharacterIds[number];
const supportingCharacter = z.strictObject({
 name: z.string().min(1), group: z.enum(['family', 'kindergarten']), detailsStatus: z.enum(['partial', 'pending']),
 facts: z.array(z.string().min(1)), visualNotes: z.array(z.string().min(1)), poses: z.strictObject({ portrait: image }),
});
const catalogSchema = z.strictObject({ version: z.literal(1), defaultChild: z.literal('child-girl'), characters: z.strictObject({
 'child-girl': z.strictObject({ name: z.string().min(1), gender: z.literal('girl'), age: z.literal(6), traits: z.array(z.string().min(1)), poses: z.strictObject({ portrait: image, 'wash-start': image, 'wash-wet': image, 'wash-soap': image, 'wash-finish': image, 'jump-rope': image, 'read-book': image, 'draw-picture': image, 'shoes-ready': image, 'shoes-on': image, 'go-out': image }) }),
 'parent-mother': z.strictObject({ name: z.string().min(1), gender: z.literal('woman'), ageGroup: z.literal('adult'), traits: z.array(z.string().min(1)), poses: z.strictObject({ portrait: image }) }),
 'animal-cat': z.strictObject({ name: z.string().min(1), species: z.literal('cat'), traits: z.array(z.string().min(1)), poses: z.strictObject({ portrait: image, sleeping: image }) }),
 'animal-dog': z.strictObject({ name: z.string().min(1), species: z.literal('dog'), traits: z.array(z.string().min(1)), poses: z.strictObject({ portrait: image }) }),
 'animal-rabbit': z.strictObject({ name: z.string().min(1), species: z.literal('rabbit'), traits: z.array(z.string().min(1)), poses: z.strictObject({ portrait: image }) }),
 'family-sister': supportingCharacter, 'family-father': supportingCharacter, 'family-grandmother': supportingCharacter,
 'family-brother': supportingCharacter, 'family-grandfather': supportingCharacter,
 'kindergarten-friend-a': supportingCharacter, 'kindergarten-friend-b': supportingCharacter, 'kindergarten-teacher': supportingCharacter,
}) });
export const characterCatalog = catalogSchema.parse(rawCatalog);
export type CharacterPose = keyof typeof characterCatalog.characters['child-girl']['poses'];
type CharacterIllustrationProps = (
 { characterId?: 'child-girl'; pose?: CharacterPose }
 | { characterId: 'parent-mother' | 'animal-dog' | 'animal-rabbit' | SupportingCharacterId; pose?: 'portrait' }
 | { characterId: 'animal-cat'; pose?: 'portrait' | 'sleeping' }
) & { decorative?: boolean; className?: string; priority?: boolean };
export function CharacterIllustration(props: CharacterIllustrationProps): React.JSX.Element {
 const { decorative = false, className, priority = false } = props;
 let artwork: z.infer<typeof image>;
 switch (props.characterId) {
  case 'animal-cat': artwork = characterCatalog.characters['animal-cat'].poses[props.pose ?? 'portrait']; break;
  case undefined:
  case 'child-girl': artwork = characterCatalog.characters['child-girl'].poses[props.pose ?? 'portrait']; break;
  default: artwork = characterCatalog.characters[props.characterId].poses.portrait;
 }
 return <Image src={withPublicPath(artwork.src)} alt={decorative ? '' : artwork.alt} width={artwork.width} height={artwork.height} className={className} priority={priority} sizes="(max-width: 767px) 90vw, 440px" />;
}
