import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "语言小乐园",
  description: "家庭语言互动练习",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>): React.JSX.Element {
  return <html lang="zh-CN"><body>{children}</body></html>;
}
