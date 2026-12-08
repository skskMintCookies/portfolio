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


## 使用技術

{{ page.technologies | join: '、' }}

## 担当業務・実装内容

- Java SEでCSVファイルの読み込み、データ加工、業務処理、ファイル出力を行うバッチ処理を開発。処理フロー、CSV入出力、データベースアクセス、ログ出力、異常発生時の処理方針を整理。
- Java I/O（java.io）とJava NIO.2（java.nio.file）を使用し、CSVファイルの読み書き、移動、配置、コピー、削除などのファイル操作を設計・実装。
- JDBCを用いてOracle Database 12cへの接続とSQLによるデータ取得、登録、更新処理を設計・実装。
- CSVファイルを介したサーバー間データ連携機能と、シェルスクリプトと連携するファイル処理を実装。
- Apache Log4jで処理開始、終了、処理結果、異常時のエラー情報を記録する機能を設計・実装。
- JUnitによる単体テストでファイル操作、データベースアクセス、業務処理、例外発生時の動作を検証。
- 画面のボタン操作でサーバー上のファイルをダウンロードする機能を設計・実装。

[関連する職務経歴を見る]({{ '/career/' | relative_url }}#career-{{ page.career_id }})

[開発実績の一覧へ]({{ "/projects/" | relative_url }})
