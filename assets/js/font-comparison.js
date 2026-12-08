(() => {
  "use strict";

  const DEFAULT_FONT = "roboto";
  const STORAGE_KEY = "portfolio-comparison-font";
  const FONT_VARIABLE = "--portfolio-comparison-font";
  const FONT_ENDPOINT = "https://fonts.googleapis.com/css2";
  const EXCLUDED_TEXT = "script, style, template, noscript, pre, code, kbd, samp, svg, i, .material-icons";
  const root = document.documentElement;
  const groups = JSON.parse(document.getElementById("font-comparison-catalog").textContent);
  const fonts = new Map(groups.flatMap(group => group.fonts).map(font => [font.id, font]));
  const domReady = new Promise(resolve => {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", resolve, { once: true });
    } else {
      resolve();
    }
  });
  let active = DEFAULT_FONT;
  let requested = DEFAULT_FONT;
  let activeLink = null;
  let pendingLink = null;
  let cancelPending = null;
  let revision = 0;
  let stateMessage = "適用中：" + fonts.get(active).name;
  let stateBusy = false;

  function readSelection() {
    try {
      const value = sessionStorage.getItem(STORAGE_KEY);
      return fonts.has(value) ? value : DEFAULT_FONT;
    } catch {
      return DEFAULT_FONT;
    }
  }

  function saveSelection() {
    try {
      sessionStorage.setItem(STORAGE_KEY, active);
    } catch {
      return false;
    }
    return true;
  }

  function renderState(message, busy = false) {
    stateMessage = message;
    stateBusy = busy;
    const menu = document.getElementById("font-comparison-menu");
    if (!menu) return;
    const toggle = document.getElementById("font-comparison-toggle");
    const state = document.getElementById("font-comparison-state");
    const announcement = document.getElementById("font-comparison-announcement");
    for (const button of menu.querySelectorAll("[data-comparison-font]")) {
      const selected = button.dataset.comparisonFont === active;
      button.classList.toggle("active", selected);
      button.setAttribute("aria-pressed", String(selected));
    }
    state.textContent = message;
    announcement.textContent = message;
    toggle.title = "書体を比較する：" + message;
    toggle.setAttribute("aria-busy", String(busy));
    menu.hidden = false;
  }

  function stopPending() {
    if (cancelPending) cancelPending();
    cancelPending = null;
    if (pendingLink) pendingLink.remove();
    pendingLink = null;
  }

  function loadStylesheet(font) {
    const url = new URL(FONT_ENDPOINT);
    url.searchParams.set("family", font.name + ":wght@" + font.weights.join(";"));
    url.searchParams.set("display", "swap");
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = url.href;
    pendingLink = link;
    const loaded = new Promise((resolve, reject) => {
      link.onload = resolve;
      link.onerror = () => reject(new Error("Font stylesheet could not be loaded"));
      cancelPending = () => reject(new Error("Font request superseded"));
    });
    document.head.append(link);
    return { link, loaded };
  }

  function collectTextByWeight() {
    const samples = new Map();
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const parent = node.parentElement;
      const text = node.textContent.trim();
      if (!text || !parent || parent.closest(EXCLUDED_TEXT)) continue;
      const weight = getComputedStyle(parent).fontWeight;
      if (!samples.has(weight)) samples.set(weight, new Set());
      for (const character of text) samples.get(weight).add(character);
    }
    return samples;
  }

  async function loadFaces(font) {
    const samples = collectTextByWeight();
    if (!samples.size) throw new Error("No text available for font comparison");
    const faces = await Promise.all(Array.from(samples, ([weight, characters]) =>
      document.fonts.load(weight + ' 1em "' + font.name + '"', Array.from(characters).join(""))
    ));
    if (!faces.some(group => group.length > 0)) throw new Error("No font faces loaded");
  }

  async function selectFont(id) {
    if (!fonts.has(id) || (id === requested && requested !== active)) return;
    const currentRevision = ++revision;
    requested = id;
    stopPending();
    if (id === active) {
      renderState("適用中：" + fonts.get(active).name);
      return;
    }
    if (id === DEFAULT_FONT) {
      root.removeAttribute("data-font-comparison");
      root.style.removeProperty(FONT_VARIABLE);
      activeLink?.remove();
      activeLink = null;
      active = DEFAULT_FONT;
      const saved = saveSelection();
      renderState("適用中：" + fonts.get(active).name + (saved ? "" : "（ページ間の保持不可）"));
      return;
    }

    const font = fonts.get(id);
    renderState(font.name + " を読み込んでいます…（適用中：" + fonts.get(active).name + "）", true);
    try {
      const { link, loaded } = loadStylesheet(font);
      await loaded;
      await domReady;
      if (currentRevision !== revision) return;
      await loadFaces(font);
      if (currentRevision !== revision) return;
      root.style.setProperty(FONT_VARIABLE, '"' + font.name + '", ' + font.generic);
      root.setAttribute("data-font-comparison", id);
      activeLink?.remove();
      activeLink = link;
      pendingLink = null;
      cancelPending = null;
      active = id;
      const saved = saveSelection();
      renderState("適用中：" + font.name + (saved ? "" : "（ページ間の保持不可）"));
    } catch {
      if (currentRevision !== revision) return;
      stopPending();
      requested = active;
      renderState(font.name + " の取得に失敗しました（適用中：" + fonts.get(active).name + "）");
    }
  }

  const initial = readSelection();
  if (initial !== DEFAULT_FONT) void selectFont(initial);
  domReady.then(() => {
    const menu = document.getElementById("font-comparison-menu");
    if (!menu) return;
    for (const button of menu.querySelectorAll("[data-comparison-font]")) {
      button.addEventListener("click", event => {
        event.stopPropagation();
        void selectFont(button.dataset.comparisonFont);
      });
    }
    renderState(stateMessage, stateBusy);
  });
})();
