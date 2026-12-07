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

## 1. Rulesetsでmainブランチを読み取り専用にする設定手順

GitHubで既存の `main` ブランチへの更新と削除を、リポジトリの管理者自身も含めて禁止するには、以下のように設定します。

### 1.1 設定画面を開く

- GitHubで対象のリポジトリを開きます。
- 上部メニューの `Settings` を選択します。
- 左側メニューの `Code, planning, and automation` にある `Rulesets` を開き、その中の `Rulesets` を選択します。
- `New ruleset` を選択し、`New branch ruleset` を開きます。

### 1.2 Rulesetを設定する

| 設定項目 | 設定値 |
| --- | --- |
| Ruleset name | `main-read-only` |
| Enforcement status | `Active` |
| Bypass list | 何も登録しない |
| Target branches | `Include by pattern` で `main` のみを指定 |

Target branchesでは、`Add a target` → `Include by pattern` の順に選択し、`main` と入力して追加を確定します。

Bypass listには、Repository administrators、GitHub Appsなどを登録しません。

### 1.3 Branch protectionsを設定する

| 設定項目 | 設定値 |
| --- | --- |
| Restrict creations | 無効 |
| Restrict updates | 有効 |
| Restrict deletions | 有効 |
| Block force pushes | 有効（既定値） |
| フォーク元からの同期許可（表示される場合） | 無効 |
| その他の保護項目 | 無効 |

上記の値は、読み取り専用化を目的とする新規Rulesetの設定例です。

### 1.4 設定を保存する

画面下部の `Create` を選択します。`Enforcement status` を `Active` にしているため、作成した時点からルールが適用されます。

設定画面の公式資料：[Creating rulesets for a repository](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/creating-rulesets-for-a-repository)

## 2. Classic branch protection rulesで設定する場合

GitHubにはRulesetsのほかに、従来のBranch protection rules（以下、Classic）も用意されています。こちらでも同じ目的の設定が可能です。両方式を設定する必要はありません。

### 2.1 設定画面を開く

- 対象リポジトリの `Settings` を開きます。
- 左側メニューの `Code, planning, and automation` にある `Branches` を選択します。
- `Branch protection rules` の `Add classic branch protection rule` を選択します。

既にmain専用のルールが存在する場合は、そのルールの `Edit` を選択します。

### 2.2 ブランチ保護ルールを設定する

| 設定項目 | 設定値 |
| --- | --- |
| Branch name pattern | `main` |
| Lock branch | 有効 |
| Do not allow bypassing the above settings | 有効 |
| Allow fork syncing | 無効 |
| Allow force pushes | 無効 |
| Allow deletions | 無効 |

新規作成の場合は `Create`、既存のルールを編集する場合は `Save changes` を選択します。

読み取り専用化だけを目的とする新規ルールであれば、Pull Requestの承認やステータスチェックなどを必須にする必要はありません。既存ルールの編集では、読み取り専用化と関係のない既存設定まで変更する必要はありません。

設定画面の公式資料：[Managing a branch protection rule](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/managing-a-branch-protection-rule)

## 3. 設定すると何が変わるのか

### 3.1 GitHub上のmainへの変更ができなくなる

例えば、GitHub上に `main` と `develop` がある場合を考えます。

mainは現在の内容を保持し、developでは引き続き開発を行います。mainのコードを閲覧したり、取得したり、mainを起点として新しいブランチを作成したりすることは従来どおりです。

一方、developで作成した変更をmainへ直接Pushしたり、Pull Requestをマージしてmainへ反映したりすることはできなくなります。GitHubのWeb画面から直接mainのファイルを編集する操作も同様です。

なぜなら、直接PushとPull Requestのマージは操作方法こそ異なりますが、どちらもGitHub上のmainを更新する操作だからです。読み取り専用化では、特定の操作方法だけではなく、その更新自体を禁止します。

両方式の設定後に想定される動作は以下のとおりです。元のアクセス権限があり、対象外のブランチに別の制限がないことを前提とします。

| 操作 | 設定後 |
| --- | --- |
| mainの閲覧 | 許可 |
| Clone・Pull・Fetch | 許可 |
| mainを起点とする別ブランチの作成 | 許可 |
| 別ブランチへのPush | 許可 |
| mainへの直接Push | 禁止 |
| mainへのForce Push | 禁止 |
| mainを更新するPull Requestのマージ | 禁止 |
| main上のファイルの作成・編集・削除 | 禁止 |
| mainブランチ自体の削除 | 禁止 |
| 管理者によるmainの更新 | 禁止 |
| GitHub Apps・Actionsによるmainの更新 | 例外を持たない主体は禁止 |

### 3.2 ローカルのmainは編集できる

GitHubの保護ルールはGitHub上のブランチを対象にします。そのため、Cloneしたローカルのmainに対してファイルを編集したり、コミットを作成したりすることまでは禁止しません。

ローカルで作成したコミットをGitHub上のmainへPushしようとした段階で、その更新が拒否されます。

同じ理由で、Clone済みのコードの変更を禁止したり、mainだけを閲覧できなくしたりする機能でもありません。ブランチ保護と閲覧権限は別の機能です。

## 4. なぜRulesetsではこの設定になるのか

### 4.1 なぜEnforcement statusをActiveにするのか

Rulesetsでは、ルールを定義することと、そのルールを実際に適用することが分かれています。

したがって、更新禁止を設定しても、ルール自体が無効であれば更新は拒否されません。そこで、定義した制限を実際に適用するためにActiveを選択します。

| Enforcement status | 動作 |
| --- | --- |
| Active | ルールを適用する |
| Disabled | 定義を保持したまま適用しない |
| Evaluate（対応するEnterprise Cloudの機能） | 操作を禁止せず、ルールへの適合性を評価する |

Ruleset nameの `main-read-only` は識別用の名称です。名称にmainと書くだけではmainは保護されません。実際の保護対象はTarget branchesによって決まります。

### 4.2 なぜInclude by patternでmainを指定するのか

Target branchesには、現在のデフォルトブランチを対象にする方法、全ブランチを対象にする方法、名前のパターンで対象を指定する方法があります。

| 指定方法 | 保護される対象 |
| --- | --- |
| Include default branch | その時点のデフォルトブランチ |
| Include all branches | 全ブランチ |
| Include by pattern: main | mainという名前のブランチ |

現在mainがデフォルトブランチである場合、Include default branchでもmainが対象になります。しかし、両者の意味は同じではありません。

例えば、後からデフォルトブランチをdevelopに変更すると、Include default branchで指定したルールの対象はdevelopになります。mainという名前で指定した場合には、デフォルトブランチが変更されても対象はmainのままです。

今回保護したいのは「現在のデフォルトブランチ」ではなく「mainという名前のブランチ」です。そのため、Include by patternでmainを指定します。全ブランチを指定しないのは、developなどの作業ブランチへの更新まで禁止する必要がないためです。

### 4.3 なぜRestrict updatesとRestrict deletionsの両方が必要なのか

Rulesetsでは、ブランチの作成、更新、削除を別々の規則として扱います。

| 設定 | 制限する操作 |
| --- | --- |
| Restrict creations | 対象ブランチの新規作成 |
| Restrict updates | 対象ブランチへの更新 |
| Restrict deletions | 対象ブランチの削除 |

Restrict updatesを有効にすると、迂回権限を持たない主体によるmainへの変更が拒否されます。

しかし、ブランチを更新できないことと、ブランチ自体を削除できないことは別です。内容の変更を禁止しても、削除を許す設定のままではブランチそのものを保持するという目的を満たしません。

逆に、Restrict deletionsだけを有効にしても、mainを削除できなくなるだけで、内容の更新は別途禁止されません。

そのため、既存のmainを残したまま変更できない状態にするには、Restrict updatesとRestrict deletionsの両方を有効にします。

では、Restrict creationsはどうでしょうか。これは指定した名前のブランチを新たに作る操作を制限するものです。今回のmainは既に存在しており、禁止したいのはその更新と削除です。新規作成まで禁止する要件はないため、Restrict creationsは無効にします。

### 4.4 なぜBlock force pushesも有効にするのか

Restrict updatesは通常のPushもForce Pushも含めて更新を制限します。そのため、例外を設けない今回の構成では、Block force pushesを無効にしてもRestrict updatesが有効である間はForce Pushによる更新が許可されるわけではありません。

つまり、Block force pushesは今回の更新禁止を成立させるための独立した必須条件ではありません。

一方、Classicのブランチ保護ではForce Pushを許可しない設定が既定であり、RulesetsのBlock force pushesも既定で有効です。今回は従来の設定と対応させるため、既定の有効状態を維持します。

フォーク元からの同期についても、同期によってmainが更新されることを認めないため、同期を許可する設定が表示される場合は有効にしません。REST APIでは更新規則の `update_allows_fetch_and_merge: false` に相当します。

### 4.5 なぜBypass listを空にするのか

Restrict updatesとRestrict deletionsの対象は、単に書き込み権限を持つかどうかで決まるのではありません。Rulesetsでは、対象ルールを迂回する権限を与えられているかどうかも関係します。

例えば、Restrict updatesを有効にしたうえでRepository administratorsをBypass listに登録した場合、通常の開発者の更新は禁止されても、管理者にはルールの例外が認められます。

つまり、更新禁止という規則を作成することと、その規則を管理者にも適用することは別です。規則を強制する対象に管理者を含めるには、管理者に例外を与えない必要があります。

Bypass listには、利用条件に応じて以下のような主体を登録できます。

- リポジトリ管理者、Organization所有者、Enterprise所有者
- Write、Maintainなどのロール
- チーム
- GitHub Apps
- Dependabot

今回の目的は管理者自身も含めた読み取り専用化なので、どの主体にも例外を与えず、Bypass listを空にします。

規則と例外設定の公式資料：[Available rules for rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets)、[Creating rulesets for a repository](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/creating-rulesets-for-a-repository)、[REST API — Rules](https://docs.github.com/en/rest/repos/rules)

## 5. ClassicのLock branchと迂回禁止はなぜ両方必要なのか

### 5.1 それぞれが制御するものが違う

ClassicのLock branchはブランチを読み取り専用にし、削除も禁止する設定です。

一方、Do not allow bypassing the above settingsは、ブランチを読み取り専用にする設定ではありません。既に定義されている保護条件を、管理者や保護ルールを迂回できるカスタムロールにも適用するための設定です。

なぜこの区別が必要なのかというと、Classicでは既定で、リポジトリの管理者とBypass branch protections権限を持つカスタムロールが保護条件の適用除外となるためです。

Lock branchは制限の内容を決め、Do not allow bypassing the above settingsはその適用範囲を決めます。

| Lock branch | 迂回禁止 | 通常の開発者 | 管理者 |
| --- | --- | --- | --- |
| 無効 | 無効 | 更新可 | 更新可 |
| 無効 | 有効 | 更新可 | 更新可 |
| 有効 | 無効 | 更新不可 | 保護の適用除外が残る |
| 有効 | 有効 | 更新不可 | 更新不可 |

この表は、他の保護条件がなく書き込み権限を持つ主体について、設定の意味から整理したものです。Lock branch単独の場合に管理者が実際に更新できるかという個別の操作結果は確認していません。公式仕様の適用除外を踏まえ、管理者にも制限する構成として両方を有効にします。

REST APIでも両者は別の項目です。Lock branchは `lock_branch`、Do not allow bypassing the above settingsは `enforce_admins` に対応します。

### 5.2 一人で開発している場合にも意味があるのか

一人で開発していても、自分自身がリポジトリの管理者である場合は、通常の書き込み権限だけを持つ開発者とは保護条件の適用範囲が異なります。

例えば、developにPushするつもりが、誤ってmainを宛先に指定したとします。

```bash
git push origin HEAD:main
```

このとき、管理者への適用除外を残している構成では、自分自身にも保護が適用されるとはいえません。迂回禁止を有効にすれば、管理者である自分もロックの制限を受けます。

したがって、他の開発者だけを制限したいのなら管理者への適用は必須ではありませんが、自分自身の誤操作も制限したいのであれば有効にする意味があります。

### 5.3 Pull Requestを必須にした場合はどう違うのか

今度はLock branchを無効にして、Require a pull request before mergingだけを有効にする場合を考えます。

この設定はmainを読み取り専用にするものではありません。更新を認めながら、更新方法をPull Request経由に制限するものです。

管理者に迂回を認めている場合、管理者は通常の開発者とは異なり、その制限を迂回して直接Pushできる場合があります。迂回禁止を有効にすれば、管理者もPull Requestを経由する必要があります。

つまり、Do not allow bypassing the above settingsの目的はロックの強化だけではありません。設定した保護条件を管理者にも適用することです。

### 5.4 テストの成功を必須にした場合はどう違うのか

Require status checks to pass before mergingを有効にして、GitHub Actionsによるテストの成功をマージの条件にする場合も同じです。

| 操作主体・テスト結果 | 迂回禁止：無効 | 迂回禁止：有効 |
| --- | --- | --- |
| 通常の開発者・成功 | マージ可 | マージ可 |
| 通常の開発者・失敗 | マージ不可 | マージ不可 |
| 管理者・成功 | マージ可 | マージ可 |
| 管理者・失敗 | 迂回によるマージ可 | マージ不可 |

他のマージ条件を満たしている場合の比較です。

なぜ結果が異なるのかというと、テストが失敗したという事実は両者で同じですが、その失敗を理由とするマージ制限を管理者に適用するかどうかが異なるためです。管理者も含め、テストに失敗した変更をmainへ反映しないという運用なら、迂回禁止を有効にします。

### 5.5 管理者が保護設定を解除できるなら、迂回禁止には意味がないのか

保護ルールを迂回する操作と、保護ルール自体を変更する操作は異なります。

迂回とは、保護ルールを有効にしたまま、その条件に違反する操作を実行することです。設定変更とは、保護ルールを編集して条件そのものを変えることです。

Do not allow bypassing the above settingsを有効にしても、管理者の保護設定の編集権限がなくなるわけではありません。RulesetsでBypass listを空にしても同じです。

| 管理者による操作 | 制限適用中の結果 |
| --- | --- |
| mainへの保護ルールに違反するPush | 禁止 |
| 保護ルールに違反するマージ | 禁止 |
| 保護設定の編集・解除 | 編集権限があれば許可 |

したがって、管理者による意図的な設定変更まで禁止する機能ではありません。しかし、設定を維持している間は、管理者自身も通常の更新操作によって保護条件を無視できないという意味があります。

公式資料：[About protected branches](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches)、[REST API — Branch protection](https://docs.github.com/en/rest/branches/branch-protection)

## 6. ClassicとRulesetsは何が違うのか

mainを読み取り専用にするという目的に限れば、両方式は同じ操作制限を実現するために利用できます。

ただし、ClassicはLock branchという一つの機能で読み取り専用化を定義するのに対し、Rulesetsは更新・削除・例外を個別に定義します。この構成の違いは、複数の規則を適用したり、特定の主体にだけ例外を与えたりする場合にも現れます。

Rulesetsは2023年7月24日に正式提供された機能です。Classicも引き続き提供されています。

### 6.1 複数の保護ルールを同時に適用する場合

例えば、次の三つの規則を設定する場合を考えます。

- 全ブランチでForce Pushを禁止する。
- mainへの更新を禁止する。
- developではPull Requestを必須にする。

Classicでは、一つのブランチに適用されるClassicルールは一つだけです。完全一致するブランチ名を指定したルールは、ワイルドカードによるルールより優先されます。

そのため、全ブランチ用のForce Push禁止ルールを作成しても、main専用ルールやdevelop専用ルールが優先されれば、共通ルールが同時に適用されるわけではありません。共通の条件も各ブランチ専用ルールに含める必要があります。

Rulesetsではこの関係が異なります。対象に一致する複数のRulesetsが同時に適用され、同じ規則に異なる条件が定義されていれば、より厳しい条件が適用されます。

| 対象 | 共通Ruleset | 個別Ruleset |
| --- | --- | --- |
| main | Force Push禁止 | 更新禁止 |
| develop | Force Push禁止 | PR必須 |
| その他のブランチ | Force Push禁止 | なし |

したがって、共通の条件を共通Rulesetにまとめ、ブランチごとに異なる条件を個別Rulesetに分けられます。これは単に設定項目が増えたという違いではなく、複数の規則が適用される仕組み自体の違いです。

### 6.2 特定のGitHub Appだけに更新を許可する場合

一般の開発者と管理者によるmainへの更新を禁止し、リリース専用のGitHub Appにだけ更新を認めたい場合を考えます。

ClassicのLock branchには、特定のAppだけをロックの例外にする専用設定はありません。Organization所有リポジトリではRestrict who can push to matching branchesなど、別の保護設定によってPushできる主体を指定する方式が提供されています。

Rulesetsでは、Restrict updatesを有効にしたまま、リリース専用AppをBypass listに登録することで、そのAppを更新禁止ルールの例外にできます。

さらに、例外を認める方法についても指定できます。

| 迂回方式（選択できる場合） | 直接Pushによる迂回 | PR経由の迂回 |
| --- | --- | --- |
| Always allow | 許可 | 許可 |
| For pull requests only | 禁止 | 許可 |

ただし、Bypass listは個々の制限項目ではなく、原則としてRuleset全体に対する例外です。

更新禁止と削除禁止を同じRulesetに定義し、そのRulesetの例外としてAppを登録した場合、更新禁止だけが例外になるとは限りません。削除禁止も同じRulesetに含まれているからです。

更新だけを許可し、削除は禁止したいのであれば、更新禁止と削除禁止を別々のRulesetに定義し、更新禁止側だけに例外を登録します。

このように、Rulesetsでは制限をどの単位でまとめるかが、例外の適用範囲にも関係します。今回のmain読み取り専用化では誰にも例外を認めないため、更新禁止と削除禁止を一つのRulesetにまとめても目的に反しません。

### 6.3 保護対象そのものの違い

Classicが対象とするのはブランチです。Rulesetsでは、ブランチ、タグ、Pushされるファイルに対する規則をそれぞれ設定する機能が提供されています。

| 種類 | 制御する対象 |
| --- | --- |
| Branch ruleset | ブランチ |
| Tag ruleset | Gitタグ |
| Push ruleset | Pushされるファイルなど |

例えば、公開済みのタグ `v1.0.0` の変更・削除禁止はTag ruleset、ZIPファイルのPush禁止は対応プランのPush rulesetで扱います。コミットメッセージやブランチ名の形式を制限する規則も、対応するプランで利用できます。

今回選択するのはBranch rulesetです。対象がmainというブランチの更新・削除であり、タグやファイルの種類を制限したいわけではないためです。

### 6.4 読み取り専用化を一時的に解除する場合

mainを普段は読み取り専用にし、リリース時だけ更新する場合を考えます。

Classicでは、Lock branchなど必要な保護設定を変更し、更新後に設定を戻します。

Rulesetsでは、Enforcement statusをDisabledに変更することで、規則の定義を保持したまま適用を停止できます。更新後はActiveに戻すことで、保存していた規則を再び適用します。

この違いは、制限内容を編集することと、定義済みの制限を適用することがRulesetsでは分離されているために生じます。

ただし、別の有効なRulesetやClassicルールが同じブランチを制限している場合は、その制限まで解除されるわけではありません。

### 6.5 機能比較

| 機能 | Classic | Rulesets |
| --- | --- | --- |
| 読み取り専用化 | 対応 | 対応 |
| 直接Push・Force Pushの制限 | 対応 | 対応 |
| 削除禁止 | 対応 | 対応 |
| 作成制限 | 条件付き | 対応 |
| PR・レビュー・テストの必須化 | 対応 | 対応 |
| 署名付きコミットの必須化 | 対応 | 対応 |
| マージ方式の指定 | 条件付き | 対応 |
| 管理者への制限適用 | 対応 | 対応 |
| 特定主体への例外設定 | 条件付き | 対応 |
| 複数ルールの合成 | 非対応 | 対応 |
| 複数パターン・対象の除外 | 条件付き | 対応 |
| ルールへの名称設定 | 非対応 | 対応 |
| 定義を維持した一時無効化 | 非対応 | 対応 |
| JSONのインポート・エクスポート | 専用機能なし | 対応 |
| 読み取り権限によるルール一覧閲覧 | 同等の専用機能なし | 対応 |
| タグの保護 | 非対応 | 対応 |
| 複数リポジトリへの一括適用 | 非対応 | 条件付き |
| コミットメッセージ・ブランチ名の形式制限 | 非対応 | 条件付き |
| ファイルパス・拡張子・サイズによるPush制限 | 非対応 | 条件付き |

条件付きの項目はプラン、リポジトリの種類、Rulesetの種類などによって利用条件が異なります。非対応はその方式に専用機能がないことを意味します。

公式資料：[About rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets)、[Repository Rules are generally available](https://github.blog/changelog/2023-07-24-repository-rules-are-generally-available/)

## 7. 両方式を同時に設定する必要はあるのか

ClassicとRulesetsは排他的な機能ではありません。両方の条件が同じブランチに適用されている場合、その両方を満たす必要があります。

例えば、ClassicでPull Requestを必須にし、Rulesetsでテストの成功を必須にしている場合、Pull Requestを作成しただけではマージできず、テストの成功も必要です。

同じように、一方のルールで更新を許可しても、もう一方のルールが更新を禁止していれば更新できません。

したがって、ClassicとRulesetsの両方で読み取り専用化しても、その目的に対する設定が重複するだけです。mainの更新・削除を禁止するという目的には、どちらか一方の方式で必要な制限を定義すれば足ります。

また、Pull Requestを必須にするだけの設定は、条件を満たした更新を許可するので読み取り専用化とは異なります。リポジトリ全体をアーカイブする方法も、main以外のブランチにまで対象が広がるため、今回の目的とは異なります。

## 8. 利用できる契約プラン

GitHub.comでは、Classicのブランチ保護とリポジトリ単位のBranch rulesetについて、以下の利用条件が公式資料に記載されています。

| 契約プラン | Public | Private |
| --- | --- | --- |
| GitHub Free（個人） | 対応 | 非対応 |
| GitHub Free（Organization） | 対応 | 非対応 |
| GitHub Pro | 対応 | 対応 |
| GitHub Team | 対応 | 対応 |
| GitHub Enterprise Cloud | 対応 | 対応 |

設定にはリポジトリの管理権限、または該当するルールの編集権限が必要です。Push rulesetsなどの追加機能には別の利用条件があります。

## 9. どちらを選ぶべきか

mainの読み取り専用化だけを目的とするなら、ClassicのLock branchとDo not allow bypassing the above settingsを使用しても、RulesetsのRestrict updatesとRestrict deletions、空のBypass listを使用しても、要求する制限を実現するための構成になります。

それでも新規に設定する場合は、Rulesetsを選択します。

理由は、更新を禁止する規則、削除を禁止する規則、適用対象、迂回の例外、ルール自体の有効・無効がそれぞれ独立して設定されるためです。何を禁止するのか、誰を例外にするのか、いつ適用するのかを別々に管理できます。

さらに、共通ルールと個別ルールを同時に適用することや、特定のAppだけに更新を許可することが必要になった場合にも、同じ仕組みで対応できます。

ただし、これらの管理上の違いがあるからといって、既にClassicでmainの読み取り専用化が実現されている場合まで変更する必要はありません。既存の保護ルールが要求を満たし、Rulesets固有の機能を必要としていないのであれば、Classicを維持することも妥当です。

新規に設定する場合は、第1章のRulesetsの手順に従い、Active、mainのみ、Bypass listなし、Restrict updatesとRestrict deletionsを有効にする構成を採用します。

## 参考資料

2026年12月7日に公式ドキュメントとREST API仕様を参照しました。操作結果は公式仕様から導いたものであり、実際のリポジトリで管理者によるPushなどを検証した結果ではありません。画面の表示項目は契約プランなどによって異なります。

- [About protected branches](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches)
- [Managing a branch protection rule](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/managing-a-branch-protection-rule)
- [About rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets)
- [Creating rulesets for a repository](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/creating-rulesets-for-a-repository)
- [Available rules for rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets)
- [REST API — Branch protection](https://docs.github.com/en/rest/branches/branch-protection)
- [REST API — Rules](https://docs.github.com/en/rest/repos/rules)
- [GitHub Enterprise Cloud — Creating rulesets for a repository](https://docs.github.com/en/enterprise-cloud@latest/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/creating-rulesets-for-a-repository)
- [GitHub Docsの公開ソース](https://github.com/github/docs)
