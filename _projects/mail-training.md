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


## 使用技術

{{ page.technologies | join: '、' }}

## 担当業務・実装内容

- AdonisJS、Materializeなどを使用して20画面を開発。登録、更新、削除、照会機能を実装。
- node-scheduleを使用した定期レポートメールの送信処理を実装。
- oclifを使用し、メールおよび定期レポートメールを再送信するCLI（コマンドラインインターフェース）を実装。

[関連する職務経歴を見る]({{ '/career/' | relative_url }}#career-{{ page.career_id }})

[開発実績の一覧へ]({{ "/projects/" | relative_url }})
