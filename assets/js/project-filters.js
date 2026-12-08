const filters = document.getElementById("project-filters");
const categorySelect = document.getElementById("project-category");
const technologySelect = document.getElementById("project-technology");
const count = document.getElementById("project-count");
const projects = Array.from(document.querySelectorAll(".portfolio-project"), element => ({
  element,
  categories: JSON.parse(element.dataset.categories),
  technologyIds: JSON.parse(element.dataset.technologyIds)
}));
function filterProjects() {
  let visible = 0;
  for (const project of projects) {
    const matchesCategory = !categorySelect.value || project.categories.includes(categorySelect.value);
    const matchesTechnology = !technologySelect.value || project.technologyIds.includes(technologySelect.value);
    project.element.hidden = !(matchesCategory && matchesTechnology);
    if (!project.element.hidden) visible += 1;
  }
  count.textContent = `${visible}件 / ${projects.length}件`;
}
filters.addEventListener("change", filterProjects);
const requestedTechnology = new URLSearchParams(window.location.search).get("technology");
if (Array.from(technologySelect.options).some(option => option.value === requestedTechnology)) {
  technologySelect.value = requestedTechnology;
}
filterProjects();
filters.hidden = false;
