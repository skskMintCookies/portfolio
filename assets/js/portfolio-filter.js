const SORT_PARAMETER = "sort";
const KEYWORD_PARAMETER = "q";
const SORT_SEPARATOR = ":";
const ASCENDING = "asc";
const DESCENDING = "desc";
const collator = new Intl.Collator("ja", { numeric: true, sensitivity: "base" });
const normalize = value => value.normalize("NFKC").toLocaleLowerCase("ja").trim();

function initializeFilter(root) {
  const form = root.querySelector("[data-filter-controls]");
  const inputs = Array.from(form.elements).filter(element => element.name);
  const keyword = inputs.find(input => input.name === KEYWORD_PARAMETER);
  const facets = inputs.filter(input => input !== keyword);
  const count = form.querySelector("[data-filter-count]");
  const empty = root.querySelector("[data-filter-empty]");
  const template = root.querySelector("template[data-filter-template]");
  const paged = root.querySelector("[data-filter-paged]");
  const matches = root.querySelector("[data-filter-matches]");
  const sortButtons = Array.from(root.querySelectorAll("[data-sort-key]"));
  const defaultSort = root.dataset.defaultSort || "";
  let sort = defaultSort;
  let records = [];
  let loaded = false;

  function collectRecords(container) {
    return Array.from(container.querySelectorAll("[data-filter-record]")).map(element => ({
      element,
      keywords: normalize(element.dataset.filterKeywords || element.textContent),
      facets: JSON.parse(element.dataset.filterValues),
      sortValues: JSON.parse(element.dataset.sortValues || "{}")
    }));
  }

  function loadRecords() {
    if (loaded) return;
    if (template) matches.append(template.content.cloneNode(true));
    records = collectRecords(template ? matches : root);
    loaded = true;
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
    if (!sort) return;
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
  }

  function apply() {
    const terms = normalize(keyword.value).split(/\s+/u).filter(Boolean);
    const selected = facets.filter(input => input.value);
    const active = terms.length > 0 || selected.length > 0;
    if (template) {
      paged.hidden = active;
      matches.hidden = !active;
      if (!active) {
        const total = Number(root.dataset.filterTotal);
        count.textContent = total + "件 / " + total + "件";
        empty.hidden = total !== 0;
        return;
      }
    }
    loadRecords();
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

  function update() {
    apply();
    syncUrl();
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
  apply();
  form.hidden = false;
}

document.querySelectorAll("[data-filter-root]").forEach(initializeFilter);
