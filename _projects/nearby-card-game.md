---
title: 近距離通信対応カードゲームアプリ
categories:
- モバイルアプリケーション開発
- ゲーム開発
- AI・生成AI
technologies:
- Flutter
- Dart
- Google Nearby Connections
- 生成AI
icon: mobile-screen-button
layout: page
importance: 13
description: 近距離通信を利用するカードゲームアプリの開発。
permalink: /projects/nearby-card-game/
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

- AIツール、Flutter/Dart、Google Nearby Connectionsを利用したカードゲームアプリを開発。

[開発実績の一覧へ]({{ "/projects/" | relative_url }})
