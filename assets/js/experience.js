const experience = document.getElementById("development-experience");
const dateParts = new Intl.DateTimeFormat("ja-JP", {
  timeZone: "Asia/Tokyo", year: "numeric", month: "numeric"
}).formatToParts(new Date());
const year = Number(dateParts.find(part => part.type === "year").value);
const month = Number(dateParts.find(part => part.type === "month").value);
const startYear = Number(experience.dataset.startYear);
const startMonth = Number(experience.dataset.startMonth);
const years = year - startYear - Number(month < startMonth);
experience.textContent = `${years}年（${startYear}年${startMonth}月から）`;
