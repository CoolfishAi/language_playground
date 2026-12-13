import type { NextConfig } from "next";

// GitHub Pages 静态导出：构建时通过 NEXT_PUBLIC_BASE_PATH 注入项目子路径
// （如 /language_playground）；本地 dev / Node 部署留空。
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const nextConfig: NextConfig = {
  output: "export",
  ...(basePath ? { basePath, assetPrefix: `${basePath}/` } : {}),
  trailingSlash: true,
  images: {
    // 静态托管没有 /_next/image 优化端点，图片走原图直出。
    unoptimized: true,
  },
};

export default nextConfig;
