---
title: クラウド型統合管理サービス
categories:
- Web開発
- 業務システム開発
- バックエンド開発
technologies:
- Java
- JavaScript
- HTML
- CSS
- SQL
- Bootstrap
- jQuery
- Spring Boot
- Thymeleaf
icon: cloud
layout: page
importance: 10
description: 商用クラウドサービスの設計・機能開発・仕様調整。
permalink: /projects/cloud-management/
career_id: cloud-management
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

- 基本設計、詳細設計、新規画面の開発および顧客との仕様調整を担当。
- 登録・更新・削除・照会・CSV出力機能を実装。
- 既存機能の不具合調査、原因分析、修正と動作確認を実施。

[開発実績の一覧へ]({{ "/projects/" | relative_url }})
