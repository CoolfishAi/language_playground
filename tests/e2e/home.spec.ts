import { expect, test } from "@playwright/test";

test("生产首页展示项目名称及建设状态", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
  const response = await page.goto("/");
  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle("语言小乐园");
  await expect(page.getByRole("heading", { level: 1, name: "语言小乐园" })).toBeVisible();
  await expect(page.getByText("项目正在建设中。")).toBeVisible();
  expect(errors).toEqual([]);
});
