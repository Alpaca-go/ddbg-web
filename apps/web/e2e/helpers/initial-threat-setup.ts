import type { Page } from "@playwright/test";
export async function establishInitialThreatIfShown(page: Page) {
  // 等地牢界面挂载后再判断本次开局是否需要抽取威胁。
  await page.getByRole("button", { name: "掷开局补给骰", exact: true }).waitFor();
  const draw = page.getByRole("button", { name: "抽取迫近威胁", exact: true });
  if (await draw.count()) await draw.click();
}
