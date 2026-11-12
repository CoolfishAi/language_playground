import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import Home from "@/app/page";

describe("基础首页", () => {
  it("显示项目名称和当前工程状态", () => {
    render(<Home />);
    expect(screen.getByRole("heading", { level: 1, name: "语言小乐园" })).toBeInTheDocument();
    expect(screen.getByText("项目正在建设中。" )).toBeInTheDocument();
  });
});
