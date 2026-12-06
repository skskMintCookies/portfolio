---
title: 行政関連システム改修・PSIRTシステム構築
categories:
- 業務システム開発
- Web開発
- セキュリティ
technologies:
- Java
- JavaScript
- HTML
- CSS
- シェルスクリプト
- Apache POI
- Apache Log4j
- jQuery
- Oracle Database
icon: globe
layout: page
importance: 6
description: 画面の仕様検討、基本設計、モックアップ作成および改修。
permalink: /projects/public-security/
career_id: public-security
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

- 10画面分の仕様検討・基本設計を担当。
- HTML、JavaScript 等で10画面分のモックアップを作成。
- Java 等を使用してWeb画面に新規項目を追加。

[開発実績の一覧へ]({{ "/projects/" | relative_url }})
