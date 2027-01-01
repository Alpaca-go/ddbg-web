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
  await expect(page.getByRole("button", { name: "治疗 1 项", exact: true })).toBeVisible();
  await expect(page.getByTestId("embark-party-grid").locator(".embark-skill-icon")).toHaveCount(12);
  const captions = page.getByTestId("embark-party-grid").locator(".muster-skill-caption");
  await expect(captions).toHaveCount(12);
  await expect(captions.nth(1)).toHaveText("Zealous Accusation");
  const position = page.getByRole("button", { name: "支援 · 修女" });
  const before = await position.boundingBox();
  await page.getByRole("button", { name: "Divine Grace", exact: true }).click();
  const seats = page.getByTestId("embark-party-grid");
  await expect(seats.locator('[data-single="true"]')).toHaveCount(1);
  await expect(seats.locator(".embark-skill-icon")).toHaveCount(12);
  const editor = page.getByRole("complementary", { name: "修女技能与站位" });
  await expect(editor.locator(".embark-skill-icon")).toHaveCount(7);
  expect(await position.boundingBox()).toEqual(before);
  await expect(editor.getByRole("button", { name: "Mace Bash" })).toContainText("需换位");
  await expect(page.getByRole("group", { name: "修女换位" })).toBeVisible();
  await expect(editor.getByRole("button", { name: "返回设置" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "调整修女技能" })).toBeFocused();
  await expect(seats.locator(".embark-skill-icon")).toHaveCount(12);
  await page.getByRole("button", { name: "调整技能与站位" }).click();
  await expect(seats.locator(".embark-skill-icon")).toHaveCount(28);
  await page.getByRole("button", { name: "Mace Bash", exact: true }).click();
  await page
    .getByRole("dialog", { name: "替换技能" })
    .getByRole("button", { name: /换出 Divine Grace/ })
    .click();
  await expect(page.getByText("姿态符合 9/12")).toBeVisible();
  const healing = page.getByRole("button", { name: "治疗 0 项", exact: true });
  await expect(healing).toBeVisible();
  const guide = page.getByRole("button", { name: "新手指引", exact: true });
  await guide.click();
  await expect(page.getByTestId("phase-guide")).toContainText("当前阶段 · 开局建队");
  await page.keyboard.press("Escape");
  await expect(guide).toBeFocused();
  await page.screenshot({ path: testInfo.outputPath("party.png") });
  const lock = page.getByTestId("embark-skill-activity-btn-0");
  await lock.click();
  await page.getByRole("button", { name: "进攻 · 十字军" }).click();
  await page.getByRole("button", { name: "支援 · 修女" }).click();
  await expect(page.getByRole("alert")).toContainText("十字军建议换到");
  await expect(page.getByTestId("embark-party-grid")).toContainText("姿态符合 0/3");
  await expect(embark).toBeEnabled();
  await page.screenshot({ path: testInfo.outputPath("swap.png") });
  await page.getByRole("button", { name: "队伍战术" }).click();
  const tactics = page.getByRole("dialog", { name: "队伍战术" });
  await expect(tactics.locator("[data-current=true][data-empty=true]").first()).toHaveText("0/3");
  await page.screenshot({ path: testInfo.outputPath("tactics.png") });
  await tactics.getByRole("button", { name: "采用建议阵型" }).click();
  await expect(page.getByTestId("embark-hero-next-0")).toBeDisabled();
  await expect(page.getByText("姿态符合 10/12")).toBeVisible();
  await healing.click();
  await expect(tactics.getByRole("button", { name: /十字军.*Battle Heal/ })).toBeDisabled();
  await expect(tactics.getByRole("combobox")).toContainText("Mace Bash");
  await expect(tactics).toContainText("全队起手治疗 0 → 1 项");
  await page.keyboard.press("Escape");
  await expect(healing).toBeFocused();
  await expect(page.getByRole("button", { name: "Mace Bash", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await healing.click();
  await tactics.getByRole("button", { name: /修女.*Divine Grace/ }).click();
  await tactics.getByRole("button", { name: "确认换入 Divine Grace" }).click();
  await expect(page.getByRole("button", { name: "Divine Grace", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.getByRole("button", { name: "治疗 1 项", exact: true })).toBeVisible();
  await expect(page.getByTestId("embark-hero-next-0")).toBeDisabled();
  await page.getByRole("button", { name: "防御 · 十字军" }).click();
  await page.getByRole("button", { name: "进攻 · 恶女" }).click();
  await lock.click();
  await page.getByRole("button", { name: "查看或更换十字军" }).click();
  const book = page.getByRole("dialog");
  await expect(book.locator("button[aria-pressed]")).toHaveCount(18);
  await book.getByRole("button", { name: /修女/ }).click();
  await book.getByRole("button", { name: /与席位 4 互换英雄/ }).click();
  await expect(page.getByRole("button", { name: "进攻 · 修女" })).toBeVisible();
  await expect(
    page
      .getByRole("group", { name: /VESTAL 起始技能/ })
      .getByRole("button", { name: "Divine Grace", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "查看或更换修女" }).click();
  await book.getByRole("button", { name: /十字军/ }).click();
  await book.getByRole("button", { name: /与席位 4 互换英雄/ }).click();
  await page.getByRole("button", { name: "查看或更换十字军" }).click();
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
  // 开发服务器在首次进入出征准备时才编译战役模块。
  await expect(enter).toBeDisabled({ timeout: 20_000 });
  await expect(page.getByLabel("任务卡", { exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "抽取首趟任务", exact: true }).click();
  await expect(page.locator("button[data-quest]")).toHaveCount(2);
  await expect(enter).toBeInViewport();
  await waitForArt(page);
  await page.screenshot({ path: testInfo.outputPath("expedition.png") });
  await expect(enter).toBeDisabled();
  await page
    .locator(".quest-pair article .quest-start-card")
    .last()
    .click({ position: { x: 14, y: 14 } });
  await expect(page.locator("button[data-quest]").last()).toHaveAttribute("aria-pressed", "true");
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
  await drawer.getByRole("button", { name: "重置筛选" }).click();
  await expect(drawer.getByRole("searchbox")).toBeFocused();
  await expect(drawer.getByRole("searchbox")).toHaveValue("");
  await expect(drawer.getByRole("listitem").first()).toBeVisible();
  const latest = await drawer.getByRole("listitem").first().innerText();
  await drawer.getByRole("button", { name: "最新在前" }).click();
  await expect(drawer.getByRole("button", { name: "最早在前" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await drawer.getByRole("button", { name: "最早在前" }).click();
  expect(await drawer.getByRole("listitem").first().innerText()).toEqual(latest);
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
  await page.getByText("高级选项 · 战役种子").click();
  await seed.fill("-1");
  await expect(draw).toBeDisabled();
  await seed.fill("47");
  await expect(enter).toBeDisabled();
  await draw.click();
  const cards = page.locator("button[data-quest]");
  await expect(cards).toHaveCount(2);
  await cards.nth(1).click();
  const selected = await cards.nth(1).innerText();
  await page.getByRole("button", { name: "返回建队" }).click();
  await page.getByTestId("embark-begin-btn").click();
  await expect(cards.nth(1)).toHaveAttribute("aria-pressed", "true");
  await expect(cards.nth(1)).toHaveText(selected, { useInnerText: true });
  await expect(seed).toHaveValue("47");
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
  await page.getByRole("button", { name: "抽取首趟任务" }).press("Enter");
  await page.locator("button[data-quest]").first().click();
  await page.locator("button[data-quest]").first().press("Enter");
  await page.getByRole("button", { name: "进入地牢", exact: true }).press("Enter");
  await expect(page.getByRole("button", { name: "抽取迫近威胁" })).toBeVisible();
});
