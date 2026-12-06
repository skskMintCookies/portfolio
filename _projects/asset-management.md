---
title: 固定資産管理システム
categories:
- 業務システム開発
technologies:
- PHP
- SQL
- VBA
- PostgreSQL
icon: database
layout: page
importance: 9
description: 既存システムの分析と次期システムの要件定義。
permalink: /projects/asset-management/
career_id: asset-management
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

- PHP、VBA の既存ソースコードを解析して現行仕様・処理内容を把握。
- 機能の必要性と課題を整理し、顧客との協議を通じて次期システムの仕様策定・要件定義を実施。

[開発実績の一覧へ]({{ "/projects/" | relative_url }})
