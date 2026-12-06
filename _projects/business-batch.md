---
title: 業務システム構築
categories:
- 業務システム開発
- バックエンド開発
- データ処理・分析
technologies:
- Java
- Java SE
- JavaScript
- HTML
- SQL
- シェルスクリプト
- JDBC
- Java I/O
- Java NIO.2
- JUnit
- Apache Log4j
- Oracle Database
icon: server
layout: page
importance: 5
description: CSVを利用する業務バッチ処理とサーバー間データ連携の設計・実装。
permalink: /projects/business-batch/
career_id: business-batch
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

- 処理フロー、CSV入出力、DBアクセス、ログ出力、異常時の処理方針を整理し、一連のバッチ処理を実装。
- Java I/O・Java NIO.2 によるCSV読み書きおよびファイル操作を設計・実装。
- JDBC と SQL によるデータ取得・登録・更新を設計・実装。
- CSVによるサーバー間連携とシェルスクリプトを組み合わせたファイル連携を実装。
- Apache Log4j による開始・終了・結果・エラーのログ出力を設計・実装。
- JUnit でファイル操作、DBアクセス、業務処理、例外時の動作を検証。
- サーバーに保管されたファイルの画面からのダウンロード機能を設計・実装。

[開発実績の一覧へ]({{ "/projects/" | relative_url }})
