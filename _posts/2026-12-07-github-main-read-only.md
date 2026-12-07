---
layout: post
title: "GitHubでmainブランチを読み取り専用にする方法"
date: 2026-12-07
description: "Classic branch protection rulesとRulesetsを比較し、管理者を含む更新・削除の禁止、迂回権限、適用範囲、設定手順と方式選択の根拠を解説します。"
categories:
  - 開発環境・開発ツール
tags:
  - Git
  - GitHub
---

GitHubで開発を続けながら、`main` ブランチだけを変更できない状態にしたいことがあります。例えば、別のブランチで開発を進めつつ、`main` を確定済みのソースコードの参照先として維持する運用です。

GitHubには、そのために利用できる二つの標準機能があります。従来の Classic branch protection rules と、Rulesets です。設定名が異なるだけでなく、制限の定義方法、管理者の扱い、複数のルールの合成方法にも違いがあります。

本記事では、GitHub.com のリポジトリ単位のブランチ保護を対象に、両方式の仕様、設定手順、操作ごとの結果、選択の判断基準を整理します。公式仕様の確認日は2026年12月7日です。

## 1. 読み取り専用の定義と対象範囲

### 1.1 保護する対象は何か

Gitのブランチは、特定のコミットを指す参照（ref）です。GitHub上の `main` は、Gitの参照名では `refs/heads/main` に相当します。通常のPushやPull Requestのマージは、この参照を別のコミットに進める操作です。Force Pushでは、既存のコミットを祖先としないコミットへの更新も要求できます。ブランチ削除は参照そのものを取り除く操作です。

したがって、ブランチの読み取り専用化は、ファイルの属性を一つずつ変更することではなく、GitHub上の対象参照の更新と削除を拒否することとして定義します。

| 要件 | 求める状態 |
| --- | --- |
| 保護対象 | 名前が `main` のブランチのみ |
| 閲覧・取得 | 既存のアクセス権限に従って許可 |
| 更新 | 直接Push、Force Push、PRのマージなどを拒否 |
| 削除 | ブランチ自体の削除を拒否 |
| 操作主体 | 管理者、通常の開発者、書き込み権限を持つ自動化も例外にしない |
| 他ブランチ | この保護によっては制限しない |
| 適用期間 | 保護設定が有効である間 |

ここでいう読み取り専用は、将来にわたって管理者が設定を変更できないことや、ローカル環境に取得したソースコードを編集できないことを意味しません。

### 1.2 どのレイヤーで制御するのか

| レイヤー | 責務 |
| --- | --- |
| ローカルGit | 作業ツリー、コミット、ローカルブランチを操作する |
| リポジトリのアクセス権限 | 閲覧、書き込み、管理などの権限を定義する |
| GitHubのブランチ保護 | 対象参照に対して要求された操作を制限する |
| ルールの管理権限 | 保護設定の作成・編集・解除を管理する |

Git CLI、GitHubのWeb画面、REST API、GitHub Apps、GitHub Actionsは操作の入口が異なります。しかし、いずれも最終的にGitHub上の `main` を更新するなら、対象に適用される保護条件が関係します。Actionsのワークフローに書き込み権限を付与するだけで、ブランチ保護の例外が付与されるわけではありません。

これは権限と操作制限の論理的な関係であり、GitHubの非公開サーバー実装における検査順序を示すものではありません。

## 2. 利用できる方式と採用条件

比較基準は、対象範囲、更新・削除の禁止、例外権限、ルールの管理方法です。

| 方式 | 制御内容 | 今回の要件 |
| --- | --- | --- |
| Classic branch protection rules の Lock branch | ブランチのロック | 適合 |
| Branch ruleset の Restrict updates / Restrict deletions | 更新と削除の制限 | 適合 |
| Require a pull request before merging | PR経由の更新を要求 | 不適合 |
| Block force pushes のみ | 非fast-forward更新を制限 | 不適合 |
| 削除禁止のみ | 参照の削除を制限 | 不適合 |
| リポジトリのアーカイブ | リポジトリ全体の読み取り専用化 | 対象範囲が不適合 |

PRの必須化は、レビュー済みの変更を反映するための規則です。レビューやCIの成功は更新を許可するための条件であり、更新自体を禁止する規則ではありません。また、Force Pushを禁止しても通常のfast-forward更新は成立します。リポジトリをアーカイブすれば他のブランチでの開発まで制限されます。

### 2.1 契約プランと設定権限

GitHub.com における Classic の保護ブランチとリポジトリ単位の Branch ruleset の利用条件は、公式資料 [1][2][3] に従うと次のとおりです。

| プラン | Public | Private |
| --- | --- | --- |
| GitHub Free（個人） | 対応 | 非対応 |
| GitHub Free（Organization） | 対応 | 非対応 |
| GitHub Pro（個人） | 対応 | 対応 |
| GitHub Team（Organization） | 対応 | 対応 |
| GitHub Enterprise Cloud | 対応 | 対応 |

これは基本的なブランチ保護の比較です。組織横断の管理、Push ruleset、メタデータ制限、Evaluateなどの追加機能について同じ利用条件を保証する表ではありません。設定にはリポジトリの管理権限、または該当するカスタムロールのルール編集権限が必要です。

## 3. Classic branch protection rules で設定する

### 3.1 設定画面を開く

- 対象リポジトリを開き、`Settings` を選択します。
- `Code, planning, and automation` の `Branches` を開きます。
- `Branch protection rules` の `Add classic branch protection rule` を選択します。
- 既に `main` 専用のルールが存在する場合は、そのルールの `Edit` を使用します。

### 3.2 対象と制限を設定する

| 設定項目 | 設定値 |
| --- | --- |
| Branch name pattern | `main` |
| Lock branch | 有効 |
| Do not allow bypassing the above settings | 有効 |
| Allow fork syncing | 無効 |
| Allow force pushes | 無効 |
| Allow deletions | 無効 |

新規ルールの場合、読み取り専用化のためにレビュー、署名、ステータスチェック、デプロイなどの条件を別途要求する必要はありません。既存ルールを編集する場合、読み取り専用化と関係のない既存の条件まで変更する必要はありません。

最後に新規作成では `Create`、編集では `Save changes` を選択します。[1][2]

### 3.3 各設定を選ぶ理由

`Lock branch` は対象ブランチの更新と削除を制限します。削除だけを禁止してもブランチの内容は変わり得るため、更新禁止を含むロックを使用します。

`Do not allow bypassing the above settings` は、保護条件そのものを追加するのではなく、管理者やブランチ保護を迂回できるカスタムロールへの適用除外をなくす設定です。個人開発のリポジトリで自分が管理者である場合にも、通常の操作で自分自身が保護を迂回しないという要件があります。

`Allow fork syncing` は、フォーク元からの同期を許可するための例外です。同期でも対象ブランチが更新されるため、今回は許可しません。

`Allow force pushes` と `Allow deletions` は有効にしません。ロックに加えて別途更新や削除を許可する設定を導入する理由がないためです。

## 4. Lock branch と迂回禁止はなぜ別の設定なのか

### 4.1 制限内容と適用範囲

| 設定 | 定義するもの | REST APIでの対応 |
| --- | --- | --- |
| Lock branch | 何を禁止するか | `lock_branch` |
| Do not allow bypassing the above settings | 誰に制限を適用するか | `enforce_admins` |

GitHubの保護ブランチの公式仕様では、管理者や保護を迂回できるカスタムロールは、通常の保護条件の適用対象外となる場合があります。後者の設定を有効にして、その適用除外をなくします。[1][4]

他の制限がなく、書き込み権限を持つ主体を前提とした組み合わせは次のように整理できます。

| Lock branch | 迂回禁止 | 通常の開発者の更新 | 管理者の更新 |
| --- | --- | --- | --- |
| 無効 | 無効 | 許可 | 許可 |
| 無効 | 有効 | 許可 | 許可 |
| 有効 | 無効 | 拒否 | 管理者にも適用される構成とはいえない |
| 有効 | 有効 | 拒否 | 拒否 |

この表は設定の意味から導いたものです。Lock branch単独で管理者が必ずPushできるという個別の実測結果を示すものではありません。管理者まで制限するという要件に対しては、ロック固有の挙動に依存せず、公式に定義された適用範囲の設定を使用します。

### 4.2 具体例：個人開発での誤操作

作業ブランチに対してPushするつもりが、送信先を `main` にしてしまった場合を考えます。

```bash
git push origin HEAD:main
```

ローカルのHEADとGitHub上の `main` が異なるコミットを指し、Pushが実際に更新を要求する場合、ロックと迂回禁止を有効にした構成では管理者である自分の更新も拒否されます。変更がない場合のPushは更新要求ではないため、コマンドの終了結果だけで保護の成否を判定してはいけません。

一方、作業ブランチへのPushはそのブランチに別の制限がない限り継続できます。リポジトリ全体の書き込み権限を取り上げる必要はありません。

### 4.3 具体例：Pull Request とCIを必須にする場合

読み取り専用化とは別の目的で `Require a pull request before merging` を設定した場合も、管理者への適用範囲は問題になります。管理者の迂回を許せば、PRを必須にしても管理者の直接Pushを排除する構成にはなりません。

また、`Require status checks to pass before merging` でCIの成功を条件にする場合は、次の違いが生じます。

| 主体とCI結果 | 迂回禁止が無効 | 迂回禁止が有効 |
| --- | --- | --- |
| 通常の開発者・成功 | マージ可 | マージ可 |
| 通常の開発者・失敗 | マージ不可 | マージ不可 |
| 管理者・成功 | マージ可 | マージ可 |
| 管理者・失敗 | 権限による迂回の余地 | マージ不可 |

他のマージ条件を満たしていることを前提とした比較です。CIの成功を必須にする場合には、管理者にも同じ条件を適用するのか、特権による例外を認めるのかを決める必要があります。

### 4.4 迂回と設定変更は異なる

保護設定を変更する権限を持つ管理者は、迂回禁止が有効であっても保護設定を編集できます。

- 迂回：保護を有効にしたまま、制限に反する操作を実行する。
- 設定変更：保護条件そのものを変更してから操作する。

今回禁止するのは前者です。後者まで制限したい場合は、リポジトリ単位の保護設定だけでは足りず、設定管理権限の分離や、組織側から管理される規則を別の要件として設計する必要があります。

## 5. Rulesets で同じ制限を実現する

### 5.1 Rulesetの構成要素

Rulesetは、名称、適用状態、対象条件、制限項目、例外主体を持つ規則の集合です。Classicのロックと異なり、参照の作成、更新、削除を独立した規則として扱います。

| Classic の設定 | Rulesets の対応 |
| --- | --- |
| Branch name pattern: main | Target branches: Include by pattern / main |
| Lock branch | Restrict updates と Restrict deletions |
| Do not allow bypassing the above settings | Bypass list に例外を登録しない |
| Allow fork syncing を無効 | 上流との同期を許可しない |
| Allow force pushes を無効 | Block force pushes |
| 保護の適用 | Enforcement status: Active |

これは今回の操作要件に対する対応関係です。両機能のすべての内部仕様が同一という意味ではありません。

### 5.2 設定画面を開く

- 対象リポジトリの `Settings` を開きます。
- 左側の `Code, planning, and automation` から `Rulesets`、続いて `Rulesets` を選択します。
- `New ruleset` から `New branch ruleset` を選択します。

`New tag ruleset` はタグ、`New push ruleset` はPushされるファイル等の制限を扱うため、今回の参照単位の要件にはBranch rulesetを使用します。[3][5]

### 5.3 名称と適用状態を設定する

| 設定項目 | 設定値 |
| --- | --- |
| Ruleset name | `main-read-only` |
| Enforcement status | `Active` |

名称はルールを識別するラベルであり、対象ブランチを決定するものではありません。

適用状態には `Active` と `Disabled` があり、対応するEnterprise Cloudの機能では `Evaluate` も利用できます。Disabledは規則を強制しない状態であり、Evaluateも違反操作を拒否する状態ではありません。設定を保存するだけでは要件を満たさないため、Activeを選択します。

### 5.4 Bypass listを空にする

例外主体は登録しません。画面に既に例外が登録されている場合は、今回のルールに例外が残らないよう確認します。

選択可能な主体はリポジトリの種類やプランに応じて異なります。例えばリポジトリ管理者、OrganizationやEnterpriseの所有者、WriteやMaintainなどのロール、チーム、GitHub Apps、Dependabotが対象になり得ます。[5]

例外を登録するという操作は、既存のアクセス権限を与える操作ではなく、その主体が対象Rulesetの制限を迂回することを認める操作です。全員の更新を拒否するなら、管理者を含めて登録しない必要があります。

### 5.5 Target branchesを設定する

- `Add a target` を選択します。
- `Include by pattern` を選択します。
- パターンに `main` を入力し、追加を確定します。
- ほかのブランチを含む条件がないことを確認します。

| 指定方法 | 対象の決まり方 |
| --- | --- |
| Include by pattern: main | 名前がmainのブランチ |
| Include default branch | その時点のデフォルトブランチ |
| Include all branches | 全ブランチ |

デフォルトブランチを `develop` に変更した場合、Include default branchでは保護対象も変化します。今回はデフォルトブランチという役割ではなく、`main` という名前を固定して保護するため、Include by patternを採用します。

ワイルドカードも使用しません。複数のブランチを対象にする意図がないためです。

### 5.6 Branch protections を設定する

| 設定項目 | 設定値 | 理由 |
| --- | --- | --- |
| Restrict creations | 無効 | 既存のmainの作成制限は今回の要件に含めない |
| Restrict updates | 有効 | 参照の更新を禁止する |
| Restrict deletions | 有効 | 参照の削除を禁止する |
| Block force pushes | 有効 | Force Push禁止の設定を維持する |
| フォーク元との同期許可（表示される場合） | 無効 | 同期による更新の例外を設けない |
| その他の制限 | 新規ルールでは追加しない | 更新禁止の成立に不要 |

Restrict updatesと空のBypass listによって通常のPushもForce Pushも拒否されるため、今回の設定におけるBlock force pushesは論理上重複します。ただしClassicの既定のForce Push禁止と対応させ、画面の設定を維持する構成として有効を選びます。これは読み取り専用化の必須条件を増やすという意味ではありません。将来Restrict updatesだけを解除したときにはForce Push禁止が独立して残ります。

Restrict creationsは、対象参照が存在しないときの作成を制限するものです。既存のmainを更新・削除できないことと、mainが存在しない場合の作成を禁止することは別要件です。

フォークの上流からの同期については、REST APIの `update_allows_fetch_and_merge` を `false` とする構成です。UI上の追加項目の有無は実際のリポジトリで確認します。[6][7]

最後に `Create` を選択します。Activeで作成したRulesetは作成時から適用されます。

### 5.7 REST API上の設定の表現

以下は設定値の対応を確認するための Branch ruleset のJSON例です。実際にリポジトリを更新するためのコマンドではありません。

```json
{
  "name": "main-read-only",
  "target": "branch",
  "enforcement": "active",
  "bypass_actors": [],
  "conditions": {
    "ref_name": {
      "include": ["refs/heads/main"],
      "exclude": []
    }
  },
  "rules": [
    {
      "type": "update",
      "parameters": {
        "update_allows_fetch_and_merge": false
      }
    },
    {
      "type": "deletion"
    },
    {
      "type": "non_fast_forward"
    }
  ]
}
```

UIのパターン `main` は、REST APIでは完全な参照名 `refs/heads/main` で表現しています。空の `bypass_actors` は例外なし、`enforcement: active` は強制適用を表します。各規則の型は公式REST API仕様 [7] に対応しています。

## 6. 設定後に何ができるか

次の表は、既存のアクセス権限を持ち、ほかの保護条件を考慮する必要がない場合について、前述の設定から導いた期待動作です。実環境での個別の操作を測定した結果ではありません。

| 操作 | Classic | Rulesets |
| --- | --- | --- |
| mainの閲覧・Clone・Fetch・Pull | 許可 | 許可 |
| ローカルmainへのコミット | 許可 | 許可 |
| mainを起点とする別ブランチの作成 | 許可 | 許可 |
| 別ブランチへのPush | 許可 | 許可 |
| mainへの直接Push | 拒否 | 拒否 |
| mainへのForce Push | 拒否 | 拒否 |
| mainを対象とするPRの作成 | 許可 | 許可 |
| mainを更新するPRのマージ | 拒否 | 拒否 |
| Web画面・APIからmain上のファイルを変更 | 拒否 | 拒否 |
| mainブランチの削除 | 拒否 | 拒否 |
| 管理者によるmainの更新 | 拒否 | 拒否 |
| App・Actionsによるmainの更新 | 拒否を意図 | 拒否 |
| ルール編集権限者による保護設定の変更 | 許可 | 許可 |

Classicの自動化主体の欄は、保護の例外を設けない構成での期待動作です。実際の認証主体や権限ごとのサーバー挙動は別途確認が必要です。

PRを作成することと、PRをマージして対象参照を更新することは異なる操作です。読み取り専用のmainを比較対象として利用したり、変更案のPRを作成したりすることは、この制限自体とは矛盾しません。

なお、どちらの方式もmainだけの閲覧禁止や、取得済みソースコードの改変禁止を提供する機能ではありません。

## 7. ClassicとRulesetsの機能比較

記号の意味は、対応＝専用の設定で実現、条件付き＝プラン・対象・設定方法に制約、非対応＝その方式に専用設定がない、です。GitHub Actions等を追加して実現する独自の仕組みは比較対象外とします。

| 機能 | Classic | Rulesets |
| --- | --- | --- |
| 読み取り専用化・削除禁止 | 対応 | 対応 |
| Force Push禁止 | 対応 | 対応 |
| 対象参照の作成制限 | 条件付き | 対応 |
| PR・レビュー・CI成功の必須化 | 対応 | 対応 |
| 署名付きコミットの必須化 | 対応 | 対応 |
| マージ方式の規則単位の指定 | 条件付き | 対応 |
| 管理者への制限適用 | 対応 | 対応 |
| 特定主体への例外 | 条件付き | 対応 |
| 一つのブランチへの複数ルール合成 | 非対応 | 対応 |
| 複数パターンの指定・対象の除外 | 条件付き | 対応 |
| ルールの名称 | 非対応 | 対応 |
| 定義を保ったまま全体を無効化 | 非対応 | 対応 |
| JSONのインポート・エクスポート | 専用機能なし | 対応 |
| 読み取り権限での規則一覧確認 | 同等の専用機能なし | 対応 |
| タグの保護 | 非対応 | 対応 |
| 複数リポジトリへの組織単位の適用 | 非対応 | 条件付き |
| コミットメタデータ・ブランチ名の制限 | 非対応 | 条件付き |
| ファイルパス・拡張子・サイズのPush制限 | 非対応 | 条件付き |
| ロック時のFork同期 | Allow fork syncing | 更新規則に対応するAPIパラメーターあり |

RulesetsはBranch、Tag、Pushなどの種類を持ちます。表中の機能がすべて一つのBranch rulesetで利用できるわけではありません。例えばファイルに対するPush制限は対応プランのPush rulesetで扱います。Classicにもアクセス権限や個別の保護条件による例外設定が存在するため、すべての例外制御が不可能と解釈してはいけません。[1][3][5][6][7][8]

### 7.1 共通ルールと個別ルールの合成

例えば、すべての開発ブランチでForce Pushを禁止し、mainは更新禁止、developはPR必須とする場合を考えます。

Classicでは、一つのブランチに有効となるClassicルールは一つです。完全一致する名前の規則はパターン規則に優先するため、main専用・develop専用の規則にも必要な共通条件をそれぞれ含めなければなりません。単に共通ルールと個別ルールを作成するだけでは、両者が合成されるわけではありません。

Rulesetsでは、例えば次のように責務を分けられます。

| Rulesetの例 | 対象 | 制限 |
| --- | --- | --- |
| common-no-force-push | 全ブランチ | Block force pushes |
| main-read-only | main | 更新・削除禁止 |
| develop-pull-request | develop | PR必須 |

対象に一致する複数の有効な規則が合成されるため、共通条件の定義を各規則へ複製せずに管理できます。同じ種類の規則に異なる制限値がある場合は、より厳しい条件が適用されます。[2][3]

これは複数ルールを必要とする場合の構成例であり、今回のmain読み取り専用化だけのために追加のルールを作る必要はありません。

### 7.2 例外を特定の自動化主体に限定する場合

仮にmainの通常更新は禁止し、リリース専用GitHub Appだけに更新を認めるという別要件が生じた場合を考えます。

ClassicにはOrganizationリポジトリを対象としたPush主体の制限などがありますが、Lock branch専用のApp別ロック例外を設定する仕組みとは異なります。

Rulesetsでは、更新禁止のRulesetに対象Appの迂回を登録する構成を検討できます。利用できる主体や迂回モードはプランとルールの種類に依存します。

| 迂回モード（選択できる場合） | 直接Pushによる迂回 | PR経由の迂回 |
| --- | --- | --- |
| Always allow | 認める | 認める |
| For pull requests only | 認めない | 認める |

PR限定の迂回は、例外主体にもPRの作成を要求したい場合に利用します。

迂回対象は原則としてそのRuleset全体です。更新だけを例外にし、削除は禁止したいなら、更新禁止と削除禁止を別々のRulesetに定義し、更新側だけに例外を登録する構成にする必要があります。どちらの場合も対象Appに元々必要なアクセス権限があることが前提です。

今回は自動化への更新例外も不要なので、Rulesetを分割せず、Bypass listを空にする構成を採用します。

### 7.3 保護対象の広がり

Branch rulesetはブランチ、Tag rulesetはタグを対象にします。例えば、公開済みのリリースタグの更新や削除を禁止する場合はTag rulesetが適しています。

対応プランのPush rulesetでは、ファイル拡張子、パス、パス長、ファイルサイズなどに基づく制限が可能です。対応するメタデータ規則では、コミットメッセージやブランチ名の形式も制限できます。

これらは機能の違いを示す例です。mainを読み取り専用にするための追加設定ではありません。

### 7.4 定義の保持と有効・無効の切り替え

リリースのために将来mainを一時的に更新する運用では、Classicはロックなどの個別設定を変更して更新後に戻す必要があります。

Rulesetsは定義を保持したままActiveとDisabledを切り替えられます。ただしDisabledにしても、そのブランチを対象とする他のRulesetやClassicルールは引き続き適用されます。単一のRulesetを無効にしたことは、すべての更新条件が解除されたことを意味しません。

この機能は将来の運用変更に対する管理方式の違いであり、現在の読み取り専用の要件を満たすためにロック解除を繰り返す必要はありません。

### 7.5 両方を設定した場合

ClassicとRulesetsは併用できます。例えばClassicがPRを必須とし、RulesetsがCI成功を必須とするなら、両方の条件を満たした更新が必要になります。一方の規則が許可していても、適用される他の規則が拒否すれば更新は成立しません。

読み取り専用化の同じ要件を二重に定義する理由はありません。設定変更時に片方を見落とすと、意図した動作に戻らないためです。

## 8. 設定の確認方法

### 8.1 設定値と適用先の確認

Rulesetsを作成した後は、Rulesets一覧で対象の名称、Active、対象パターン、例外の有無、更新・削除規則を確認します。ルールが存在するという事実だけでは、実際に対象へ適用されていることの根拠にはなりません。

REST APIでも次の読み取り用エンドポイントから確認できます。[7]

```bash
gh api repos/OWNER/REPOSITORY/rules/branches/main
```

OWNERとREPOSITORYは実際の所有者名とリポジトリ名に置き換えます。これはGitHub CLIで認証済みであることを前提とし、参照を更新しない確認操作です。対象ブランチに適用される有効なRulesetsの規則が返りますが、Classicの保護状態を網羅するエンドポイントではありません。

個別のRuleset定義を確認する場合は、規則のIDを指定します。

```bash
gh api repos/OWNER/REPOSITORY/rulesets/RULESET_ID
```

迂回主体の詳細は、呼び出し元が必要な管理権限を持たない場合には返らないことがあります。応答に項目がないことを、空のリストと同一視してはいけません。管理権限のある画面での設定確認と区別します。

Classicの保護設定については、必要な管理権限を持つ認証主体で次のエンドポイントを使用します。[4]

```bash
gh api repos/OWNER/REPOSITORY/branches/main/protection
```

### 8.2 操作による受入確認

設定の確認と動作確認は別です。実際のリモート参照を意図せず変更しないよう、動作試験には同じ規則を設定した検証用リポジトリを使用します。

| 確認対象 | 試験内容 | 合格条件 |
| --- | --- | --- |
| 読み取り | mainをFetchする | 既存の読み取り権限で取得できる |
| 通常更新 | 異なるコミットへのPush | 拒否され、参照が変わらない |
| Force Push | 非fast-forward更新を要求 | 拒否され、参照が変わらない |
| PR | mainを更新するPRをマージ | 拒否され、参照が変わらない |
| 削除 | main相当の検証対象参照の削除 | 拒否され、参照が存在する |
| 例外 | 管理者・書き込み権限を持つApp等で更新を要求 | 各主体の更新が拒否される |
| 対象外 | 別の作業ブランチにPush | 他の規則に違反しなければ成功する |

デフォルトブランチの削除は別の理由でも拒否され得ます。削除規則そのものを確認する場合は、検証対象をデフォルトブランチではない参照にして、権限や他の制限による拒否と区別します。

コマンドが失敗したという事実だけで、意図したルールが働いたとは断定しません。更新前後のコミットID、拒否理由、実行主体、対象に適用された規則を照合します。

## 9. 根拠資料と確認範囲

以下はGitHubが公開する仕様資料です。設定値と機能の説明は公式ドキュメントおよびREST API契約を優先し、正式リリース情報は提供経緯の確認に使用しました。

- [1] [About protected branches](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches) — ロック、管理者への適用、Force Push・削除の制限。
- [2] [Managing a branch protection rule](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/managing-a-branch-protection-rule) — Classicの操作手順とパターンの優先順位。
- [3] [About rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets) — 利用条件、適用状態、複数規則の合成。
- [4] [REST API endpoints for protected branches](https://docs.github.com/en/rest/branches/branch-protection) — Classicの設定値と取得API。
- [5] [Creating rulesets for a repository](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/creating-rulesets-for-a-repository) — Rulesetsの設定手順、対象と迂回主体。
- [6] [Available rules for rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets) — 作成、更新、削除、Force Pushなどの制限。
- [7] [REST API endpoints for rules](https://docs.github.com/en/rest/repos/rules) — RulesetsのJSON契約と有効な規則の取得API。
- [8] [GitHub Enterprise Cloud: Creating rulesets for a repository](https://docs.github.com/en/enterprise-cloud@latest/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/creating-rulesets-for-a-repository) — Evaluateと契約プランに依存する機能。
- [9] [Repository Rules are generally available](https://github.blog/changelog/2023-07-24-repository-rules-are-generally-available/) — 2023年7月24日の正式提供告知。
- [10] [GitHub Docsの公開ソース](https://github.com/github/docs) — 公式ドキュメントの原稿。

2023年の正式提供告知と2026年12月7日に参照した公式仕様を区別して使用しています。公式ページの最終改訂日は確認できていません。また、GitHubサーバー側の非公開の保護実装、各アカウントでの実際の画面表示やPush結果については実測していません。本記事の動作表は指定の条件から導いた期待値です。

## 10. 結論：どちらを選択するか

mainを更新・削除できない状態にするという要求に限れば、ClassicのLock branchと管理者への制限適用でも、Rulesetsの更新・削除禁止と例外なしの構成でも実現できます。

新規に設定する場合は、Branch rulesetを選択します。理由は読み取り専用化の強度に差があるからではなく、次のような設計上の違いにあります。

- 更新と削除を独立した操作として定義できるため、各規則の目的を設定値から判断できる。
- 対象、適用状態、例外主体、制限内容が別々に表現されるため、管理者を例外にしていないことを確認できる。
- 名前がmainの参照だけを対象とし、デフォルトブランチの変更と保護対象を分離できる。
- ルールの定義を保持して適用状態を変更できる。
- 必要になった場合には共通規則とブランチ固有の規則を合成でき、同じ制限を各規則に複製する必要がない。

一方、既存のClassicルールで今回の要件を満たしており、これらの管理機能を必要としないなら、そのまま維持する判断も成立します。方式を新しくすること自体は目的ではありません。

新規設定時の最終チェックリストは以下のとおりです。

| 設定 | 採用値 |
| --- | --- |
| 種類 | New branch ruleset |
| 名称 | `main-read-only` |
| Enforcement status | Active |
| Bypass list | 登録なし |
| Target branches | Include by pattern: `main` のみ |
| Restrict creations | 無効 |
| Restrict updates | 有効 |
| Restrict deletions | 有効 |
| Block force pushes | 有効 |
| Fork同期許可（表示される場合） | 無効 |
| その他の保護条件 | 新規の読み取り専用ルールには追加しない |

この構成は、管理者自身を含めてGitHub上のmainの更新と削除を禁止しつつ、既存の閲覧権限と対象外のブランチでの開発を維持する、という当初の要求に対応します。
