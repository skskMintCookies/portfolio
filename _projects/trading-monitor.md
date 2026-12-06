---
title: アルゴリズム取引監視・分析システム
categories:
- Web開発
- バックエンド開発
- データ処理・分析
- AI・生成AI
technologies:
- React
- TypeScript
- Hono
- 生成AI
icon: chart-line
layout: page
importance: 15
description: EA（Expert Advisor）の稼働状況・取引情報を一元的に監視・分析するツール。
permalink: /projects/trading-monitor/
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

- 取引判断、注文・約定、ポジション、リスク、異常および稼働状況を監視・分析するツールを開発。
- AIツール、React/TypeScript、Honoを使用。

[開発実績の一覧へ]({{ "/projects/" | relative_url }})
