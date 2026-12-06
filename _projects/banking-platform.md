---
title: インターネットバンキング基盤更改
categories:
- 業務システム開発
- データ処理・分析
- 業務自動化・開発支援
technologies:
- Java
- PL/SQL
- SQL
- Oracle Database
- Tera Term
icon: database
layout: page
importance: 1
description: データベース基盤の更改に伴う動作検証と作業自動化。
permalink: /projects/banking-platform/
career_id: banking-platform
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

- Oracle Database 11g から 12c への移行作業を担当。
- 旧・新データベース上で SQL およびストアドプロシージャの動作を確認。
- Tera Term の自動ログインマクロを作成。

[開発実績の一覧へ]({{ "/projects/" | relative_url }})
