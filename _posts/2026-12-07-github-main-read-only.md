---
layout: post
title: "GitHubでmainブランチを読み取り専用にする方法"
date: 2026-12-07
description: "RulesetsとClassic branch protection rulesの設定手順、管理者への制限、両方式の違い、mainを起点とするブランチ作成の制限を解説します。"
categories:
  - 開発環境・開発ツール
tags:
  - Git
  - GitHub
---

## 1. Rulesetsで設定する方法

管理者自身も含め、GitHub上の既存の `main` ブランチへの更新と削除を禁止する設定です。新規に設定する場合はRulesetsを選びます。

### 設定手順

- 対象リポジトリの `Settings` を開きます。
- 左側メニューの `Rulesets` → `Rulesets` を選択します。
- `New ruleset` → `New branch ruleset` を選択します。
- 以下の表に従って設定します。

| 設定項目 | 設定値 |
| --- | --- |
| Ruleset name | `main-read-only` |
| Enforcement status | Active |
| Bypass list | 登録なし |
| Target branches | Include by pattern：`main` |
| Restrict creations | 無効 |
| Restrict updates | 有効 |
| Restrict deletions | 有効 |
| Block force pushes | 有効（既定値） |
| その他の保護項目 | 無効 |

Target branchesは `Add a target` → `Include by pattern` を選び、`main` と入力して追加します。フォーク元からの同期を許可する項目が表示される場合は無効にします。

画面下部の `Create` をクリックします。

参考：[GitHub公式のRulesets作成手順](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/creating-rulesets-for-a-repository)

### 設定の意味

| 設定 | 意味 |
| --- | --- |
| Active | ルールを適用する |
| Bypass list：登録なし | 管理者やAppにも例外を認めない |
| Restrict updates | mainへのPushやマージを禁止する |
| Restrict deletions | mainの削除を禁止する |

更新と削除は別の操作です。Restrict updatesだけでは削除禁止の規則を設定したことにはならないため、両方を有効にします。Force Pushも更新に含まれるので、Block force pushesは今回の構成では重複しますが、既定値のまま有効にします。

Include default branchでは、デフォルトブランチをmainからdevelopへ変更すると、保護対象もdevelopになります。mainという名前のブランチを保護し続けるため、Include by patternを使います。

なお、この設定だけではmainから別のブランチを作成することは禁止されません。詳しくは第5章で説明します。

## 2. Classic branch protection rulesで設定する方法

### 設定手順

- 対象リポジトリの `Settings` → `Branches` を開きます。
- `Add classic branch protection rule` をクリックします。
- 以下の表に従って設定します。

| 設定項目 | 設定値 |
| --- | --- |
| Branch name pattern | `main` |
| Lock branch | 有効 |
| Do not allow bypassing the above settings | 有効 |
| Allow fork syncing | 無効 |
| Allow force pushes | 無効 |
| Allow deletions | 無効 |

新規作成の場合は `Create` をクリックします。既にmain専用のルールがある場合は、そのルールの `Edit` を開いて変更し、`Save changes` をクリックします。

例えば、Pull Requestの承認を必須にする設定やテスト成功を必須にする設定は、条件を満たした変更をmainに反映するためのものです。

今回は、承認済みでテストに成功した変更であってもmainに反映させません。Lock branchが更新そのものを禁止するので、新規ルールで承認やテスト成功を追加で必須にする必要はありません。

既に承認やテストを必須とするルールが設定されている場合は、そのチェックを外す必要もありません。ロック中はそれらを満たしてもマージできず、後からロックを解除した際には元の承認・テスト条件が引き続き適用されます。

参考：[GitHub公式のブランチ保護ルール設定手順](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/managing-a-branch-protection-rule)

### 両方式を設定する必要はあるのか

第1章と第2章の設定は、どちらもmainへの更新と削除を禁止します。片方だけで目的を達成するため、同じ制限を両方に設定する必要はありません。

ただし、両方式を併用することもできます。GitHubはどちらか一方を優先して他方を無視するのではなく、適用される両方の条件を組み合わせます。

例えば、次のように設定したとします。

| Classic | Rulesets | mainへの更新 |
| --- | --- | --- |
| ロックあり | 設定なし | 禁止 |
| 設定なし | 更新禁止 | 禁止 |
| ロックあり | 更新禁止 | 禁止 |
| ロック解除 | 更新禁止 | 禁止 |
| ロックあり | Disabled | 禁止 |

両方で更新を禁止している場合、一方を解除してももう一方が更新を禁止しているため、mainは更新できません。

異なる条件を併用する場合も同じです。ClassicでPull Requestを必須にし、Rulesetsでテスト成功を必須にすると、テストに失敗したPull Requestはマージできません。反対に、テストに成功しても直接Pushはできません。

同じ読み取り専用化を重複して設定する必要はありませんが、異なる制限を組み合わせるための併用には意味があります。

参考：[About rulesets — About rule layering](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets#about-rule-layering)

## 3. Do not allow bypassing the above settingsは必要なのか

Classicでは、既定でリポジトリ管理者や保護ルールの迂回権限を持つカスタムロールが保護条件の適用除外になります。

Lock branchは何を禁止するかを設定し、Do not allow bypassing the above settingsは誰にその禁止を適用するかを設定します。後者だけを有効にしても、読み取り専用にはなりません。

### 具体例1：一人で開発している場合

リポジトリの所有者である自分がdevelopへPushするつもりで、次のようにmainを指定してしまったとします。

```bash
git push origin HEAD:main
```

迂回禁止が無効なら、管理者にもロックが適用されるとは保証できません。有効なら、自分も保護条件の適用対象になり、実際にmainを変更するPushは拒否されます。Lock branch単独の場合の管理者のPush結果は実測していないため、必ず更新できるとは断定しません。

### 具体例2：Pull Requestを必須にする場合

Lock branchを無効にし、Require a pull request before mergingを有効にした場合を考えます。

| 操作 | 迂回禁止：無効 | 迂回禁止：有効 |
| --- | --- | --- |
| 通常の開発者が直接Push | 禁止 | 禁止 |
| 管理者が直接Push | 迂回可能 | 禁止 |
| 管理者が条件を満たすPRをマージ | 許可 | 許可 |

この場合、迂回禁止は管理者にもPull Requestを必須にするために使います。

### 具体例3：テスト成功を必須にする場合

Require status checks to pass before mergingを設定した場合、他のマージ条件を満たしていても、テストに失敗すれば通常の開発者はマージできません。管理者にも同じ条件を適用するかどうかで、次の違いが生じます。

| 操作主体・テスト結果 | 迂回禁止：無効 | 迂回禁止：有効 |
| --- | --- | --- |
| 通常の開発者・失敗 | マージ不可 | マージ不可 |
| 管理者・失敗 | 迂回可能 | マージ不可 |
| 通常の開発者・管理者・成功 | マージ可 | マージ可 |

自分自身の誤操作を防いだり、管理者にもレビューやテストの条件を守らせたりするのであれば、迂回禁止を有効にします。管理者には例外を認めたい場合は無効にします。

### 管理者による設定変更まで禁止されるのか

禁止されません。保護を有効にしたまま違反する操作を実行することと、設定を編集して保護を解除することは別です。

管理者が意図的にロックを解除してからmainを更新することは、ルール編集権限があれば可能です。迂回禁止は、保護を維持した状態で管理者が制限を無視することを防ぐ設定です。Rulesetsの空のBypass listも、管理者からルール編集権限を取り上げる設定ではありません。

参考：[About protected branches — Lock branch / Do not allow bypassing the above settings](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches#lock-branch)

## 4. 設定後にできること・できないこと

第1章または第2章の設定を適用し、既存のアクセス権限があり、他の制限がない場合の動作です。

| 操作 | 結果 |
| --- | --- |
| mainの閲覧・Clone・Pull・Fetch | 許可 |
| mainから新しいブランチを作成 | 許可 |
| 別ブランチへのPush | 許可 |
| mainへの直接Push・Force Push | 禁止 |
| mainを対象とするPRの作成 | 許可 |
| mainを更新するPRのマージ | 禁止 |
| Web画面からmain上のファイルを変更・削除 | 禁止 |
| mainブランチの削除 | 禁止 |
| 管理者によるmainの更新 | 禁止 |
| App・Actionsによるmainの更新 | 例外を持たない主体は禁止 |

GitHub上のmainを保護するため、ローカルPCでmainを編集したりコミットを作成したりすることは引き続き可能です。そのコミットをGitHub上のmainへPushすると拒否されます。

また、mainだけの閲覧禁止や、Cloneしたコードの編集禁止は、ブランチ保護の機能ではありません。

## 5. mainを起点とする新規ブランチの作成を禁止できるのか

第1章の設定では禁止できません。Restrict updatesとRestrict deletionsはmain自体の変更・削除を制限しますが、別の名前のブランチを作る操作には適用されません。

### Restrict creationsを有効にすればよいのか

例えば、Target branchesがmainのRulesetにRestrict creationsを追加したとします。

| 操作 | 作成制限の対象 |
| --- | --- |
| mainという名前のブランチを新規作成する | 対象 |
| mainを起点にfeature/exampleを作成する | 対象外 |
| developを起点にfeature/exampleを作成する | 対象外 |

Restrict creationsが判定するのは作成するブランチの名前です。作成元のブランチ名ではありません。

### 作成元のブランチ名で制限できない理由

例えば、mainとdevelopが同じコミットを指しているとします。新しいブランチを作る際にmainを指定しても、developを指定しても、同じコミットからブランチが作られます。

次の二つも、mainが指すコミットのIDを指定するなら同じ結果になります。それぞれ独立した実行例です。

```bash
git branch feature/example main
```

```bash
git branch feature/example <commit-id>
```

GitHubのブランチ作成APIで指定するのも、新しい参照名（ref）とコミットID（sha）です。作成元のブランチ名を指定する必須項目はありません。したがって、同じコミットから作成したブランチを、mainを指定した場合とコミットIDを指定した場合に分けて禁止する標準Rulesetはありません。

### 代わりにすべての新規ブランチ作成を禁止する方法

起点を問わずGitHub上の新規ブランチ作成を禁止してよい場合に限り、第1章のRulesetとは別に `New branch ruleset` を作成し、以下のように設定します。

| 設定項目 | 設定値 |
| --- | --- |
| Ruleset name | `restrict-branch-creation` |
| Enforcement status | Active |
| Bypass list | 登録なし |
| Target branches | Include all branches |
| Restrict creations | 有効 |
| Restrict updates | 無効 |
| Restrict deletions | 無効 |
| Block force pushes | 無効 |
| その他の保護項目 | 無効 |

`Create` をクリックします。既定で有効なRestrict deletionsとBlock force pushesも無効にし、追加Rulesetでは作成だけを制限します。mainの更新・削除は元のmain-read-onlyが禁止するため、その設定は変更しません。

| 操作 | main-read-onlyのみ | 作成禁止Rulesetも追加 |
| --- | --- | --- |
| mainから新規ブランチを作成 | 許可 | 禁止 |
| developから新規ブランチを作成 | 許可 | 禁止 |
| 任意のコミットから新規作成 | 許可 | 禁止 |
| 既存mainへのPush・削除 | 禁止 | 禁止 |
| 既存developへの通常のPush・削除 | 許可 | 許可 |
| ローカルPCでのブランチ作成 | 許可 | 許可 |

この例は他の保護条件がなく、必要なアクセス権限があり、developが削除可能なブランチである場合です。

特定の名前のブランチだけ作成を許可したり、特定のロール・チーム等に作成の例外を認めたりすることもRulesetsでは可能です。しかし、mainを起点にする場合だけ禁止し、developを起点にする場合は許可する設定とは異なります。全ブランチの作成禁止を採用すると通常の作業ブランチも作成できなくなるため、mainからの分岐だけを禁止したい場合の同等の解決策ではありません。

参考：[Restrict creations](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets#restrict-creations)、[GitHub REST API — Create a reference](https://docs.github.com/en/rest/git/refs#create-a-reference)、[git branch](https://git-scm.com/docs/git-branch)

## 6. ClassicとRulesetsの違い

### 複数のルールを適用する

例えば全ブランチでForce Pushを禁止し、mainだけ更新禁止、developだけPull Request必須にするとします。

Classicでは同じブランチに適用されるClassicルールは一つです。ブランチ名を完全一致で指定したルールがワイルドカードのルールに優先するため、mainとdevelopの個別ルールにもForce Push禁止を含めます。

Rulesetsでは共通ルールと個別ルールを分けて設定できます。

| Ruleset | 対象 | 制限 |
| --- | --- | --- |
| 共通ルール | 全ブランチ | Force Push禁止 |
| main用 | main | 更新禁止 |
| develop用 | develop | PR必須 |

developには共通ルールとdevelop用ルールの両方が適用されます。重複する条件はより厳しいものが適用されます。

### 特定のAppだけに例外を認める

例えば、人によるmainの更新は禁止する一方、リリース専用Appにだけ更新を認める場合です。ClassicのLock branchにはApp単位のロック例外を指定する専用項目がありません。Organization所有のリポジトリでは、Pushを許可する主体を指定する別の保護機能があります。

RulesetsではRestrict updatesを有効にし、対象AppをBypass listに登録します。Appには元々必要な書き込み権限があることが前提です。

例外の方式は選択できる場合、Always allowなら直接PushとPRでの迂回、For pull requests onlyならPRでの迂回だけを認めます。

Bypass listの例外はRuleset全体に及びます。Appに更新だけを許可して削除は禁止したい場合、更新禁止のRulesetと削除禁止のRulesetを分け、更新禁止側にだけAppを登録します。

### 一時的に読み取り専用を解除する

例えばリリース時だけmainを更新する場合、ClassicではLock branchを解除し、更新後に戻します。Rulesetsでは規則を編集せず、Enforcement statusをDisabledに変更し、更新後にActiveに戻せます。別の有効な規則が更新を禁止している場合は、それを解除しない限り更新できません。Evaluateが利用できるプランでは、操作を拒否せず規則への適合性を評価することもできます。

### 機能比較

| 機能 | Classic | Rulesets |
| --- | --- | --- |
| 読み取り専用・更新・削除の制限 | 対応 | 対応 |
| PR・レビュー・テスト・署名の必須化 | 対応 | 対応 |
| 管理者への制限適用 | 対応 | 対応 |
| 新規ブランチ作成の制限 | 条件付き | 対応 |
| 特定主体への例外・マージ方式の指定 | 条件付き | 対応 |
| 複数ルールの合成 | 非対応 | 対応 |
| 複数パターンの指定・対象の除外 | 制限あり | 対応 |
| 名前付きルール・一時無効化 | 非対応 | 対応 |
| JSONインポート・エクスポート | 専用機能なし | 対応 |
| 読み取り権限でのルール一覧閲覧 | 同等の専用機能なし | 対応 |
| タグの保護 | 非対応 | 対応 |
| 複数リポジトリへの一括適用 | 非対応 | 条件付き |
| コミットメッセージ・ブランチ名の制限 | 非対応 | 条件付き |
| ファイルパス・拡張子・サイズの制限 | 非対応 | 条件付き |

例えばタグ `v1.0.0` の変更禁止はTag ruleset、ZIPファイルのPush禁止はPush rulesetで設定します。条件付きの機能は契約プランやリポジトリ・Rulesetの種類によって利用条件が異なります。

## 7. 利用条件と選択

リポジトリ単位のClassicとBranch rulesetは、GitHub FreeではPublicリポジトリで利用できます。PrivateリポジトリではGitHub Pro、Team、Enterprise Cloudが必要です。設定には管理権限またはルール編集権限が必要です。

新規設定ではRulesetsを選びます。読み取り専用化の効果そのものではなく、更新禁止と削除禁止を個別に設定でき、例外の範囲や複数ルールを管理でき、定義を残して適用を停止できることが選択理由です。

既にClassicで目的を達成しており、これらの機能が不要なら変更する必要はありません。mainからの分岐だけを禁止する要件については、いずれの方式でも別途設定すれば解決するものではありません。

## 参考資料

2026年12月7日時点の公式資料に基づく説明です。操作表は公式仕様から導いた動作であり、実際のリポジトリでの操作試験結果ではありません。

- [About protected branches](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches)
- [Managing a branch protection rule](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/managing-a-branch-protection-rule)
- [About rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets)
- [Available rules for rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets)
- [Creating rulesets for a repository](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/creating-rulesets-for-a-repository)
- [REST API — Branch protection](https://docs.github.com/en/rest/branches/branch-protection)
- [REST API — Rules](https://docs.github.com/en/rest/repos/rules)
- [REST API — Git references](https://docs.github.com/en/rest/git/refs)
- [Git — git-branch](https://git-scm.com/docs/git-branch)
