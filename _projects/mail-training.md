---
title: 標的型攻撃メール訓練支援サービス
categories:
- Web開発
- バックエンド開発
- セキュリティ
- 業務自動化・開発支援
technologies:
- JavaScript
- HTML
- CSS
- SQL
- AdonisJS
- Materialize
- oclif
- node-schedule
- PostgreSQL
icon: shield-halved
layout: page
importance: 8
description: 商用のメール訓練支援サービスの画面・定期処理・CLI開発。
permalink: /projects/mail-training/
career_id: mail-training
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

- 商用サービスの基本設計、詳細設計を担当。
- AdonisJS、Materialize 等で20画面を開発し、登録・更新・削除・照会機能を実装。
- node-schedule を利用した定期レポートメール送信処理を実装。
- oclif によるメール・定期レポートメール再送信のCLIコマンドを実装。

[開発実績の一覧へ]({{ "/projects/" | relative_url }})
