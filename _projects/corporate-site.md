---
title: コーポレートサイト制作
categories:
- Web開発
technologies:
- WordPress
- WebARENA
icon: globe
layout: page
importance: 11
description: 企業サイトのデザイン設計から公開までを一貫して担当。
permalink: /projects/corporate-site/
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

- サイトのデザイン設計、コーディング、公開を実施。

[開発実績の一覧へ]({{ "/projects/" | relative_url }})
