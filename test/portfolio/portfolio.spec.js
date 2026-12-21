const { test, expect } = require("@playwright/test");

const paths = {
  home: "/", skills: "/skills/", projects: "/projects/", blog: "/blog/",
  career: "/career/", qualifications: "/qualifications/", philosophy: "/philosophy/",
  profile: "/profile/"
};
const selectors = {
  form: "[data-filter-controls]", records: "[data-filter-record]",
  count: "[data-filter-count]", empty: "[data-filter-empty]",
  matches: "[data-filter-matches]", paged: "[data-filter-paged]",
  source: "[data-filter-source]", error: "[data-filter-error]"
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
const crawlTimeout = 240_000;

async function getBlogSearchHtml(page) {
  const source = await page.locator(selectors.source).getAttribute("data-filter-source");
  const response = await page.request.get(new URL(source, page.url()).href);
  expect(response.ok()).toBeTruthy();
  return response.text();
}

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
  await expect(page.getByRole("button", { name: "条件を解除" })).toBeDisabled();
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
  await expect(page.getByRole("button", { name: "条件を解除" })).toBeDisabled();
  await ready(page, paths.projects + "?technology=unknown");
  await expect(visibleRecords(page)).toHaveCount(records.length);
  expect(parameter(page, "technology")).toBeNull();
});

test("ブログは全公開記事を検索し、解除すると通常のページネーションに戻る", async ({ page }) => {
  await ready(page, paths.blog);
  const html = await getBlogSearchHtml(page);
  const records = await page.evaluate(html => Array.from(new DOMParser().parseFromString(html, "text/html").querySelectorAll("[data-filter-record]")).map(element => JSON.parse(element.dataset.filterValues)), html);
  const category = records[0].category[0];
  const tag = records[0].tag[0];
  const expected = records.filter(record => record.category.includes(category) && record.tag.includes(tag)).length;
  await page.locator('select[name="category"]').selectOption(category);
  await page.locator('select[name="tag"]').selectOption(tag);
  await expect(page.locator(selectors.paged)).toBeHidden();
  await expect(page.locator(selectors.matches)).toBeVisible();
  await expect(visibleRecords(page)).toHaveCount(expected);
  await expect(page.locator(selectors.count)).toHaveText(countText(expected, records.length));
  for (const record of await visibleRecords(page).all()) {
    await assertRecordTaxonomy(record);
  }
  await page.reload();
  await expect(visibleRecords(page)).toHaveCount(expected);
  for (const record of await visibleRecords(page).all()) {
    await assertRecordTaxonomy(record);
  }
  await page.getByRole("button", { name: "条件を解除" }).click();
  await expect(page.locator(selectors.paged)).toBeVisible();
  await expect(page.locator(selectors.matches)).toBeHidden();
  expect(parameter(page, "tag")).toBeNull();
});

const fixturePath = "/portfolio-filter-fixture/";
const fixtureSource = "/portfolio-filter-fixture-results.html";
const fixturePageSize = 5;
const fixtureTotal = fixturePageSize + 1;
const fixtureRows = Array.from({ length: fixtureTotal }, (_, index) =>
  `<li data-filter-record data-filter-values='{"tag":["${index === fixturePageSize ? "target" : "other"}"]}'>記事${index + 1}</li>`
);
const fixtureResults = `<ul class="post-list">${fixtureRows.join("")}</ul>`;

async function openFilterFixture(page) {
  await page.route("**" + fixturePath, route => route.fulfill({
    contentType: "text/html",
    body: `<!doctype html><html lang="ja"><body><div data-filter-root data-filter-state="initializing" data-filter-total="${fixtureTotal}"><form data-filter-controls hidden><input name="q" type="search"><select name="tag"><option value="">すべて</option><option value="target">対象</option><option value="other">その他</option></select><p data-filter-count></p><button type="reset">条件を解除</button></form><p data-filter-empty hidden>該当なし</p><div data-filter-paged><ul>${fixtureRows.slice(0, fixturePageSize).join("")}</ul><nav>ページ移動</nav></div><p data-filter-error hidden>読み込み失敗</p><div data-filter-matches data-filter-source="${fixtureSource}" hidden></div></div><script type="module" src="/assets/js/portfolio-filter.js"></script></body></html>`
  }));
  await ready(page, fixturePath);
}

test("ページ分割された一覧の外にある記事も検索する", async ({ page }) => {
  let requests = 0;
  await page.route("**" + fixtureSource, route => {
    requests += 1;
    return route.fulfill({ contentType: "text/html", body: fixtureResults });
  });
  await openFilterFixture(page);
  await expect(visibleRecords(page)).toHaveCount(fixturePageSize);
  expect(requests).toBe(0);
  await page.locator('select[name="tag"]').selectOption("target");
  await expect(visibleRecords(page)).toHaveCount(1);
  await expect(visibleRecords(page)).toHaveText("記事" + fixtureTotal);
  await expect(page.locator(selectors.count)).toHaveText(countText(1, fixtureTotal));
  await page.getByRole("button", { name: "条件を解除" }).click();
  await expect(visibleRecords(page)).toHaveCount(fixturePageSize);
  await page.locator('select[name="tag"]').selectOption("other");
  await expect(visibleRecords(page)).toHaveCount(fixturePageSize);
  expect(requests).toBe(1);
});

test("読み込み中に検索条件を解除しても古い結果を表示しない", async ({ page }) => {
  let release;
  const pending = new Promise(resolve => { release = resolve; });
  await page.route("**" + fixtureSource, async route => {
    await pending;
    return route.fulfill({ contentType: "text/html", body: fixtureResults });
  });
  await openFilterFixture(page);
  const request = page.waitForRequest("**" + fixtureSource);
  await page.locator('select[name="tag"]').selectOption("target");
  await request;
  await expect(page.locator(selectors.count)).toHaveText("記事を読み込んでいます…");
  await page.getByRole("button", { name: "条件を解除" }).click();
  const response = page.waitForResponse("**" + fixtureSource);
  release();
  await response;
  await expect(page.locator(selectors.paged)).toBeVisible();
  await expect(page.locator(selectors.matches)).toBeHidden();
  await expect(page.locator(selectors.count)).toHaveText(countText(fixtureTotal, fixtureTotal));
});

test("検索資産の取得失敗を該当なしと区別し、再検索できる", async ({ page }) => {
  let requests = 0;
  await page.route("**" + fixtureSource, route => {
    requests += 1;
    return requests === 1
      ? route.fulfill({ status: 503, body: "" })
      : route.fulfill({ contentType: "text/html", body: fixtureResults });
  });
  await openFilterFixture(page);
  await page.locator('select[name="tag"]').selectOption("target");
  await expect(page.locator(selectors.error)).toBeVisible();
  await expect(page.locator(selectors.empty)).toBeHidden();
  await page.locator('input[name="q"]').press("Enter");
  await expect(page.locator(selectors.error)).toBeHidden();
  await expect(visibleRecords(page)).toHaveCount(1);
  expect(requests).toBe(2);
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
  const html = await getBlogSearchHtml(page);
  const archiveLinks = await page.evaluate(html => Array.from(new Set(Array.from(new DOMParser().parseFromString(html, "text/html").querySelectorAll(".post-tags a, .post-meta a"), a => a.getAttribute("href")))), html);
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

async function themeColor(page, variable) {
  return page.evaluate(variable => {
    const probe = document.createElement("span");
    probe.style.color = `var(${variable})`;
    document.body.append(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  }, variable);
}

async function assertTaxonomy(taxonomy) {
  await expect(taxonomy).toBeVisible();
  await expect(taxonomy.locator(".taxonomy-separator, .taxonomy-category-start")).toHaveCount(0);
  const valid = await taxonomy.evaluate(element => {
    const children = Array.from(element.children);
    const onlyItems = children.every(child => child.matches("a, span") &&
      child.querySelectorAll("i.fa-hashtag, i.fa-tag").length === 1);
    const noTextBetween = Array.from(element.childNodes).every(node =>
      node.nodeType !== Node.TEXT_NODE || node.textContent.trim() === "");
    const types = children.map(child => child.querySelector("i.fa-tag") ? "category" : "tag");
    const firstTag = types.indexOf("tag");
    const lastCategory = types.lastIndexOf("category");
    const categoriesFirst = firstTag === -1 || lastCategory < firstTag;
    return children.length > 0 && onlyItems && noTextBetween && categoriesFirst;
  });
  expect(valid).toBeTruthy();
}

async function assertRecordTaxonomy(record) {
  const facets = JSON.parse(await record.getAttribute("data-filter-values"));
  const taxonomy = record.locator(".portfolio-post-taxonomy");
  const expected = [...facets.category.map(name => ({ type: "category", name })),
    ...facets.tag.map(name => ({ type: "tag", name }))];
  if (!expected.length) {
    await expect(taxonomy).toHaveCount(0);
    return;
  }
  await assertTaxonomy(taxonomy);
  const actual = await taxonomy.evaluate(element => Array.from(element.children, child => ({
    type: child.querySelector("i.fa-tag") ? "category" : "tag",
    name: child.textContent.trim()
  })));
  expect(actual).toEqual(expected);
}

const desktopViewport = { width: 1280, height: 900 };
const navigationViewports = [
  { width: 320, height: 800 },
  { width: 768, height: 1024 },
  { width: 989, height: 800 },
  desktopViewport
];
for (const theme of themes) {
  test(`ブログの標準配色・余白・公開日：${theme}`, async ({ page }, testInfo) => {
    await page.setViewportSize(desktopViewport);
    await page.addInitScript(value => localStorage.setItem("theme", value), theme);
    await ready(page, paths.blog);
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    const bodyColor = await themeColor(page, "--global-text-color");
    const metadataColor = await themeColor(page, "--global-text-color-light");
    const accent = await themeColor(page, "--global-theme-color");
    const item = page.locator("[data-filter-paged] .post-list > li").first();
    const title = item.locator(".post-title");
    const date = item.locator(".post-meta a");
    const tags = item.locator(".post-tags a");
    await page.mouse.move(0, 0);
    await expect(title).toHaveCSS("color", bodyColor);
    await expect(title).toHaveCSS("text-decoration-line", "none");
    await expect(date).toHaveCSS("color", metadataColor);
    await expect(date).toHaveCSS("text-decoration-line", "none");
    for (const link of await tags.all()) {
      await expect(link).toHaveCSS("color", metadataColor);
      await expect(link).toHaveCSS("text-decoration-line", "none");
    }
    for (const link of [title, date, tags.first()]) {
      await link.hover();
      await expect(link).toHaveCSS("color", accent);
      await page.mouse.move(0, 0);
    }
    const taxonomy = item.locator(".portfolio-post-taxonomy");
    await expect(taxonomy).toHaveCSS("display", "flex");
    const spacing = await taxonomy.evaluate(element => {
      const gap = parseFloat(getComputedStyle(element).columnGap);
      const children = Array.from(element.children);
      const distances = children.slice(1).map((child, index) => {
        const before = children[index].getBoundingClientRect();
        const after = child.getBoundingClientRect();
        return Math.abs(before.top - after.top) <= 2 ? after.left - before.right : gap;
      });
      return { gap, distances };
    });
    for (const distance of spacing.distances) expect(Math.abs(distance - spacing.gap)).toBeLessThanOrEqual(2);
    for (const record of await page.locator("[data-filter-paged] .post-list > li").all()) {
      await assertRecordTaxonomy(record);
    }
    const dated = page.locator("[data-filter-paged] .post-list > li").filter({ hasText: "al-folioとVercelでポートフォリオを無料公開する方法" });
    await expect(dated.locator("time")).toHaveText("2026年12月08日");
    await expect(dated.locator("time")).toHaveAttribute("datetime", /^2026-12-08T00:00:00\+09:00$/);
    await testInfo.attach("ブログ一覧", { body: await page.screenshot({ fullPage: true }), contentType: "image/png" });
    await dated.locator(".post-title").click();
    await expect(page.locator(".post-header time")).toHaveText("2026年12月08日");
    await expect(page.locator(".post-header .post-tags a").first()).toHaveCSS("color", metadataColor);
    await expect(page.locator(".post-header .post-tags a").first()).toHaveCSS("text-decoration-line", "none");
    await assertTaxonomy(page.locator(".post-header .portfolio-post-taxonomy"));
  });

  for (const viewport of navigationViewports) {
    test(`プロフィールの表示と開閉：${theme} ${viewport.width}px`, async ({ page }, testInfo) => {
      await page.setViewportSize(viewport);
      await page.addInitScript(value => localStorage.setItem("theme", value), theme);
      await ready(page, paths.blog);
      const menuToggle = page.locator("[data-nav-toggle]");
      if (await menuToggle.isVisible()) {
        await menuToggle.click();
        await expect(menuToggle).toHaveAttribute("aria-expanded", "true");
      }
      const profile = page.getByRole("button", { name: "プロフィール", exact: true });
      const normal = page.locator('#navbar a.nav-link[href="/career/"]');
      await expect(profile).toBeVisible();
      await page.mouse.move(0, 0);
      for (const property of ["background-color", "color", "font-size", "font-weight", "line-height", "padding-top", "padding-bottom", "padding-left", "padding-right"]) {
        const expected = await normal.evaluate((element, name) => getComputedStyle(element).getPropertyValue(name), property);
        await expect(profile).toHaveCSS(property, expected);
      }
      await expect(profile).toHaveCSS("border-top-width", "0px");
      const accent = await themeColor(page, "--global-theme-color");
      await profile.hover();
      await expect(profile).toHaveCSS("color", accent);
      await profile.focus();
      await profile.press("Enter");
      await expect(profile).toHaveAttribute("aria-expanded", "true");
      const child = page.getByRole("link", { name: "資格", exact: true });
      await expect(child).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)).toBeFalsy();
      await testInfo.attach("ナビゲーション", { body: await page.screenshot(), contentType: "image/png" });
      await profile.press("Escape");
      await expect(profile).toHaveAttribute("aria-expanded", "false");
      await expect(child).toBeHidden();
      if (await menuToggle.isVisible()) await menuToggle.click();
      await profile.click();
      await child.click();
      await expect(page).toHaveURL(/\/qualifications\/$/);
      await expect(page.locator("[data-nav-dropdown-toggle]")).toHaveCSS("color", accent);
    });
  }
}

test("検索選択肢を表示名称で並べ、条件解除の状態を同期する", async ({ page }) => {
  for (const path of [paths.projects, paths.blog, paths.skills]) {
    await ready(page, path);
    for (const select of await page.locator("form[data-filter-controls] select").all()) {
      const values = await select.locator("option").allTextContents();
      expect(values[0]).toBe("すべて");
      const labels = values.slice(1);
      expect(labels).toEqual(labels.slice().sort(new Intl.Collator("ja", { numeric: true, sensitivity: "base" }).compare));
    }
    const reset = page.getByRole("button", { name: "条件を解除" });
    await expect(reset).toBeDisabled();
    await page.locator('input[name="q"]').fill("検証用");
    await expect(reset).toBeEnabled();
    await reset.click();
    await expect(reset).toBeDisabled();
  }
});

test("コードコピーの成功と失敗を表示状態へ反映する", async ({ page }) => {
  await page.addInitScript(() => {
    let fail = false;
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: async value => {
        if (fail) throw new Error("copy failed");
        window.copiedCode = value;
      } }
    });
    window.failCopy = () => { fail = true; };
  });
  await ready(page, paths.blog);
  await page.locator("[data-filter-paged] .post-list .post-title").first().click();
  const button = page.locator("button.copy").first();
  await button.locator("..").hover();
  await button.click();
  await expect(button).toHaveAttribute("aria-label", "コードをコピーしました");
  expect(await page.evaluate(() => window.copiedCode.length)).toBeGreaterThan(0);
  await page.evaluate(() => window.failCopy());
  await button.click();
  await expect(button).toHaveAttribute("aria-label", "コピーできませんでした。もう一度お試しください");
  await expect(button.locator(".fa-circle-exclamation")).toHaveCount(1);
  await expect(button.locator(".fa-clipboard-check")).toHaveCount(0);
});

const filterRoot = "[data-filter-root]";
const filterScriptPattern = "**/assets/js/portfolio-filter.js";
const initializationError = "[data-filter-init-error]";

async function deferFilterScript(page) {
  let release;
  const pending = new Promise(resolve => { release = resolve; });
  await page.route(filterScriptPattern, async route => {
    await pending;
    await route.continue();
  });
  return release;
}

async function assertInitialRegionHidden(page) {
  const root = page.locator(filterRoot);
  await expect(root).toHaveAttribute("data-filter-state", "initializing");
  await expect(root).toHaveCSS("visibility", "hidden");
  await expect(page.locator(selectors.form)).toBeHidden();
  await expect(visibleRecords(page)).toHaveCount(0);
}

for (const theme of themes) {
  for (const viewport of viewports) {
    test(`初期描画を条件確定まで保留する：${theme} ${viewport.width}px`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.addInitScript(value => localStorage.setItem("theme", value), theme);
      const release = await deferFilterScript(page);
      try {
        await page.goto(paths.projects + "?technology=java", { waitUntil: "commit" });
        await expect(page.getByRole("heading", { name: "開発実績", exact: true })).toBeVisible();
        await assertInitialRegionHidden(page);
        await expect(page.locator(selectors.records)).toHaveCount(18);
      } finally {
        release();
      }
      await expect(page.locator(filterRoot)).toHaveAttribute("data-filter-state", "ready");
      await expect(page.locator('select[name="technology"]')).toHaveValue("java");
      await expect(visibleRecords(page)).toHaveCount(8);
      await expect(page.locator(selectors.count)).toHaveText(countText(8, 18));
    });
  }
}

for (const path of [paths.projects, paths.skills + "?q=Java&sort=technology:desc", paths.projects + "?technology=java&category=web"]) {
  test(`通常・複合条件・ソートの初期描画：${path}`, async ({ page }) => {
    const release = await deferFilterScript(page);
    try {
      await page.goto(path, { waitUntil: "commit" });
      await assertInitialRegionHidden(page);
    } finally {
      release();
    }
    await expect(page.locator(filterRoot)).toHaveAttribute("data-filter-state", "ready");
    await expect(page.locator(selectors.form)).toBeVisible();
    const expected = await page.locator(selectors.records).evaluateAll((elements, search) => {
      const params = new URLSearchParams(search);
      const terms = (params.get("q") || "").normalize("NFKC").toLocaleLowerCase("ja").trim().split(/\s+/u).filter(Boolean);
      return elements.filter(element => {
        const facets = JSON.parse(element.dataset.filterValues);
        const keywords = element.dataset.filterKeywords.normalize("NFKC").toLocaleLowerCase("ja");
        return terms.every(term => keywords.includes(term)) && Object.entries(facets).every(([key, values]) => !params.get(key) || values.includes(params.get(key)));
      }).length;
    }, new URL(page.url()).search);
    await expect(visibleRecords(page)).toHaveCount(expected);
    if (path.startsWith(paths.skills)) {
      await expect(page.locator('[data-sort-key="technology"]').locator("..")).toHaveAttribute("aria-sort", "descending");
    }
  });
}

test("ブログは初回の資産取得中も未絞り込み記事を表示しない", async ({ page }) => {
  const releaseScript = await deferFilterScript(page);
  let releaseResults;
  const pending = new Promise(resolve => { releaseResults = resolve; });
  await page.route("**/assets/blog/search-results.html", async route => {
    await pending;
    await route.continue();
  });
  try {
    await page.goto(paths.blog + "?tag=GitHub", { waitUntil: "commit" });
    await assertInitialRegionHidden(page);
    releaseScript();
    await expect(page.locator(selectors.form)).toBeVisible();
    await expect(page.locator(selectors.count)).toHaveText("記事を読み込んでいます…");
    await expect(visibleRecords(page)).toHaveCount(0);
    await expect(page.locator(selectors.paged)).toBeHidden();
  } finally {
    releaseScript();
    releaseResults();
  }
  await expect(page.locator(selectors.matches)).toBeVisible();
  await expect(page.locator(selectors.count)).not.toHaveText("記事を読み込んでいます…");
  const visible = await getRecords(visibleRecords(page));
  expect(visible.length).toBeGreaterThan(0);
  expect(visible.every(record => record.facets.tag.includes("GitHub"))).toBeTruthy();
});

test("初期化スクリプトの取得失敗時に未確定一覧を表示しない", async ({ page }) => {
  await page.route(filterScriptPattern, route => route.abort());
  await page.goto(paths.projects + "?technology=java");
  await expect(page.locator(filterRoot)).toHaveAttribute("data-filter-state", "failed");
  await expect(page.locator(initializationError)).toBeVisible();
  await expect(visibleRecords(page)).toHaveCount(0);
});

test("JavaScript無効時は静的な一覧を閲覧できる", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  try {
    const page = await context.newPage();
    const baseURL = test.info().project.use.baseURL;
    await page.goto(new URL(paths.projects, baseURL).href);
    await expect(visibleRecords(page)).toHaveCount(18);
    await expect(page.locator(selectors.form)).toBeHidden();
    await expect(page.getByText("JavaScriptを有効にすると、検索・絞り込みを利用できます。")).toBeVisible();
  } finally {
    await context.close();
  }
});

test("詳細ページから技術リンクで遷移しても初期の全件表示が発生しない", async ({ page }) => {
  await page.goto("/projects/banking-controls/");
  const link = page.locator('.portfolio-technology-list a[href$="?technology=java"]');
  const release = await deferFilterScript(page);
  try {
    const navigation = page.waitForURL(/\/projects\/\?technology=java$/, { waitUntil: "commit" });
    const click = link.click({ noWaitAfter: true });
    await navigation;
    await expect(page).toHaveURL(/\/projects\/\?technology=java$/);
    await assertInitialRegionHidden(page);
    release();
    await click;
  } finally {
    release();
  }
  await expect(page.locator(filterRoot)).toHaveAttribute("data-filter-state", "ready");
  await expect(visibleRecords(page)).toHaveCount(8);
});

const staticTablePaths = [paths.qualifications];
const tableScriptPattern = "**/assets/js/no_defer.js*";
const staticTableSelector = "table.portfolio-content-table";

async function captureTableGeometry(page) {
  return page.locator(staticTableSelector).evaluateAll(tables => tables.map(table => {
    const geometry = element => {
      const rect = element.getBoundingClientRect();
      return { x: rect.x, y: rect.y, width: rect.width, height: rect.height };
    };
    const style = getComputedStyle(table);
    return {
      table: geometry(table),
      parent: geometry(table.parentElement),
      cells: Array.from(table.querySelectorAll("th, td"), geometry),
      color: style.color,
      background: style.backgroundColor,
      padding: getComputedStyle(table.querySelector("th, td")).padding
    };
  }));
}

async function assertStableTableLayout(page, path) {
  let release;
  const pending = new Promise(resolve => { release = resolve; });
  await page.route(tableScriptPattern, async route => {
    await pending;
    await route.continue();
  });
  let before;
  try {
    const requested = page.waitForRequest(tableScriptPattern);
    await page.goto(path, { waitUntil: "commit" });
    await requested;
    await expect(page.locator(staticTableSelector).first()).toBeVisible();
    await page.evaluate(() => document.fonts.ready.then(() => null));
    const structure = await page.locator(staticTableSelector).evaluateAll(tables => tables.every(table =>
      table.classList.contains("table") && table.classList.contains("table-hover")
      && table.parentElement.classList.contains("table-responsive")
    ));
    expect(structure).toBeTruthy();
    before = await captureTableGeometry(page);
  } finally {
    release();
  }
  await page.waitForLoadState("domcontentloaded");
  const after = await captureTableGeometry(page);
  expect(after).toEqual(before);
  await expect(page.locator(staticTableSelector).first()).toBeVisible();
  await page.unroute(tableScriptPattern);
}

for (const theme of themes) {
  for (const viewport of viewports) {
    test(`静的な資格表の初期レイアウト：${theme} ${viewport.width}px`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.addInitScript(value => localStorage.setItem("theme", value), theme);
      for (const path of staticTablePaths) await assertStableTableLayout(page, path);
      await expect(page.locator(staticTableSelector + " tbody tr")).toHaveCount(5);
    });
  }
}

test("公開ブログの表も描画前に標準レイアウトを持つ", async ({ page }) => {
  await ready(page, paths.blog);
  const html = await getBlogSearchHtml(page);
  const urls = await page.evaluate(html => Array.from(new DOMParser().parseFromString(html, "text/html").querySelectorAll(".post-title[href]"), link => link.getAttribute("href")), html);
  let articlesWithTables = 0;
  for (const url of urls) {
    const response = await page.request.get(new URL(url, page.url()).href);
    const content = await response.text();
    const count = await page.evaluate(html => new DOMParser().parseFromString(html, "text/html").querySelectorAll("#markdown-content table").length, content);
    if (!count) continue;
    articlesWithTables += 1;
    await assertStableTableLayout(page, url);
    await expect(page.locator("#markdown-content table")).toHaveCount(count);
    await expect(page.locator("#markdown-content " + staticTableSelector)).toHaveCount(count);
  }
  expect(articlesWithTables).toBeGreaterThanOrEqual(2);
});

test("JavaScript無効でも資格表を標準の幅・構造で表示する", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  try {
    const page = await context.newPage();
    await page.goto(new URL(paths.qualifications, test.info().project.use.baseURL).href);
    const table = page.locator(staticTableSelector);
    await expect(table).toBeVisible();
    await expect(table.locator("tbody tr")).toHaveCount(5);
    await expect(table.locator("..")).toHaveClass(/table-responsive/);
    const fullWidth = await table.evaluate(element => Math.abs(element.getBoundingClientRect().width - element.parentElement.clientWidth) <= 1);
    expect(fullWidth).toBeTruthy();
  } finally {
    await context.close();
  }
});

const contactPath = "/contact/";
const unpublishedPaths = [contactPath, "/publications/", "/people/", "/teaching/", "/books/", "/plugins/", "/news/", "/repositories/", "/_pages/about_einstein.md"];

test("不要なページを公開せず、プロフィールのリンクを維持する", async ({ page }) => {
  await page.goto(paths.profile);
  const content = page.locator('[role="main"]');
  await expect(content.getByRole("link", { name: "設計思想", exact: true })).toHaveAttribute("href", paths.philosophy);
  await expect(content.getByRole("link", { name: "資格", exact: true })).toHaveAttribute("href", paths.qualifications);
  await expect(page.locator('a[href="/repositories/"]')).toHaveCount(0);
  await page.goto(paths.home);
  await expect(page.locator(".social .contact-note")).toHaveText("");
  await expect(page.locator(".social .contact-icons a").first()).toBeVisible();
  await expect(page.locator(`#navbar a[href="${contactPath}"]`)).toHaveCount(0);
  for (const path of unpublishedPaths) {
    const response = await page.request.get(path);
    expect(response.status(), path).toBe(404);
  }
  const sitemap = await page.request.get("/sitemap.xml");
  expect(sitemap.ok()).toBeTruthy();
  const sitemapText = await sitemap.text();
  for (const path of unpublishedPaths) expect(sitemapText).not.toContain(path);
});

test("著作権者名を表示し、句点を重複させない", async ({ page }) => {
  await page.goto(paths.home);
  await expect(page.locator("footer")).toContainText(/Copyright\s+\d{4}\s+K\.S\.\s+Powered by/);
});

function relativeLuminance(rgb) {
  const channels = rgb.match(/\d+(?:\.\d+)?/g).slice(0, 3).map(value => Number(value) / 255);
  const linear = channels.map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrastRatio(first, second) {
  const values = [relativeLuminance(first), relativeLuminance(second)].sort((a, b) => b - a);
  return (values[0] + 0.05) / (values[1] + 0.05);
}

for (const theme of themes) {
  test(`補助情報色のコントラスト：${theme}`, async ({ page }) => {
    await page.addInitScript(value => localStorage.setItem("theme", value), theme);
    await ready(page, paths.blog);
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    const foreground = await themeColor(page, "--global-text-color-light");
    for (const variable of ["--global-bg-color", "--global-card-bg-color"]) {
      const background = await themeColor(page, variable);
      expect(contrastRatio(foreground, background)).toBeGreaterThanOrEqual(4.5);
    }
  });
}

for (const viewport of viewports) {
  test(`開発実績のソースコード公開先（${viewport.width}px）`, async ({ page }) => {
    await page.setViewportSize(viewport);
    const repositoryUrl = "https://github.com/skskMintCookies/shusousei";
    const response = await page.goto("/projects/nearby-card-game/");
    expect(response.ok()).toBeTruthy();
    await expect(page.getByRole("heading", { name: "ソースコード", exact: true })).toBeVisible();
    const repositoryLink = page.getByRole("link", { name: "skskMintCookies/shusousei", exact: true });
    await expect(repositoryLink).toBeVisible();
    await expect(repositoryLink).toHaveAttribute("href", repositoryUrl);
    await expect(page.getByRole("link", { name: "関連する職務経歴を見る" })).toBeVisible();
    await expect(page.getByRole("link", { name: "開発実績の一覧へ" })).toBeVisible();
    const unconfiguredResponse = await page.goto("/projects/browser-game/");
    expect(unconfiguredResponse.ok()).toBeTruthy();
    await expect(page.getByRole("heading", { name: "ソースコード", exact: true })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "skskMintCookies/shusousei", exact: true })).toHaveCount(0);
  });
}

const sectionHeadingPaths = [
  paths.home, paths.skills, paths.philosophy, paths.career, paths.projects, paths.blog,
  "/projects/nearby-card-game/", "/blog/2026/what-makes-a-professional-engineer/",
  "/blog/2026/al-folio-vercel-deployment/", "/blog/2026/github-main-read-only/"
];

async function assertPageHeadingHierarchy(page, path) {
  const response = await page.goto(path, { waitUntil: "domcontentloaded" });
  expect(response.ok(), path).toBeTruthy();
  const main = page.locator(".post");
  await expect(main).toBeVisible();
  const headings = await main.locator("h2, h3").evaluateAll(elements => {
    const probe = document.createElement("div");
    probe.style.color = "var(--global-divider-color)";
    document.body.append(probe);
    const dividerColor = getComputedStyle(probe).color;
    const length = name => {
      probe.style.marginTop = name;
      return parseFloat(getComputedStyle(probe).marginTop);
    };
    const sectionSpacing = length("var(--portfolio-section-spacing)");
    const subsectionSpacing = length("var(--portfolio-subsection-spacing)");
    const contentSpacing = length("var(--portfolio-heading-content-spacing)");
    const dividerWidth = length("var(--portfolio-section-divider-width)");
    probe.remove();
    return elements.map(element => {
      const style = getComputedStyle(element);
      const itemHeading = Boolean(element.closest(".portfolio-project, .post-list, .featured-posts, .portfolio-career-entry"));
      const section = element.tagName === "H2";
      const expectedTop = element.previousElementSibling === null ? 0
        : section ? sectionSpacing
        : element.previousElementSibling.tagName === "H2" ? contentSpacing : subsectionSpacing;
      return {
        text: element.textContent.trim(),
        itemHeading, section,
        borderWidth: parseFloat(style.borderBottomWidth),
        borderStyle: style.borderBottomStyle,
        colorMatches: style.borderBottomColor === dividerColor,
        top: parseFloat(style.marginTop),
        bottom: parseFloat(style.marginBottom),
        padding: parseFloat(style.paddingBottom),
        expectedTop, contentSpacing, dividerWidth
      };
    });
  });
  for (const heading of headings) {
    const label = `${path}: ${heading.text}`;
    if (heading.itemHeading) {
      expect(heading.borderWidth, label).toBe(0);
      continue;
    }
    expect(heading.top, label).toBe(heading.expectedTop);
    expect(heading.bottom, label).toBe(heading.contentSpacing);
    expect(heading.contentSpacing, label).toBeGreaterThan(0);
    if (heading.section) {
      expect(heading.borderStyle, label).toBe("solid");
      expect(heading.dividerWidth, label).toBeGreaterThan(0);
      expect(heading.borderWidth, label).toBe(heading.dividerWidth);
      expect(heading.colorMatches, label).toBeTruthy();
      expect(heading.padding, label).toBe(heading.contentSpacing);
    } else {
      expect(heading.borderWidth, label).toBe(0);
    }
  }
  if (path === paths.home) {
    await expect(main.getByRole("heading", { name: "自己紹介", exact: true })).toBeVisible();
    expect(headings.some(heading => heading.text === "自己紹介" && heading.section && !heading.itemHeading)).toBeTruthy();
  }
  if (path === paths.career) {
    expect(headings.some(heading => heading.text === "職務経歴詳細" && heading.section && !heading.itemHeading)).toBeTruthy();
  }
  if (path === paths.projects || path === paths.blog) {
    expect(headings.some(heading => heading.itemHeading)).toBeTruthy();
  }
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
  expect(overflow, path).toBeFalsy();
}

for (const theme of themes) {
  for (const viewport of viewports) {
    test(`本文の見出し階層と区切り：${theme} ${viewport.width}px`, async ({ page }) => {
      test.setTimeout(crawlTimeout);
      await page.setViewportSize(viewport);
      await page.addInitScript(value => localStorage.setItem("theme", value), theme);
      for (const path of sectionHeadingPaths) {
        await assertPageHeadingHierarchy(page, path);
        await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      }
    });
  }
}

test("サイトマップに掲載された公開ページの見出し規則を検証する", async ({ page }) => {
  test.setTimeout(crawlTimeout);
  const sitemap = await page.request.get("/sitemap.xml");
  expect(sitemap.ok()).toBeTruthy();
  const xml = await sitemap.text();
  const publishedPaths = await page.evaluate(source => {
    const document = new DOMParser().parseFromString(source, "application/xml");
    return [...new Set(Array.from(document.getElementsByTagName("loc"), location => new URL(location.textContent).pathname))];
  }, xml);
  expect(publishedPaths.length).toBeGreaterThan(0);
  expect(publishedPaths).toContain(paths.home);
  for (const path of publishedPaths) await assertPageHeadingHierarchy(page, path);
});

for (const theme of themes) {
  for (const viewport of viewports) {
    test(`自己紹介の基本情報レイアウト：${theme} ${viewport.width}px`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.addInitScript(value => localStorage.setItem("theme", value), theme);
      const response = await page.goto(paths.home);
      expect(response.ok()).toBeTruthy();
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      await expect(page.locator(".post-header .desc")).toHaveText("ソフトウェアエンジニア");
      const profile = page.locator("dl.portfolio-profile-details");
      await expect(profile).toBeVisible();
      await expect(profile.locator(":scope > dt")).toHaveText([
        "活動拠点", "就業形態", "生年月", "性別", "開発業務開始年月"
      ]);
      await expect(profile.locator(":scope > dd")).toHaveCount(5);
      await expect(profile.locator("dd time")).toHaveAttribute("datetime", /^\d{4}-\d{2}$/);
      await expect(profile.locator("dt").first()).toHaveCSS("color", await themeColor(page, "--global-text-color-light"));
      await expect(page.getByRole("heading", { name: "自己紹介", exact: true })).toBeVisible();
      await page.evaluate(() => document.fonts.ready.then(() => null));
      const geometry = await profile.evaluate(element => {
        const terms = Array.from(element.querySelectorAll(":scope > dt"));
        const descriptions = Array.from(element.querySelectorAll(":scope > dd"));
        const narrow = matchMedia("(max-width: 40rem)").matches;
        const pairs = terms.map((term, index) => {
          const label = term.getBoundingClientRect();
          const value = descriptions[index].getBoundingClientRect();
          return {
            aligned: narrow
              ? Math.abs(label.left - value.left) < 1 && value.top >= label.bottom
              : value.left > label.right && value.top < label.bottom && value.bottom > label.top,
            contained: value.right <= element.getBoundingClientRect().right + 1
          };
        });
        return { pairs, overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 };
      });
      expect(geometry.pairs.every(pair => pair.aligned && pair.contained)).toBeTruthy();
      expect(geometry.overflow).toBeFalsy();
    });
  }
}

const contentLinkCases = [
  { path: paths.skills, selectors: [".portfolio-skills-table tbody a", ".post article > p a[href='/qualifications/']"] },
  { path: paths.career, selectors: [".portfolio-career-entry a[href^='/projects/']"] },
  { path: "/projects/nearby-card-game/", selectors: [".post article a[href='https://github.com/skskMintCookies/shusousei']", ".post article a[href^='/career/#']", ".post article > p a[href='/projects/']"] },
  { path: "/blog/2026/github-main-read-only/", selectors: ["#markdown-content p a[href]", "#markdown-content li a[href]", ".portfolio-related-posts a"] },
  { path: "/blog/2026/al-folio-vercel-deployment/", selectors: ["#markdown-content a[href^='https://']", "#markdown-content a[href^='#']", ".portfolio-related-posts a"] },
  { path: "/blog/tag/github/", selectors: [".archive td a[href]", ".post > p a[href^='/blog/?']", ".post > p a[href='/blog/']"] },
  { path: "/blog/2026/", selectors: [".archive td a[href]", ".post > p a[href='/blog/']"] }
];

async function assertContentLink(link, foreground, accent) {
  await expect(link).toBeVisible();
  await expect(link).toHaveCSS("color", foreground);
  await expect(link).toHaveCSS("text-decoration-line", "underline");
  await link.hover();
  await expect(link).toHaveCSS("color", accent);
  await expect(link).toHaveCSS("text-decoration-line", "underline");
  const page = link.page();
  await page.mouse.move(0, 0);
  await page.keyboard.press("Tab");
  await link.focus();
  await expect.poll(() => link.evaluate(element => element.matches(":focus-visible"))).toBeTruthy();
  await expect(link).toHaveCSS("color", accent);
  await expect(link).toHaveCSS("text-decoration-line", "underline");
  await expect(link).toHaveCSS("outline-style", "solid");
  await expect(link).toHaveCSS("outline-color", accent);
  await link.evaluate(element => element.blur());
  await expect(link).toHaveCSS("color", foreground);
}

for (const theme of themes) {
  for (const viewport of viewports) {
    test(`本文リンクと専用リンクの表示：${theme} ${viewport.width}px`, async ({ page }) => {
      test.setTimeout(crawlTimeout);
      await page.setViewportSize(viewport);
      await page.addInitScript(value => localStorage.setItem("theme", value), theme);
      for (const entry of contentLinkCases) {
        const response = await page.goto(entry.path);
        expect(response.ok(), entry.path).toBeTruthy();
        await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
        const foreground = await themeColor(page, "--global-text-color");
        const accent = await themeColor(page, "--global-theme-color");
        for (const selector of entry.selectors) {
          const links = page.locator(selector);
          expect(await links.count(), `${entry.path}: ${selector}`).toBeGreaterThan(0);
          await expect(links.first()).toBeVisible();
          for (const link of await links.all()) {
            await expect(link).toHaveCSS("color", foreground);
            await expect(link).toHaveCSS("text-decoration-line", "underline");
          }
          await assertContentLink(links.first(), foreground, accent);
        }
        if (entry.path === "/projects/nearby-card-game/") {
          const metadata = await themeColor(page, "--global-text-color-light");
          for (const link of await page.locator(".post .post-tags a").all()) {
            await expect(link).toHaveCSS("color", metadata);
            await expect(link).toHaveCSS("text-decoration-line", "none");
          }
        }
      }
      await ready(page, paths.projects);
      await expect(page.locator(".portfolio-project > .col > a").first()).toHaveCSS("text-decoration-line", "none");
      await ready(page, paths.blog);
      const foreground = await themeColor(page, "--global-text-color");
      await expect(page.locator(".post-list .post-title").first()).toHaveCSS("color", foreground);
      await expect(page.locator(".post-list .post-title").first()).toHaveCSS("text-decoration-line", "none");
      await page.goto(paths.home);
      await expect(page.locator(".social .contact-icons a").first()).toHaveCSS("text-decoration-line", "none");
    });
  }
}

for (const theme of themes) {
  test(`公開ページ全体のリンクの役割と表示の一貫性：${theme}`, async ({ page }) => {
    test.setTimeout(crawlTimeout);
    await page.addInitScript(value => localStorage.setItem("theme", value), theme);
    const sitemap = await page.request.get("/sitemap.xml");
    expect(sitemap.ok()).toBeTruthy();
    const publishedPaths = await page.evaluate(source => {
      const xml = new DOMParser().parseFromString(source, "application/xml");
      return [...new Set(Array.from(xml.getElementsByTagName("loc"), entry => new URL(entry.textContent).pathname))];
    }, await sitemap.text());
    expect(publishedPaths).toContain(paths.home);
    const observedRoles = new Set();
    for (const path of publishedPaths) {
      await page.mouse.move(0, 0);
      const response = await page.goto(path, { waitUntil: "domcontentloaded" });
      expect(response.ok(), path).toBeTruthy();
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      const foreground = await themeColor(page, "--global-text-color");
      const metadata = await themeColor(page, "--global-text-color-light");
      const links = await page.locator(".post a[href]").evaluateAll(elements => elements.map(link => {
        let role = "text";
        if (link.closest(".portfolio-related-posts")) role = "related";
        else if (link.closest("article.archive")) role = "archive";
        else if (link.closest(".post-meta, .post-tags")) role = "metadata";
        else if (link.closest(".post-list h2")) role = "list-title";
        else if (link.querySelector(":scope > .card")) role = "card";
        else if (link.closest(".contact-icons") || !link.textContent.trim()) role = "icon";
        else if (link.closest("nav, #table-of-contents, .af-pagination")) role = "navigation";
        else if (link.matches(".btn, [role=button], [role=tab]") || link.closest(".tab")) role = "control";
        const style = getComputedStyle(link);
        return { role, label: link.textContent.trim() || link.getAttribute("href"), color: style.color, decoration: style.textDecorationLine };
      }));
      for (const link of links) {
        observedRoles.add(link.role);
        const label = `${path}: ${link.label} (${link.role})`;
        if (["text", "related", "archive"].includes(link.role)) {
          expect(link.color, label).toBe(foreground);
          expect(link.decoration, label).toBe("underline");
        } else if (link.role === "metadata") {
          expect(link.color, label).toBe(metadata);
          expect(link.decoration, label).toBe("none");
        } else if (["list-title", "card", "icon"].includes(link.role)) {
          expect(link.decoration, label).toBe("none");
        }
      }
    }
    for (const role of ["text", "related", "archive", "metadata", "list-title", "card", "icon"]) {
      expect(observedRoles.has(role), role).toBeTruthy();
    }
  });
}
