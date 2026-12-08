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


## 使用技術

{{ page.technologies | join: '、' }}

Oracle Databaseの使用バージョン：11g・12c。

## 担当業務・実装内容

- Apache POIのバージョン更新とFisshplateに代わるライブラリの調査・検討・選定・実装を担当。
- HTML、jQuery、Thymeleafなどを使用して全14画面のうち5画面を新規開発し、登録、更新、削除機能を実装。
- ソースコードとコーディング規約・設計書との相違に対応。
- データベースから取得したデータをXML形式で画面側に返すAPIと、TSV（タブ区切り）ファイルとして出力するAPIを実装。

[関連する職務経歴を見る]({{ '/career/' | relative_url }}#career-{{ page.career_id }})

[開発実績の一覧へ]({{ "/projects/" | relative_url }})
