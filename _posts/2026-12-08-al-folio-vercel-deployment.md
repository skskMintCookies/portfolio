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

私は自身のポートフォリオを構築するにあたり、静的サイト生成ツールJekyllのテーマであるal-folioを採用しました。GitHubでソースコードを管理し、VercelでHTMLやCSSなどを生成・公開しています。独自ドメインは購入せず、Vercelが提供する `vercel.app` のサブドメインを使用する構成です。GitHub Pagesは公開先として使用しません。

この記事では、まずポートフォリオを公開する手順を示し、続いて各設定の採用理由と、私の構築過程で発生したエラーへの対処方法を説明します。GitHubとVercelのアカウントを作成済みであることを前提とします。手順中の `my-portfolio` は読者が作成するリポジトリとVercelプロジェクトの例です。実際の構築記録は、私の [portfolioリポジトリ](https://github.com/skskMintCookies/portfolio) に関する事例として区別します。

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

この初期設定は、UTF-8で記述したプロフィール、開発実績、Markdown記事などの静的ページを公開するための推奨構成です。Rubyのパッケージ（Gem）は依存関係管理ツールのBundlerで扱います。Notebook変換や派生画像の生成を利用する場合は、[初回ビルドの条件](#initial-build) と [追加ツール](#additional-tools) を確認してください。`BUNDLE_PATH`、`BUNDLE_FROZEN`、`BUNDLE_DEPLOYMENT`、`LANG`、`LC_ALL`、`RUBYOPT` は [必要に応じて追加する設定](#build-environment) とします。

公開手順はブラウザ上の操作を基本とします。Production Deploymentは本番環境へのデプロイメント、Preview Deploymentは本番反映前の確認などに使うデプロイメントです。操作画面の名称は2026年12月8日に参照した公式資料・公開画面に基づきます。

推奨初期設定は、私のサイトで用いた設定を整理し、Vercelの公式実装から追加指定の必要性を再検討したものです。表の設定だけで新規プロジェクトを作成する一連の再現試験は行っていません。[第3部](#build-errors) では、実際に使用した設定と確認できた結果を示します。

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

GitHubのリポジトリの公開範囲はソースコードへのアクセスを制御する設定です。Vercelの公開サイトへのアクセス制御とは異なります。個人所有のPrivateリポジトリもGit連携の対象にできますが、HobbyではGitHub Organization所有のPrivateリポジトリからのデプロイはできません。Hobbyで個人所有のPrivateリポジトリをデプロイする場合も、コミット作成者がVercelのHobbyチーム所有者に対応している必要があります。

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
2. ファイル先頭の `name` の値を確認します。al-folioの[公開用ワークフロー定義](https://github.com/alshedivat/al-folio/blob/main/.github/workflows/deploy.yml#L1)では `name: Deploy site` と記述されています。
3. リポジトリ名の下にある `Actions` タブを選択します。Settings内のActionsではありません。
4. 左側のワークフロー一覧から `Deploy site`（取得した版の `name` に対応する項目）を選択します。
5. ワークフローの `Show workflow options`（三点メニュー）を開き、`Disable workflow` を選択します。
6. 対象ワークフローが無効化された表示を確認します。再有効化するための `Enable workflow` が表示される状態です。

Aを設定するとリポジトリ上部のActionsタブが非表示になり、個別ワークフローも実行されません。そのためBを追加で実施する必要はありません。Aを解除した場合に公開用ワークフローだけを停止しておきたいなら、Bを使用します。組織のポリシーや権限によって設定できない場合もあります。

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

#### GitHubのブラウザ上で設定ファイルを編集する {#edit-file}

以後、既存ファイルを編集する場合は次の操作を使用します。

1. 自分のリポジトリの `Code` タブを開き、ファイル一覧上部のブランチ選択欄で編集対象のブランチを選びます。
2. 対象ファイル（ここではルートの `_config.yml`）を開き、ファイル表示欄右上の鉛筆アイコン（`Edit this file`）を選択します。
3. 編集欄で該当する設定を変更します。既存のキーを置換し、同じキーを重複して追加しません。
4. `Preview` で変更内容を確認してから `Commit changes...` をクリックします。
5. `Commit message` に変更内容を入力します。初期設定で `main` を直接更新できる場合は現在のブランチへコミットする選択肢を使用して `Commit changes` をクリックします。既に作業ブランチを選択している場合も、そのブランチへのコミットを選択します。
6. `main` への直接コミットが許可されない場合は、変更を新規ブランチへコミットする選択肢を使用し、`Propose changes` からPull Request（変更を別のブランチへ取り込むための依頼）を作成します。初期設定の取り込み先は `base: main`、変更元は作成した作業ブランチです。差分を確認して `Create pull request` を選び、マージ条件を満たしたら `Merge pull request` → `Confirm merge` で反映します。リポジトリで別のマージ方式のみ許可されている場合は、その方式を選択します。
7. ファイル表示に戻り、設定を反映するブランチを選んで設定値を確認します。

公開後の更新では、[作業ブランチを使用した更新手順](#update-content) に従って、変更を取り込むブランチを選択します。

参照：[GitHubで既存ファイルを編集する方法](https://docs.github.com/en/repositories/working-with-files/managing-files/editing-files)

#### al-folioの初回ビルド条件を確認する {#initial-build}

al-folioの[公式テンプレートの設定](https://github.com/alshedivat/al-folio/blob/main/_config.yml)（2026年12月8日確認）では、`url: https://alshedivat.github.io` と `baseurl: /al-folio` が指定されています。Vercelではホストのルートへ配信するため、初回ビルド前に `baseurl` を次の値に変更します。`url` は公開ドメインが確定した第5節で変更します。それまでの初回デプロイは生成・配信の確認用です。

```yaml
baseurl: ""
```

初回ビルド前に、`_config.yml` のプラグイン・画像設定と、リポジトリの依存関係ファイルも確認します。

| 確認対象 | 判断基準 |
| --- | --- |
| `imagemagick.enabled` | 派生画像の生成を利用する場合は有効のまま、実行ファイルが使用できる環境を用意する |
| `jekyll-jupyter-notebook` と `_posts/` 内のNotebook参照 | Notebookを含むページを生成する場合はPython依存関係と変換機能の動作も必要 |
| `Gemfile`、`requirements.txt`、`package.json`（存在する場合） | 使用する機能の依存関係を定義したファイルとして扱い、一律に削除しない |

公式テンプレートの `imagemagick.enabled` は `true` です。派生画像の生成を利用しない場合は、`_config.yml` の該当箇所を次のように変更します（既存の `widths` などの設定はそのままにします）。

```yaml
imagemagick:
  enabled: false
```

画像変換機能を停止する設定であり、Webページ全体のレスポンシブレイアウトを停止するものではありません。派生画像の生成を利用する場合は `true` のままにし、[ImageMagickとPurgeCSSの扱い](#additional-tools) を参照してください。

Notebookを参照する記事がテンプレートに含まれていれば、その記事の変換もビルド対象です。通常のMarkdown記事の公開は本記事で扱いますが、Notebook変換そのものの正常動作は別の要件です。[実際のNotebook変換エラー](#redeploy-and-verify) も参照してください。

参照：[al-folio公式設定](https://github.com/alshedivat/al-folio/blob/main/_config.yml)、[カスタマイズガイド](https://github.com/alshedivat/al-folio/blob/main/docs/CUSTOMIZE.md)

### 4. VercelにGitHubリポジトリを登録する {#import-vercel}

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
2. `Application Preset` で `Jekyll` を選択します。新規作成画面の名称です。既存プロジェクトのビルド設定では `Framework Preset` と表記される場合があります。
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

#### 既存プロジェクトでビルド設定・環境変数を確認する {#edit-build-settings}

初回作成後に修正する場合は、新規プロジェクトを作成し直す必要はありません。

- Vercel Dashboardで対象プロジェクトを選択し、`Settings` → `Build and Deployment` を開きます。Framework SettingsのFramework Preset、Build Command、Output Directory、Install Commandを確認し、変更した設定欄の `Save` で確定します。
- 同じプロジェクトの `Settings` → `Environment Variables` を開きます。新規登録は `Add New` の変数名の欄（`Name` と表記される場合があります）に `JEKYLL_ENV`、`Value` に `production` を入力します。既に登録されている場合は一覧で変数名の右側にある三点メニューを開き、編集操作を選択します。適用先はProductionとPreview（全Previewブランチ）です。`Save` で確定し、一覧で値の登録と適用範囲を確認します。

`JEKYLL_ENV` はDevelopmentに必須ではありません。Previewでも本番向けのJekyll処理を使うため、ProductionとPreviewに同じ値を指定します。Vercelの公開先をProductionに変更する設定ではありません。

変更した設定は新しいデプロイメントに適用されます。ソースを変更しない場合は [再デプロイ](#redeploy-and-verify) を行います。

参照：[Vercelのビルド設定](https://vercel.com/docs/builds/configure-a-build)、[環境変数の管理](https://vercel.com/docs/environment-variables/managing-environment-variables)、[環境変数の適用範囲](https://vercel.com/docs/environment-variables/manage-across-environments)

### 5. 本番ブランチと無料サブドメインを設定する

#### Git接続と本番ブランチを確認する

1. Vercel Dashboardで作成したプロジェクトを開きます。
2. `Settings` → `Git` を開き、Connected Git Repositoryが自分の `my-portfolio` になっていることを確認します。
3. `Settings` → `Environments` → `Production` を開きます。
4. `Branch Tracking` に本番公開に使用する `main` が指定されていることを確認します。別のブランチになっている場合は `main` を指定し、`Save` をクリックします。

これ以降は `main` への変更がProduction Deploymentの対象になります。テンプレートから作成したリポジトリの既定ブランチが別名の場合は、そのブランチを本番とするか、mainを用意するかを先に決め、その名前に読み替えます。

参照：[VercelのGit設定](https://vercel.com/docs/project-configuration/git-settings)、[Production Branchの設定](https://vercel.com/docs/git)、[Vercel Academyの設定確認手順](https://vercel.com/academy/build-and-launch-with-ai/save-your-first-edit)

#### 無料サブドメインを確定する {#domain-settings}

1. 作成したVercelプロジェクトの `Settings` → `Domains` を開きます。
2. 本番用として割り当てられている `vercel.app` のドメインを確認します。その名前を使用するなら、新しいドメインの追加は不要です。
3. 別の名前を使用する場合は `Add Domain` を選択し、例えば `my-portfolio.vercel.app` を入力します。URLの `https://` やパスは含めず、ホスト名を入力します。
4. 関連付ける環境としてProductionを選択し、追加・保存を確定します。希望する名前が使用できない場合は別の利用可能な名前を選びます。
5. Domains一覧に登録したホスト名が表示され、本番環境に割り当てられていることを確認します。

参照：[Vercelのドメイン設定](https://vercel.com/docs/domains/working-with-domains/add-a-domain)、[Vercel Academyのドメイン設定](https://vercel.com/academy/vercel-foundations/vercel-settings)

#### al-folioのURLを更新する

GitHubに戻り、[設定ファイルの編集手順](#edit-file) に従って `main` の `_config.yml` にある `url` と `baseurl` を変更します。下記のホスト名は例であり、Domainsで実際に確定した名前を入力します。

```yaml
url: https://my-portfolio.vercel.app
baseurl: ""
```

変更を `main` にコミットするか、[初期設定用のPull Request](#edit-file) を `main` にマージします。Vercelの対象プロジェクトで `Deployments` を開き、変更したコミットのProduction Deploymentが `Ready` になったら、確定した公開URLをブラウザで開きます。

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

#### 対象コミットのデプロイメントを確認する {#verify-deployment}

1. GitHubの `Code` タブで対象ブランチを選択し、最新コミットを確認します。
2. Vercel Dashboardから対象プロジェクトを選び、`Deployments` を開きます。
3. 一覧で対象のブランチとコミットに対応するデプロイメントを選択します。必要ならブランチ・状態・環境の絞り込みを使用します。
4. デプロイメントの詳細でコミットと対象環境（ProductionまたはPreview）を照合し、`Ready` を確認します。Errorの場合はBuild Logsを開きます。
5. Previewはそのデプロイメントに割り当てられたURL、本番はDomainsに登録した公開URLを開きます。Previewにアクセス制限がある場合は許可されたアカウントで認証します。
6. 変更した内容が表示されていることを確認します。Readyはデプロイメントの作成が成功したことを示し、すべてのページや個別機能の正常動作を保証する状態ではありません。

Git連携だけで自動デプロイを実現するので、Vercel専用のGitHub Actionsや独自デプロイスクリプトを追加する必要はありません。

参照：[Git連携によるデプロイ](https://vercel.com/docs/git)、[デプロイメントの管理](https://vercel.com/docs/deployments/managing-deployments)、[Production・Preview環境](https://vercel.com/docs/deployments/environments)

### 7. プロフィール、開発実績、ブログを更新する {#update-content}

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
4. 既存記事と同じFront Matter（ファイル先頭の `---` で囲まれたYAML形式のメタデータ）と本文を記述します。例えば次の内容です（公開日とタイトルは実際の記事に合わせます）。

```markdown
---
layout: post
title: "開発したアプリケーションの紹介"
date: 2026-12-08 00:00:00 +0900
---

アプリケーションの概要を記載します。
```

##### 記事のコミットと確認

1. `Commit changes...` をクリックし、`Commit message` に変更内容を入力して現在の作業ブランチへのコミットを選び、`Commit changes` をクリックします。
2. [デプロイメントの確認手順](#verify-deployment) で作業ブランチのPreview Deploymentを開き、ブログ一覧と記事の表示を確認します。

既存ファイルを変更する場合は [設定ファイルの編集手順](#edit-file) を使用します。プロフィールやアプリケーションの説明、GitHubリンクは各ページ・コレクションの既存形式に従って編集します。

参照：[GitHubのファイル作成](https://docs.github.com/en/repositories/working-with-files/managing-files/creating-new-files)、[Jekyllのブログ記事](https://jekyllrb.com/docs/posts/)

#### Pull Requestで公開前確認と本番反映を行う {#merge-changes}

1. GitHubで対象リポジトリの `Pull requests` タブを開き、`New pull request` を選択します。作業ブランチのファイル一覧上部に `Compare & pull request` が表示されている場合は、そこからも開始できます。
2. 比較画面で `base`（取り込み先）に `preview`、`compare`（変更元）に `blog/example` を選択します。変更差分を確認します。
3. `Create pull request` をクリックします。タイトルと説明を入力する画面で内容を記載し、再度 `Create pull request` をクリックして作成を確定します。
4. Pull Requestの変更差分と必要な検査を確認します。マージが許可され、通常のマージ方式が有効であれば、`Merge pull request` → `Confirm merge` で取り込みます。別のマージ方式のみ許可されている場合は、リポジトリの設定に従います。
5. Vercelの `Deployments` で、更新されたpreviewブランチに対応するPreview Deploymentを確認します。この時点ではmainの本番公開内容は変更されていません。
6. 本番に反映するときは同じPull Request作成手順で `base: main`、`compare: preview` を指定し、内容を確認してマージします。
7. VercelのProduction DeploymentがReadyになり、本番ドメインで変更内容が表示されることを確認します。

`preview` を設けない場合は、`main` から作成した作業ブランチのPreview Deploymentを確認した後、手順1～4で `base: main`、`compare: blog/example` を指定して直接取り込みます。続いて手順7で本番環境を確認します。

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

AcademicPagesもal-folioもJekyllを使用しているため、どちらも生成した静的ファイルをVercelで配信する構成を採用できます。必要なGemやプラグインはテーマごとに異なるため、依存関係のインストール方法は使用するテーマの構成に合わせて選びます。

私のポートフォリオでは、開発したアプリケーションの紹介と技術記事の掲載にal-folioの機能を利用しています。閲覧者に配信するのは生成済みのHTML、CSS、JavaScript、画像などであり、閲覧者のブラウザでRubyやJekyllを動かす必要はありません。

#### 公開方式の比較

| 方式 | 公開の仕組み | 更新方法 |
| --- | --- | --- |
| GitHub Pages | GitHubがサイトを配信 | Pagesの公開元やActionsに従う |
| VercelのGit連携 | Vercelがリポジトリからビルド・配信 | 対象ブランチへのpush |
| Vercel Drop | ブラウザからファイルをアップロード | 再アップロード、またはGit連携 |
| Vercel CLI | ターミナルからデプロイを実行 | CLIの実行、または別途構成した自動化 |

GitHubへのpushでサイトを自動更新するには、VercelのGit連携を使用します。[Vercel Drop](https://vercel.com/docs/drop)は、生成済みの静的ファイルや対応するフレームワークのプロジェクトをブラウザから公開する方法です。アップロードしたプロジェクトをGitHubの変更に合わせて自動更新するには、別途Git連携が必要です。CLIはターミナルからの手動デプロイや独自のCI/CDに適しており、Git連携だけで自動公開する本記事の構成では使用しません。

GitHub Pagesでも静的ポートフォリオを公開できます。Vercelを配信先とする本記事の構成では、GitHub Pagesを経由する必要はありません。両者を公開先として稼働させると、管理する公開URLや公開設定が二つになります。

参照：[AcademicPages](https://github.com/academicpages/academicpages.github.io)、[al-folio](https://github.com/alshedivat/al-folio)、[Vercel Drop](https://vercel.com/changelog/vercel-drop)、[Vercel CLI](https://vercel.com/docs/cli/deploy)

#### 無料サブドメインと独自ドメイン

独自ドメインを取得する目的は、独自の名前を公開URLに使用することです。独自ドメインがなければHTTPSでサイトを公開できないということではありません。Vercelのサブドメインでも、ページの掲載やGitHubからの自動デプロイを利用できます。

ドメイン取得費用と、サイトをビルド・配信するホスティングサービスの利用料金は別の費用です。Hobbyプランの適用条件を満たす個人のサイトなら、ドメインを購入せずに公開するという目的に合致します。

### 9. Framework Presetとビルド処理

新規作成画面のApplication Presetと、既存プロジェクトのビルド設定資料で用いられるFramework Presetは、ソースをどの生成ツールやフレームワークで処理するかを指定する設定です。操作場所は [Vercelのプロジェクト作成と設定](#import-vercel) を参照してください。

| Preset | 対象 |
| --- | --- |
| Jekyll | Rubyで動作する静的サイトジェネレーター |
| Hugo、Hexo、Astroなど | それぞれ別の静的サイト生成ツール |
| Next.js、Nuxtなど | それぞれのWebフレームワーク |
| Other | 専用Presetを使用しない構成 |

al-folioの `Gemfile` にはJekyllが定義され、`_config.yml` にサイト生成の設定があります。Jekyll Presetを選ぶと、既定の `jekyll build` と `_config.yml` の `destination` に基づく生成先の設定を利用できます。Otherを選んで公開する場合は、Build CommandとOutput Directoryを自分で指定します。Otherの定義ではBuild Commandは `null`、Output Directoryは `public` が存在すれば `public`、なければ `.` が既定の候補です。Next.jsなど別のPresetを選んでも、al-folioの生成ツールがそのフレームワークに切り替わるわけではありません。

Vercelの[フレームワーク定義](https://github.com/vercel/vercel/blob/main/packages/frameworks/src/frameworks.ts)には、Jekyllの検出条件として `_config.yml` が記述されています。ビルドコマンドの既定値は `jekyll build`、生成先は `_config.yml` の `destination` が未指定の場合に `_site` となります。

#### GitHubからサイトが公開されるまで

標準設定の処理経路は、次の順序です。

1. VercelがGitHubから対象コミットのソースを取得する。
2. 依存関係ファイルを検出し、必要なパッケージを導入する（Install）。
3. 後続処理がパッケージや実行ファイルを参照するための環境を設定する。
4. Build Commandを実行し、Jekyllが静的サイトを生成する。
5. Output Directoryに生成されたファイルをVercelが配信する。

Install CommandとBuild Commandの違いは、依存関係を準備する工程なのか、その依存関係を使用してサイトを生成する工程なのかという点です。Output Directoryはサイトを生成するコマンドではなく、生成済みファイルのうち配信対象となる場所です。

例えばJekyllが `_site` に出力する構成で、存在しない `dist` をOutput Directoryに指定すると、Jekyllの生成に成功しても公開工程で失敗することがあります。Jekyll Presetが参照する生成先と一致しているため、本記事の推奨設定ではOutput Directoryを上書きしません。

参照：[Vercelのビルド設定](https://vercel.com/docs/builds/configure-a-build)、[Jekyllの設定オプション](https://jekyllrb.com/docs/configuration/options/)

### 10. なぜInstall CommandのOverrideを無効にするのか {#install-command}

al-folioのビルドに必要なパッケージは、利用している版や機能によって異なります。私のポートフォリオでは、Ruby、Python、Node.jsの依存関係を次のファイルで定義しています。

| ファイル | 管理対象 |
| --- | --- |
| `Gemfile`、`Gemfile.lock` | Jekyll、al-folio、Rubyプラグイン |
| `requirements.txt` | Notebook変換、CV関連などのPythonパッケージ |
| `package.json`、`package-lock.json` | Node.jsパッケージ |

Vercelの[static-buildのソースコード](https://github.com/vercel/vercel/blob/main/packages/static-build/src/index.ts)では、標準の依存関係管理とカスタムInstall Commandは別の処理経路になっています。

標準処理の依存関係導入とビルド実行環境の関係は、公式実装の [575～720行目](https://github.com/vercel/vercel/blob/main/packages/static-build/src/index.ts#L575-L720) で確認できます。

| 検出対象 | 標準の導入処理 | ビルド実行時の参照設定 |
| --- | --- | --- |
| `Gemfile` | `BUNDLE_PATH=vendor/bundle`、`BUNDLE_BIN=vendor/bin` などを指定してBundlerを実行 | `vendor/bin` とGemのbinをPATHに追加し、GEM_HOMEを設定 |
| `requirements.txt` | `-r` を指定してPythonパッケージを導入 | 導入先のbinをPATHに追加し、導入先をPYTHONPATHに追加 |
| `package.json` | Node.jsのパッケージ管理処理を実行 | `node_modules/.bin` などをPATHに追加 |

PATHはコマンドの探索先、PYTHONPATHはPythonのモジュール探索先に関係します。標準処理ではPythonの導入先をインストール処理の戻り値から取得し、後続のBuild Commandへ渡す環境を構成します。Rubyについては、`vendor/bundle/ruby/` 配下を前提にGEM_HOMEを構成します。

カスタムInstall Commandを指定すると、この依存関係ファイルごとの標準導入分岐に入らず、指定したコマンドを実行します。公式実装ではカスタムコマンド終了後にRuby・Python・Node.jsを導入したものとして扱いますが、標準Python導入処理が返す導入先は取得していません。したがって、後続のBuild Commandから手動の仮想環境やGemの導入先を参照できるようにする責任は利用者側に残ります。

| Install Commandの選択 | 導入対象 |
| --- | --- |
| Override OFF | Vercelが検出した依存関係ファイル |
| `bundle install` | Gemfileで定義したRuby依存関係 |
| `bundle install && pip3 install nbconvert` | Ruby依存関係と指定したPythonパッケージ |
| `npm ci` | ロックファイルに基づくNode.js依存関係 |

`bundle install && pip3 install nbconvert` は、左側が正常終了した場合だけ右側を実行するシェルコマンドです。しかし、私のポートフォリオの `requirements.txt` にはnbconvertだけでなく、pyyaml、rendercv、scholarlyも定義されています。そのコマンドは、requirements.txt全体を導入するものではありません。Node.js依存関係も対象になっていません。

ここで判断すべきなのは、コマンド単体が実行できるかではなく、プロジェクトが定義する依存関係を導入し、後続のJekyllから参照できるかです。標準処理が担当する工程を個別のコマンドで置き換える必要がないため、本記事の推奨設定ではInstall CommandのOverrideを無効にします。空文字列を指定してインストールをスキップする操作とは異なります。

標準処理が対象とするのは、上記の依存関係ファイルに基づくパッケージの導入です。ImageMagickなどOS側の実行ファイルや、インストールしたツールの個別機能まで、この処理だけで利用可能になるとは限りません。

#### ImageMagickとPurgeCSSの扱い {#additional-tools}

ImageMagickは画像変換用のツールです。al-folioで派生画像を生成する機能を利用する場合、対応する実行ファイルがビルド環境に必要です。私のポートフォリオの構築時（2026年12月7日、コミット `55d741a`）には、カスタムInstall Commandで `dnf install -y ImageMagick` を実行しました。ビルドログには次の出力がありました。

```text
00:05:03.208 Package ImageMagick-1:6.9.13.60-1.amzn2023.x86_64 is already installed.
00:05:03.429 Nothing to do.
```

コミット `55d741a` のビルド環境にはImageMagickが導入済みだったため、追加インストールは不要でした。このログから確認できるのは、当該ビルド環境の導入状況です。

私のポートフォリオでは `_config.yml` の `imagemagick.enabled` が `false` です。そのため、派生画像の生成に必要なImageMagickを追加導入する構成にはしていません。派生画像の生成を利用する場合は `true` とし、標準設定でのビルドログから変換処理の結果を確認してください。実行ファイルが存在せずエラーになる環境でのみ追加の導入方法が必要になります。カスタムInstall Commandで追加するなら、[標準処理とカスタム処理の違い](#install-command) に従い、Ruby・Python・Node.jsの依存関係と参照先も含めて構成します。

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

Notebook変換が必要になるのは、ビルド対象にNotebookを参照するページが含まれる場合です。通常のMarkdown記事自体には変換が不要でも、テンプレートにNotebookを参照するサンプル記事が残っていれば、ビルド時に変換が実行される場合があります。Pythonパッケージを使用するCV関連の機能もあるため、`requirements.txt` の要否はNotebookの利用有無だけでなく、サイト全体で使用する機能に基づいて判断します。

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

前者は現在のシェルでactivateを実行してからJekyllを起動します。POSIX系のactivateは仮想環境のbinディレクトリをPATHの先頭に追加し、`VIRTUAL_ENV` に仮想環境のパスを設定します。後者はJekyllとその子プロセスに渡すPATHだけを変更し、`VIRTUAL_ENV` を設定しません。仮想環境内のPythonやnbconvertのコマンドを優先して探索する目的なら、PATHを指定する方式も成立します。参照：[Pythonの仮想環境](https://docs.python.org/3/library/venv.html#how-venvs-work)。

Install Commandのシェルでactivateしても、その変更が別のBuild Commandのシェルに自動的に引き継がれるとは限りません。

#### Vercelで手動のPython仮想環境を採用する条件

[Pythonのvenv公式資料](https://docs.python.org/3/library/venv.html)や[al-folioのインストールガイド](https://github.com/alshedivat/al-folio/blob/main/docs/INSTALL.md)は、ローカルでの依存関係管理を理解するための資料です。Vercelの公式static-build実装は、Vercel内での標準処理を判断するための根拠です。

Vercelでal-folioを公開する利用者のvenv利用率を示す統計は見つかっていません。利用者の多数が採用する方式かどうかではなく、標準処理が必要なPythonパッケージを導入し、参照先を構成することを理由に、手動のvenvは初期設定に含めません。特定のPython環境を手動で用意する必要がある場合は、[ビルド設定画面](#edit-build-settings) でInstall Commandに導入処理、Build Commandに仮想環境を参照する処理を指定します。その際、カスタムInstall CommandはRuby・Node.jsの標準導入処理も置き換えることに注意してください。

### 12. Build Commandと環境変数の採用基準 {#build-environment}

#### Jekyllの起動方法

| Build Command | 役割 |
| --- | --- |
| `jekyll build` | Jekyll Presetの既定の生成コマンド |
| `bundle exec jekyll build` | Gemfileに基づく実行環境を明示して生成 |
| `bundle exec ruby -E UTF-8 -S jekyll build` | 上記に加えてRubyの外部エンコーディングを指定 |

`bundle exec` は、プロジェクトのGemfileとGemfile.lockに基づく依存関係の範囲でコマンドを実行します。Bundlerは実行プロセスの `BUNDLE_GEMFILE` や `RUBYOPT` などを調整し、Gemfileで定義したGemを使用する環境を構成します。例えばシステムにJekyllが別の版で導入されていても、プロジェクトの依存関係で指定した版を使用する目的で `bundle exec` を指定します。依存パッケージを再インストールするコマンドではありません。

第1部のBuild Commandでは、さらにRubyの `-E UTF-8` で既定の外部エンコーディングをUTF-8とし、`-S jekyll` でPATHからJekyllの実行ファイルを探索します。これはUTF-8の日本語を含むサイトで実際に発生した文字エンコーディングエラーを踏まえた指定です。既にUTF-8で読み込まれる環境では、`bundle exec jekyll build` で同じ目的を達成できます。

参照：[bundle exec](https://guides.rubygems.org/command-reference/bundle-exec/)、[Rubyの起動オプション](https://docs.ruby-lang.org/ja/3.3/doc/spec=2frubycmd.html)

#### Jekyllの環境とVercelの環境

`JEKYLL_ENV=production` は、Jekyllに本番向けの環境名を渡す設定です。Jekyllの既定値はdevelopmentです。Liquidテンプレートが `jekyll.environment` を参照すると、生成時の環境名に応じて出力内容を変えられます。例えば、以下はproductionのときだけHTMLを出力するJekyllの説明用コードです（al-folioの実装そのものではありません）。

{% raw %}
```liquid
{% if jekyll.environment == 'production' %}
  <p>本番向けの内容</p>
{% endif %}
```
{% endraw %}

al-folioの[公式デプロイ用ワークフロー](https://github.com/alshedivat/al-folio/blob/main/.github/workflows/deploy.yml)にも、`export JEKYLL_ENV=production` に続いて `bundle exec jekyll build` を実行する処理があります。本記事ではその公開時の環境指定に合わせます。個々のal-folio機能への影響は利用するテーマ・プラグインの実装によって決まります。

一方、VercelのProductionとPreviewはデプロイメントの区分です。Previewに `JEKYLL_ENV=production` を設定しても、そのデプロイメントが本番ドメインに公開されるわけではありません。ProductionとPreviewの両方に設定する理由は、公開前の確認でもJekyllの本番向けの生成条件を使用するためです。

環境変数の設定範囲はProductionとPreviewで独立しています。Previewに同じ設定が必要なら、Previewも選択します。設定値を変更した場合は、新しいデプロイメントを作成して反映させます。

参照：[Jekyllの環境変数](https://jekyllrb.com/docs/configuration/environments/)、[Vercelの環境変数の適用範囲](https://vercel.com/docs/environment-variables/manage-across-environments)、[環境変数の管理](https://vercel.com/docs/environment-variables/managing-environment-variables)

#### 条件によって追加するBundler設定

| KeyとValue | 追加する条件 |
| --- | --- |
| `BUNDLE_PATH=vendor/bundle` | Bundlerの導入先と実行時の参照先を明示的に統一する場合 |
| `BUNDLE_FROZEN=true` | Gemfile.lockをビルド中に更新させない場合 |
| `BUNDLE_DEPLOYMENT=true` | 整合するロックファイルを使い、deploymentモードで管理する場合 |
| `BUNDLE_DISABLE_SHARED_GEMS=true` | 通常の共有Gemからの参照を制限する場合 |

`BUNDLE_PATH` はBundlerがプロジェクトのGemを導入・参照する場所です。`GEM_HOME` はRubyGemsがGemを導入する場所を指定する環境変数です。Bundlerに明示したpathはGEM_HOMEやGEM_PATHとは独立した設定です。

Vercelの標準Install処理ではBundlerに `vendor/bundle` を指定し、後続処理ではその配下にGEM_HOMEを構成します。例えばカスタムインストールで別の場所にGemを導入し、実行工程が `vendor/bundle` を参照していれば、導入済みのGemを読み込めない可能性があります。これは [Bundlerエラーの事例](#bundler-error) を考える際の処理上の違いです。Bundlerの設定を明示する場合は、導入と実行で同じ値を使用します。

`BUNDLE_FROZEN=true` はロックファイルの変更を禁止します。Gemfileとの不整合をデプロイ時に黙って解決し直さず、エラーとして扱うための設定です。Gemの導入先を変更する設定ではありません。

Gemfile.lockが存在してGemfileと整合し、pathやfrozenに別の値を明示していない構成で、ロックファイルの固定と `vendor/bundle` への導入を組み合わせる場合は `BUNDLE_DEPLOYMENT=true` を使用できます。このデプロイメントモードには両方の設定が含まれるため、同じ目的でpathとfrozenを個別に指定する必要はありません。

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

ロケールは、文字の分類、日付や数値の表示などに用いる言語・地域の設定です。LANGは個別のロケール指定がない場合の既定値で、LC_ALLはロケールカテゴリ全体を上書きします。例えば `LANG=C.UTF-8` であっても `LC_ALL=C` が指定されていれば、LC_ALLが優先されます。両方に `C.UTF-8` を指定しても二重の効果は生じません。環境で利用できるロケールを確認し、Ruby以外の外部コマンドにもロケールの明示が必要な場合に指定します。

RUBYOPTはRuby起動時のオプションを渡すための環境変数です。Build Commandの `-E UTF-8` と、RUBYOPTによる外部エンコーディング指定は、同じRubyの処理に対して重複させる必要がありません。環境変数で統一したい場合は、RUBYOPTに `-EUTF-8` を指定し、Build Commandを `bundle exec jekyll build` とする方式を選択できます。

ロケールはRuby以外の外部コマンドにも関係します。Rubyの外部エンコーディングだけを指定したからといって、すべてのコマンドのロケールまで変更されるわけではありません。

参照：[Rubyの外部エンコーディング](https://docs.ruby-lang.org/ja/3.3/method/Encoding/s/default_external.html)

## 第3部　私のポートフォリオ構築時に発生したエラー {#build-errors}

2026年12月7日、私のポートフォリオの `preview` ブランチ（コミット `55d741a`）をVercelでビルドした際、依存Gemの参照、Rubyの文字エンコーディング、Liquidの配列結合で順にエラーが発生しました。以下では、当時の設定と実際のログを示し、各エラーを解消するために検討した方法を説明します。ログは関係する行のみを抜粋しています。設定変更の前後が記録されていない事項は、実測された結果と区別します。

### 13. BundlerがGit依存Gemを読み込めない {#bundler-error}

#### エラー発生時の設定

構築当初は、al-folioで使用するImageMagick、Notebook変換ツール、Rubyの依存関係を明示的に用意するため、カスタムInstall CommandとPython仮想環境を使用していました。

Install Command:

```bash
dnf install -y ImageMagick && python3 -m venv .venv && .venv/bin/python -m pip install nbconvert && bundle install
```

Build Command:

```bash
. .venv/bin/activate && bundle exec jekyll build
```

設定していた環境変数は次のとおりです。Output Directoryには `_site` を指定していました。

| Key | Value |
| --- | --- |
| RUBYOPT | EUTF-8 |
| JEKYLL_ENV | production |
| BUNDLE_PATH | vendor/bundle |
| LC_ALL | C.UTF-8 |
| LANG | C.UTF-8 |

この設定で2026年12月7日0時台に実行したビルド（コミット `55d741a`）では、Bundlerのインストール完了後、Jekyllの起動時にエラーが発生しました。

```text
00:05:53.136 Bundle complete! 44 Gemfile dependencies, 119 gems now installed.
00:05:53.590 bundler: failed to load command: jekyll (/ruby33/bin/jekyll)
00:05:53.590 /ruby33/lib/ruby/gems/3.3.0/gems/bundler-4.0.6/lib/bundler/source/git.rb:233:in `rescue in load_spec_files': https://github.com/RobertoJBeltran/jekyll-terser.git is not yet checked out. Run `bundle install` first. (Bundler::GitError)
```

インストールが完了したというメッセージが出ているにもかかわらず、Jekyllを起動するBundlerがGit依存Gemの仕様を読み込めずに停止しています。

#### なぜGit依存Gemを読み込めないのか

私のポートフォリオの [Gemfile](https://github.com/skskMintCookies/portfolio/blob/55d741a/Gemfile) には、JavaScriptの圧縮を担当するプラグインがGitリポジトリを取得元として定義されています。

```ruby
gem 'jekyll-terser', :git => "https://github.com/RobertoJBeltran/jekyll-terser.git"
```

BundlerはGitリポジトリからGemを取得し、Gemfile.lockに記録されたリビジョンを使用します。エラーメッセージは、実行時にそのGit依存Gemを参照できないことを示しています。取得元のリポジトリやプラグイン自体が壊れていることを示すものではありません。

[第10節](#install-command) のVercelの実装では、標準Install処理で導入先を `vendor/bundle` に指定し、後続のBuild Command用に参照先を構成しています。カスタムInstall Commandで導入した場所と後続処理の参照先が異なれば、インストール済みでもGemを参照できません。当初の設定にはBUNDLE_PATHも含まれていましたが、どの工程でどの値が実際に使用されたのかを、このログだけから確定することはできません。

#### 検討した対処と採用した方法

| 対処 | 判断 |
| --- | --- |
| Install CommandのOverrideを無効にする | Vercelの標準の導入処理と後続の参照設定を利用する |
| Bundlerのローカル設定で導入先を統一する | 独自のインストールが必要な場合に利用する |
| BUNDLE_FROZENを指定する | ロックファイルを固定する設定であり、参照先を統一するものではない |
| Build Commandでbundle installを繰り返す | 導入先と参照先の関係を整理せず再実行する方式は採用しない |
| jekyll-terserを削除・差し替える | プラグイン自体の不具合を示す根拠がないため採用しない |

必要な依存関係はGemfile、requirements.txt、package.jsonなどに記述されています。そのため、独自Install Commandで標準処理を置き換える方式から、標準の依存関係管理を使用する方式に変更することにしました。手動の仮想環境を使用しない場合は、Build Commandのactivateも不要です。

[既存プロジェクトのビルド設定](#edit-build-settings) でInstall CommandとOutput DirectoryのOverrideを無効にし、Build Commandを `bundle exec jekyll build` に変更するのがこの段階での対処方針です。文字エンコーディングへの対応を含む最終的な推奨コマンドは [第14節](#encoding-error) を参照してください。

#### 変更後のビルド結果

同日0時37分台に開始した、同じコミット `55d741a` のビルドでは、カスタムInstall Commandの実行に代わり、標準処理によるインストールが行われています。

```text
00:37:52.265 Installing dependencies...
00:38:32.567 Bundle complete! 44 Gemfile dependencies, 119 gems now installed.
00:38:32.567 Bundled gems are installed into `./vendor/bundle`
00:38:39.835       Generating...
```

標準Install処理への変更後は、Git依存Gemを参照できずJekyllの起動前に停止する状態から、サイトの生成処理まで進みました。サイトの公開には至らず、次節で説明する文字エンコーディングエラーで停止しています。この結果から確認できるのは処理が進んだことまでで、当初の失敗原因を特定の環境変数一つに帰属させるだけの記録は残っていません。

参照：[jekyll-terser](https://github.com/RobertoJBeltran/jekyll-terser)、[Vercel static-build](https://github.com/vercel/vercel/blob/main/packages/static-build/src/index.ts)、[Bundlerの設定仕様](https://guides.rubygems.org/command-reference/bundle-config/)

### 14. RubyでUTF-8の文字列をUS-ASCIIとして処理してしまう {#encoding-error}

#### エラー発生時の状況

標準Install処理に変更した後のコミット `55d741a` のビルドは、Jekyllのサイト生成まで進みました。しかし、al-folioの旧Bootstrap形式の記述を検査する処理で次の例外が発生しました。前節の変更後ログに続く出力です。

```text
00:38:40.021 /vercel/path0/vendor/bundle/ruby/3.3.0/gems/al_folio_core-1.0.15/lib/al_folio_core.rb:179:in `match?': invalid byte sequence in US-ASCII (ArgumentError)
00:38:40.021         next unless line.match?(LEGACY_PATTERN)
00:38:40.024 	from /vercel/path0/vendor/bundle/ruby/3.3.0/gems/al_folio_core-1.0.15/lib/al_folio_core.rb:178:in `foreach'
```

構築時の設定値はRUBYOPTが `EUTF-8`、LANGとLC_ALLが `C.UTF-8` でした。このデプロイメントのRubyプロセスが実際に受け取った環境変数の値はログに残っていないため、設定値とプロセスに渡された値が一致していたかは確認できていません。

#### 原因となる処理

`al_folio_core` 1.0.15の `legacy_hits` は、ファイルをFile.foreachで読み込んだ文字列を正規表現で検査します。ファイル読み込み時にエンコーディングを指定していない場合は、Rubyの既定の外部エンコーディングが使用されます。

日本語を含むUTF-8のバイト列をUS-ASCIIとして読み込むと、正規表現による文字列処理で不正なバイト列として例外になることがあります。ログはこの処理でUS-ASCIIの例外が発生したことを示していますが、どのファイルが該当し、なぜUS-ASCIIが選ばれたのかまでは確定していません。

Jekyllの `_config.yml` で文字エンコーディングを指定しても、ライブラリが直接実行するFile.foreachにその指定が自動的に渡るわけではありません。日本語を削除したりBootstrap互換モードを有効化したりすることも、文字コードの読み込み条件の不一致を解消する方式ではありません。

ハイフンなしのRUBYOPTだけを原因とすることもできません。構築時に別のRuby環境（3.3.8）で同種のFile.foreachとmatch?を組み合わせた検証では、次の結果が得られています。これはVercel本体の設定を再現した試験ではなく、文字エンコーディングの挙動を調べた検証結果です。

| 指定 | Rubyの外部エンコーディング | 結果 |
| --- | --- | --- |
| LC_ALL=C、RUBYOPTなし | US-ASCII | 同種の例外 |
| RUBYOPT=EUTF-8 | UTF-8 | 成功 |
| RUBYOPT=-EUTF-8 | UTF-8 | 成功 |
| Ruby起動時に -E UTF-8 | UTF-8 | 成功 |

#### 採用する対処

Rubyを起動するコマンドにUTF-8を明示します。

```bash
bundle exec ruby -E UTF-8 -S jekyll build
```

[ビルド設定画面](#edit-build-settings) でBuild CommandのOverrideを有効にし、このコマンドを入力してSaveをクリックします。Install Commandは標準処理を使用する状態のままです。[再デプロイ](#redeploy-and-verify) して結果を確認します。

ライブラリ側でFile.foreachの外部エンコーディングを明示する設計も考えられますが、外部ライブラリを実行時に上書きする独自修正（モンキーパッチ）は追加せず、Rubyの起動条件で読み込み方を指定します。

#### 後続のビルド結果

同日0時43分台に開始したコミット `55d741a` のビルドでは、次の出力まで進みました。

```text
00:44:26.057       Generating...
00:44:26.371        Jekyll Feed: Generating feed for posts
00:44:26.375         Pagination: Complete, processed 1 pagination page(s)
00:44:31.547   Liquid Exception: Liquid error (line 5): concat filter requires an array argument in _pages/projects.md
```

このログでは、先のUS-ASCII例外で停止せず、フィードやページネーションの処理まで進んでいます。次のLiquidエラーが発生したため、サイト生成はまだ完了していません。また、このログ単体から、適用された環境変数や変更したコマンドを一つずつ確定することはできません。

参照：[al-folio-coreのソース](https://github.com/al-org-dev/al-folio-core/blob/main/lib/al_folio_core.rb)、[Rubyの外部エンコーディング](https://docs.ruby-lang.org/ja/3.3/method/Encoding/s/default_external.html)、[Jekyllの設定オプション](https://jekyllrb.com/docs/configuration/options/)

### 15. Liquidのconcatフィルターに配列以外の値が渡される {#liquid-error}

#### エラー発生時の状況

前節の0時43分台に開始したビルドは、私のポートフォリオの開発実績ページを生成する際に停止しました。エラーログに記録された対象は `_pages/projects.md` です。

```text
00:44:31.547   Liquid Exception: Liquid error (line 5): concat filter requires an array argument in _pages/projects.md
```

開発実績ページには、各プロジェクトのカテゴリと使用技術で絞り込む処理を設けていました。これはal-folioのすべてのサイトに存在する処理ではなく、私のポートフォリオ固有の実装です。

当時の [コミット55d741aの _pages/projects.md（10～17行目）](https://github.com/skskMintCookies/portfolio/blob/55d741a/_pages/projects.md#L10-L17) には、次のLiquidコードがあります。

{% raw %}
```liquid
{% assign categories = '' | split: ',' %}
{% assign technologies = '' | split: ',' %}
{% for project in site.projects %}
  {% assign categories = categories | concat: project.categories %}
  {% assign technologies = technologies | concat: project.technologies %}
{% endfor %}
{% assign categories = categories | uniq | sort %}
{% assign technologies = technologies | uniq | sort %}
```
{% endraw %}

`site.projects` 内の各プロジェクトからカテゴリと使用技術を取り出し、配列を結合してから重複除去・整列を行い、絞り込み用の選択肢を生成する処理です。

#### なぜ配列の型が必要なのか

Liquid 4.0.4の [concatの実装](https://github.com/Shopify/liquid/blob/v4.0.4/lib/liquid/standardfilters.rb#L277-L285) では、結合する引数が配列として扱えない場合にArgumentErrorが発生します。

`technologies` や `categories` に与える値は、YAMLの見た目だけでなくデータ型も一致させる必要があります。

| Front Matterの記述 | YAMLのデータ型 | concatへの適合 |
| --- | --- | --- |
| `technologies: [Python, JavaScript]` | 配列 | 適合 |
| `technologies: [Python]` | 配列 | 適合 |
| `technologies: []` | 空配列 | 適合 |
| `technologies: Python` | 文字列 | 不適合 |
| `technologies: Python, JavaScript` | 文字列 | 不適合 |
| `technologies:` | NULL | 不適合 |
| 項目省略 | 既定値がなければ未定義 | 不適合 |

#### データ型を統一する対処

GitHubのCodeタブで作業ブランチを選び、`_projects/` 内のMarkdownファイルのFront Matterに記述したカテゴリ・使用技術を確認します。文字列の配列でない値があれば、[ファイルの編集手順](#edit-file) に従い、文字列の配列として統一します。

```yaml
categories:
  - ソフトウェア開発
technologies:
  - Python
  - JavaScript
```

未登録を許容する設計なら、`_config.yml` の既存の `defaults` リストに次のようなFront Matter Defaultsを追加し、省略時の値を空配列として扱う方式もあります。

```yaml
- scope:
    path: ""
    type: projects
  values:
    categories: []
    technologies: []
```

省略された項目の既定値を定義する設定であって、明示された文字列やNULLを配列に変換する機能ではありません。

ブラウザ側も同じデータをJSONとして受け取り、JavaScriptのincludesで絞り込む場合、文字列のincludesは部分文字列検索、配列のincludesは要素の一致判定になります。Liquidだけで不適合な値を無視しても、供給側と利用側のデータの意味が一致しません。そのため、配列として扱う項目のデータ型を統一する方針を選びます。変更後は [該当コミットのPreview Deployment](#verify-deployment) で開発実績ページを確認します。

#### 確認できた結果

このエラーについて確認できたのは、配列結合に適合しない値が渡されたことまでです。当時のどのプロジェクトファイルの値が原因だったか、どの変更によって解消されたかは確定していません。上記のYAMLはデータ型を統一する方法の例であり、実際の修正差分ではありません。

[第17節](#redeploy-and-verify) で示す後日のデプロイメントではサイト生成と配信が完了していますが、当時の不適合値や修正経緯を示す結果ではありません。

参照：[Liquid 4.0.4のフィルター実装](https://github.com/Shopify/liquid/blob/v4.0.4/lib/liquid/standardfilters.rb)、[JekyllのFront Matter Defaults](https://jekyllrb.com/docs/configuration/front-matter-defaults/)

### 16. デプロイメントがReadyでも公開URLを開けない {#domain-error}

#### 発生した現象

2026年12月5日、私は `_config.yml` の `url` を希望していた `https://skskmintcookies.vercel.app` に設定しました。VercelのデプロイメントはReadyになりましたが、そのURLを開いてもサイトを表示できませんでした。当時のエラー表示は次のとおりです。

```text
404 DEPLOYMENT_NOT_FOUND
```

| 設定・状態 | 意味 |
| --- | --- |
| Deployment URL | 個別デプロイメントに割り当てられたURL |
| Production Domain | 本番サイトとして公開するドメイン |
| Jekyllの `url` | サイトが生成する絶対URLの基準 |
| Ready | デプロイメントの作成が成功した状態 |

#### なぜReadyでも表示されないのか

Readyは、希望するすべてのホスト名がVercelに登録されたことを示す状態ではありません。Jekyllの `url` にホスト名を記述しても、Vercelにそのドメインが登録されるわけではありません。DEPLOYMENT_NOT_FOUNDは、要求されたURLに対応するデプロイメントをVercelが見つけられないことを示します。

この時点でドメインとデプロイメントの関連付けの状態までは確認できていませんでした。したがって、ホスト名の割り当てが関係するエラーとして扱い、未登録だったと断定することはできません。

#### 設定を一致させる方法

[無料サブドメインの設定](#domain-settings) に従い、対象のホスト名がVercelのDomainsに登録され、Productionへ関連付けられていることを確認します。未登録なら追加・保存し、GitHubの `_config.yml` にも実際に割り当てられたホスト名を指定します。

一方、ホスト名へのアクセスは成功するのにCSSや画像など特定のファイルだけが404になる場合は、生成物と `baseurl` の設定を確認します。ホスト名の割り当てとサイト内のパスは別の処理です。

参照：[DEPLOYMENT_NOT_FOUND](https://vercel.com/docs/errors/deployment_not_found)、[Vercelの404に関する資料](https://vercel.com/kb/guide/why-is-my-deployed-project-giving-404)

### 17. 再デプロイとビルド・個別機能の確認 {#redeploy-and-verify}

#### 設定変更後に再デプロイする

Vercelの設定だけを変更した場合は、同じソースコミットからサイトを生成し直します。

1. Vercel Dashboardで対象プロジェクトを選択し、`Deployments` を開きます。
2. 対象のブランチ、コミット、環境（ProductionまたはPreview）を確認します。
3. 対象デプロイメントの三点メニューから `Redeploy` を選択します。
4. 確認画面で再デプロイ対象を確認し、`Redeploy` を確定します。ビルドキャッシュを使用するかは、`Use existing Build Cache` で選択します。キャッシュを使用せずに再ビルドする必要がある場合はチェックを外します。
5. 新しいデプロイメントのBuild Logsと状態を確認し、[公開確認の手順](#verify-deployment) に従って該当URLを開きます。

GitHub上のソースを変更した場合は、古いデプロイメントを再生成するのではなく、新しいコミットに対応するデプロイメントを確認します。

参照：[Vercelのプロジェクト設定と再デプロイ](https://vercel.com/docs/project-configuration/project-settings)

#### 私のポートフォリオのビルド結果

私のポートフォリオの `preview` ブランチ、コミット `1c38010` に対応する [Preview Deploymentのビルドログ](https://vercel.com/sun-amazing/skskmintcookies-portfolio/G6fkjLC5zHuLz3hRtrhyRdM9wtyQ)（2026年12月8日確認）では、標準Install処理によるGemの導入が完了しています。リンク先はVercelの管理画面であり、閲覧にはプロジェクトへのアクセス権が必要です。説明に必要なログを以下に掲載します。

```text
Installing dependencies...
Bundle complete! 44 Gemfile dependencies, 119 gems now installed.
Bundled gems are installed into `./vendor/bundle`
```

サイト生成中には、Notebook変換ツールnbconvertがHTML変換に使用するlabテンプレートを見つけられず、次の例外が発生しています。

```text
ValueError: No template sub-directory with name 'lab' found in the following paths:
```

それでもサイト生成は継続し、このデプロイメントのビルドログは次のように終了しました。

```text
Build Completed in /vercel/output [14s]
Deploying outputs...
Deployment completed
```

Vercel上のデプロイメントの状態はReadyでした。したがって、通常の静的ページを生成・配信する処理の成功と、Notebook変換機能の成功は区別する必要があります。上記は既存プロジェクトの実際のビルドであり、第1節の推奨初期設定だけを適用した新規プロジェクトの試験ではありません。

Notebook変換を利用する場合は、Pythonパッケージの導入だけでなく、nbconvertが使用するテンプレートを実際に参照できる必要があります。この事例では、その変換機能を正常に動作させるための変更と結果までは確認できていないため、本記事では解決済みとして扱いません。

参照：[Vercelのビルドエラーの確認](https://vercel.com/docs/deployments/troubleshoot-a-build)、[nbconvertの使用方法](https://nbconvert.readthedocs.io/en/latest/usage.html)

## まとめ

ポートフォリオの構築当初は、ImageMagickやPythonの仮想環境、Rubyの依存関係をカスタムInstall Commandで用意する方式を検討しました。しかし、Vercelの公式実装には、依存関係ファイルに基づくインストールと後続のビルド用の参照設定が備わっています。標準処理への変更後にはGit依存Gemを読み込めずに停止する状態を通過し、後日のPreview Deploymentではサイト生成とデプロイが完了しました。

そこで、al-folioのページ・ブログ機能と、Vercelの標準依存関係管理・Git連携を組み合わせる構成を採用しています。第1節の推奨設定はこの構成を基に、UTF-8の読み込み条件を明示し、不要な追加設定を分離したものです。使用する機能によって追加の依存関係が必要になる場合は、その導入と参照の仕組みを踏まえて設定を選択します。
