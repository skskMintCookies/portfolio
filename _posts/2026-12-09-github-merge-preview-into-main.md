---
layout: post
title: "GitHubでpreviewブランチをmainブランチに統合する方法"
date: 2026-12-09
description: "GitHubのPull Requestを使用してpreviewの変更をmainに統合する手順と、継続利用するブランチに適したマージ方式、ブランチ保護の扱い、統合結果の確認方法を解説します。"
categories:
  - 開発環境・開発ツール
tags:
  - Git
  - GitHub
---

GitHubで `preview` ブランチの変更を `main` ブランチに反映するには、Pull Request（PR：変更内容を確認し、別のブランチへの統合を行うための機能）を使用します。

| 項目 | 指定する値 |
| --- | --- |
| base（統合先） | `main` |
| compare（統合元） | `preview` |
| マージ方式 | Create a merge commit |
| マージ後のpreview | 削除せず継続利用する |

この記事では、同一リポジトリ内の `preview` を公開前の確認用、`main` を公開用として継続利用する運用を扱います。両ブランチはGitHub上に作成済みで、公開したい変更はすべて `preview` に反映されているものとします。previewを削除しない設定になっていることもマージ前に確認します。未設定の場合は [previewを継続利用する場合の削除設定](#keep-preview) を先に参照してください。GitHubにログインし、対象リポジトリへの書き込み権限を持つアカウントで操作します。

操作はGitHubのブラウザ画面で行います。ローカルPCへのClone、GitHub CLIの導入、新しい作業ブランチの作成は必要ありません。既に `preview` にあるコミットを統合するためです。ローカルにしか存在しない変更は対象になりません。

## previewからmainへの統合手順 {#merge-procedure}

### 1. 統合対象のブランチを指定する

GitHubで対象リポジトリのトップページを開き、次のように操作します。

1. リポジトリ上部の `Pull requests` タブを開きます。
2. `New pull request` をクリックしてブランチの比較画面を開きます。
3. `base` のブランチ選択欄で `main` を選択します。
4. `compare` のブランチ選択欄で `preview` を選択します。

同一リポジトリ内の比較なので、フォーク（別の所有者のリポジトリとして作成した複製）との比較に切り替える必要はありません。

ブランチを指定した比較画面はURLから直接開くこともできます。例えば、リポジトリが `skskMintCookies/portfolio` であれば、[mainとpreviewの比較画面](https://github.com/skskMintCookies/portfolio/compare/main...preview) です。別のリポジトリで操作する場合は自身のリポジトリを使用してください。

`base: main`、`compare: preview` の組み合わせを確認します。PR作成後の説明では、compare側のブランチをheadとも呼びます。baseとcompareを逆にすると、mainの変更をpreviewへ取り込むPRになり、今回の目的とは異なります。

### 2. 統合する変更内容を確認する

比較画面に表示されたコミットとファイルの差分を確認します。追加・変更・削除される内容が、本番に反映したい変更と一致していることを確認してください。

PRは、preview上の個別の作業やファイルを選んで反映する操作ではありません。previewからmainに向けた一連の変更を統合します。まだ公開したくない変更がpreviewに含まれている場合、そのPRをそのままマージしないでください。

既にpreviewのすべてのコミットがmainに取り込まれていれば、追加の統合は不要です。一方、両ブランチが分岐している場合、ファイルの内容が同じでもコミットの関係によってはPRを作成できることがあります。ファイル差分とコミットの有無は別々に確認します。

PRに表示される差分は、両ブランチの比較の起点となる共通祖先（merge base）からpreviewまでの変更です。mainだけに追加された変更がある場合、現在のmainとpreviewのファイル内容を直接比較した結果とは一致しないことがあります。詳細は [PRの差分とマージ後の状態](#merge-result) で説明します。

### 3. Pull Requestを作成する

既にmainをbase、previewをheadとするオープン状態のPRが存在する場合は、新規作成せず既存のPRを開き、手順4へ進みます。存在しない場合は、比較対象と変更内容に問題がなければ `Create pull request` をクリックします。

PRの入力画面でタイトルと説明を入力します。例えば、ブログ記事と自己紹介を更新した場合は、次のように記載します。

| 入力欄 | 記載例 |
| --- | --- |
| Title | ブログ記事と自己紹介の更新を本番へ反映 |
| Description | 変更した記事・ページと公開前に確認した内容 |

`Create pull request` をクリックしてPRを作成します。公開対象の確認が済んでいるため、下書きとして扱う `Create draft pull request` は選択しません。まだ作業中なら下書きを使用し、レビュー可能になってから `Ready for review` で通常のPRに変更します。

PRの `Conversation` タブで、mainへpreviewの変更をマージする内容になっていることを確認します。PRを作成しただけではmainは更新されません。

### 4. マージ条件を確認する

作成したPRの `Files changed` タブで最終的な変更内容を確認し、`Conversation` タブの下部にあるマージ欄でマージの可否を確認します。レビューや自動テストなどの必須条件が設定されている場合は、それらを満たしてからマージします。

| マージ欄の状態・制限 | 対応 |
| --- | --- |
| マージ可能 | 次の手順へ進む |
| 必須レビュー・ステータスチェックが未完了 | 必要な承認を取得し、チェックが成功したことを確認する |
| mainの読み取り専用化によって更新が禁止されている | [読み取り専用のmainへ統合する場合](#read-only-main) を参照する |
| 最新のmainの取り込みが必須、またはマージ競合がある | [mainの取り込みが必要な場合](#update-preview) を参照する |
| マージコミットが許可されていない | [マージ方式の違い](#merge-methods) を参照する |

マージ競合（merge conflict）とは、両ブランチの変更をGitが自動的に統合できない状態です。

mainの最新コミットがpreviewに取り込まれていない状態でも、それだけで必ずマージが禁止されるわけではありません。最新のmainを取り込むことが必須かどうかは、適用されているブランチ保護やチェックの条件によって決まります。マージキューが必須のリポジトリではキューを通じた統合が必要になるため、この記事の直接マージ手順の対象外です。

### 5. マージ方式を選択して実行する {#merge-execution}

previewを今後も使用するため、元のコミットをmainからも参照できるようにするマージ方式を選びます。

| 項目 | 選択内容 |
| --- | --- |
| マージ方式の選択肢 | Create a merge commit |
| 実行ボタン | Merge pull request |
| 確定ボタン | Confirm merge |

1. マージ欄の方式選択メニューで `Create a merge commit` を選択します。既に `Merge pull request` が表示されていれば選び直す必要はありません。
2. `Merge pull request` をクリックします。
3. マージコミット（両ブランチの統合を表すコミット）のメッセージを確認します。特別な変更理由がなければGitHubが用意するメッセージを使用します。
4. `Confirm merge` をクリックして確定します。

この操作によってGitHub上のmainが更新されます。preview自体にコミットを追加する操作ではありません。

### 6. 統合結果を確認する

PRの `Conversation` タブで、PRの状態が `Merged` になったことを確認します。`Closed` はマージせずにPRを終了した場合にも使われるため、終了していることだけでは統合成功の判定になりません。

対象リポジトリの `Code` タブを開き、ブランチ選択欄を `main` に切り替えます。統合対象として確認したファイルを開き、期待した追加・変更・削除が反映されていることを確認します。

続いてブランチ選択欄で `preview` が引き続き存在することを確認します。previewは次回も使用するため、PR画面に `Delete branch` が表示されてもクリックしません。

### 統合完了 {#merge-complete}

PRが `Merged` となり、mainに公開対象の変更が反映され、previewが維持されていれば、GitHub上での統合は完了です。mainの読み取り専用化を一時的に解除した場合は、保護の復元と確認まで行って統合作業を終えます。

mainへの統合とWebサイトなどの本番デプロイメントは別の処理です。mainの変更を契機として外部サービスが自動デプロイする構成では、統合後にそのサービスでデプロイメントの成功と公開内容を確認してください。

---

## マージ方式の違い {#merge-methods}

GitHubでは、リポジトリの設定と統合先ブランチの規則に応じて、次の方式を選択できます。これらは一度のPRに対していずれか一つを選ぶもので、順番に実行する操作ではありません。

| 選択肢 | mainへの反映方法 | preview上の元のコミットがmainの祖先になるか |
| --- | --- | --- |
| Create a merge commit | 元のコミットを取り込み、統合用のコミットを作成する | はい |
| Squash and merge | PRの変更を一つの新しいコミットにまとめる | いいえ（新たに統合する元のコミットについて） |
| Rebase and merge | 各コミットの変更をmain上に新しいコミットとして適用する | いいえ（新たに統合する元のコミットについて） |

コミットには識別子となるコミットID（SHA）があります。ファイルの内容が同一でも、親コミットなどが異なれば別のコミットとして扱われます。

例えば、mainとpreviewが同じコミットAを指す状態から、previewにP1とP2の変更を追加したとします。main側に独自の変更や競合がない場合の説明用の例です。

| マージ方式 | 統合後のmain | 統合後のpreview |
| --- | --- | --- |
| Create a merge commit | AとP2を親に持つM（P1・P2も参照可能） | P2 |
| Squash and merge | A → S（P1・P2の変更を集約した新規コミット） | P2 |
| Rebase and merge | A → P1' → P2'（新しいコミットID） | P2 |

Create a merge commitでは、GitがP2をmainに取り込まれたコミットとして判定できます。次回previewにP3を追加してPRを作成した場合、P1とP2は既に共通の祖先に含まれ、P2以降に追加されたP3の変更を比較できます。

Squash and mergeとRebase and mergeでは、同等の変更内容がmainに存在していても、preview上のP1・P2とは異なるコミットIDになります。そのままpreviewで作業を継続すると、以前のコミットが次回のPRに含まれたり、競合への対応が再度必要になったりする場合があります。

そのため、同じpreviewから繰り返しmainへ統合する運用ではCreate a merge commitを採用します。一度の変更で役割を終える作業ブランチや、直線的なコミット構造を必須とする運用では、Squash and mergeやRebase and mergeにも用途があります。

Create a merge commitが選択肢にない場合、管理権限を持つ利用者は、対象リポジトリの `Settings` → `General` → `Pull Requests` で `Allow merge commits` の設定を確認します。またmainに `Require linear history` などのマージ方式を制限する規則が適用されていないか確認します。リポジトリでマージコミットを許可していても、ブランチ側の規則で禁止されていれば使用できません。運用方針で禁止されている場合は、別の方式で統合した後のpreviewの同期も含めて運用を設計する必要があり、本記事の基本手順はそのまま適用できません。

参照：[GitHubのマージ方式](https://docs.github.com/en/pull-requests/reference/pull-request-merges)、[マージ方式の設定と制約](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/configuring-pull-request-merges/about-merge-methods-on-github)

## 統合を妨げる条件がある場合 {#conditional-procedure}

### 読み取り専用のmainへ統合する場合 {#read-only-main}

mainへのすべての更新を禁止している場合は、PRによるマージもmainの更新に該当するため、通常の権限では実行できません。PRを作成することとPRをマージすることは別であり、マージ前の確認までは更新禁止のまま行えます。

読み取り専用化の解除が許可されたリリース作業でのみ、管理権限またはルール編集権限を持つ利用者が次の操作を行います。更新禁止の解除は、マージを実行する直前に行います。

| 使用している保護方式 | 一時的に変更する項目 |
| --- | --- |
| Rulesets | mainに適用される `Restrict updates` を無効にする |
| Classic branch protection rules | mainに適用される `Lock branch` を無効にする |

Rulesetsの場合：

1. 対象リポジトリの `Settings` → `Rulesets` → `Rulesets` を開きます。
2. mainを対象とする更新禁止のRuleset（例：`main-read-only`）を開きます。
3. `Restrict updates` のチェックを外し、他の規則は維持したまま `Save changes` をクリックします。

Classic branch protection rulesの場合：

1. 対象リポジトリの `Settings` → `Branches` を開きます。
2. mainに適用されるClassic branch protection ruleの `Edit` をクリックします。
3. `Lock branch` のチェックを外し、他の規則は維持したまま `Save changes` をクリックします。

両方の方式を使用している場合は、mainの更新を禁止している両方の規則に対応する必要があります。更新禁止とは別の削除禁止やForce Push禁止、レビュー・チェックの必須条件は解除する必要がありません。ただし、他のブランチにも適用される共通の規則を変更すると、それらにも影響するため、上記の操作はmain専用の規則を前提とします。

PRに戻り、マージ欄で更新禁止による制限が解消されたことと、他の必須条件を満たしていることを確認します。[マージの実行](#merge-execution) に従って統合します。

マージ後は変更した保護ルールの編集画面を再び開き、外したチェックを戻して `Save changes` をクリックします。Rulesetsでは `Enforcement status` が `Active` で、`Restrict updates` が有効になっていること、Classicでは `Lock branch` が有効になっていることを確認します。マージできずに作業を中断する場合も、変更した規則は元に戻します。

なお、Ruleset全体を `Disabled` にすると、そのRulesetに含まれる削除禁止などの他の規則まで適用されなくなります。更新だけを一時的に許可したい場合は、Rulesetを有効にしたまま更新禁止の項目だけを変更します。この間は当該規則による直接Pushの制限も解除されるため、PR以外の更新が禁止されているとは限りません。

参照：[Rulesetの編集](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/managing-rulesets-for-a-repository#editing-a-ruleset)、[Restrict updates](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets#restrict-updates)、[Classicの保護ルールの編集](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/managing-a-branch-protection-rule#editing-a-branch-protection-rule)

### mainの取り込みが必要な場合 {#update-preview}

mainにpreviewがまだ取り込んでいないコミットがあり、最新のmainをpreviewに取り込むことが必須になっている場合は、PRの `Conversation` タブ下部で `Update branch` を使用します。方式を選べる場合は `Update with merge commit` を選びます。

この操作の方向は本番への統合とは逆で、mainの変更をpreviewへ取り込みます。previewが更新されたことを確認し、公開前の動作確認や必須チェックを改めて行ってから、元のPRのマージ手順に戻ります。mainを更新する操作ではありません。

競合が発生していて `Resolve conflicts` が利用できる場合は、同じPRのマージ欄から競合解消画面を開きます。競合箇所ごとに採用する内容を編集し、競合を示す区切り（`<<<<<<<`、`=======`、`>>>>>>>`）を除去します。各ファイルの `Mark as resolved` をクリックして解決済みとし、すべての競合を解決したら `Commit merge` をクリックします。GitHubがmainをpreviewへマージするため、変更後のpreviewを再確認します。別のheadブランチを作成するよう求められた場合は、元のpreviewを統合するという前提が変わるため、そのまま進めないでください。

`Update branch` や `Resolve conflicts` が利用できない場合は、ブランチ保護や競合の種類によってブラウザから操作できない可能性があります。競合の解決にはファイルごとの判断が必要となるため、[GitHub公式のコマンドラインによる競合解決手順](https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/resolving-a-merge-conflict-using-the-command-line) を参照し、preview側で解決した後に元のPRへ戻ります。

参照：[PRのheadブランチの更新](https://docs.github.com/en/pull-requests/how-tos/create-pull-requests/keeping-your-pull-request-in-sync-with-the-base-branch)、[GitHub上での競合解決](https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/resolving-a-merge-conflict-on-github)

## previewを継続利用するための運用 {#continued-use}

### previewを継続利用する場合の削除設定 {#keep-preview}

GitHubには、PRのマージ後に統合元のブランチを自動削除する設定があります。previewを残すには、マージ前に次のいずれかの条件を満たす必要があります。

| 運用方針 | 設定 |
| --- | --- |
| 作業ブランチを含めて自動削除しない | リポジトリ全体の `Automatically delete head branches` を無効にする |
| 使い終えた作業ブランチは自動削除し、previewだけは維持する | 自動削除を有効にしたままpreviewを削除禁止にする |

前者の場合、管理者は対象リポジトリの `Settings` → `General` → `Pull Requests` で `Automatically delete head branches` のチェックを外し、無効になっていることを確認します。既に無効なら変更は不要です。

後者の場合は、previewを対象とする削除禁止の規則を使用します。新規にRulesetを作成する場合は、管理者が対象リポジトリの `Settings` → `Rulesets` → `Rulesets` で `New ruleset` → `New branch ruleset` を選択し、以下の設定を行います。

| 設定項目 | 設定値 |
| --- | --- |
| Ruleset name | `protect-preview-from-deletion`（例） |
| Enforcement status | Active |
| Bypass list | 登録なし |
| Target branches | Include by pattern：`preview` |
| Restrict deletions | 有効 |
| その他の規則 | この削除専用Rulesetでは無効 |

Target branchesの `Add a target` → `Include by pattern` で `preview` を入力して追加します。`Create` をクリックし、作成したRulesetがActiveでpreviewの削除を禁止していることを確認します。既に同じ制限が有効なら、新しいRulesetを追加する必要はありません。削除禁止だけを設定する理由は、previewへの通常の更新やPRによる統合まで制限しないためです。

この二つの方式は自動削除の設定範囲が異なります。previewの自動削除を防ぐために両方を設定する必要はありません。手動削除も禁止したい場合は、リポジトリ全体の自動削除設定とは別に、previewに対する削除禁止の規則を使用します。

参照：[ブランチの自動削除](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/configuring-pull-request-merges/managing-the-automatic-deletion-of-branches)、[Rulesetの作成](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/creating-rulesets-for-a-repository)

### PRの差分とマージ後の状態 {#merge-result}

Create a merge commitで統合した後、mainとpreviewの最新コミットIDが一致するとは限りません。mainはマージコミットを指し、previewはマージ前のコミットを指したままだからです。

例えば、mainとpreviewがAから分岐し、mainに設定ファイルの変更B、previewに記事の追加Pがあるとします。競合がなく、両方の変更を採用する場合、マージ結果のmainにはBとPの両方が含まれます。previewにはまだBがありません。

PRに表示される差分は共通の祖先AからPまでの変更です。現在のmainとpreviewの内容を直接比較するとBの違いも含まれますが、マージによってBが必ず削除されるという意味ではありません。

このように、マージ後のmainとpreviewのコミットIDやファイル内容が異なっていても、それだけでは統合失敗とはいえません。PRがMergedであり、公開対象の変更がmainに存在することを確認します。

次回の作業をmainの最新状態から始める必要がある場合は、mainの変更をpreviewへ取り込んでからpreviewを起点に作業を続けます。一方、main側に独自の変更がなく、previewにマージコミットそのものを取り込む運用上の要件もなければ、統合直後にmainからpreviewへのPRを毎回作成する必要はありません。

参照：[GitHubのブランチ比較](https://docs.github.com/en/pull-requests/reference/branches#three-dot-and-two-dot-git-diff-comparisons)

## 参考資料

操作画面の名称と仕様は2026年12月9日に確認したGitHubの公式資料に基づいています。操作手順は公式資料に基づく説明であり、説明用のコミット例は実際のリポジトリの操作記録ではありません。

- [Creating a pull request](https://docs.github.com/en/pull-requests/how-tos/create-pull-requests/creating-a-pull-request?tool=webui)
- [Comparing commits](https://docs.github.com/en/pull-requests/how-tos/commit-changes/comparing-commits)
- [Merging a pull request](https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/merging-a-pull-request?tool=webui)
- [Pull request merges](https://docs.github.com/en/pull-requests/reference/pull-request-merges)
- [Managing rulesets for a repository](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/managing-rulesets-for-a-repository)
