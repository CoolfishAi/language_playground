import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import RootLayout, { metadata } from "@/app/layout";
import Home from "@/app/page";

describe("根布局与首页组合", () => {
  it("输出中文文档、主内容和页面标题", () => {
    const html = renderToStaticMarkup(<RootLayout><Home /></RootLayout>);
    expect(html).toContain('lang="zh-CN"');
    expect(html).toContain("<main");
    expect(html).toContain("语言小乐园");
    expect(metadata.title).toBe("语言小乐园");
  });
});
