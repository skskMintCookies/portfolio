---
title: 映像制作・技術指導
categories:
- 映像制作・技術指導
- 技術支援
technologies:
- Adobe After Effects
- Adobe Illustrator
- Adobe Lightroom
- Adobe Photoshop
- Adobe Premiere Pro
icon: film
layout: page
importance: 18
description: 企業PR動画の制作・運用と動画編集技術の指導。
permalink: /projects/video-production/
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

- 企業PR動画の企画立案、制作、編集、公開を担当。
- 動画編集ソフトの操作方法と編集技術を指導。

[開発実績の一覧へ]({{ "/projects/" | relative_url }})
