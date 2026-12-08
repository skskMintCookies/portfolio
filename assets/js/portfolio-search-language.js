const search = document.querySelector("ninja-keys");
if (search) {
  const sections = {
    Navigation: "ナビゲーション",
    Dropdown: "プロフィール",
    Posts: "ブログ記事",
    Projects: "開発実績",
    News: "お知らせ",
    Books: "書籍",
    Socials: "連絡先・外部サービス",
    Theme: "配色テーマ"
  };
  const actions = {
    "light-theme": { title: "ライトモード", description: "明るい配色に変更する" },
    "dark-theme": { title: "ダークモード", description: "暗い配色に変更する" },
    "system-theme": { title: "システム設定に従う", description: "端末の配色設定に合わせる" },
    "social-email": { title: "メール" }
  };
  customElements.whenDefined("ninja-keys").then(() => search.updateComplete).then(() => {
    search.placeholder = "サイト内を検索";
    if (Array.isArray(search.data)) {
      search.data = search.data.map(item => ({
        ...item,
        section: sections[item.section] || item.section,
        ...(actions[item.id] || {})
      }));
    }
    const footer = document.createElement("div");
    footer.slot = "footer";
    footer.className = "portfolio-search-help";
    footer.textContent = "Enter：選択　↑ ↓：移動　Esc：閉じる";
    search.append(footer);
  });
}
