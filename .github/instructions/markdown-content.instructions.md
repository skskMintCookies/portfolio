# Markdown Content Instructions (v1.x)

Scope: `_pages/**`, `_posts/**`, `_projects/**`, `_news/**`, `_teachings/**`, `_books/**`

## Guidance

- Keep starter content examples aligned with pluginized v1 behavior.
- Do not document runtime implementation details as starter-owned unless they truly are.
- When content depends on a plugin feature, ensure plugin wiring exists in `_config.yml` and `Gemfile`.

## ポートフォリオ固有の分類規則

- ブログ記事の `categories` には `_data/blog_categories.yml` に定義された日本語カテゴリから主題に対応するものを指定する。分類語彙を追加する場合は、同じ意味の既存カテゴリがないことを確認してから定義を追加する。
- `tags` は記事の具体的な論点、製品、技術を表す。一般概念は日本語、製品・技術の名称は正式名称とし、同義語や表記ゆれを増やさない。
- 実際のカテゴリ・タグの一覧とアーカイブはJekyllの投稿メタデータから生成する。カテゴリの定義一覧は執筆時の分類語彙として管理し、公開中の記事一覧を別のデータファイルへ転載しない。
- 開発実績の `technology_ids` は `_data/skills.yml` の `technologies` のキーを参照する。表示名称の定義を個別の実績メタデータへ複製しない。
- 技術分類は技術・製品そのものの種類を基準とし、用途による分類は開発実績のカテゴリで扱う。`technologies` の `category_id` は `categories` のキーを参照する。カテゴリ名称は `categories` にのみ定義する。

- 開発実績の `category_ids` は `_data/project_categories.yml` のキーを参照する。カテゴリは案件の対象・活動分野を表し、複数分野に該当する場合は複数指定する。表示名称は定義ファイルでのみ管理する。
- 一覧ページの検索は共通の `portfolio-filter.liquid` と `portfolio-filter.js` を使用する。検索対象のキーワード・分類は公開データから生成し、HTML要素を文字列に変換して再構築しない。通常のリンク・カード・ボタンの役割を区別し、ページヘッダーには共通レイアウトを使用する。

- al-folioの標準のカード、ナビゲーション、テーブル、リンク、テーマ変数を優先する。記事タイトルは本文色、日付・タグ・カテゴリは補助情報色とし、ホバー・フォーカス時にテーマカラーを適用する。用途の異なるリンクを広範囲のセレクタで一律に上書きしない。
- ブログの公開日はJekyllのタイムゾーン設定（Asia/Tokyo）に従う。記事一覧・詳細の分類と日付は共通インクルードを利用し、要素間隔はCSSで管理する。
- ブログの通常閲覧には既存ページネーションを利用し、検索時はJekyllが生成する共通の記事一覧資産を読み込む。ページごとに全記事の検索用HTMLを複製しない。

## Validation

Use the validated command set in `AGENTS.md`.
