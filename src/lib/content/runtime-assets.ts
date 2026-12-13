import type { Manifest } from './schema.ts';
import { withPublicPath } from '../public-path.ts';

// 运行时资源路径适配：把 bundle manifest 里登记的绝对 /assets 路径补上部署子路径。
// 仅在应用运行时（runtime.parseBundle）调用；构建脚本和内容校验保持原始路径。
export function mapBundleAssetPaths<T extends { manifest: Manifest }>(bundle: T): T {
  const images = Object.fromEntries(Object.entries(bundle.manifest.images).map(([key, value]) => [key, { ...value, src: withPublicPath(value.src) }]));
  const audio = Object.fromEntries(Object.entries(bundle.manifest.audio).map(([key, value]) => [key, { ...value, src: withPublicPath(value.src) }]));
  return { ...bundle, manifest: { ...bundle.manifest, images, audio } };
}
