const SORT_PARAMETER = "sort";
const KEYWORD_PARAMETER = "q";
const SORT_SEPARATOR = ":";
const ASCENDING = "asc";
const DESCENDING = "desc";
const collator = new Intl.Collator("ja", { numeric: true, sensitivity: "base" });
const normalize = value => value.normalize("NFKC").toLocaleLowerCase("ja").trim();
const FILTER_STATE = Object.freeze({ INITIALIZING: "initializing", READY: "ready", FAILED: "failed" });

function failInitialization(root, error) {
  root.dataset.filterState = FILTER_STATE.FAILED;
  console.error("Portfolio filter initialization or rendering failed", error);
}

function initializeFilter(root) {
  const form = root.querySelector("[data-filter-controls]");
  const inputs = Array.from(form.elements).filter(element => element.name);
  const keyword = inputs.find(input => input.name === KEYWORD_PARAMETER);
  const facets = inputs.filter(input => input !== keyword);
  const count = form.querySelector("[data-filter-count]");
  const reset = form.querySelector('button[type="reset"]');
  const empty = root.querySelector("[data-filter-empty]");
  const error = root.querySelector("[data-filter-error]");
  const paged = root.querySelector("[data-filter-paged]");
  const matches = root.querySelector("[data-filter-matches]");
  const source = matches?.dataset.filterSource;
  const sortButtons = Array.from(root.querySelectorAll("[data-sort-key]"));
  const defaultSort = root.dataset.defaultSort || "";
  let sort = defaultSort;
  let appliedSort = null;
  let records = null;
  let loading = null;
  let renderRevision = 0;

  for (const facet of facets) {
    const options = Array.from(facet.options).filter(option => option.value);
    options.sort((left, right) => collator.compare(left.textContent, right.textContent));
    for (const option of options) facet.append(option);
  }

  function collectRecords(container) {
    return Array.from(container.querySelectorAll("[data-filter-record]")).map(element => ({
      element,
      keywords: normalize(element.dataset.filterKeywords || element.textContent),
      facets: JSON.parse(element.dataset.filterValues),
      sortValues: JSON.parse(element.dataset.sortValues || "{}")
    }));
  }

  function loadRecords() {
    if (records !== null) return Promise.resolve();
    if (!source) {
      records = collectRecords(root);
      return Promise.resolve();
    }
    if (!loading) {
      loading = fetch(source).then(response => {
        if (!response.ok) throw new Error("Could not load search results");
        return response.text();
      }).then(html => {
        const documentFragment = new DOMParser().parseFromString(html, "text/html");
        const list = documentFragment.querySelector("ul.post-list");
        if (!list) throw new Error("Invalid search results");
        const importedList = document.importNode(list, true);
        const loadedRecords = collectRecords(importedList);
        if (loadedRecords.length !== Number(root.dataset.filterTotal)) {
          throw new Error("Search result count mismatch");
        }
        matches.replaceChildren(importedList);
        records = loadedRecords;
      }).finally(() => { loading = null; });
    }
    return loading;
  }

  function validSort(value) {
    const [key, direction, extra] = value.split(SORT_SEPARATOR);
    return extra === undefined && sortButtons.some(button => button.dataset.sortKey === key)
      && [ASCENDING, DESCENDING].includes(direction);
  }

  function restore() {
    const params = new URLSearchParams(window.location.search);
    for (const input of inputs) {
      const value = params.get(input.name) || "";
      input.value = input === keyword || Array.from(input.options).some(option => option.value === value) ? value : "";
    }
    const requestedSort = params.get(SORT_PARAMETER) || "";
    sort = validSort(requestedSort) ? requestedSort : defaultSort;
  }

  function syncUrl() {
    const url = new URL(window.location.href);
    for (const input of inputs) {
      const value = input.value.trim();
      if (value) url.searchParams.set(input.name, value);
      else url.searchParams.delete(input.name);
    }
    if (sort && sort !== defaultSort) url.searchParams.set(SORT_PARAMETER, sort);
    else url.searchParams.delete(SORT_PARAMETER);
    if (url.href !== window.location.href) window.history.replaceState(null, "", url);
  }

  function applySort() {
    if (!sort || sort === appliedSort) return;
    const [key, direction] = sort.split(SORT_SEPARATOR);
    const multiplier = direction === ASCENDING ? 1 : -1;
    const sorted = records.slice().sort((left, right) =>
      multiplier * collator.compare(left.sortValues[key] || "", right.sortValues[key] || "")
      || collator.compare(left.sortValues.technology || "", right.sortValues.technology || "")
    );
    if (sorted.length) {
      const parent = sorted[0].element.parentElement;
      for (const record of sorted) parent.append(record.element);
    }
    for (const button of sortButtons) {
      const active = button.dataset.sortKey === key;
      const header = button.closest("th");
      if (active) header.setAttribute("aria-sort", direction === ASCENDING ? "ascending" : "descending");
      else header.removeAttribute("aria-sort");
      button.dataset.sortDirection = active ? direction : "";
      const next = active && direction === ASCENDING ? "降順" : "昇順";
      button.setAttribute("aria-label", button.textContent.trim() + "を" + next + "で並べ替え");
    }
    appliedSort = sort;
  }

  function reveal() {
    if (root.dataset.filterState !== FILTER_STATE.INITIALIZING) return;
    form.hidden = false;
    root.dataset.filterState = FILTER_STATE.READY;
  }

  async function apply() {
    const revision = ++renderRevision;
    const terms = normalize(keyword.value).split(/\s+/u).filter(Boolean);
    const selected = facets.filter(input => input.value);
    const active = terms.length > 0 || selected.length > 0;
    reset.disabled = !keyword.value && selected.length === 0 && sort === defaultSort;
    if (source) {
      paged.hidden = active;
      matches.hidden = true;
      error.hidden = true;
      empty.hidden = true;
      if (!active) {
        const total = Number(root.dataset.filterTotal);
        count.textContent = total + "件 / " + total + "件";
        return;
      }
      if (records === null) {
        count.textContent = "記事を読み込んでいます…";
        reveal();
        try {
          await loadRecords();
        } catch {
          if (revision !== renderRevision) return;
          count.textContent = "検索結果を取得できませんでした";
          error.hidden = false;
          return;
        }
        if (revision !== renderRevision) return;
      }
      matches.hidden = false;
    } else if (records === null) {
      records = collectRecords(root);
    }
    let visible = 0;
    for (const record of records) {
      const matched = terms.every(term => record.keywords.includes(term))
        && selected.every(input => (record.facets[input.name] || []).includes(input.value));
      record.element.hidden = !matched;
      if (matched) visible += 1;
    }
    applySort();
    count.textContent = visible + "件 / " + records.length + "件";
    empty.hidden = visible !== 0;
  }

  async function update() {
    try {
      syncUrl();
      await apply();
      reveal();
    } catch (error) {
      failInitialization(root, error);
    }
  }

  form.addEventListener("submit", event => {
    event.preventDefault();
    update();
  });
  keyword.addEventListener("input", update);
  for (const facet of facets) facet.addEventListener("change", update);
  form.addEventListener("reset", event => {
    event.preventDefault();
    for (const input of inputs) input.value = "";
    sort = defaultSort;
    update();
  });
  for (const button of sortButtons) {
    button.addEventListener("click", () => {
      const key = button.dataset.sortKey;
      const direction = sort === key + SORT_SEPARATOR + ASCENDING ? DESCENDING : ASCENDING;
      sort = key + SORT_SEPARATOR + direction;
      update();
    });
  }
  restore();
  void update();
}

document.querySelectorAll("[data-filter-root]").forEach(root => {
  try {
    initializeFilter(root);
  } catch (error) {
    failInitialization(root, error);
  }
});
