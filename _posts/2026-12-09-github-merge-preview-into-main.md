---
layout: post
mermaid:
  enabled: true
title: "GitHubでpreviewブランチをmainブランチに統合する方法"
date: 2026-12-09
description: "GitHubのPull Requestを使用してpreviewの変更をmainに統合する手順と、継続利用するブランチに適したマージ方式、ブランチ保護の扱い、統合結果の確認方法を解説します。"
categories:
  - 開発環境・開発ツール
tags:
  - Git
  - GitHub
---

GitHub上の `preview` ブランチの変更を `main` ブランチに反映するには、Pull Request（PR：変更内容を確認し、別のブランチへ統合するための機能）を使用します。

| 項目 | 選択する内容 |
| --- | --- |
| base（統合先） | `main` |
| compare（統合元） | `preview` |
| マージ方式 | Create a merge commit |
| マージ後のpreview | 削除せず継続利用する |

この記事では、同一リポジトリ内のpreviewを公開前の確認用、mainを公開用として継続利用する運用を扱います。両ブランチがGitHub上に存在し、公開したい変更がpreviewに反映されていることを前提とします。

操作はGitHubのブラウザ画面で行います。既にGitHub上にある変更を統合するため、ローカルPCへのCloneや新しい作業ブランチの作成は不要です。対象リポジトリへの書き込み権限が必要です。手順1のリポジトリ設定の確認・変更は管理権限を持つ利用者が行います。保護規則の確認・編集については、ルール編集権限を持つ利用者も操作できます。RulesetsとClassic branch protection rulesは、GitHub Freeの公開リポジトリ、およびGitHub Pro、Team、Enterprise Cloudの公開・非公開リポジトリで利用できます。

[基本手順](#merge-procedure)は統合前の設定確認からマージ結果の確認までの順序で説明します。ブランチ保護を使用していない場合は、該当する解除・復元操作を省略します。

## previewからmainへの統合手順 {#merge-procedure}

### 1. 統合前のブランチ設定を確認する {#check-settings}

#### マージ方式を確認する

対象リポジトリの `Settings` → `General` → `Pull Requests` で `Allow merge commits` が有効になっていることを確認します。マージコミットとは、両ブランチの統合を表すコミットです。

無効になっている場合は、この方式を使用する運用であることを確認したうえで有効にします。ただし、mainに `Require linear history`（マージコミットを禁止する規則）などが適用されている場合は、リポジトリ側で許可してもマージコミットを作成できません。マージ方式が運用規則で制限されている場合、本記事の方式はそのまま適用できません。

#### previewが削除されないことを確認する

同じ `Pull Requests` 欄の `Automatically delete head branches` は、PRのマージ後に統合元のブランチを自動削除する設定です。

| 操作結果 | 自動削除を無効にする | 自動削除を有効にしpreviewを削除禁止にする |
| --- | --- | --- |
| previewの自動削除 | されない | されない |
| previewの手動削除 | 可能 | 禁止 |
| 使用済み作業ブランチの自動削除 | されない | される |

表は、他に削除を制限する規則がなく、操作に必要な権限がある場合の比較です。

previewを継続利用し、役割を終えた作業ブランチは自動削除する運用では、後者を採用します。リポジトリ全体の自動削除設定を有効にしても、previewを対象とした削除禁止の規則が適用されていれば、previewは削除されません。

使用済み作業ブランチを自動削除する運用の場合、次の操作でpreviewを削除禁止にします。既に同等の削除禁止が有効なら、規則を新規作成する操作は省略します。

1. `Settings` → `Rules` → `Rulesets` を開き、`New ruleset` → `New branch ruleset` を選択します。
2. 以下の値を設定します。

   | 設定項目 | 設定値 |
   | --- | --- |
   | Ruleset name | `protect-preview-from-deletion`（例） |
   | Enforcement status | Active |
   | Bypass list | 登録なし |
   | Target branches | Include by pattern：`preview` |
   | Restrict deletions | 有効 |
   | その他の規則 | 無効（削除専用の新規Rulesetの場合） |

   Target branchesの `Add a target` → `Include by pattern` で `preview` を入力し、追加します。既定で有効な規則も含め、削除禁止以外の規則をこの新規Rulesetでは有効にしません。previewへの通常の更新を制限するための設定ではないからです。

3. `Create` をクリックし、作成したRulesetの対象がpreview、状態がActive、`Restrict deletions` が有効であることを確認します。
previewの削除禁止が有効になったら、`Settings` → `General` → `Pull Requests` に戻り、`Automatically delete head branches` が有効であることを確認します。無効であり、使用済み作業ブランチを自動削除する運用を採用する場合は有効にします。

既にClassic branch protection rulesなどでpreviewの削除を禁止している場合は、その設定を維持しても目的を達成できます。また、すべてのブランチを自動削除しない運用であれば、`Automatically delete head branches` を無効にしたままで構いません。手動削除も禁止したい場合は、自動削除の設定とは別に削除禁止の規則が必要です。

#### mainの更新制限を確認する

`Settings` → `Rules` → `Rulesets` および `Settings` → `Branches` で、mainに適用される規則を確認します。

Rulesetsの `Restrict updates` やClassic branch protection rulesの `Lock branch` によりmainが読み取り専用になっている場合は、適用中の規則を特定しておきます。PR作成時点では解除せず、手順6で必要になった場合に限り変更します。

### 2. 統合対象のブランチを指定する {#select-branches}

1. GitHubで対象リポジトリを開きます。
2. リポジトリ上部の `Pull requests` タブから `New pull request` をクリックします。
3. `base` に `main`、`compare` に `preview` を選択します。

baseは変更の統合先、compareは統合する変更が存在するブランチです。PR作成後はcompare側をheadとも呼びます。指定を逆にするとmainの変更をpreviewに取り込む操作になるため、選択したブランチ名を確認します。

比較画面はURLから直接開くこともできます。私のポートフォリオであれば [mainとpreviewの比較画面](https://github.com/skskMintCookies/portfolio/compare/main...preview) です。別のリポジトリで操作する場合は自身のリポジトリを使用してください。

### 3. 統合する変更内容を確認する {#check-changes}

比較画面でコミットとファイルの差分を確認し、公開する予定の変更がすべて含まれていること、公開対象外の変更が含まれていないことを確認します。

PRはpreview上の一部のファイルや作業だけを選択して統合する機能ではありません。公開対象外の変更が含まれている場合は、そのままマージしないでください。

GitHubのPRに表示されるファイル差分は、両ブランチの比較の起点となる共通祖先（merge base）からpreviewまでの変更です。main側だけに加えた変更も含めて両ブランチの現在のファイル内容を直接比較するものではありません。この違いの具体例は [PRの差分とマージ後の状態](#merge-result) を参照してください。

既にpreviewのすべてのコミットがmainに取り込まれている場合は、新たに統合する必要はありません。ファイル内容が同じでもコミットの関係が異なる場合にはPRを作成できることがあるため、差分とコミットの両方を確認します。

### 4. Pull Requestを作成する {#create-pr}

既にbaseがmain、headがpreviewのオープン状態のPRがある場合は、そのPRを開いて手順5へ進みます。新しいPRを作成する場合は、比較画面の `Create pull request` をクリックします。

PRの作成画面で必須項目のタイトルを入力します。説明欄は任意ですが、変更内容と公開前の確認結果を記載すると、何を統合するのかをPR上で確認できます。

例えばブログ記事と自己紹介を更新した場合の入力例は次のとおりです。

`Title`：

ブログ記事と自己紹介の更新を本番へ反映

`Description`：

```markdown
## 変更内容
- GitHubの操作手順に関するブログ記事を追加
- 自己紹介ページの記載内容を更新

## 確認結果
- プレビュー環境でビルドが成功していることを確認
- 追加した記事と自己紹介ページの表示を確認
```

上記は入力例です。実際に行った変更と確認結果に置き換えて記載します。

`Create pull request` をクリックし、作成されたPRの `Conversation` タブでpreviewからmainへの統合であることを確認します。PRを作成しただけではmainは更新されません。

公開前の確認が済んでいない段階でPRを作成する場合は `Create draft pull request` を選択し、レビュー可能になってから `Ready for review` で通常のPRに変更します。下書きのままではマージできません。

### 5. レビュー・チェック・マージ競合の状態を確認する {#check-merge}

PRの `Files changed` タブで最終的な変更内容を確認し、`Conversation` タブ下部のマージ欄で統合の条件を確認します。

| マージ欄の状態 | 対応 |
| --- | --- |
| 必須レビューが未完了 | 必要な承認を取得する |
| 必須ステータスチェック（自動テストなど）が未完了 | チェックが成功したことを確認する |
| mainの最新コミットの取り込みが必須 | 下記のブランチ更新を行う |
| マージ競合がある | 下記の競合解消を行う |
| mainが読み取り専用になっている | 手順6で更新禁止を解除する |
| マージ可能 | 次の手順へ進む |

複数の条件が適用されている場合は、それぞれに対応します。既に下書き状態のPRがある場合は、`Ready for review` で通常のPRに変更します。mainを読み取り専用にしている場合は、公開前の確認を終えるまで更新禁止を維持します。マージキューが必須のリポジトリではキューによる統合が必要になるため、この記事の直接マージ手順の対象外です。

#### mainの取り込みが必要な場合

mainの最新コミットがpreviewに含まれていなくても、それだけでマージが禁止されるわけではありません。最新のmainを含むことが必須条件である場合に対応します。

競合がなく、PRのマージ欄に `Update branch` が表示されている場合は、このボタンをクリックします。方式を選択できる場合は `Update with merge commit` を選びます。

これはmainの変更をpreviewへ取り込む操作であり、mainを更新する操作ではありません。previewの更新後は、変更内容、公開前の動作、必須チェックの結果を再確認します。

#### マージ競合がある場合

マージ競合とは、両ブランチで同じ箇所に異なる変更を加えるなど、Gitが自動的に統合できない状態です。

ブラウザから解消できる場合は、次の操作を行います。

1. PRのマージ欄にある `Resolve conflicts` をクリックします。
2. 各ファイルで統合後に採用する内容を編集し、競合を示す区切り（`<<<<<<<`、`=======`、`>>>>>>>`）を除去します。
3. ファイル内のすべての競合を解消したら `Mark as resolved` をクリックします。
4. すべての対象ファイルについて解消した後、`Commit merge` をクリックします。

この操作によってmainの変更がpreviewに取り込まれます。ブランチの更新先を確認する画面が表示された場合は、元のpreviewを更新できる場合のみ進めます。別のheadブランチの作成が必須であれば、この記事で定めた統合元と異なるため、その操作は使用しません。

保護設定などによって `Update branch` を使用できない場合や、ブラウザでは解消できない競合がある場合は、ローカルのGitからpreviewを更新する必要があります。ローカルでpreviewにmainを取り込み、競合がある場合は [GitHub公式のコマンドラインによる競合解決手順](https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/resolving-a-merge-conflict-using-the-command-line) に従って解消し、previewへPushします。mainへの直接Pushは行いません。preview自体の更新が規則で禁止されている場合は、その規則に従って対応してください。

previewを更新した後はPRの変更内容と必須チェックを再確認し、次の手順へ進みます。

### 6. mainの更新禁止を一時的に解除する（読み取り専用の場合のみ） {#read-only-main}

mainへの更新そのものを禁止する規則は、直接PushだけでなくPRによるマージにも適用されます。更新禁止が適用されていない場合、または適用された規則が現在の操作主体によるマージを許可している場合は、この手順を省略します。

読み取り専用化を解除してリリースする運用の場合は、他のマージ条件を満たしたことを確認してから、main専用の更新禁止規則を変更します。解除が許可されていない場合はマージしません。

| 保護方式 | 一時的に解除する項目 |
| --- | --- |
| Rulesets | Restrict updates |
| Classic branch protection rules | Lock branch |

Rulesetsを使用している場合：

1. `Settings` → `Rules` → `Rulesets` を開きます。
2. 手順1で特定したmain専用の更新禁止Ruleset（例：`main-read-only`）を開きます。
3. `Restrict updates` のチェックを外し、`Save changes` をクリックします。

Classic branch protection rulesを使用している場合：

1. `Settings` → `Branches` を開きます。
2. mainに適用される保護ルールの `Edit` をクリックします。
3. `Lock branch` のチェックを外し、`Save changes` をクリックします。

両方式の規則がmainの更新を禁止している場合は、両方の更新制限に対応する必要があります。他のブランチにも適用される共通規則を変更する場合は、main以外にも影響するため、上記の操作はmain専用の規則を前提とします。

Ruleset全体を `Disabled` にする必要はありません。更新禁止だけを解除すれば、同じRulesetに含まれる削除禁止やForce Push禁止などは維持されます。別途設定されたレビューやチェックなどの条件も変更しません。ただし、更新禁止を解除している間は、他の規則で禁止されていなければ直接Pushも可能になります。

設定の仕組みと保護方式の比較については [GitHubでmainブランチを読み取り専用にする方法](/blog/2026/github-main-read-only/) を参照してください。

PRに戻り、mainの更新禁止による制限が解消されたことと、他のマージ条件が引き続き満たされていることを確認します。

### 7. マージ方式を選択して実行する {#merge-execution}

1. PRのマージ欄で方式選択メニューから `Create a merge commit` を選択します。既に `Merge pull request` が表示されている場合は選び直す必要はありません。
2. `Merge pull request` をクリックします。
3. コミットメッセージが表示されたら内容を確認します。変更する理由がなければGitHubが用意したメッセージを使用します。コミット作成者のメールアドレスを選択する欄が表示された場合は、使用するアドレスを選択します。
4. `Confirm merge` をクリックします。

この方式ではpreviewの元のコミットをmainからも参照できるようになります。次回も同じpreviewから統合する場合に、既に取り込んだコミットを再び統合対象にしないためです。他の方式との違いは [マージ方式の違い](#merge-methods) で説明します。

### 8. mainの保護設定を元に戻す（解除した場合のみ） {#restore-protection}

手順6で更新禁止を解除した場合は、マージ操作の直後に変更した規則を元に戻します。マージせずに作業を中断する場合も復元します。

| 保護方式 | 設定画面 | 復元する項目 |
| --- | --- | --- |
| Rulesets | Settings → Rules → Rulesets → 対象のRuleset | Restrict updates |
| Classic branch protection rules | Settings → Branches → 対象のルールのEdit | Lock branch |

変更した項目を再び有効にし、`Save changes` をクリックします。Rulesetsの場合は `Enforcement status` がActiveであることも確認します。解除していない規則は変更しません。

### 9. 統合結果を確認する {#verify-merge}

PRの `Conversation` タブで、状態が `Merged` であることを確認します。`Closed` は統合せずにPRを終了した場合にも使われるため、マージ成功を意味する表示ではありません。

対象リポジトリの `Code` タブを開き、ブランチ選択欄をmainに切り替えます。手順3で確認した公開対象の変更がmainに反映されていることを確認します。

次に、ブランチ選択欄でpreviewが存在することを確認します。PR画面に `Delete branch` が表示されてもクリックしません。previewは次回の公開作業でも使用するためです。

### 統合完了 {#merge-complete}

PRがMergedになり、公開対象の変更がmainに反映され、previewが維持されていることを確認した時点で、GitHub上の統合は完了です。読み取り専用化を解除した場合は、その復元も完了条件に含みます。

mainの変更を契機として外部サービスが自動デプロイする構成では、本番デプロイメントの成功と公開内容を別途確認してください。GitHubでのマージ成功はWebサイトの公開成功を意味するものではありません。

---

## 補足：マージ方式の違い {#merge-methods}

GitHubでは、リポジトリの設定や統合先の規則に応じて、Create a merge commit、Squash and merge、Rebase and mergeのいずれかを選択できます。どの方式を選ぶかによって、統合先に作成されるコミットと、次回のPRに含まれるコミットが変わります。

### 比較する作業の具体例

ポートフォリオを更新し、previewからmainへ2回に分けて変更を反映する場合を考えます。更新を始める時点では、mainとpreviewは同じコミットAを指しているものとします。

| コミット | 内容 |
| --- | --- |
| A | 更新作業を始める前の状態 |
| P1 | 自己紹介ページを更新 |
| P2 | ブログ記事を追加 |
| P3 | 技術スキルページを更新 |

1. previewで自己紹介ページを更新し、コミットP1を作成します。
2. previewでブログ記事を追加し、コミットP2を作成します。
3. 1回目のPRを作成してmainへマージし、自己紹介ページとブログ記事の変更を反映します。
4. 引き続きpreviewを使用し、技術スキルページを更新してコミットP3を作成します。
5. 技術スキルページの変更を反映するため、2回目のPRを作成します。

この例では、mainへの独自の変更や、mainからpreviewへの変更の取り込みは行わず、マージ競合も発生しないものとします。

3種類のマージ方式をそれぞれ手順3で使用した場合に、手順5のPRにどのコミットが含まれるかを比較します。

### 図の読み方

以下の図は、1回目のPRをマージした後、previewにP3を追加して2回目のPRを作成する時点の状態を表しています。

- mainの行：自己紹介ページとブログ記事の変更を取り込んだ状態
- previewの行：さらに技術スキルページの変更を追加した状態
- A、P1、P2、P3などの記号：各コミットを区別するための名前
- コミットを結ぶ線：どのコミットを基に次のコミットが作成されたかを表す関係

図の各ブランチの右端にあるコミットが、そのブランチの最新コミットです。

Gitでは、各コミットをコミットID（SHA）で識別します。同じ変更内容でも、親コミットやコミット作成者の情報などが異なれば、別のコミットになります。1回目のPRで公開したP1とP2がmainにどのように取り込まれたかに注目すると、2回目のPRに含まれるコミットの違いを理解できます。

### Create a merge commit

```mermaid
gitGraph
  commit id: "A"
  branch preview
  checkout preview
  commit id: "P1"
  commit id: "P2"
  checkout main
  merge preview id: "M"
  checkout preview
  commit id: "P3"
```

#### マージによって何が起こるか

mainに、AとP2の両方を親に持つマージコミットMが作成されます。Mは1回目のPRによる統合を表す新しいコミットです。

自己紹介ページの更新（P1）とブログ記事の追加（P2）は、元のコミットIDを維持したままmainに取り込まれます。

#### 2回目のPRに与える影響

GitはP1とP2が既にmainに含まれていると判断するため、2回目のPRに含まれるコミットは技術スキルページを更新したP3だけです。P2が比較の起点となり、P3で追加された変更がファイル差分に表示されます。

#### 具体的な利用場面

公開前の確認用ブランチと公開用ブランチを継続して使用する場合や、複数の作業コミットを元のまま取り込み、ブランチを統合した時点もコミットとして残したい場合に使用します。

例えば、ポートフォリオのpreviewで自己紹介ページやブログ記事を更新し、公開する準備が整った段階でmainへ統合する場合です。公開後も同じpreviewで作業を続けるため、次回のPRでは今回の公開後に追加したコミットを確認できます。

### Squash and merge

```mermaid
gitGraph
  commit id: "A"
  branch preview
  checkout preview
  commit id: "P1"
  commit id: "P2"
  checkout main
  commit id: "S"
  checkout preview
  commit id: "P3"
```

#### マージによって何が起こるか

自己紹介ページの更新（P1）とブログ記事の追加（P2）を一つにまとめ、mainに新しいコミットSを作成します。Sの親はAであり、P2ではありません。

変更内容はmainに反映されますが、元のP1とP2はmainからたどれるコミットにはなりません。

#### 2回目のPRに与える影響

GitはP1とP2をmainに含まれる元のコミットとして扱わないため、2回目のPRにはP1、P2、P3が含まれます。今回新たに公開したい変更はP3だけですが、前回公開したP1とP2も比較対象に残ります。

#### 具体的な利用場面

一つの機能追加や不具合修正に関する複数のコミットを、一つの変更単位として統合したい場合に使用します。

例えば、検索機能の追加を目的とする作業ブランチに、次のコミットがあるとします。

- 検索機能の追加
- 検索条件の修正
- 表示位置の調整
- テストコードの修正

これらを「検索機能の追加」という一つのコミットにまとめて統合します。統合後に作業ブランチの役割が終了し、元の個々のコミットを統合先に残す必要がない運用に適しています。

### Rebase and merge

```mermaid
gitGraph
  commit id: "A"
  branch preview
  checkout preview
  commit id: "P1"
  commit id: "P2"
  checkout main
  commit id: "P1'"
  commit id: "P2'"
  checkout preview
  commit id: "P3"
```

#### マージによって何が起こるか

自己紹介ページの更新（P1）とブログ記事の追加（P2）をmainに順番に適用し直し、新しいコミットP1'とP2'を作成します。

変更は個別のコミットとして維持されますが、GitHubによるRebase and mergeではコミットIDが新しくなります。統合専用のマージコミットは作成されません。

#### 2回目のPRに与える影響

mainに存在するP1'とP2'は、previewのP1とP2とは別のコミットです。そのため、2回目のPRにはP1、P2、P3が含まれます。

#### 具体的な利用場面

個々の変更をコミット単位で区別したまま統合し、統合先にマージコミットを作成せずにコミットを直線状に並べたい場合に使用します。

例えば、検索機能の追加を目的とする作業ブランチで、変更の目的ごとに次のコミットを作成したとします。

- 検索処理の追加
- 検索結果の表示処理の追加
- 検索機能のテストの追加

これらを一つにまとめず、個別の新しいコミットとしてmainに順番に追加します。各変更を独立して確認できる状態を維持しながら、マージコミットを作成しない運用に適しています。

### 3種類のマージ方式の比較

| 比較項目 | Create a merge commit | Squash and merge | Rebase and merge |
| --- | --- | --- | --- |
| 個々のコミット | 元のまま維持 | 一つに集約 | 個別に再作成 |
| 元のコミットID | 維持 | 維持しない | 維持しない |
| マージコミット | 作成する | 作成しない | 作成しない |
| 直線的なコミット構造 | 維持しない | 維持する | 維持する |
| 1回目の統合後のmainの最新コミット | M | S | P2' |
| 2回目のPRに含まれるコミット | P3 | P1、P2、P3 | P1、P2、P3 |
| 主な利用場面 | 元のコミットを維持する統合 | 一つの機能追加・不具合修正に集約する統合 | 変更単位を維持する直線的な統合 |
| 今回のpreviewからmainへの統合 | 採用 | 不採用 | 不採用 |

直線的なコミット構造については、統合前のmainが直線的である場合の比較です。2回目のPRに含まれるコミットは、上記の具体例の条件に基づく結果です。

### 今回の運用でCreate a merge commitを採用する理由

3方式とも、上記の例では1回目のPRで自己紹介ページとブログ記事の変更をmainに反映します。ただし、変更内容が同じでも、元のコミットがmainに含まれるかどうかは方式によって異なります。

Squash and mergeとRebase and mergeでは、previewを同期せずに作業を続けると、既に公開した変更のコミットも次回のPRに含まれます。同じ箇所をさらに編集した場合には、以前の変更に関する競合を再び解消する必要が生じることもあります。この2方式で統合元のブランチを継続利用する場合は、次回までにブランチの同期方法を決めておく必要があります。

この記事ではpreviewを削除せずに繰り返し使用するため、元のコミットIDを維持したままmainに取り込み、次回のPRでは新たに追加したコミットを確認できるCreate a merge commitを採用します。

## 補足：PRの差分とマージ後の状態 {#merge-result}

Create a merge commitで統合すると、mainは新しいマージコミットを指しますが、previewはマージ前のコミットを指したままです。両者の最新コミットIDが一致しなくても、統合の失敗を意味するものではありません。

また、両ブランチに独自の変更がある場合は、統合後のファイル内容も異なることがあります。

例えば、mainとpreviewがコミットAから分岐し、mainでは設定ファイルを変更するコミットB、previewではブログ記事を追加するコミットPを作成したとします。競合がなく両方の変更を採用する場合の説明用の例です。

| 確認する対象 | 結果 |
| --- | --- |
| PRのファイル差分 | AからPまでのブログ記事の追加 |
| マージ後のmain | 設定ファイルの変更Bとブログ記事の追加P |
| マージ後のpreview | ブログ記事の追加P（Bは未反映） |

PRの差分は現在のmainとpreviewの全ファイルを照合した結果ではないため、main側の変更Bがpreviewに存在しないことを理由に、Bがマージ時に削除されるわけではありません。

次回の作業でmain側の変更Bを必要とする場合は、mainの変更をpreviewに取り込んでから作業を続けます。一方、main側に独自の変更がなく、マージコミットそのものをpreviewにも取り込む必要がない場合は、統合のたびにmainからpreviewへのPRを作成する必要はありません。

## 参考資料

2026年12月9日に参照したGitHub公式資料に基づく手順です。コミットの例は仕組みを説明するための仮定であり、実際のリポジトリで保護設定の変更や本番へのマージを試験した結果ではありません。

- [Creating a pull request](https://docs.github.com/en/pull-requests/how-tos/create-pull-requests/creating-a-pull-request)
- [Merging a pull request](https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/merging-a-pull-request)
- [Pull request merges](https://docs.github.com/en/pull-requests/reference/pull-request-merges)
- [Branches — Comparing branches in pull requests](https://docs.github.com/en/pull-requests/reference/branches#comparing-branches-in-pull-requests)
- [Configuring commit merging for pull requests](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/configuring-pull-request-merges/configuring-commit-merging-for-pull-requests)
- [Managing the automatic deletion of branches](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/configuring-pull-request-merges/managing-the-automatic-deletion-of-branches)
- [Creating rulesets for a repository](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/creating-rulesets-for-a-repository)
- [Managing rulesets for a repository](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/managing-rulesets-for-a-repository)
- [Available rules for rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets)
- [Managing a branch protection rule](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/managing-a-branch-protection-rule)
- [Keeping your pull request in sync with the base branch](https://docs.github.com/en/pull-requests/how-tos/create-pull-requests/keeping-your-pull-request-in-sync-with-the-base-branch)
- [Resolving a merge conflict on GitHub](https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/resolving-a-merge-conflict-on-github)
- [REST API — Create a pull request](https://docs.github.com/en/rest/pulls/pulls#create-a-pull-request)
