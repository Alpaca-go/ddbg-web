import { expect, test, type Page } from "@playwright/test";

async function waitForArt(page: Page) {
  // 本地卡图可选。等待成功解码或降级后再截取当前页面。
  await page
    .locator("img")
    .evaluateAll((images) =>
      Promise.all(images.map((img) => (img as HTMLImageElement).decode().catch(() => {}))),
    );
}

test("建队图鉴、调位、技能校验与出征准备", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  const embark = page.getByRole("button", { name: "前往出征准备" });
  await expect(embark).toBeInViewport({ ratio: 1, timeout: 20000 });
  await waitForArt(page);
  await page.screenshot({ path: testInfo.outputPath("party.png") });
  await page.getByRole("button", { name: "查看或更换十字军" }).click();
  const book = page.getByRole("dialog");
  await expect(book.locator("button[aria-pressed]")).toHaveCount(18);
  await book.getByRole("button", { name: /修女/ }).click();
  await expect(book.getByRole("button", { name: "已在席位 4" })).toBeDisabled();
  await book.getByRole("button", { name: /小丑/ }).click();
  await waitForArt(page);
  await page.screenshot({ path: testInfo.outputPath("heroes.png") });
  await book.getByRole("button", { name: "选用小丑" }).click();
  await page.getByRole("button", { name: "进攻 · 小丑" }).click();
  await page.getByRole("button", { name: "支援 · 修女" }).click();
  await expect(page.getByRole("button", { name: "支援 · 小丑" })).toBeVisible();
  const skill = page
    .getByRole("group", { name: /JESTER 起始技能/ })
    .getByRole("button", { pressed: true })
    .first();
  const name = await skill.getAttribute("aria-label");
  await skill.click();
  await expect(embark).toBeDisabled();
  await page.getByRole("button", { name: name!, exact: true }).click();
  await page.getByTestId("embark-skill-activity-btn-0").click();
  await expect(page.getByTestId("embark-hero-next-0")).toBeDisabled();
  await embark.click();
  const enter = page.getByRole("button", { name: "进入地牢", exact: true });
  await expect(enter).toBeInViewport();
  await waitForArt(page);
  await page.screenshot({ path: testInfo.outputPath("expedition.png") });
  await enter.click();
  await expect(page.getByRole("button", { name: "抽取迫近威胁", exact: true })).toBeInViewport();
  await waitForArt(page);
  await page.screenshot({ path: testInfo.outputPath("threat.png") });
  await page.getByRole("button", { name: "抽取迫近威胁", exact: true }).click();
  const log = page.getByRole("button", { name: "日志", exact: true });
  await log.click();
  const drawer = page.getByRole("region", { name: "日志抽屉" });
  await expect(drawer.getByRole("listitem").first()).toBeVisible();
  await drawer.getByRole("searchbox").fill("不存在的事件");
  await expect(drawer.getByRole("listitem")).toHaveCount(0);
  await drawer.getByRole("searchbox").fill("");
  await page.keyboard.press("Escape");
  await expect(log).toHaveAttribute("aria-expanded", "false");
  await expect(log).toBeFocused();
});

test("首趟任务与更改后的种子保持一致", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("content-pack-weald").check();
  await page.getByTestId("embark-begin-btn").click();
  const draw = page.getByRole("button", { name: "抽取首趟任务" });
  const seed = page.getByLabel("战役随机种子", { exact: true });
  const enter = page.getByRole("button", { name: "进入地牢" });
  await draw.click();
  await seed.fill("-1");
  await expect(draw).toBeDisabled();
  await seed.fill("47");
  await expect(enter).toBeDisabled();
  await draw.click();
  await page.getByLabel("任务卡", { exact: true }).selectOption({ index: 1 });
  const selected = await page
    .getByLabel("任务卡", { exact: true })
    .locator("option:checked")
    .innerText();
  await enter.click();
  await expect(page.getByTestId("quest-card-readonly-name")).toHaveText(selected);
});

test("没有私有图片时仍能用键盘换英雄和开局", async ({ page }) => {
  await page.route(/\/(campaign-art|ddbg-assets-plus|hero-skill-icons|print-card-art)\//, (route) =>
    route.fulfill({ status: 404, body: "" }),
  );
  await page.goto("/");
  const picker = page.getByRole("button", { name: "查看或更换十字军" });
  await expect(picker).toContainText("CRUSADER");
  await picker.press("Enter");
  await page.getByRole("dialog").getByRole("button", { name: /小丑/ }).press("Enter");
  await page.getByRole("button", { name: "选用小丑" }).press("Enter");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "查看或更换小丑" })).toBeFocused();
  await page.getByTestId("embark-begin-btn").press("Enter");
  await page.getByRole("button", { name: "进入地牢", exact: true }).press("Enter");
  await expect(page.getByRole("button", { name: "抽取迫近威胁" })).toBeVisible();
});
