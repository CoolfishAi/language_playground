// 静态托管（GitHub Pages 项目站）部署在子路径时，manifest/目录内登记的绝对 /assets
// 路径需要加 basePath 前缀。next/image 在 unoptimized 模式下不会自动补前缀，
// 因此统一在数据入口处包装，构建脚本与测试环境（未设该变量）保持原路径不变。
export const publicBasePath = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

export function withPublicPath(src: string): string {
  return publicBasePath && src.startsWith('/') && !src.startsWith(`${publicBasePath}/`) ? `${publicBasePath}${src}` : src;
}
