const { test, expect } = require("@playwright/test");

const paths = {
  home: "/", skills: "/skills/", projects: "/projects/", blog: "/blog/",
  career: "/career/", qualifications: "/qualifications/", philosophy: "/philosophy/",
  repositories: "/repositories/", contact: "/contact/"
};
const selectors = {
  form: "[data-filter-controls]", records: "[data-filter-record]",
  count: "[data-filter-count]", empty: "[data-filter-empty]",
  matches: "[data-filter-matches]", paged: "[data-filter-paged]",
  template: "template[data-filter-template]"
};
const visibleRecords = page => page.locator(selectors.records + ":visible");
const parameter = (page, key) => new URL(page.url()).searchParams.get(key);
const countText = (visible, total) => `${visible}件 / ${total}件`;
const getRecords = locator => locator.evaluateAll(elements => elements.map(element => ({
  facets: JSON.parse(element.dataset.filterValues),
  keywords: element.dataset.filterKeywords
})));
const currentExamples = [{ id: "java", count: 8 }, { id: "python", count: 1 }];
const viewports = [{ width: 320, height: 800 }, { width: 768, height: 1024 }, { width: 1280, height: 900 }];
const themes = ["light", "dark"];
const crawlTimeout = 120_000;

async function ready(page, path) {
  const response = await page.goto(path);
  expect(response.ok()).toBeTruthy();
  await expect(page.locator(selectors.form)).toBeVisible();
}

test("技術スキルのリンクを保持し、キーボードでソート・検索できる", async ({ page }) => {
  await ready(page, paths.skills);
  const links = page.locator(".portfolio-skills-table tbody a");
  const original = await links.count();
  expect(original).toBeGreaterThan(0);
  await expect(page.getByPlaceholder("技術スキルを検索")).toBeVisible();
  const sort = page.locator('[data-sort-key="technology"]');
  await sort.focus();
  await sort.press("Enter");
  await expect(sort.locator("..")).toHaveAttribute("aria-sort", "ascending");
  await sort.press("Space");
  await expect(sort.locator("..")).toHaveAttribute("aria-sort", "descending");
  await expect(links).toHaveCount(original);
  for (const example of currentExamples) {
    await page.locator('input[name="q"]').fill(example.id);
    const rowLink = page.locator(`a[href$="?technology=${example.id}"]`);
    await expect(rowLink).toBeVisible();
    await expect(rowLink).toContainText(`（${example.count}件）`);
    await rowLink.click();
    await expect(page.locator('select[name="technology"]')).toHaveValue(example.id);
    await expect(visibleRecords(page)).toHaveCount(example.count);
    await ready(page, paths.skills);
  }
});

test("全技術リンクの参照件数と実績の絞り込みが一致する", async ({ page }) => {
  test.setTimeout(crawlTimeout);
  await ready(page, paths.skills);
  const links = await page.locator(".portfolio-skills-table tbody a").evaluateAll(nodes => nodes.map(node => ({
    href: node.getAttribute("href"),
    count: Number(node.textContent.match(/（(\d+)件）/u)[1])
  })));
  for (const link of links) {
    await ready(page, link.href);
    await expect(visibleRecords(page)).toHaveCount(link.count);
    const technology = new URL(page.url()).searchParams.get("technology");
    await expect(page.locator('select[name="technology"]')).toHaveValue(technology);
  }
});

test("開発実績の複合検索、件数、URL復元、該当なし、解除", async ({ page }) => {
  await ready(page, paths.projects);
  const records = await getRecords(page.locator(selectors.records));
  const candidate = records.find(record => record.facets.technology.includes("java"));
  const category = candidate.facets.category[0];
  const matching = records.filter(record => record.facets.category.includes(category) && record.facets.technology.includes("java"));
  await page.locator('select[name="category"]').selectOption(category);
  await page.locator('select[name="technology"]').selectOption("java");
  await expect(visibleRecords(page)).toHaveCount(matching.length);
  await expect(page.locator(selectors.count)).toHaveText(countText(matching.length, records.length));
  expect(parameter(page, "category")).toBe(category);
  expect(parameter(page, "technology")).toBe("java");
  await page.reload();
  await expect(page.locator('select[name="category"]')).toHaveValue(category);
  await expect(page.locator('select[name="technology"]')).toHaveValue("java");
  await page.locator('input[name="q"]').fill("存在しない検証用文字列");
  await expect(page.locator(selectors.empty)).toBeVisible();
  await expect(visibleRecords(page)).toHaveCount(0);
  await page.getByRole("button", { name: "条件を解除" }).click();
  await expect(visibleRecords(page)).toHaveCount(records.length);
  expect(parameter(page, "category")).toBeNull();
  expect(parameter(page, "technology")).toBeNull();
  expect(parameter(page, "q")).toBeNull();
  await ready(page, paths.projects + "?technology=unknown");
  await expect(visibleRecords(page)).toHaveCount(records.length);
  expect(parameter(page, "technology")).toBeNull();
});

test("ブログは全公開記事を検索し、解除すると通常のページネーションに戻る", async ({ page }) => {
  await ready(page, paths.blog);
  const records = await page.locator(selectors.template).evaluate(template => Array.from(template.content.querySelectorAll("[data-filter-record]")).map(element => JSON.parse(element.dataset.filterValues)));
  const category = records[0].category[0];
  const tag = records[0].tag[0];
  const expected = records.filter(record => record.category.includes(category) && record.tag.includes(tag)).length;
  await page.locator('select[name="category"]').selectOption(category);
  await page.locator('select[name="tag"]').selectOption(tag);
  await expect(page.locator(selectors.paged)).toBeHidden();
  await expect(page.locator(selectors.matches)).toBeVisible();
  await expect(visibleRecords(page)).toHaveCount(expected);
  await expect(page.locator(selectors.count)).toHaveText(countText(expected, records.length));
  await page.reload();
  await expect(visibleRecords(page)).toHaveCount(expected);
  await page.getByRole("button", { name: "条件を解除" }).click();
  await expect(page.locator(selectors.paged)).toBeVisible();
  await expect(page.locator(selectors.matches)).toBeHidden();
  expect(parameter(page, "tag")).toBeNull();
});

test("ページ分割された一覧の外にある記事も検索する", async ({ page }) => {
  const fixturePath = "/portfolio-filter-fixture/";
  const pageSize = 5;
  const total = pageSize + 1;
  const rows = Array.from({ length: total }, (_, index) => `<li data-filter-record data-filter-values='{"tag":["${index === pageSize ? "target" : "other"}"]}'>記事${index + 1}</li>`);
  await page.route("**" + fixturePath, route => route.fulfill({
    contentType: "text/html",
    body: `<!doctype html><html lang="ja"><body><div data-filter-root data-filter-total="${total}"><form data-filter-controls hidden><input name="q" type="search"><select name="tag"><option value="">すべて</option><option value="target">対象</option></select><p data-filter-count></p><button type="reset">条件を解除</button></form><p data-filter-empty hidden>該当なし</p><div data-filter-paged><ul>${rows.slice(0, pageSize).join("")}</ul><nav>ページ移動</nav></div><div data-filter-matches hidden></div><template data-filter-template><ul>${rows.join("")}</ul></template></div><script type="module" src="/assets/js/portfolio-filter.js"></script></body></html>`
  }));
  await ready(page, fixturePath);
  await expect(visibleRecords(page)).toHaveCount(pageSize);
  await page.locator('select[name="tag"]').selectOption("target");
  await expect(visibleRecords(page)).toHaveCount(1);
  await expect(visibleRecords(page)).toHaveText("記事" + total);
  await expect(page.locator(selectors.count)).toHaveText(countText(1, total));
  await page.getByRole("button", { name: "条件を解除" }).click();
  await expect(visibleRecords(page)).toHaveCount(pageSize);
});

test("職務経歴と開発実績の全相互参照およびブログの分類リンク", async ({ page }) => {
  test.setTimeout(crawlTimeout);
  await ready(page, paths.projects);
  const links = await page.locator(".portfolio-project .card").evaluateAll(cards => cards.map(card => card.closest("a").getAttribute("href")));
  expect(links.length).toBeGreaterThan(0);
  for (const href of links) {
    const response = await page.goto(href);
    expect(response.ok()).toBeTruthy();
    const careerLink = page.getByRole("link", { name: "関連する職務経歴を見る" });
    await expect(careerLink).toBeVisible();
    await careerLink.click();
    const anchor = new URL(page.url()).hash;
    await expect(page.locator(anchor)).toBeVisible();
    await expect(page.locator(anchor).locator("xpath=ancestor::li[1]").locator(`a[href="${href}"]`)).toHaveCount(1);
  }
  await ready(page, paths.blog);
  const archiveLinks = await page.locator(selectors.template).evaluate(template => Array.from(new Set(Array.from(template.content.querySelectorAll(".post-tags a, .post-meta a"), a => a.getAttribute("href")))));
  for (const href of archiveLinks) {
    const response = await page.goto(href);
    expect(response.ok()).toBeTruthy();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("link", { name: "ブログ一覧へ" })).toBeVisible();
  }
});

for (const theme of themes) {
  for (const viewport of viewports) {
    test(`主要ページの表示と操作領域：${theme} ${viewport.width}px`, async ({ page }) => {
      test.setTimeout(crawlTimeout);
      await page.setViewportSize(viewport);
      await page.addInitScript(value => localStorage.setItem("theme", value), theme);
      const errors = [];
      page.on("pageerror", error => errors.push(error.message));
      for (const path of Object.values(paths)) {
        const response = await page.goto(path);
        expect(response.ok()).toBeTruthy();
        await expect(page.locator("html")).toHaveAttribute("lang", "ja");
        await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
        expect(overflow, path).toBeFalsy();
        if ([paths.skills, paths.projects, paths.blog].includes(path)) {
          const form = page.locator(selectors.form);
          await expect(form).toBeVisible();
          await expect(form.getByRole("searchbox")).toBeVisible();
          await expect(form.getByRole("button", { name: "条件を解除" })).toBeVisible();
        }
        await expect(page.locator("body")).not.toContainText("Search table...");
      }
      expect(errors).toEqual([]);
    });
  }
}

test("サイト内検索の日本語表示と既存データの保持", async ({ page }) => {
  const response = await page.goto(paths.home);
  expect(response.ok()).toBeTruthy();
  const search = page.locator("ninja-keys");
  await expect.poll(() => search.evaluate(element => element.placeholder)).toBe("サイト内を検索");
  const data = await search.evaluate(element => element.data.map(item => ({ id: item.id, section: item.section, handler: typeof item.handler })));
  expect(data.some(item => item.section === "ブログ記事" && item.handler === "function")).toBeTruthy();
  expect(data.some(item => item.section === "開発実績" && item.handler === "function")).toBeTruthy();
  expect(data.some(item => item.id === "light-theme" && item.section === "配色テーマ" && item.handler === "function")).toBeTruthy();
  await expect(search.locator('[slot="footer"]')).toContainText("選択");
});
