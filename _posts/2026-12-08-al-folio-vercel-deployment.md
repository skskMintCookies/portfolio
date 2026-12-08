---
layout: post
title: "al-folioとVercelでポートフォリオを無料公開する方法"
date: 2026-12-08 00:00:00 +0900
description: "GitHub Pagesを使用せず、al-folioをVercelの無料サブドメインで公開し、GitHubの変更を自動デプロイする手順と、ビルド設定の採用理由、構築時に発生したエラーへの対応を解説します。"
categories:
  - 開発環境・開発ツール
tags:
  - GitHub
  - Vercel
  - Jekyll
  - al-folio
  - Bundler
---

GitHubでal-folioのソースコードを管理し、Vercelで静的サイトを生成・公開します。独自ドメインを購入せず、Vercelが提供する `vercel.app` のサブドメインを利用します。GitHub Pagesは公開先として使用しません。

この記事では、まず公開までの手順を示し、その後でビルド設定の採用理由と、構築時に発生したエラーについて説明します。GitHubとVercelのアカウントは作成済みとします。リポジトリ名とプロジェクト名には説明用の `my-portfolio` を使用します。

## 第1部　ポートフォリオの構築・公開手順

### 1. 採用する設定

この手順では、GitHubの個人アカウントが所有するリポジトリとVercelのHobbyプランを使用します。Hobbyは個人の非商用利用を対象とし、使用量の上限があります。[プランの利用条件](https://vercel.com/docs/plans/hobby)と[利用上限](https://vercel.com/docs/limits)を参照してください。

| 設定する場所 | 項目 | 採用する値 |
| --- | --- | --- |
| GitHub | Repository name | `my-portfolio`（例） |
| GitHub | GitHub Pages | 公開しない |
| Vercel | Application Preset（既存プロジェクトのFramework Preset） | Jekyll |
| Vercel | Root Directory | リポジトリのルート |
| Vercel | Install Command | 標準設定（Override OFF） |
| Vercel | Build Command | Override ON：下記コマンド |
| Vercel | Output Directory | 標準設定（Override OFF） |
| Vercel | Environment Variables | `JEKYLL_ENV=production` |
| Vercel | ProductionのBranch Tracking | `main` |
| Vercel | Domains | 割り当て済み、または登録した `vercel.app` サブドメイン |
| al-folio | `baseurl` | 空文字列 |

Build Command:

```bash
bundle exec ruby -E UTF-8 -S jekyll build
```

これはUTF-8で記述した通常の静的ページを公開するための推奨初期設定です。既存サイトの運用設定の転記でも、この設定だけで新規プロジェクトを作成した再現試験の結果でもありません。Notebook変換や画像変換を利用する場合の条件は第3節と第10・11節で説明します。`BUNDLE_PATH`、`BUNDLE_FROZEN`、`BUNDLE_DEPLOYMENT`、`LANG`、`LC_ALL`、`RUBYOPT` は一律に追加せず、第12節の条件に応じて選択します。

以下ではブラウザのみで構築します。GitHubの画面名称は公式操作資料、Vercelの名称は公開されている新規作成画面および公式操作資料に基づきます（2026年12月8日確認）。ログイン後のVercel画面は全項目を直接操作して確認したものではないため、確認できない表示名は推測せず、操作対象と確定する設定の意味を記載します。

### 2. GitHubにal-folioのリポジトリを作成する

1. GitHubにログインし、[al-folioの公式リポジトリ](https://github.com/alshedivat/al-folio)を開きます。
2. ファイル一覧の上にある `Use this template` を開き、`Create a new repository` を選択します。
3. `Owner` で自分の個人アカウントを選択します。
4. `Repository name` に `my-portfolio` など任意の名前を入力します。説明は任意です。
5. リポジトリの公開範囲を `Public` または `Private` から選択します。選択基準は下表のとおりです。
6. `Include all branches` は選択しません。テンプレートの既定ブランチのファイルを使用し、必要な作業ブランチは自身のリポジトリで作成します。
7. `Create repository from template` をクリックします。
8. 作成された自分のリポジトリの `Code` タブで、ファイル一覧に `Gemfile`、`_config.yml`、`_pages/`、`_posts/` があることを確認します。ブランチ選択欄で既定ブランチの名前も確認します。以下は `main` の場合です。

| 公開範囲 | 選択する条件 |
| --- | --- |
| Public | ポートフォリオのソースも公開する場合 |
| Private | ソースを公開せず、生成されたサイトだけを公開する場合 |

GitHubのリポジトリの公開範囲はソースコードへのアクセスを制御する設定です。Vercelの公開サイトへのアクセス制御とは異なります。個人所有のPrivateリポジトリもGit連携の対象にできますが、HobbyではGitHub Organization所有のPrivateリポジトリからのデプロイはできません。PrivateリポジトリのコミットをHobbyでデプロイする際は、コミット作成者とHobbyチーム所有者の対応も必要です。

テンプレートから作成すれば、テーマのページ構造やブログ機能を引き継げます。GitHub Pagesを利用しないので、リポジトリ名を `ユーザー名.github.io` とする必要はありません。

参照：[GitHubのテンプレート作成手順](https://docs.github.com/en/repositories/creating-and-managing-repositories/creating-a-repository-from-a-template)、[VercelのGit連携とPrivateリポジトリの条件](https://vercel.com/docs/git#deploying-private-git-repositories)、[コミット作成者の条件](https://vercel.com/docs/deployments/troubleshoot-project-collaboration)

### 3. GitHub Pages・GitHub Actionsとal-folioを初回公開前に設定する

#### GitHub Actionsを無効化する範囲を選ぶ

| 利用方針 | 操作する画面 | 選択する項目 |
| --- | --- | --- |
| GitHub Actionsを一切使用しない | Settings → Actions → General | Disable actions |
| 他のワークフローを使用する | リポジトリ直下のActionsタブ | Deploy site → Disable workflow |

GitHub Actionsを使用しない場合は前者を選択します。他の検査などを利用する場合は後者を選択します。両方を設定する必要はありません。

##### A. リポジトリのActions全体を停止する

1. 自分のGitHubリポジトリを開きます。
2. リポジトリ名の下の `Settings` タブを選択します。
3. 左側の `Actions` を展開し、`General` を選択します。
4. `Actions permissions` で `Disable actions` を選択します。
5. 同じ設定欄の `Save` をクリックします。
6. `Disable actions` が選択された状態を確認します。リポジトリ上部の `Actions` タブは非表示になります。

##### B. GitHub Pagesの公開用ワークフローだけを停止する

1. 自分のGitHubリポジトリの `Code` タブで `.github/workflows/deploy.yml` を開きます。
2. ファイル先頭の `name` の値を確認します。確認したal-folio公式ソースでは `Deploy site` です。
3. リポジトリ名の下にある `Actions` タブを選択します。Settings内のActionsではありません。
4. 左側のワークフロー一覧から `Deploy site`（取得した版の `name` に対応する項目）を選択します。
5. ワークフローの `Show workflow options`（三点メニュー）を開き、`Disable workflow` を選択します。
6. 対象ワークフローが無効化された表示を確認します。再有効化するための `Enable workflow` が表示される状態です。

Aが既に適用されているなら、Bは不要です。上部のActionsタブが表示されないため、SettingsのActions permissionsで状態を確認します。組織のポリシーや権限によって設定できない場合もあります。

参照：[リポジトリ全体のActions設定](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/enabling-features-for-your-repository/managing-github-actions-settings-for-a-repository#managing-github-actions-permissions-for-your-repository)、[個別ワークフローの停止](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/disable-and-enable-workflows#disabling-a-workflow)、[al-folioのDeploy site定義](https://github.com/alshedivat/al-folio/blob/main/.github/workflows/deploy.yml)

#### GitHub Pagesを公開しない状態にする

1. 自分のリポジトリの上部の `Settings` タブを開きます。
2. 左側の `Pages` を選択します。
3. `Build and deployment` の `Source` を確認します。ブランチ公開方式（`Deploy from a branch`）で公開元が設定されていなければ、その状態を維持します。
4. 既にGitHub Pagesが公開されている場合は、公開URLを示す `Your site is live at` の横の三点メニューから `Unpublish site` を選択します。
5. ブランチ公開方式で公開元が設定されたままの場合は、`Branch` のブランチ選択欄を `None` に変更し、`Save` をクリックします。
6. Pagesの公開URLが配信されていないことを確認します。新規リポジトリで公開していない場合はUnpublishの操作は不要です。

| 操作 | 制御対象 |
| --- | --- |
| Unpublish site | 現在のPagesデプロイメントの公開 |
| ブランチ公開元をNoneにする | ブランチを公開元とする設定 |
| Disable workflow | 指定したワークフローの今後の実行 |
| Disable actions | リポジトリ内の全ワークフローの実行 |

ワークフローを停止しただけでは、既に配信済みのPagesサイトは非公開になりません。Unpublishもソースや公開設定をすべて削除する操作ではなく、新しいPagesデプロイメントが作成されると再公開され得ます。VercelはGitHub AppによってGitコミットを取得するため、Pages用ワークフローを停止してもVercelのGit連携は別に動作します。

参照：[GitHub Pagesの公開停止](https://docs.github.com/en/pages/getting-started-with-github-pages/unpublishing-a-github-pages-site)、[公開元の設定](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

#### GitHubのブラウザ上で設定ファイルを編集する

以後、既存ファイルを編集する場合は次の操作を使用します。

1. 自分のリポジトリの `Code` タブを開き、ファイル一覧上部のブランチ選択欄で編集対象のブランチを選びます。
2. 対象ファイル（ここではルートの `_config.yml`）を開き、ファイル表示欄右上の鉛筆アイコンを選択します。
3. 編集欄で該当する設定を変更します。既存のキーを置換し、同じキーを重複して追加しません。
4. `Preview` で変更内容を確認してから `Commit changes...` をクリックします。
5. `Commit message` に変更内容を入力します。初期設定時に `main` への直接コミットが許可され、まだ公開前であれば、現在のブランチへコミットする選択肢を使用して `Commit changes` をクリックします。作業ブランチで編集している場合も、そのブランチへのコミットを選びます。
6. 直接コミットが許可されない場合は、作業ブランチで編集し、第7節のPull Request手順で対象ブランチへ反映します。
7. ファイル表示に戻り、選択中のブランチに設定値が反映されたことを確認します。

参照：[GitHubで既存ファイルを編集する方法](https://docs.github.com/en/repositories/working-with-files/managing-files/editing-files)

#### al-folioの初回ビルド条件を確認する

公式テンプレートの `_config.yml` には、確認時点で `url: https://alshedivat.github.io` と `baseurl: /al-folio` が設定されています。Vercelではホストのルートへ配信するため、初回ビルド前に `baseurl` を次の値に変更します。`url` は公開ドメインが確定した第5節で変更します。それまでの初回デプロイは生成・配信の確認用です。

```yaml
baseurl: ""
```

追加機能についても、初回ビルド前に同じファイルを確認します。

| 確認対象 | 判断基準 |
| --- | --- |
| `imagemagick.enabled` | 派生画像の生成を利用する場合は有効のまま、実行ファイルが使用できる環境を用意する |
| `jekyll-jupyter-notebook` と `_posts/` 内のNotebook参照 | Notebookを含むページを生成する場合はPython依存関係と変換機能の動作も必要 |
| `Gemfile`、`requirements.txt`、`package.json`（存在する場合） | 使用する機能の依存関係を定義したファイルとして扱い、一律に削除しない |

確認した公式テンプレートでは `imagemagick.enabled` は `true` です。派生画像を生成しない運用を選択した場合に限り、`imagemagick` の配下の `enabled` を `false` に変更します。画像の表示とレスポンシブレイアウト全体を停止する設定ではありません。Notebook参照を含むサンプルが存在する場合は、そのページの生成もビルドの対象です。本記事はNotebook変換の正常動作までは保証しておらず、利用する機能を一律に無効化する手順でもありません。

参照：[al-folio公式設定](https://github.com/alshedivat/al-folio/blob/main/_config.yml)、[カスタマイズガイド](https://github.com/alshedivat/al-folio/blob/main/docs/CUSTOMIZE.md)

### 4. VercelにGitHubリポジトリを登録する

#### プロジェクトの作成とGitHub Appの接続

1. [Vercel Dashboard](https://vercel.com/dashboard)を開きます。チーム切り替え欄で自身のHobbyチームを選択します。
2. ダッシュボードの `Add New…` メニューから `Project` を選択します。
3. `Import Git Repository` でGitHubのアカウントを選択します。GitHubが未接続であればGitHubへの接続操作を行います。
4. GitHub Appのインストール画面が表示されたら、自分のリポジトリを所有するアカウントを選択します。アクセス範囲で `Only select repositories` を選び、`Select repositories` から `my-portfolio` を指定します。要求される権限を確認し、個人アカウントへのインストールでは `Install` をクリックします。`All repositories` を選ぶ方式でも連携できますが、許可されるリポジトリの範囲が異なります。
5. Vercelのリポジトリ一覧に戻り、対象リポジトリの横の `Import` をクリックします。

既にGitHub Appを導入していて対象リポジトリが表示されない場合は、GitHubの画面右上のプロフィール画像から個人アカウントの `Settings` を開き、左側の `Applications` → `Installed GitHub Apps` でVercelの横の `Configure` をクリックします。`Repository access` で `Only select repositories` を使用している場合は、`Select repositories` から対象リポジトリを追加し、`Save` をクリックします。GitHub Appのアクセス許可はソース取得と自動デプロイに必要です。GitHub Pagesを有効にすることとは関係ありません。

参照：[Vercelのプロジェクト作成](https://vercel.com/docs/projects/managing-projects#creating-a-project)、[GitHub連携の権限](https://vercel.com/docs/git/vercel-for-github)、[GitHub Appのインストール](https://docs.github.com/en/apps/using-github-apps/installing-a-github-app-from-a-third-party)、[インストール済みGitHub Appsの設定](https://docs.github.com/en/apps/using-github-apps/reviewing-and-modifying-installed-github-apps)

#### New Project画面でビルド設定を指定する

1. `Project Name` に `my-portfolio` など任意の名前を入力します。
2. `Application Preset` で `Jekyll` を選択します。新規作成画面の名称です。既存プロジェクトの公式ビルド設定資料では `Framework Preset` と表記されています。
3. `Root Directory` はリポジトリのルートのままにします。ルートの `Gemfile` と `_config.yml` を使うため、サブディレクトリを選択しません。必要な場合は `Edit` からルートを選択します。
4. `Build and Output Settings` を展開し、次の設定にします。

| 入力項目 | Override | 内容 |
| --- | --- | --- |
| Build Command | ON | `bundle exec ruby -E UTF-8 -S jekyll build` |
| Output Directory | OFF | 自動設定（通常は `_site`） |
| Install Command | OFF | 自動設定 |

Overrideを無効にする操作は入力欄を空文字列にして独自コマンドを保存する操作ではありません。既定値を使用する状態に戻します。新規作成画面で上書き用のコントロールの形が異なる場合も、この設定状態を目標にします。

#### 環境変数を入力して初回デプロイする

1. `Environment Variables` を展開し、`Key` に `JEKYLL_ENV`、`Value` に `production` を入力します。新規作成画面で環境を指定できる場合はProductionとPreviewを対象とします。環境の選択欄がなければ、作成後に次項の方法で適用範囲を確認・変更します。
2. `Deploy` をクリックします。
3. 初回ビルドが終了したら作成したプロジェクトをダッシュボードから開きます。プロジェクトの `Deployments` で新しく作成されたデプロイメントを選択し、`Ready` になっていることを確認します。失敗した場合はその詳細画面のBuild Logsを開き、第3部を参照します。

参照：[Vercelの新規作成画面](https://vercel.com/new/import)、[ビルド設定](https://vercel.com/docs/builds/configure-a-build)、[Gitリポジトリのデプロイ](https://vercel.com/docs/git)

#### 既存プロジェクトでビルド設定・環境変数を確認する

初回作成後に修正する場合は、新規プロジェクトを作成し直す必要はありません。

- Vercel Dashboardで対象プロジェクトを選択し、`Settings` → `Build and Deployment` を開きます。Framework SettingsのFramework Preset、Build Command、Output Directory、Install Commandを確認し、変更した設定欄の `Save` で確定します。
- 同じプロジェクトの `Settings` → `Environment Variables` を開きます。新規登録は `Add New` の変数名の欄（公式管理手順では `Name`）に `JEKYLL_ENV`、`Value` に `production` を入力します。既に登録されている場合は一覧で変数名の右側にある三点メニューを開き、編集操作を選択します。適用先はProductionとPreview（全Previewブランチ）です。`Save` で確定し、一覧で値の登録と適用範囲を確認します。

`JEKYLL_ENV` はDevelopmentに必須ではありません。Previewでも本番向けのJekyll処理を使うため、ProductionとPreviewに同じ値を指定します。Vercelの公開先をProductionに変更する設定ではありません。

変更した設定は新しいデプロイメントで反映します。ソースの変更を伴わない場合は第17節の再デプロイ手順を使用します。

参照：[Vercelのビルド設定](https://vercel.com/docs/builds/configure-a-build)、[環境変数の管理](https://vercel.com/docs/environment-variables/managing-environment-variables)、[環境変数の適用範囲](https://vercel.com/docs/environment-variables/manage-across-environments)

### 5. 本番ブランチと無料サブドメインを設定する

#### Git接続と本番ブランチを確認する

1. Vercel Dashboardで作成したプロジェクトを開きます。
2. `Settings` → `Git` を開き、Connected Git Repositoryが自分の `my-portfolio` になっていることを確認します。
3. `Settings` → `Environments` → `Production` を開きます。
4. `Branch Tracking` に本番公開に使用する `main` が指定されていることを確認します。別のブランチになっている場合は `main` を指定し、`Save` をクリックします。

これ以降は `main` への変更がProduction Deploymentの対象になります。テンプレートから作成したリポジトリの既定ブランチが別名の場合は、そのブランチを本番とするか、mainを用意するかを先に決め、その名前に読み替えます。

参照：[VercelのGit設定](https://vercel.com/docs/project-configuration/git-settings)、[Production Branchの設定](https://vercel.com/docs/git)、[Vercel Academyの設定確認手順](https://vercel.com/academy/build-and-launch-with-ai/save-your-first-edit)

#### 無料サブドメインを確定する

1. 同じプロジェクトの `Settings` → `Domains` を開きます。
2. 本番用として割り当てられている `vercel.app` のドメインを確認します。その名前を使用するなら、新しいドメインの追加は不要です。
3. 別の名前を使用する場合は `Add Domain` を選択し、例えば `my-portfolio.vercel.app` を入力します。URLの `https://` やパスは含めず、ホスト名を入力します。
4. 関連付ける環境としてProductionを選択し、追加・保存を確定します。希望する名前が使用できない場合は別の利用可能な名前を選びます。
5. Domains一覧に登録したホスト名が表示され、本番環境に割り当てられていることを確認します。

参照：[Vercelのドメイン設定](https://vercel.com/docs/domains/working-with-domains/add-a-domain)、[Vercel Academyのドメイン設定](https://vercel.com/academy/vercel-foundations/vercel-settings)

#### al-folioのURLを更新する

GitHubに戻り、第3節の既存ファイル編集手順で `_config.yml` の既存の `url` と `baseurl` を変更します。下記のホスト名は例であり、Domainsで実際に確定した名前を入力します。

```yaml
url: https://my-portfolio.vercel.app
baseurl: ""
```

この設定を本番ブランチに反映します。`main` への直接コミットが許可されていなければ、第7節のPull Request手順で反映します。第6節の方法で対応するProduction DeploymentがReadyになったことを確認し、確定した公開URLをブラウザで開きます。

`url` は生成される絶対URLの基準、`baseurl` はホスト内の配置パスです。Jekyllにホスト名を書いてもVercelへのドメイン登録にはなりません。`baseurl: /al-folio` が残っていると、テーマが生成するCSS・画像・ページリンクに余分なパスが付く場合があります。

参照：[al-folioの公式設定](https://github.com/alshedivat/al-folio/blob/main/_config.yml)、[カスタマイズガイド](https://github.com/alshedivat/al-folio/blob/main/docs/CUSTOMIZE.md)

### 6. GitHubからの自動デプロイを確認する

GitHub上でコミットを作成すると、接続済みのVercelが対象コミットを取得してビルドします。ローカルで変更しただけでpushしていない場合はVercelに届きません。次の表は対象ブランチが自動デプロイ対象で、本番ブランチが `main` の場合です。

| GitHubでの操作 | Vercelでの結果 |
| --- | --- |
| mainへのpush・マージ | Production Deployment |
| previewへのpush・マージ | Preview Deployment |
| その他の作業ブランチへのpush | Preview Deployment |

`preview` はGitブランチ名の例であり、Vercelが作成するブランチではありません。専用のpreviewブランチがなくても、main以外の作業ブランチでPreview Deploymentを利用できます。GitHub Appの権限、コミット作成者、Ignored Build Stepなどの条件によってデプロイが拒否・省略されることがあります。

#### 対象コミットのデプロイメントを確認する

1. GitHubの `Code` タブで対象ブランチを選択し、最新コミットを確認します。
2. Vercel Dashboardから対象プロジェクトを選び、`Deployments` を開きます。
3. 一覧で対象のブランチとコミットに対応するデプロイメントを選択します。必要ならブランチ・状態・環境の絞り込みを使用します。
4. デプロイメントの詳細でコミットと対象環境（ProductionまたはPreview）を照合し、`Ready` を確認します。Errorの場合はBuild Logsを開きます。
5. Previewはそのデプロイメントに割り当てられたURL、本番はDomainsに登録した公開URLを開きます。Previewにアクセス制限がある場合は許可されたアカウントで認証します。
6. 変更した内容が表示されていることを確認します。Readyはデプロイメントの作成が成功したことを示し、すべてのページや個別機能の正常動作を保証する状態ではありません。

Git連携だけで自動デプロイを実現するので、Vercel専用のGitHub Actionsや独自デプロイスクリプトを追加する必要はありません。

参照：[Git連携によるデプロイ](https://vercel.com/docs/git)、[デプロイメントの管理](https://vercel.com/docs/deployments/managing-deployments)、[Production・Preview環境](https://vercel.com/docs/deployments/environments)

### 7. プロフィール、開発実績、ブログを更新する

al-folioの既存機能を使用します。具体的なファイル名やメタデータは取得した版に従います。

| 掲載内容 | 主な編集対象 |
| --- | --- |
| サイト名、説明、フッター | `_config.yml` |
| プロフィール | `_pages/about.md` など |
| 開発したアプリケーション | `_projects/` のMarkdown |
| 技術記事 | `_posts/` のMarkdown |
| 画像 | `assets/img/` |
| SNS・外部リンク | `_data/` やプロフィール設定 |

公開前の確認を行う運用の例として、`main` を本番、`preview` を公開前確認、個別の作業ブランチを編集用に使用します。previewは必須ではなく、作業ブランチからmainへ直接Pull Requestを作る運用も成立します。

#### 必要なブランチを作成する

1. GitHubで自分のリポジトリの `Code` タブを開きます。
2. ファイル一覧のブランチ選択メニューから `View all branches` を選択します。
3. ブランチ一覧の `New branch` をクリックします。
4. `New branch name` に `preview`、`Source` に `main` を指定します。
5. `Create new branch` をクリックします。
6. 同じ方法で作業ブランチ（例：`blog/example`）を作成します。今回は `Source` に `preview` を指定します。
7. `Code` タブのブランチ選択欄で `blog/example` を選択します。

previewを設けない運用では、作業ブランチをmainから作成し、以後の取り込み先をmainに読み替えます。ブランチ作成やコミットにはリポジトリへの書き込み権限が必要です。

参照：[GitHubのブランチ作成](https://docs.github.com/en/pull-requests/how-tos/commit-changes/managing-branches-within-your-repository#creating-a-branch)

#### GitHubのブラウザで技術記事を追加する

1. `Code` タブで作業ブランチを選択した状態で `_posts/` を開きます。
2. ファイル一覧の上の `Add file` → `Create new file` を選択します。
3. 新規ファイル名の欄に `2026-12-08-example.md` などJekyllの `YYYY-MM-DD-title.md` 形式に従った名前を入力します。
4. 既存記事と同じFront Matter形式と本文を記述します。例えば次の内容です（公開日とタイトルは実際の記事に合わせます）。

```markdown
---
layout: post
title: "開発したアプリケーションの紹介"
date: 2026-12-08
---

アプリケーションの概要を記載します。
```

##### 記事のコミットと確認

1. `Commit changes...` をクリックし、`Commit message` に変更内容を入力して現在の作業ブランチへのコミットを選び、`Commit changes` をクリックします。
2. 第6節のデプロイメント確認手順で作業ブランチのPreview Deploymentを開き、ブログ一覧と記事の表示を確認します。

既存ファイルを変更する場合は第3節のファイル編集手順を使用します。プロフィールやアプリケーションの説明、GitHubリンクは各ページ・コレクションの既存形式に従って編集します。

参照：[GitHubのファイル作成](https://docs.github.com/en/repositories/working-with-files/managing-files/creating-new-files)、[Jekyllのブログ記事](https://jekyllrb.com/docs/posts/)

#### Pull Requestで公開前確認と本番反映を行う

1. GitHubで対象リポジトリの `Pull requests` タブを開き、`New pull request` を選択します。作業ブランチのファイル一覧上部に `Compare & pull request` が表示されている場合は、そこからも開始できます。
2. 比較画面で `base`（取り込み先）に `preview`、`compare`（変更元）に `blog/example` を選択します。変更差分を確認します。
3. `Create pull request` をクリックします。タイトルと説明を入力する画面で内容を記載し、再度 `Create pull request` をクリックして作成を確定します。
4. Pull Requestの変更差分と必要な検査を確認します。マージが許可され、通常のマージ方式が有効であれば、`Merge pull request` → `Confirm merge` で取り込みます。別のマージ方式のみ許可されている場合は、リポジトリの設定に従います。
5. Vercelの `Deployments` で、更新されたpreviewブランチに対応するPreview Deploymentを確認します。この時点ではmainの本番公開内容は変更されていません。
6. 本番に反映するときは同じPull Request作成手順で `base: main`、`compare: preview` を指定し、内容を確認してマージします。
7. VercelのProduction DeploymentがReadyになり、本番ドメインで変更内容が表示されることを確認します。

参照：[Pull Requestの作成](https://docs.github.com/en/pull-requests/how-tos/create-pull-requests/creating-a-pull-request)、[Pull Requestのマージ](https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/merging-a-pull-request)

#### ローカルPCから更新する場合

ここまでのブラウザ操作だけでも公開・更新が成立します。ローカルPCで編集する方式は別の選択肢です。Gitが導入済みで、GitHubに対する認証が設定済みであることを前提とします。初回は、リポジトリを保存したいディレクトリで、GitHubのCodeタブにあるHTTPSのクローンURLを使用します。

```bash
git clone https://github.com/YOUR-USERNAME/my-portfolio.git
cd my-portfolio
git switch preview
git pull --ff-only
git switch -c blog/example
```

これはまだローカルにクローンしておらず、リモートにpreviewがあり、blog/exampleが未作成の場合の例です。`YOUR-USERNAME` は自分のアカウント名に置き換えます。編集後、次の操作で追加したファイルだけをコミットし、作業ブランチを公開します。

```bash
git status
git add _posts/2026-12-08-example.md
git commit -m "Add technical article"
git push -u origin blog/example
```

以後、同じ作業ブランチからのpushには設定済みの追跡先を利用できます。Pull Requestの作成から公開確認までは前項と同じです。既にブラウザで作業ブランチを作成した場合は新規作成コマンドを繰り返さず、そのブランチへ切り替えます。

参照：[リポジトリのクローン](https://docs.github.com/en/repositories/creating-and-managing-repositories/cloning-a-repository)、[git switch](https://git-scm.com/docs/git-switch)、[git push](https://git-scm.com/docs/git-push)

## 第2部　各方式・設定の採用理由

### 8. なぜal-folioとVercelを組み合わせるのか

各構成要素の役割は異なります。

| 構成要素 | 担当する処理 |
| --- | --- |
| al-folio | プロフィール、開発実績、技術記事などのページ構造と表示機能 |
| Jekyll | Markdown、Liquid、YAMLなどから静的ファイルを生成 |
| GitHub | ソースコードと変更の管理 |
| Vercel | ソースの取得、依存関係の導入、サイトの生成と配信 |
| `vercel.app` | 公開サイトにアクセスするためのホスト名 |

AcademicPagesもal-folioと同じくJekyllを使用しているため、生成した静的ファイルをVercelで配信する構成を採用できます。ただし、テーマによってGemやプラグインの構成が異なります。同じJekyllを使用しているという理由だけで、依存関係のインストール方法まで共通化できるとは限りません。

今回は開発したアプリケーションの紹介と技術記事の掲載にal-folioの機能を利用します。閲覧者に配信するのは生成済みのHTML、CSS、JavaScript、画像などであり、閲覧者のブラウザでRubyやJekyllを動かす必要はありません。

#### 公開方式の比較

| 方式 | 公開の仕組み | 更新方法 |
| --- | --- | --- |
| GitHub Pages | GitHubがサイトを配信 | Pagesの公開元やActionsに従う |
| VercelのGit連携 | Vercelがリポジトリからビルド・配信 | 対象ブランチへのpush |
| Vercel Drop | ブラウザからファイルをアップロード | 再アップロード、またはGit連携 |
| Vercel CLI | ターミナルからデプロイを実行 | CLIの実行、または別途構成した自動化 |

Vercel Dropは生成済みの静的ファイルのアップロードにも利用でき、対応するプロジェクトのビルドにも対応しています。ただし、アップロードだけではGitHub上の変更と継続的に同期されません。CLIは手動操作や独自のCI/CDに適していますが、Git連携だけで自動公開する今回の目的には追加する必要がありません。

GitHub Pagesでも静的ポートフォリオを公開できます。今回はVercelを配信先とするため、GitHub Pagesを経由する必要はありません。両者を公開先として稼働させると、管理する公開URLや公開設定が二つになります。

参照：[AcademicPages](https://github.com/academicpages/academicpages.github.io)、[al-folio](https://github.com/alshedivat/al-folio)、[Vercel Drop](https://vercel.com/changelog/vercel-drop)、[Vercel CLI](https://vercel.com/docs/cli/deploy)

#### 無料サブドメインと独自ドメイン

独自ドメインを取得する目的は、独自の名前を公開URLに使用することです。独自ドメインがなければHTTPSでサイトを公開できないということではありません。Vercelのサブドメインでも、ページの掲載やGitHubからの自動デプロイを利用できます。

ドメイン取得費用と、サイトをビルド・配信するホスティングサービスの利用料金は別の費用です。Hobbyプランの適用条件を満たす個人のサイトなら、ドメインを購入せずに公開するという目的に合致します。

### 9. Framework Presetとビルド処理

新規作成画面のApplication Presetと、既存プロジェクトのビルド設定資料で用いられるFramework Presetは、ソースをどの生成ツールやフレームワークで処理するかを指定する設定です。操作場所は第4節を参照してください。

| Preset | 対象 |
| --- | --- |
| Jekyll | Rubyで動作する静的サイトジェネレーター |
| Hugo、Hexo、Astroなど | それぞれ別の静的サイト生成ツール |
| Next.js、Nuxtなど | それぞれのWebフレームワーク |
| Other | 専用Presetを使用しない構成 |

al-folioの `Gemfile` にはJekyllが定義され、`_config.yml` にサイト生成の設定があります。Next.jsなど別のPresetを選んでも、al-folioをそのフレームワークで処理できるようになるわけではありません。OtherでJekyllのビルドコマンドや生成先を個別に指定する構成も考えられますが、Jekyll用の既定設定を利用する理由が失われます。

Vercelの[フレームワーク定義](https://github.com/vercel/vercel/blob/main/packages/frameworks/src/frameworks.ts)には、Jekyllの検出条件として `_config.yml` が記述されています。ビルドコマンドの既定値は `jekyll build`、生成先は `_config.yml` の `destination` が未指定の場合に `_site` となります。

#### GitHubからサイトが公開されるまで

標準設定の処理経路は、次の順序です。

1. VercelがGitHubから対象コミットのソースを取得する。
2. 依存関係ファイルを検出し、必要なパッケージを導入する（Install）。
3. 後続処理がパッケージや実行ファイルを参照するための環境を設定する。
4. Build Commandを実行し、Jekyllが静的サイトを生成する。
5. Output Directoryに生成されたファイルをVercelが配信する。

Install CommandとBuild Commandの違いは、依存関係を準備する工程なのか、その依存関係を使用してサイトを生成する工程なのかという点です。Output Directoryはサイトを生成するコマンドではなく、生成済みファイルのうち配信対象となる場所です。

例えばJekyllが `_site` に出力する構成で、存在しない `dist` をOutput Directoryに指定すると、Jekyllの生成に成功しても公開工程で失敗することがあります。Jekyll Presetが参照する生成先と一致しているため、今回はOutput Directoryを上書きしません。

参照：[Vercelのビルド設定](https://vercel.com/docs/builds/configure-a-build)、[Jekyllの設定オプション](https://jekyllrb.com/docs/configuration/options/)

### 10. なぜInstall CommandのOverrideを無効にするのか

al-folioのビルドに必要なパッケージは、利用している版や機能によって異なります。実際に構築したサイトには次の依存関係ファイルが存在します。

| ファイル | 管理対象 |
| --- | --- |
| `Gemfile`、`Gemfile.lock` | Jekyll、al-folio、Rubyプラグイン |
| `requirements.txt` | Notebook変換、CV関連などのPythonパッケージ |
| `package.json`、`package-lock.json` | Node.jsパッケージ |

Vercelの[static-buildのソースコード](https://github.com/vercel/vercel/blob/main/packages/static-build/src/index.ts)では、標準の依存関係管理とカスタムInstall Commandは別の処理経路になっています。

標準の処理は `Gemfile` を検出するとBundlerを使用し、`requirements.txt` を検出するとPythonの依存関係を導入し、`package.json` が存在すればNode.jsの依存関係を導入します。Rubyの導入時には `BUNDLE_PATH=vendor/bundle` などを指定します。後続のビルド処理ではRubyの実行ファイルの位置をPATHに追加し、GEM_HOMEも設定します。Pythonについても、標準処理が取得した導入先をPATHとPYTHONPATHに反映する実装があります。

一方、カスタムInstall Commandが指定されると、標準の依存関係検出・導入の分岐ではなく、指定されたコマンドを実行する分岐に入ります。Vercelはカスタムコマンドがどこに何をインストールしたかをすべて把握できるわけではありません。RubyやPythonの導入先が後続処理の参照先と一致することも、コマンドの選択時に考慮する必要があります。

| Install Commandの選択 | 導入対象 |
| --- | --- |
| Override OFF | Vercelが検出した依存関係ファイル |
| `bundle install` | Gemfileで定義したRuby依存関係 |
| `bundle install && pip3 install nbconvert` | Ruby依存関係と指定したPythonパッケージ |
| `npm ci` | ロックファイルに基づくNode.js依存関係 |

`bundle install && pip3 install nbconvert` は、左側が正常終了した場合だけ右側を実行するシェルコマンドです。しかし、対象サイトの `requirements.txt` にはnbconvertだけでなく、pyyaml、rendercv、scholarlyも定義されています。そのコマンドは、requirements.txt全体を導入するものではありません。Node.js依存関係も対象になっていません。

ここで判断すべきなのは、コマンド単体が実行できるかではなく、プロジェクトが定義する依存関係を導入し、後続のJekyllから参照できるかです。標準処理が担当する工程を個別のコマンドで置き換える必要がないため、今回はOverrideを無効にします。空文字列を指定してインストールをスキップする操作とは異なります。

なお、標準処理のソースコードを確認したことは、すべての外部ツールの動作を検証したこととは異なります。個別の依存関係やシステムツールが必要な構成では、その実行環境を別途確認します。

#### ImageMagickとPurgeCSSの扱い

ImageMagickは画像変換用のツールです。al-folioで派生画像を生成する機能を利用する場合、対応する実行ファイルがビルド環境に必要です。構築時のログでは、`dnf install -y ImageMagick` を実行したところ、既にインストールされているという結果が返っていました。これは当時の環境での観測結果であり、すべてのビルド環境への事前導入を保証するものではありません。

対象サイトでは `_config.yml` の `imagemagick.enabled` が `false` です。この構成では派生画像の生成を目的にImageMagickを追加導入する必要はありません。画像変換機能を無効にすることと、Webページ全体のレスポンシブレイアウトを無効にすることは別です。

PurgeCSSは使用されていないCSSを削減するツールです。公式公開ワークフローで追加のCSS最適化を行う版がありますが、Jekyllによるサイト生成とは別の工程です。その最適化を必要としない構成では、Build Commandに追加しません。

参照：[al-folioのインストールガイド](https://github.com/alshedivat/al-folio/blob/main/docs/INSTALL.md)、[al-folioの公開ワークフロー](https://github.com/alshedivat/al-folio/blob/main/.github/workflows/deploy.yml)

### 11. なぜPythonの仮想環境を手動で作らないのか

#### Notebook変換とPythonの役割

Jupyter Notebookはコード、実行結果、説明文などを `.ipynb` ファイルに保持する形式です。例えばデータ分析のコードと出力グラフを技術記事に掲載する場合に利用します。

al-folioのNotebook掲載機能では、JekyllのプラグインがPython側のJupyter関連ツールを利用してNotebookをWebページに掲載できる形式へ変換します。nbconvertによるHTML変換の例は次のとおりです。

```bash
jupyter nbconvert --to html analysis.ipynb
```

これは変換の例であり、Notebook内のコードを必ず再実行するという意味ではありません。再実行は別の指定によって行います。

Markdownの記事だけを掲載する場合、その記事自体にはNotebook変換は不要です。ただし、テンプレートにNotebookを参照するサンプル記事が残っていれば、ビルド時に変換が実行される場合があります。さらに、Python依存関係はNotebookだけに使用されるとは限りません。CV関連のツールも定義されている構成では、Notebookを使わないという理由だけで `requirements.txt` 全体を不要と判断することはできません。

参照：[nbconvertの使用方法](https://nbconvert.readthedocs.io/en/latest/usage.html)、[al-folioのカスタマイズガイド](https://github.com/alshedivat/al-folio/blob/main/docs/CUSTOMIZE.md)

#### Vercel標準処理と手動のvenv

Pythonの仮想環境は、使用するPythonインタプリタやパッケージをプロジェクトごとに分離する仕組みです。複数のプロジェクトを扱うローカルPCでは、互いに異なるパッケージ構成を使用するために役立ちます。

Vercelでは、サイトの生成をクラウドのビルド環境で行い、標準処理がプロジェクトの依存関係ファイルを基にPythonパッケージを導入します。ローカルPCと同じ理由で、さらに独自の仮想環境を作成する必要があるとは限りません。

| 比較項目 | Vercel標準処理 | 手動のvenv |
| --- | --- | --- |
| Python依存関係の導入 | Vercelが担当 | 利用者が担当 |
| 導入先 | Vercelの標準処理が決定 | 仮想環境内 |
| 実行ファイル・パッケージの参照先 | 標準処理がPATHなどに反映 | 利用者が後続工程へ反映 |
| 依存関係の指定 | `requirements.txt` | `requirements.txt` を使用可能 |

手動で仮想環境を作る場合、例えば次の処理が必要になります。

```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
```

`python` と `python3` は実行ファイルの名前です。どのインタプリタを指すかは環境に依存します。`python3` はPython 3を使用する意図を表しますが、特定のバージョン番号を保証するわけではありません。

`pip3 install nbconvert` はPATH上のpip3を起動します。`python3 -m pip install nbconvert` は指定したPythonのpipモジュールを起動します。仮想環境のPythonを明示して実行すれば、その環境にパッケージを導入するという意図がコマンドに表れます。

しかし、仮想環境内にnbconvertを導入しただけでは、別のプロセスで起動したJekyllプラグインから自動的に参照できるとは限りません。Linux系のシェルで後続工程のPATHを設定する方式には、次の二つがあります。

```bash
. .venv/bin/activate && bundle exec jekyll build
```

```bash
PATH="$PWD/.venv/bin:$PATH" bundle exec jekyll build
```

前者は現在のシェルでactivateを実行してからJekyllを起動します。後者はJekyllを起動するコマンドの環境に仮想環境のbinディレクトリを追加します。後者はPATHだけを変更するため、activateが設定する環境全体と同一とは限りません。目的が仮想環境内の実行ファイルを優先して探索することであれば、成立する方式です。

Install Commandのシェルでactivateしても、その変更が別のBuild Commandのシェルに自動的に引き継がれるとは限りません。

#### 他の利用者もVercelでvenvを作成しているのか

[Pythonのvenv公式資料](https://docs.python.org/3/library/venv.html)や[al-folioのインストールガイド](https://github.com/alshedivat/al-folio/blob/main/docs/INSTALL.md)は、ローカルでの依存関係管理を理解するための資料です。Vercelの公式static-build実装は、Vercel内での標準処理を判断するための根拠です。

Vercelでal-folioを公開する利用者全体のvenv利用率を示す資料は確認していません。そのため、利用者の多数が採用している方式としてではなく、標準処理が依存関係の導入と参照先の設定を担当していることを理由に、今回の初期設定では手動のvenvを採用しません。独自のPython環境が必要な要件がある場合は、その導入と参照方法を一体として設計する必要があります。

### 12. Build Commandと環境変数の採用基準

#### Jekyllの起動方法

| Build Command | 役割 |
| --- | --- |
| `jekyll build` | Jekyll Presetの既定の生成コマンド |
| `bundle exec jekyll build` | Gemfileに基づく実行環境を明示して生成 |
| `bundle exec ruby -E UTF-8 -S jekyll build` | 上記に加えてRubyの外部エンコーディングを指定 |

`bundle exec` はプロジェクトのGem依存関係を使用してコマンドを実行します。インストールし直すコマンドではありません。単独でJekyllを起動する方法でも、Vercelの構成によっては依存関係を参照できますが、Bundlerを明示すればプロジェクトの依存関係を使用する意図がコマンドに表れます。

第1部のBuild Commandでは、さらにRubyの `-E UTF-8` で既定の外部エンコーディングをUTF-8とし、`-S jekyll` でPATHからJekyllの実行ファイルを探索します。これはUTF-8の日本語を含むサイトで実際に発生した文字エンコーディングエラーを踏まえた指定です。既にUTF-8で読み込まれる環境では、`bundle exec jekyll build` で同じ目的を達成できます。

参照：[bundle exec](https://guides.rubygems.org/command-reference/bundle-exec/)、[Rubyの起動オプション](https://docs.ruby-lang.org/ja/3.3/doc/spec=2frubycmd.html)

#### Jekyllの環境とVercelの環境

`JEKYLL_ENV=production` は、Jekyllに本番向けの環境名を渡す設定です。テーマやプラグインに環境名に応じた分岐があれば、productionに対応する処理が実行されます。Jekyllの既定値はdevelopmentです。

一方、VercelのProductionとPreviewはデプロイメントの区分です。Previewに `JEKYLL_ENV=production` を設定しても、そのデプロイメントが本番ドメインに公開されるわけではありません。今回両方に設定する理由は、公開前の確認でもJekyllの本番向けの生成条件を使用するためです。

環境変数の設定範囲はProductionとPreviewで独立しています。Previewに同じ設定が必要なら、Previewも選択します。設定値を変更した場合は、新しいデプロイメントを作成して反映させます。

参照：[Jekyllの環境変数](https://jekyllrb.com/docs/configuration/environments/)、[Vercelの環境変数の適用範囲](https://vercel.com/docs/environment-variables/manage-across-environments)、[環境変数の管理](https://vercel.com/docs/environment-variables/managing-environment-variables)

#### 条件によって追加するBundler設定

| KeyとValue | 追加する条件 |
| --- | --- |
| `BUNDLE_PATH=vendor/bundle` | Bundlerの導入先と実行時の参照先を明示的に統一する場合 |
| `BUNDLE_FROZEN=true` | Gemfile.lockをビルド中に更新させない場合 |
| `BUNDLE_DEPLOYMENT=true` | 整合するロックファイルを使い、deploymentモードで管理する場合 |
| `BUNDLE_DISABLE_SHARED_GEMS=true` | 通常の共有Gemからの参照を制限する場合 |

`BUNDLE_PATH` はGemの導入・参照先を指定する設定です。標準Install処理は `vendor/bundle` を指定し、後続処理のGEM_HOMEなども構成します。ただし、Bundler自体の設定解決とGEM_HOMEの設定は同一ではありません。標準処理を使用していても、プロジェクト固有のBundler設定などにより参照先が一致しない場合は、同じpathをインストールと実行の双方で使用するよう明示します。

`BUNDLE_FROZEN=true` はロックファイルの変更を禁止します。Gemfileとの不整合をデプロイ時に黙って解決し直さず、エラーとして扱うための設定です。Gemの導入先を変更する設定ではありません。

`BUNDLE_DEPLOYMENT=true` はfrozenと `vendor/bundle` へのpath設定を組み合わせたデプロイメントモードです。同じ目的で個別のpathとfrozenを重ねる必要はありません。ただし、明示的に指定した別の設定がないこと、Gemfile.lockが存在して整合していることが前提です。

カスタムInstall Commandを必要とする構成では、Bundlerのローカル設定によって導入先を統一する方式もあります。

```bash
bundle config set --local path vendor/bundle
bundle config set --local disable_shared_gems true
bundle install
```

ローカル設定は `.bundle/config` などに保存され、同じプロジェクトから後続のBundlerが参照できます。Bundlerの設定はローカル設定、環境変数、グローバル設定、既定値の順に解決されます。異なる値をローカル設定と環境変数に指定すると、環境変数を設定してもローカル設定が優先される場合があります。

標準のインストール処理と後続の参照設定で目的を満たすなら、ローカル設定を作成するためだけに独自Install Commandを追加しません。導入先を明示するだけなら、両工程に適用する環境変数として管理する方法があります。

参照：[bundle config](https://guides.rubygems.org/command-reference/bundle-config/)、[bundle install](https://guides.rubygems.org/command-reference/bundle-install/)

#### 条件によって追加するロケール・文字エンコーディング設定

| KeyとValue | 追加する条件 |
| --- | --- |
| `LANG=C.UTF-8` | 利用可能なUTF-8ロケールを既定にする場合 |
| `LC_ALL=C.UTF-8` | 個別のロケールカテゴリもまとめてUTF-8ロケールに指定する場合 |
| `RUBYOPT=-EUTF-8` | Ruby起動時の外部エンコーディング指定を環境変数で管理する場合 |

LANGは個別のロケール指定がない場合の既定値です。LC_ALLはロケールカテゴリ全体を上書きするため、両者に同じ値を指定しても二重の効果は生じません。既に利用できるロケールを確認し、外部コマンドの実行にもロケールの明示が必要な場合に指定します。

RUBYOPTはRuby起動時のオプションを渡すための環境変数です。Build Commandの `-E UTF-8` と、RUBYOPTによる外部エンコーディング指定は、同じRubyの処理に対して重複させる必要がありません。環境変数で統一したい場合は、RUBYOPTに `-EUTF-8` を指定し、Build Commandを `bundle exec jekyll build` とする方式を選択できます。

ロケールはRuby以外の外部コマンドにも関係します。Rubyの外部エンコーディングだけを指定したからといって、すべてのコマンドのロケールまで変更されるわけではありません。

参照：[Rubyの外部エンコーディング](https://docs.ruby-lang.org/ja/3.3/method/Encoding/s/default_external.html)

## 第3部　構築時に発生したエラーへの対応

以下は、実際のポートフォリオ構築中に発生したエラーです。個別の失敗条件と対処方針を示します。観測した結果と、公式仕様から導いた対処方法は区別します。

### 13. BundlerがGit依存Gemを読み込めない

#### 発生した現象

手動で仮想環境を作成し、ImageMagickやnbconvertを導入してからBundlerを実行するInstall Commandを使用した際、次のエラーが発生しました。

```text
https://github.com/RobertoJBeltran/jekyll-terser.git is not yet checked out.
Run bundle install first. (Bundler::GitError)
```

対象サイトのGemfileには次の定義があります。

```ruby
gem 'jekyll-terser', :git => "https://github.com/RobertoJBeltran/jekyll-terser.git"
```

jekyll-terserはJekyllのサイト生成時にJavaScriptを圧縮するプラグインです。このURLはVercelのサービスではなく、Bundlerが依存Gemを取得するGitリポジトリを指しています。RubyGemsから配布済みパッケージを取得する方式とは取得元が異なり、Gemfile.lockに記録されたGitリビジョンも依存関係の一部になります。

#### 確認された失敗条件と対処方針

当時のログではBundle completeが出力された直後、Jekyll起動時にBundlerがGit依存Gemを参照できずに停止しています。依存関係をインストールできたことと、別の実行工程からそのGemを参照できることは別です。

カスタムInstall Commandで導入先が決まり、Vercelの後続処理では `vendor/bundle` を前提とする参照先が設定される場合、両者が一致していなければ、Gemのインストールに成功していても実行時に読み込めないことがあります。当時のログからは、どのBundler設定がどの工程で有効だったかまでは確定できません。

| 対処方法 | 採用判断 |
| --- | --- |
| Install CommandのOverrideを無効にする | 標準の依存関係管理を利用する今回の方式 |
| Bundlerの導入先を明示する | 標準処理でも参照先の不一致が確認された場合や、カスタム導入が必要な場合 |
| BUNDLE_FROZENを指定する | ロックファイルを固定する用途。参照先の不一致だけを解消する設定ではない |
| jekyll-terserを削除・差し替えする | プラグイン自体の不具合を示す根拠がないため採用しない |

Build Commandでbundle installを再実行する方式は、インストール工程とビルド工程の間の参照先の不一致を直接解消するものではありません。今回は標準の導入経路を使用します。既存プロジェクトでは第4節のビルド設定画面でInstall CommandのOverrideを無効にし、Saveで確定して、第17節の再デプロイを行います。

#### 実際に確認された結果

標準Install処理に変更した後のログには、以下の内容が記録されました。

```text
Installing dependencies...
Bundle complete! 44 Gemfile dependencies, 119 gems now installed.
Bundled gems are installed into ./vendor/bundle
```

次の失敗箇所は、後述するal-folioの文字エンコーディング処理でした。Git依存Gemの読み込みを通過し、Jekyllによる生成処理まで進んだことを確認しています。ただし、このログだけから当初のエラーの根本原因を一つの環境変数に特定することはできません。

参照：[jekyll-terserのソース](https://github.com/RobertoJBeltran/jekyll-terser)、[Vercel static-buildのソース](https://github.com/vercel/vercel/blob/main/packages/static-build/src/index.ts)、[Bundlerの設定仕様](https://guides.rubygems.org/command-reference/bundle-config/)

### 14. Rubyで日本語をUS-ASCIIとして処理してしまう

#### 発生した現象

```text
invalid byte sequence in US-ASCII (ArgumentError)
```

当時のログでは `al_folio_core` 1.0.15の `al_folio_core.rb:179` にある `match?` で例外が発生していました。旧Bootstrap形式の記述を確認する `legacy_hits` の処理です。

#### 確認された失敗条件と対処方針

Rubyではファイルの読み込み時に外部エンコーディングが指定されていなければ、既定の外部エンコーディングが使用されます。UTF-8で保存された日本語のバイト列がUS-ASCIIとして扱われると、文字列を正規表現で処理する際にこの例外が発生し得ます。

第1部のBuild CommandではRubyの `-E UTF-8` を指定して、読み込み側の外部エンコーディングを明示します。既存プロジェクトでは第4節のビルド設定画面でBuild CommandのOverrideを有効にし、第1節のコマンドを入力してSaveで確定し、第17節の再デプロイを行います。Jekyllの `_config.yml` のencodingを変更するだけでは、外部ライブラリが直接実行するファイル読み込み処理へその値が自動的に渡るわけではありません。

Bootstrap互換モードの有効化や日本語の削除は、ファイルの文字コードとRubyの読み込み条件の不一致を解消する方式ではありません。ライブラリ側がUTF-8のファイルを前提とするのであれば、ライブラリの読み込み処理でエンコーディングを明示する実装も考えられますが、利用側で独自にモンキーパッチを追加する方式は採用しません。

当時の資料には `RUBYOPT=EUTF-8` という指定が記録されていました。しかし、過去のRubyの検証ではハイフンなしの指定でもUTF-8が適用された例があり、ハイフンの有無だけを原因とは認定できません。Vercel上でUS-ASCIIが選ばれた正確な経緯や対象ファイルは確定していません。ProductionとPreviewの環境変数の適用範囲も独立しています。

#### 実際に確認された結果

後続のビルドログでは同じエラーで停止せず、Liquidによるプロジェクトページの生成まで進みました。エラー箇所を通過したことは確認できますが、その結果をもって現在のすべての日本語ファイルやRuby処理の正常動作が検証されたわけではありません。

参照：[Rubyの外部エンコーディング](https://docs.ruby-lang.org/ja/3.3/method/Encoding/s/default_external.html)、[Jekyllの設定オプション](https://jekyllrb.com/docs/configuration/options/)

### 15. Liquidのconcatフィルターに配列以外の値が渡される

#### 発生した現象

```text
Liquid error (line 5):
concat filter requires an array argument in _pages/projects.md
```

これは、各プロジェクトのカテゴリや使用技術を集約して絞り込み機能に使用する、対象サイト固有のページで発生したエラーです。すべてのal-folioサイトに同じ処理が存在するわけではありません。

#### 確認された失敗条件と対処方針

対象ページは `site.projects` の各プロジェクトが持つ `categories` と `technologies` をLiquidのconcatフィルターで結合します。結合する引数が配列として扱えない値の場合、LiquidはArgumentErrorを発生させます。

| Front Matterの記述 | YAMLとしての意味 | 配列としての適合 |
| --- | --- | --- |
| `technologies: [Python, JavaScript]` | 配列 | 適合 |
| `technologies: [Python]` | 1要素の配列 | 適合 |
| `technologies: []` | 空配列 | 適合 |
| `technologies: Python` | 文字列 | 不適合 |
| `technologies: Python, JavaScript` | 文字列 | 不適合 |
| `technologies:` | NULL | 不適合 |
| 項目省略 | 既定値がなければ未定義 | 不適合 |

GitHubのCodeタブで対象の作業ブランチを選び、`_projects/` 内の各プロジェクトMarkdownの先頭にある、二つの区切り線 `---` で囲まれたFront Matterを確認します。項目の型が一致していなければ、第3節のファイル編集手順で文字列の配列に統一し、変更をコミットします。第6・7節の方法で修正したコミットのPreviewを確認します。

```yaml
categories:
  - ソフトウェア開発
technologies:
  - Python
  - JavaScript
```

未登録を許容する設計なら、JekyllのFront Matter Defaultsで、プロジェクトコレクションの省略時の値を空配列として定義する方式もあります。`_config.yml` の既存のdefaultsリストに追加する要素の例です。

```yaml
- scope:
    path: ""
    type: projects
  values:
    categories: []
    technologies: []
```

この設定は、項目を省略した場合の既定値です。明示した文字列やNULLを配列へ変換する機能ではありません。

また、ブラウザ側が同じ値をJSONで取得し、JavaScriptのincludesで絞り込む場合、文字列のincludesは部分文字列検索、配列のincludesは要素の一致判定になります。Liquid側だけで不正な値を読み飛ばす方式では、ブラウザ側とデータの意味が一致しません。データを供給する側と利用する側で型を統一することが対処方針です。

#### 実際に確認された結果

当時のログから確認できたのは、配列結合に適合しない引数でLiquidが停止したことです。どのプロジェクトファイルのどの値が原因だったかは特定されていません。上記のFront Matterは解決方針を示す例であり、その値に変更してエラーが解消されたという実測結果ではありません。

現在の対象サイトではJekyllによるページ生成を完了したデプロイメントを確認していますが、それだけで当時の不適合な値や修正経緯を特定することはできません。Vercelのビルド設定によって解決する種類のエラーではありません。

参照：[Liquid 4.0.4のフィルター実装](https://github.com/Shopify/liquid/blob/v4.0.4/lib/liquid/standardfilters.rb)、[JekyllのFront Matter Defaults](https://jekyllrb.com/docs/configuration/front-matter-defaults/)

### 16. デプロイメントがReadyでも公開URLを開けない

構築時には、`_config.yml` の `url` を希望するサブドメインに設定し、デプロイメントがReadyになったにもかかわらず、サイトへアクセスできない事例も発生しました。

| 設定・状態 | 意味 |
| --- | --- |
| Deployment URL | 個別デプロイメントに割り当てられたURL |
| Production Domain | 本番サイトとして公開するドメイン |
| Jekyllの `url` | サイトが生成する絶対URLの基準 |
| `Ready` | デプロイメントの作成が成功した状態 |

Readyは希望するすべてのホスト名が登録されたことを示すものではありません。VercelのDomainsに登録されていない `vercel.app` のホスト名をJekyll側に記述しても、その名前でサイトが配信されるようにはなりません。Vercelが対応するデプロイメントを見つけられない場合、`404 DEPLOYMENT_NOT_FOUND` が返されることがあります。

個別のDeployment URLでは表示されるのに、希望する公開ドメインでは表示されない場合は、第5節のDomains設定で、対象ホスト名が登録され、Productionへ関連付けられているかを確認し、未登録なら追加・保存します。GitHubの `_config.yml` にも同じホスト名を指定します。ホスト名が正しいのにCSSや画像など特定のファイルだけが見つからない場合は、Jekyllの生成物と `baseurl` が実際の配置先に一致しているかを確認します。ホスト名の割り当てとサイト内のパスの問題は区別する必要があります。

参照：[DEPLOYMENT_NOT_FOUND](https://vercel.com/docs/errors/deployment_not_found)、[Vercelの404に関する資料](https://vercel.com/kb/guide/why-is-my-deployed-project-giving-404)

### 17. ビルドの成功と個別機能の動作確認

Vercelの設定だけを変更した場合は、同じソースコミットからサイトを生成し直します。

1. Vercel Dashboardで対象プロジェクトを選択し、`Deployments` を開きます。
2. 対象のブランチ、コミット、環境（ProductionまたはPreview）を確認します。
3. 対象デプロイメントの三点メニューから `Redeploy` を選択します。
4. 確認画面で再デプロイ対象を確認し、`Redeploy` を確定します。ビルドキャッシュを使用するかは、`Use existing Build Cache` で選択します。設定変更を反映するだけなら既定の状態を使用し、キャッシュを使用せずに再ビルドする必要がある場合はチェックを外します。
5. 新しいデプロイメントのBuild Logsと状態を確認し、第6節の手順で該当URLを開きます。

GitHubのソース自体を変更した場合は、古いデプロイメントを再生成するのではなく、新しいコミットに対応するデプロイメントを確認します。参照：[Vercelのプロジェクト設定と再デプロイ](https://vercel.com/docs/project-configuration/project-settings)。

2026年12月の対象サイトの既存Preview Deploymentでは、標準の依存関係導入処理でRubyのGemが `vendor/bundle` に導入され、Pythonパッケージも導入されました。Jekyllによる生成の終了、Build Completed、Deployment completedを確認しています。

一方、同じログにはNotebookの変換時に `lab` テンプレートが見つからない例外も記録されていました。デプロイメントの状態はReadyでしたが、Notebook変換の正常終了は確認されていません。この構成でMarkdownの技術記事を公開することと、Notebook変換まで正常に利用できることは別の要件です。本記事は前者を対象とし、後者のエラーを解決済みとは扱いません。

この観測結果は、既存プロジェクトにおけるビルドとデプロイの記録です。第1部で示した初期設定だけを使った新規プロジェクトの検証結果ではありません。

参照：[Vercelのビルドエラーの確認](https://vercel.com/docs/deployments/troubleshoot-a-build)

---

al-folioのページ・ブログ機能を再利用し、GitHubでソースを管理しながら、Vercelの標準の依存関係管理とGit連携によって生成・公開するのが、今回採用した構成です。追加のコマンドや環境変数は、標準処理で満たせない具体的な要件がある場合に選択します。
