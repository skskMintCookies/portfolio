---
title: 近距離通信対応カードゲームアプリ
category_ids:
- mobile
- game
- ai
technology_ids:
- flutter
- dart
- google-nearby-connections
- generative-ai
icon: mobile-screen-button
layout: project
importance: 13
description: Flutter・Dartを用いたカードゲームアプリの開発と、Google Nearby Connectionsによる近距離通信の利用。
permalink: /projects/nearby-card-game/
career_id: independent-activities
repository_url: https://github.com/skskMintCookies/shusousei
---

### 開発概要

専用の対戦サーバーやインターネット接続を必要としない、Android端末間の2人対戦型カードゲーム「酒相性（SHUSOUSEI）」を開発しました。

ゲームルール、対戦方法、起動方法は[README](https://github.com/skskMintCookies/shusousei/blob/main/README.md)に掲載しています。

### 設計・実装上の特徴

#### 不正なカード配置によるゲーム状態の不整合防止

両プレイヤーが提出したカードについて、それぞれの手札に存在するか、同じカードが複数の枠に配置されていないかを検証しています。

双方のカード配置が正常であることを確認してからゲーム状態を更新することで、一方のカード配置に問題があった場合に、もう一方の手札だけが消費されることを防いでいます。

[ゲームエンジンの実装](https://github.com/skskMintCookies/shusousei/blob/main/lib/server/engine/engine.dart#L118-L138)

#### 対戦相手への非公開情報の送信防止

ホスト端末は両プレイヤーの手札やカードの選択状況を管理しています。各プレイヤーには、自分の手札の内容と、対戦相手の手札の枚数やカードの選択状況を通知します。

対戦相手の手札の内容や選択途中のカード識別子は送信しません。非公開情報を受信側の画面で隠すのではなく、送信するデータに含めないことで、ゲームルールに基づく情報の公開範囲を通信処理の段階から制御しています。

[対戦状態の配信データ生成処理](https://github.com/skskMintCookies/shusousei/blob/main/lib/server/match_session/room_view.dart#L42-L114)

#### 対戦結果の演出時間とカード選択時間の分離

対戦結果が確定した直後に次のターンの制限時間を開始すると、カードの公開やダメージの演出中にも選択時間が消費されてしまいます。

試合が継続する場合は、両端末から演出完了通知を受け取ってから次のターンの制限時間を開始することで、演出にかかる時間に左右されず、双方のプレイヤーに所定のカード選択時間を確保しています。

演出完了通知にも待機期限を設け、通知が届かない場合に対戦の進行が停止し続けることを防いでいます。

[対戦セッション管理の実装](https://github.com/skskMintCookies/shusousei/blob/main/lib/server/match_session/room_match_service.dart#L301-L410)
