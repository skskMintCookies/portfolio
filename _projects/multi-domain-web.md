---
title: 通信・交通・娯楽関連システム開発
categories:
- Web開発
- バックエンド開発
- セキュリティ
technologies:
- Java
- JavaScript
- HTML
- CSS
- SQL
- Apache POI
- Apache Struts
- Bootstrap
- Hibernate
- jQuery
- JUnit
- MyBatis
- Spring Boot
- Thymeleaf
- MySQL
- Oracle Database
- XML
icon: server
layout: page
importance: 3
description: 通信システムの脆弱性対応、予約システム、採点結果保存機能に関する開発。
permalink: /projects/multi-domain-web/
career_id: multi-domain-web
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

- Apache POI の更新対応および既存ライブラリの代替技術の調査・比較・選定・実装。
- 全14画面のうち5画面の新規開発を担当し、登録・更新・削除機能を実装。
- チーム内のソースコードと設計書・コーディング規約の相違を解消。
- DB から取得したデータを XML に整形して返す API と、TSV ファイルを出力する API を実装。

[開発実績の一覧へ]({{ "/projects/" | relative_url }})
