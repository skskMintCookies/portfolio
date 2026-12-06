---
title: ブラウザ拡張機能開発
categories:
- Web開発
- 業務自動化・開発支援
- AI・生成AI
technologies:
- JavaScript
- 生成AI
icon: puzzle-piece
layout: page
importance: 16
description: JavaScriptによるブラウザ拡張機能開発。
permalink: /projects/browser-extension/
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

- AIツールとJavaScriptを利用したブラウザ拡張機能を開発。

[開発実績の一覧へ]({{ "/projects/" | relative_url }})
