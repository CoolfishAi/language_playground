import Image from 'next/image';
import { z } from 'zod';
import { withPublicPath } from '@/lib/public-path';
import raw from '../../../design/figma-ui-assets.json';
const assetSchema = z.object({src:z.string().startsWith('/assets/ui/figma-draft/'),width:z.number().int().positive(),height:z.number().int().positive(),status:z.literal('draft'),sha256:z.string().length(64),format:z.string()});
const assets=z.record(z.string(),assetSchema).parse(raw.assets);
export type FigmaArtworkName = keyof typeof raw.assets;
/** Draft design assets: call only inside the explicitly labelled demo runtime. */
export function FigmaDraftArtwork({name,className}:{name:FigmaArtworkName;className?:string}):React.JSX.Element {
 const asset=assets[name];
 return <Image src={withPublicPath(asset.src)} width={asset.width} height={asset.height} alt="" className={className} />;
}
