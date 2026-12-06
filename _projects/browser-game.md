---
title: ブラウザゲーム・Webアプリケーション
categories:
- Web開発
- ゲーム開発
- AI・生成AI
technologies:
- Python
- Flask
- Cloudflare Tunnel
- 生成AI
icon: gamepad
layout: page
importance: 14
description: ブラウザゲーム開発とローカルWebアプリケーションの外部公開。
permalink: /projects/browser-game/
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

- AIツールとPythonによるブラウザゲーム開発。
- ローカルのFlaskアプリケーションを開発し、Cloudflare Tunnelを利用して外部公開。

[開発実績の一覧へ]({{ "/projects/" | relative_url }})
