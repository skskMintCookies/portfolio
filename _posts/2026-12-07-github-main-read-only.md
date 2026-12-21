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

GitHub上の既存の `main` ブランチを読み取り専用にするには、Rulesets（ルールセット）で更新と削除を禁止します。リポジトリの管理者自身も例外にしないため、Bypass list（ルールの適用を免除する対象の一覧）には何も登録しません。

| 設定項目 | 設定値 |
| --- | --- |
| Ruleset name | `main-read-only` |
| Enforcement status | Active |
| Bypass list | 登録なし |
| Target branches | Include by pattern：`main` |
| Restrict updates | 有効 |
| Restrict deletions | 有効（既定値） |
| Block force pushes | 有効（既定値） |
| Restrict creations | 無効 |
| その他の保護項目 | 無効 |

これにより、通常のPush、Force Push、Pull Request（PR）のマージなど、GitHub上の `main` に変更を反映する操作と、ブランチの削除を拒否します。コードの閲覧や取得、別のブランチでの開発は引き続き行えます。

従来のClassic branch protection rules（以下、Classic）でも、Lock branchと管理者への保護の適用を組み合わせれば、同じ目的を達成できます。新規設定では、例外の指定、複数ルールの組み合わせ、一時的な無効化を個別に管理できるRulesetsを選びます。すでにClassicで保護している場合は、[Classicで設定する方法](#classic-setup)を利用すれば、Rulesetsへの変更は必要ありません。

## Rulesetsで設定する方法 {#ruleset-setup}

GitHub Freeでは公開リポジトリで両方式を利用できます。非公開リポジトリではGitHub Pro、Team、Enterprise Cloudが必要です。設定の作成・編集には管理権限または対応するルール編集権限が必要です。利用条件は[Rulesetsの作成](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/creating-rulesets-for-a-repository)と[保護されたブランチについて](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches)に記載されています。

### 1. 設定画面を開く

GitHubで対象リポジトリを開き、リポジトリ上部の Settings をクリックします。Settingsタブが見えない場合は、ドロップダウンメニューから Settings を選択します。左側の Code, planning, and automation にある Rulesets → Rulesets を開き、New ruleset → New branch ruleset を選択します。

すでに `main` を対象にした読み取り専用のRulesetがある場合は、新規作成せず、一覧からその名前をクリックして設定を編集します。ほかの用途のRulesetは変更しません。

### 2. ルールの適用対象を指定する

| 入力・選択箇所 | 指定する内容 |
| --- | --- |
| Ruleset name | `main-read-only`（名前の例） |
| Enforcement status | Disabled から Active に変更 |
| Bypass list | 空欄のまま |
| Target branches | Add a target → Include by pattern → `main` を追加 |

Activeにすると、保存した時点からルールが適用されます。Disabledのまま保存すると、設定は残りますが操作を制限しません。

Bypass listには管理者、開発者、GitHub Appsなどを登録しません。登録された主体は指定された範囲でルールを免除されるためです。

Include by patternに `main` を指定する理由は、名前が `main` のブランチを保護し続けるためです。Include default branchを選ぶと、デフォルトブランチ（リポジトリで既定として扱うブランチ）を `develop` に変更した際に、保護対象も `develop` に変わります。

### 3. 更新と削除を禁止する

Branch protectionsで以下の項目を設定します。

| 項目 | 設定 | 理由 |
| --- | --- | --- |
| Restrict updates | チェックする | 既存の `main` への変更の反映を禁止する |
| Restrict deletions | チェックを維持する | `main` 自体の削除を禁止する |
| Block force pushes | チェックを維持する | 通常の更新制限と重複しますが、既定のForce Push禁止も維持する |
| Restrict creations | チェックしない | 既存ブランチの保護には不要 |
| その他 | チェックしない | 更新そのものを禁止するため、レビューやテストの条件は追加しない |

更新と削除は別々の操作です。Restrict updatesだけでは削除を禁止したことにはなりません。各ルールが制限する操作は[Available rules for rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets#restrict-updates)に記載されています。

[`Block force pushes`](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets#block-force-pushes) は、Force Pushによって `main` のコミット履歴を書き換える操作を禁止する設定です。この設定だけでは、通常のPushやPull Requestのマージによる更新は防げません。`main` を読み取り専用にするには、`Restrict updates` を有効にして、更新方法にかかわらず変更を禁止します。`Block force pushes` は制限が重複しますが、有効のままにします。

`Require a pull request before merging` は、`main` に変更を反映するときにPull Requestを経由することを必須にする設定です。今回の目的は、Pull Requestを経由した更新も含めて `main` の変更を禁止することなので、この設定を追加する必要はありません。既存のレビューやテストの必須設定は変更せず、更新禁止を一時的に解除した際にも適用される状態を維持します。

### 4. 保存して適用結果を確認する

画面下部の Create をクリックします。既存のRulesetを編集した場合は Save changes をクリックします。

Rulesets一覧から `main-read-only` を開き、Active、対象が `main`、Bypass listが空、Restrict updatesとRestrict deletionsが有効であることを確認します。リポジトリのURL末尾に `/rules` を加えたページからも、有効なRulesetを閲覧できます。この確認方法は[Rulesetsの管理](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/managing-rulesets-for-a-repository)に記載されています。

以上の設定が保存され、適用対象と制限が一致していれば、設定作業は完了です。追加でClassicを設定する必要はありません。

## Classicで設定する方法 {#classic-setup}

Classicを使っているリポジトリでは、Lock branchとDo not allow bypassing the above settingsを有効にします。Rulesetsでは更新・削除を個別に禁止しますが、ClassicのLock branchは両方を禁止する設定です。

### 1. ブランチ保護ルールを開く

対象リポジトリの上部で Settings を選択します。Settingsタブが見えない場合は、ドロップダウンメニューから Settings を選択します。左側の Code, planning, and automation → Branches を開き、Branch protection rulesの Add classic branch protection rule をクリックします。

すでに `main` 専用のClassicルールがある場合は、その右側の Edit をクリックします。全ブランチを対象とするルールなどが存在する場合、`main` 専用ルールを追加すると適用されるClassicルールが変わることがあります。[共通ルールと個別ルール](#layering)の例で説明するように、必要な既存の保護条件も個別ルールに含めます。

### 2. ロックと適用範囲を設定する

| 項目 | 設定値 |
| --- | --- |
| Branch name pattern | `main` |
| Lock branch | 有効 |
| Allow fork syncing（表示される場合） | 無効 |
| Do not allow bypassing the above settings | 有効 |
| Allow force pushes | 無効 |
| Allow deletions | 無効 |

新規作成の場合、レビュー・テストなどは読み取り専用化のために追加しません。既存のルールを編集する場合は、それらの条件を維持します。

Lock branchはブランチを変更できない状態にします。Do not allow bypassing the above settingsは、その制限を管理者や保護ルールの迂回権限を持つロールにも適用します。フォークしたリポジトリでAllow fork syncingを有効にすると、元のリポジトリから同期できるため、同期も含めて更新を止める場合は無効にします。

### 3. 保存して適用結果を確認する

新規作成の場合は Create、既存ルールの編集の場合は Save changes をクリックします。Branchesから `main` のルールを再度開き、上の設定値が保存されていることを確認します。

設定値と対象ブランチが一致していれば、Classicによる設定作業は完了です。画面経路は[Managing a branch protection rule](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/managing-a-branch-protection-rule)、ロックの動作は[Lock branch](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches#lock-branch)で確認できます。

## 読み取り専用にすると何が変わるのか {#operation-results}

制限されるのはGitHub上にある `main` への変更です。自分のPC上のGitリポジトリや、GitHub上の別のブランチは読み取り専用になりません。

例えば、`main` と `develop` があるリポジトリで、作業ブランチ `feature/example` に変更を追加する場合を考えます。操作に必要なアクセス権限があり、ほかの保護ルールがない状態で、いずれかの基本手順を適用した場合の結果です。

| 操作 | 設定前 | 設定後 |
| --- | --- | --- |
| `main` の閲覧・Clone・Fetch・Pull | 可能 | 可能 |
| ローカルの `main` でコミット | 可能 | 可能 |
| `main` から `feature/example` を作成 | 可能 | 可能 |
| `develop` への通常のPush | 可能 | 可能 |
| `main` への直接Push・Force Push | 可能 | 禁止 |
| `main` をマージ先とするPRの作成 | 可能 | 可能 |
| `main` を更新するPRのマージ | 可能 | 禁止 |
| GitHubの画面で `main` のファイルを変更・削除 | 可能 | 禁止 |
| `main` の削除（デフォルトブランチではない場合） | 可能 | 禁止 |

デフォルトブランチ自体は保護ルールとは別に削除が制限されます。表の設定前は、削除できるブランチを対象とした比較です。

GitHubはPushやPRのマージによって変更されるブランチに対して保護条件を適用します。したがって、ローカルでコミットを作成できても、そのコミットでGitHub上の `main` を更新しようとすると拒否されます。ActionsやGitHub Appsが更新を行う場合も、適用対象であり例外がなければ拒否されます。

この設定はコードの閲覧権限を変更するものではありません。取得したコードを別の場所で編集する操作も制限しません。

## 管理者にも保護を適用する理由 {#admin-bypass}

自分自身の誤操作を防ぐ場合は、RulesetsならBypass listを空にし、ClassicならDo not allow bypassing the above settingsを有効にします。通常の開発者だけを制限し、管理者に例外を認める運用とは区別します。

例えば、個人開発で `develop` に送る予定の変更を誤って `main` に直接Pushした場合、管理者自身も更新禁止の対象になっていれば、GitHubがその更新を拒否します。

Classicで `Lock branch` を有効にすると、`main` の更新と削除を禁止します。

しかし、GitHubの[ブランチ保護ルールの公式仕様](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches#do-not-allow-bypassing-the-above-settings)では、初期設定ではリポジトリの管理者や、保護ルールを回避する権限を持つ利用者に保護ルールが適用されません。

例えば、自分がリポジトリの管理者である場合、自分自身の誤操作も防ぐには、`Lock branch` に加えて `Do not allow bypassing the above settings` を有効にします。これにより、管理者自身も `main` の更新・削除を禁止する保護ルールの対象になります。

### PRやテストを必須にする場合との違い

読み取り専用化では管理者を含めて更新を拒否します。レビューやテストだけを必須にする場合は、条件を満たした更新は許可されます。

Classicでロックを無効にし、Require a pull request before mergingを有効にした場合を例にします。別途、Require status checks to pass before mergingも有効にし、指定したテストの成功を必須にします。他のマージ条件を満たす場合の比較です。

| 操作 | 管理者の迂回を許可 | 管理者の迂回を禁止 |
| --- | --- | --- |
| 開発者が直接Push | 拒否 | 拒否 |
| 管理者が直接Push | 迂回可能 | 拒否 |
| 開発者がテスト失敗のPRをマージ | 拒否 | 拒否 |
| 管理者がテスト失敗のPRをマージ | 迂回可能 | 拒否 |
| 条件を満たすPRをマージ | 許可 | 許可 |

管理者への適用だけを有効にしても、更新を禁止するルールがなければ読み取り専用にはなりません。

### 管理者による設定変更は禁止されるのか

保護を維持した状態で操作を例外的に許可することと、管理権限で保護設定を変更することは別です。Rulesetsの空のBypass listやClassicのDo not allow bypassing the above settingsは、管理者から設定の編集権限を取り上げる機能ではありません。設定の編集権限があれば、意図的に保護を解除してから更新できます。

## RulesetsとClassicの違い {#comparison}

どちらも既存の `main` を読み取り専用にできます。両方を設定しても、更新と削除の禁止がさらに強くなるわけではありません。新規設定では、次の違いを考慮してRulesetsを選びます。

| 比較項目 | Rulesets | Classic |
| --- | --- | --- |
| 更新・削除の禁止 | 個別のルールで設定 | Lock branchでまとめて設定 |
| 管理者への適用 | Bypass listで例外を指定 | 迂回禁止を有効にする |
| 同一ブランチへの複数ルール | 組み合わせて適用 | Classicルールのうち一つを適用 |
| 対象ブランチ | 複数の対象・除外条件を指定可能 | 一つの名前またはパターン |
| 例外の指定 | ロール・チーム・Appなど | 機能・所有形態によって異なる |
| 一時停止 | 定義を残してDisabledに変更 | ロックなど個別の設定を変更 |
| JSONによる再利用 | インポート・エクスポート | 同等の画面機能なし |
| 設定の閲覧 | 読み取り権限で有効なRulesetを閲覧可能 | 同等のRuleset一覧なし |

[About rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets#about-rulesets-and-protected-branches)では、両方式を併用した場合も該当する保護条件が適用されることが説明されています。

### 共通ルールと個別ルール {#layering}

全ブランチに共通の制限を設定し、一部のブランチに別の制限を追加するなら、Rulesetsでは共通設定を繰り返す必要がありません。Classicでは同じブランチに一つのClassicルールしか適用されないため、優先される個別ルールに共通設定も含めます。

例えば全ブランチでForce Pushを禁止し、`main` は読み取り専用、`develop` はPR経由でのみ更新する場合です。その他の条件は設定しません。

| 対象 | Rulesetsで作る設定 | Classicで作る設定 |
| --- | --- | --- |
| 全ブランチ | Force Push禁止 | 全対象のパターンでForce Push禁止 |
| `main` | 更新・削除禁止 | `main` にLock branch、Force Push禁止 |
| `develop` | PR必須 | `develop` にPR必須、Force Push禁止 |

Rulesetsでは `develop` に共通ルールと個別ルールの両方が適用されます。Classicでは、完全一致の `develop` がパターン指定の共通ルールより優先されます。個別ルールでForce Pushを許可してしまうと、共通のClassicルールで補うことはできません。優先順位は[Managing a branch protection rule](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/managing-a-branch-protection-rule)に記載されています。

ClassicとRulesetsを併用した場合は次のようになります。管理者を含めて例外がない状態とします。

| Classicのロック | Rulesetsの更新禁止 | `main` の更新 |
| --- | --- | --- |
| 有効 | なし | 拒否 |
| なし | Active | 拒否 |
| 有効 | Active | 拒否 |
| 解除 | Active | 拒否 |
| 有効 | Disabled | 拒否 |

両方で禁止している場合、一方を解除しても更新できません。異なる制限を組み合わせる用途では併用できますが、同じ目的のために重複させる必要はありません。[About rule layering](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets#about-rule-layering)では、重複する規則のうち厳しい条件が適用されることも説明されています。

### 特定のGitHub Appだけに更新を許可する {#app-bypass}

人による更新は禁止し、リリース用のGitHub Appだけに更新を許可する場合は、RulesetsのBypass listを利用します。ClassicのLock branchにはApp単位のロック例外を指定する専用項目がありません。Organizationのリポジトリでは、ロックとは別にPushを許可する主体を制限する機能が利用できる条件があります。

更新だけを許可して削除は禁止するには、更新と削除のルールを分けます。Bypass listがRuleset全体に作用するためです。

| 設定 | 更新用Ruleset | 削除用Ruleset |
| --- | --- | --- |
| Ruleset name（例） | `main-update-restriction` | `main-delete-restriction` |
| Enforcement status | Active | Active |
| Target branches | Include by pattern：`main` | Include by pattern：`main` |
| Restrict updates | 有効 | 無効 |
| Restrict deletions | 無効 | 有効 |
| Block force pushes | 無効 | 有効 |
| Bypass list | リリース用App | 登録なし |
| その他 | 無効 | 無効 |

[Rulesetsで設定する方法](#ruleset-setup)と同じ画面で二つのRulesetを設定します。更新用Rulesetでは Add bypass をクリックし、インストール済みの対象Appを選択して Add Selected をクリックします。直接Pushも認めるなら Always allow、選択可能でPR経由だけを認めるなら For pull requests only を指定します。削除用のルールには例外を登録しません。

既存の `main-read-only` を置き換える場合は、二つのルールをActiveで保存して内容を確認してから、元の `main-read-only` をDisabledにします。元のルールがActiveのままではAppによる更新も拒否されます。Appに書き込み権限があること、別の保護条件を満たすことが前提です。

この構成では、通常の開発者と管理者は更新できず、Appだけが指定された方式で更新できます。誰も `main` を削除できず、例外のない削除用RulesetがForce Pushも禁止します。例外の設定方法は[Granting bypass permissions](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/creating-rulesets-for-a-repository#granting-bypass-permissions-for-your-branch-or-tag-ruleset)に記載されています。

## mainを起点にしたブランチ作成を禁止できるのか {#branch-creation}

GitHub標準のRulesetsでは、`main` から新しいブランチを作る操作だけを禁止し、`develop` から作る操作は許可する、という設定はできません。

`main` を読み取り専用にしても、その内容をもとに別のブランチを作ることはできます。例えば、`main` から `feature/example` を作成すると、GitHub上に新しく作られるのは `feature/example` です。元の `main` は変更されないため、`main` の更新禁止ルールには違反しません。

GitHubの `Restrict creations` は、ブランチを作る操作を制限する機能です。ただし、判定するのは「どのブランチから作るか」ではなく、「新しく作るブランチの名前がルールの対象に含まれるか」です。

`main` と `develop` がすでに存在し、`feature/example` はまだ存在しないリポジトリで、書き込み権限があり、ほかに適用される保護ルールや例外がない場合の比較です。

| 新しいブランチを作る操作 | `main` という名前を作成禁止の対象にした場合 | 全ブランチを作成禁止の対象にした場合 |
| --- | --- | --- |
| `main` から `feature/example` を作る | 許可 | 禁止 |
| `develop` から `feature/example` を作る | 許可 | 禁止 |

`main` を対象に `Restrict creations` を有効にしても、新しく作る名前は `feature/example` なので作成できます。全ブランチを対象にすれば作成は拒否されますが、`develop` からの作成まで禁止されます。

この違いは、GitHub上のブランチが名前とコミット（変更の記録）を指す仕組みによるものです。新しいブランチを登録する際は、作成するブランチ名と、そのブランチが指すコミットを指定します。作成元として選んだブランチ名を、新しいブランチの属性として保存するわけではありません。[Create a reference API](https://docs.github.com/en/rest/git/refs#create-a-reference)でも、必須の入力は新しい参照名（`ref`）とコミットID（`sha`）です。

そのため、作成元だけを条件にして `main` からの分岐を禁止する設定はありません。ルールが制限する対象は、[Restrict creationsの公式仕様](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets#restrict-creations)に示されている、新しく作成するブランチの名前です。

### 参考：すべての新規ブランチ作成を禁止する場合 {#restrict-all-creations}

こちらは「どのブランチからでも、GitHub上に新しいブランチを作らせない」という別の目的の設定です。`main` からの作成だけを禁止したい場合の代替にはなりません。`develop` などから通常の作業ブランチを作る操作も禁止されます。

すべての新規作成を禁止する場合は、[Rulesetsの設定画面](#ruleset-setup)で New branch ruleset を選び、`main` の読み取り専用ルールとは別に次のRulesetを作成します。

| 設定項目 | 設定値 |
| --- | --- |
| Ruleset name | `restrict-branch-creation` |
| Enforcement status | Active |
| Bypass list | 登録なし |
| Target branches | Include all branches |
| Restrict creations | 有効 |
| Restrict updates | 無効 |
| Restrict deletions | 無効（既定のチェックを外す） |
| Block force pushes | 無効（既定のチェックを外す） |
| その他 | 無効 |

Createで保存し、一覧からActive、対象ブランチ、Restrict creationsが有効であることを確認します。既存の `main-read-only` は変更せずに維持します。

この追加Rulesetが禁止するのは、GitHub上での新規ブランチ作成です。既存の `develop` への通常のPushはこのルールでは禁止されず、PC内でのブランチ作成も続けられます。ただし、PCで作った新しいブランチをGitHubへ初めてPushして作成しようとすると拒否されます。削除やForce Pushについても、この追加Ruleset自体では禁止しません。

## リリース時だけmainの更新を許可する運用例 {#release-operation}

通常は `main` を読み取り専用とし、`develop` で開発してリリース時だけ `main` に反映する運用では、設定している保護方式に応じて手順を選びます。Rulesetsを利用している場合は更新禁止のRulesetだけを一時停止します。Classicを利用している場合の操作は、[Classicで更新する場合](#classic-release-operation)に掲載しています。どちらも設定の編集権限が必要です。

### Rulesetsで更新する場合

ここでは更新時も `main` の削除とForce Pushを禁止し、別途設定されたレビューやテストの条件も維持する例を説明します。Rulesetsの基本構成では更新禁止と削除禁止が一つにまとまっているため、これをそのままDisabledにすると削除禁止とForce Push禁止も停止します。リリース時の更新だけを許可するなら、次のように更新用と削除用のルールを分けて運用します。

| 設定 | `main-update-restriction` | `main-delete-restriction` |
| --- | --- | --- |
| 対象 | `main` | `main` |
| Bypass list | 登録なし | 登録なし |
| Restrict updates | 有効 | 無効 |
| Restrict deletions | 無効 | 有効 |
| Block force pushes | 無効 | 有効 |
| その他 | 無効 | 無効 |
| 通常時 | Active | Active |
| リリース時 | Disabled | Active |

新規構築では上の二つを[Rulesetsの設定画面](#ruleset-setup)から作成します。すでに `main-read-only` を設定している場合は、二つをActiveで作成して内容を確認してから、元のルールをDisabledにします。

#### 1. 更新前の設定を確認する

`develop` で開発した変更について、`main` をマージ先とするPRを作成します。PRは更新禁止が有効でも作成できます。

必要なレビューやテストを完了させ、`main-update-restriction` と `main-delete-restriction` がActiveであることを確認します。他の有効な保護がマージを禁止していれば、更新用Rulesetを停止しただけではマージできません。

#### 2. 更新禁止だけを一時停止する

Settings → Rulesets → Rulesets から `main-update-restriction` を開き、Enforcement statusをDisabledに変更して Save changes をクリックします。`main-delete-restriction` はActiveのまま維持します。

更新禁止を停止している間は、書き込み権限を持つ他の利用者も、残っているルールの範囲内で更新できます。特定のAppだけに許可したい場合は、[Appへの例外設定](#app-bypass)の構成を選びます。

#### 3. PRをマージする

対象のPRで、マージ先が `main`、変更元が `develop` であることを確認し、リポジトリで許可されたマージ方法で反映します。ほかの保護条件が未達であれば、GitHubはマージを拒否します。

PRがMergedになり、GitHub上の `main` に対象の変更が反映されたことを確認します。マージはGitHub上のブランチ更新であり、別途デプロイメントが実行される構成では、その成功とは別の結果です。

#### 4. 更新禁止を復元する

マージの成功・失敗にかかわらず、更新操作を終了または中断した時点で `main-update-restriction` をActiveに戻し、Save changes をクリックします。

両方のRulesetがActiveであること、対象が `main`、例外がなく、更新・削除・Force Pushが禁止されていることを確認します。ここまででリリース操作と読み取り専用状態の復元が完了します。マージに失敗している場合は保護の復元のみ完了しており、リリース自体は未完了です。

Rulesetsの状態変更の操作は[Editing a ruleset](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/managing-rulesets-for-a-repository#editing-a-ruleset)に記載されています。

### Classicで更新する場合 {#classic-release-operation}

ClassicのLock branchを利用している場合は、更新時だけロックを解除し、マージの成否にかかわらず復元します。Rulesetsとは異なり、Enforcement statusは変更しません。更新中も削除とForce Pushを禁止するため、Allow deletionsとAllow force pushesは無効のままにします。

#### 1. 更新前の保護設定とPRを確認する

Settingsタブ（表示されない場合はドロップダウンメニューから Settings）→ 左側の Code, planning, and automation → Branches を開き、`main` 用ルールの Edit を選択します。Lock branchとDo not allow bypassing the above settingsが有効であり、Allow deletionsとAllow force pushesが無効であることを確認します。レビュー・テストの必須設定を利用している場合は、その状態も確認します。

次に、`develop` から `main` へのPRが未作成なら作成し、すでにある場合はそのPRを使います。必要なレビュー・テストを完了させます。他の有効な保護がマージを禁止している場合は、ロックを解除するだけではマージできません。

#### 2. Lock branchだけを一時的に解除する

Settings → Branches → `main` 用ルールの Edit でLock branchのチェックを外し、Save changesをクリックします。Do not allow bypassing the above settings、Allow deletions、Allow force pushes、既存のレビュー・テスト条件は変更しません。保存後に同じルールを開き、Lock branchだけが無効になったことを確認します。

#### 3. PRをマージする

PRのマージ先が`main`、変更元が`develop`であることを確認し、リポジトリで許可された方法でマージします。PRがMergedになり、GitHub上の`main`に変更が反映されたことを確認します。デプロイメントが別途実行される構成では、その結果はPRのマージとは別に確認します。

#### 4. Lock branchを復元する

マージの成功・失敗・中断のいずれの場合も、更新操作を終える際にSettings → Branches → `main` 用ルールの Edit からLock branchを再び有効にし、Save changesをクリックします。Lock branchとDo not allow bypassing the above settingsが有効、Allow deletionsとAllow force pushesが無効であり、変更前のレビュー・テスト条件が維持されていることを確認します。

ここまでで読み取り専用状態の復元は完了です。PRがMergedになっていなければ、更新操作自体は完了していません。Classicのルール編集経路は[Editing a branch protection rule](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/managing-a-branch-protection-rule#editing-a-branch-protection-rule)に記載されています。

## まとめ

既存の `main` を管理者も含めて読み取り専用にするだけなら、対象を `main` に固定し、例外なしで更新と削除を禁止するRulesetを一つ作成します。すでにClassicを利用している場合は、Lock branchと管理者への適用を組み合わせる方法でも同じ目的を達成できます。

リリース時だけ更新したい場合やAppだけに更新を許可したい場合は、更新禁止と削除禁止を別々のRulesetにします。更新制限を解除しても削除制限を維持できるためです。一方、`main` を起点とする新規ブランチ作成だけを禁止する設定は、両方式の読み取り専用化とは異なり、標準のブランチ保護では実現できません。
