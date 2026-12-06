---
title: AI開発・プラットフォーム構築の技術支援
categories:
- AI・生成AI
- セキュリティ
- 技術支援
technologies:
- 生成AI
icon: shield-halved
layout: page
importance: 17
description: AI開発の脆弱性やプラットフォーム構築に関する技術支援。
permalink: /projects/ai-support/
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

- AI開発におけるセキュリティ上の脆弱性やプラットフォーム構築に関する相談対応・技術支援を実施。

[開発実績の一覧へ]({{ "/projects/" | relative_url }})
