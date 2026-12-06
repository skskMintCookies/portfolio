---
title: 売上・請求・入金管理基幹システム
categories:
- 業務システム開発
- Web開発
technologies:
- Java
- JavaScript
- HTML
- CSS
- シェルスクリプト
- Hibernate
- jQuery
- Thymeleaf
- Oracle Database
icon: database
layout: page
importance: 7
description: 売上・請求・入金処理を支える基幹システムのマスタ管理機能開発。
permalink: /projects/core-accounting/
career_id: core-accounting
---

<p><i class="fa-solid fa-{{ page.icon }}" aria-hidden="true"></i> {{ page.categories | join: '・' }}</p>

{% if page.career_id %}
{% assign career = site.data.cv.cv.sections.Experience | where: 'project_id', page.career_id | first %}
- 参画期間：{{ career.start_date }} ～ {{ career.end_date }}
- 担当役割：{{ career.position }}
{% for fact in career.highlights %}- {{ fact }}
{% endfor %}
{% endif %}

## 使用技術

{{ page.technologies | join: '、' }}

## 担当業務・実装内容

- チームリーダーとして進捗管理とプログラマの支援を担当。
- HTML、jQuery、Thymeleaf 等を用いた5画面の新規開発。登録・更新・削除・照会を実装。
- 仕様書レビューを通じた妥当性確認、不備・矛盾・課題の抽出および改善提案。

[開発実績の一覧へ]({{ "/projects/" | relative_url }})
