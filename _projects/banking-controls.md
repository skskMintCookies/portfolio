---
title: インターネットバンキング取引制限機能開発
categories:
- Web開発
- 業務システム開発
technologies:
- Java
- JavaScript
- HTML
- CSS
- jQuery
- JSP
- Oracle Database
icon: globe
layout: page
importance: 2
description: 取引制限に関するWeb画面の開発・改修。
permalink: /projects/banking-controls/
career_id: banking-controls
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

- HTML、CSS、JavaScript、jQuery、JSP による画面開発・改修。
- 取引制限機能のポップアップ表示を実装。
- ボタン制御および画面操作に応じた動作制御を実装。

[開発実績の一覧へ]({{ "/projects/" | relative_url }})
