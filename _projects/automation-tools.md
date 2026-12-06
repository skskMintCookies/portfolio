---
title: 業務自動化・開発支援ツール
categories:
- 業務自動化・開発支援
- AI・生成AI
technologies:
- AutoHotkey v2
- 生成AI
icon: gears
layout: page
importance: 12
description: AI開発支援ツールとAutoHotkey v2を活用したツール開発。
permalink: /projects/automation-tools/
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

- AIツールとAutoHotkey v2を用いたツール開発。

[開発実績の一覧へ]({{ "/projects/" | relative_url }})
