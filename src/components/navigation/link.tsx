import NextLink from 'next/link';
import type {ComponentProps} from 'react';

type AppLinkProps=Omit<ComponentProps<typeof NextLink>,'prefetch'>;
/** Keep route fetches tied to navigation, avoiding abandoned background RSC requests. */
export default function AppLink(props:AppLinkProps):React.JSX.Element{
 return <NextLink {...props} prefetch={false}/>;
}
