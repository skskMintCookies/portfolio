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

al-folioの `Gemfile` と `_config.yml` がGitHubリポジトリのルートにあり、UTF-8で記述したプロフィール、プロジェクト紹介、Markdownによる技術記事を公開する構成を対象とします。個人の非商用利用であれば、VercelのHobbyプランを利用できます。プランの利用条件と使用量の上限は[Hobbyプラン](https://vercel.com/docs/plans/hobby)および[利用上限](https://vercel.com/docs/limits)を参照してください。

今回採用する初期設定は次のとおりです。

| 設定項目 | 設定値 | 採用方針 |
| --- | --- | --- |
| Framework Preset | Jekyll | 使用する生成ツールに合わせる |
| Root Directory | リポジトリのルート | 既定のまま |
| Install Command | Override OFF | Vercel標準の依存関係管理を使用 |
| Build Command | Override ON | 下記のコマンドで実行 |
| Output Directory | Override OFF | Jekyllの既定の生成先を使用 |
| Production Branch | `main` | 本番へ反映するブランチ |
| 公開ドメイン | `vercel.app` のサブドメイン | ドメインの購入は不要 |

Build Command:

```bash
bundle exec ruby -E UTF-8 -S jekyll build
```

Environment Variablesは次のように設定します。

| Key | Value | 適用する環境 |
| --- | --- | --- |
| `JEKYLL_ENV` | `production` | Production、Preview |

Previewも本番向けのJekyll設定で生成するため、両方の環境を選択します。これは公開先をProductionに変更する設定ではありません。

`BUNDLE_PATH`、`BUNDLE_FROZEN`、`BUNDLE_DEPLOYMENT`、`LANG`、`LC_ALL`、`RUBYOPT` は、初期設定として一律に追加しません。必要になる条件と、同じ目的の設定を重複させない理由は第2部で説明します。

この表は、公式のビルド処理と過去の構築時のエラーを踏まえた推奨初期設定です。新規プロジェクトで表の設定だけを適用した再現試験の結果ではありません。実際に運用しているサイトの設定をそのまま転記したものでもありません。

対象は通常の静的ページの公開です。Notebook変換やImageMagickによる派生画像の生成など、テンプレートの追加機能をすべて利用する場合は、それらの機能に必要な実行環境も満たす必要があります。

### 2. GitHubにal-folioのリポジトリを作成する

1. [al-folioの公式リポジトリ](https://github.com/alshedivat/al-folio)を開きます。
2. `Use this template` → `Create a new repository` を選択します。
3. Ownerに自分のアカウント、Repository nameに任意の名前を指定します。ここでは `my-portfolio` とします。
4. リポジトリの公開範囲を選択し、`Create repository` を実行します。

テンプレートから作成することで、プロフィール、プロジェクト、ブログなどの既存のページ構成を引き継げます。テーマの各機能を自分で実装する必要はありません。

今回はGitHub Pagesを使用しないため、リポジトリ名を `ユーザー名.github.io` にする必要はありません。GitHub上のリポジトリ名とVercel上の公開ドメインは別の設定です。

参照：[al-folioのインストールガイド](https://github.com/alshedivat/al-folio/blob/main/docs/INSTALL.md)、[GitHubのテンプレートからリポジトリを作成する方法](https://docs.github.com/en/repositories/creating-and-managing-repositories/creating-a-repository-from-a-template)

### 3. GitHub PagesとGitHub Actionsを設定する

対象リポジトリの `Settings` → `Pages` を開きます。新規リポジトリでPagesが公開されていなければ、有効にする必要はありません。既に公開している場合は、公開用ワークフローを停止してから、Pagesの公開を解除します。

al-folioのテンプレートにはGitHub Pages向けの公開用ワークフローが含まれる版があります。該当するワークフローが有効であれば、次の手順で停止します。

1. リポジトリの `Actions` タブを開きます。
2. GitHub Pagesへの公開を担当するワークフローを選択します。
3. ワークフローのメニューから `Disable workflow` を選択します。

Pagesの公開停止とActionsの停止は別の操作です。

| 操作 | 影響 |
| --- | --- |
| Pagesの公開を解除 | GitHub Pagesで配信しているサイトを非公開にする |
| 公開用ワークフローを無効化 | そのワークフローによる今後の公開処理を停止する |
| Actions全体を無効化 | 公開処理だけでなく、検査など他のワークフローも停止する |

既に公開されたPagesサイトは、ワークフローを無効にしただけでは公開解除されません。また、PagesをUnpublishしても、有効な公開用ワークフローが再び実行されれば、新たな公開が行われる場合があります。ブランチ公開方式を使用している場合は、Pagesの公開元を `None` にする操作も公式手順に従って行います。

Actionsを一切利用しない場合は、`Settings` → `Actions` → `General` のActions permissionsで全Actionsを無効にする方式も選択できます。他の検査などを利用する場合は、公開用ワークフローだけを停止します。

VercelはGitHub Appによってリポジトリからソースを取得するため、GitHub Pagesの公開用ワークフローを必要としません。ワークフローを停止しても、VercelのGit連携による自動デプロイは別に動作します。

参照：[GitHub Pagesの公開停止](https://docs.github.com/en/pages/getting-started-with-github-pages/unpublishing-a-github-pages-site)、[GitHub Actionsワークフローの無効化](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/disable-and-enable-workflows)、[al-folioの公開ワークフロー](https://github.com/alshedivat/al-folio/blob/main/.github/workflows/deploy.yml)

### 4. VercelにGitHubリポジトリを登録する

1. [Vercel Dashboard](https://vercel.com/dashboard)を開きます。
2. 利用するアカウントまたはチームを選択し、`Add New` → `Project` を選択します。
3. GitHubを接続します。VercelのGitHub Appのインストール画面が表示された場合は、対象リポジトリへのアクセスを許可します。
4. `Import Git Repository` で作成したリポジトリを探し、`Import` を選択します。
5. Project Nameを設定します。Framework Presetは `Jekyll`、Root Directoryはリポジトリのルートのままにします。
6. Build and Output Settingsで、第1節のInstall Command、Build Command、Output Directoryを設定します。
7. Environment Variablesに第1節の値を登録し、`Deploy` を実行します。
8. デプロイメントの状態が `Ready` になったら、割り当てられたURLを開きます。

GitHub Appのアクセス許可は、Vercelがソースを取得するためのものです。対象リポジトリが表示されない場合は、接続先のGitHubアカウントとAppのアクセス対象を確認します。

プロジェクトの作成後も、`Settings` のBuild and DeploymentおよびEnvironment Variablesから設定を変更できます。設定の変更は、新しいデプロイメントに反映されます。

参照：[Vercel for GitHub](https://vercel.com/docs/git/vercel-for-github)、[ビルド設定](https://vercel.com/docs/builds/configure-a-build)、[環境変数](https://vercel.com/docs/environment-variables)

### 5. 無料サブドメインとal-folioのURLを設定する

Vercelはプロジェクトに公開用のサブドメインを割り当てます。その名前をそのまま使用しても、利用可能な別の名前を登録しても構いません。

1. Vercelの対象プロジェクトを開きます。
2. `Settings` → `Domains` で登録済みのドメインを確認します。
3. 希望する名前が登録されていなければ `Add Domain` を選択し、例えば `my-portfolio.vercel.app` を入力します。既に使用されている名前は取得できないため、利用可能な名前を選択します。
4. そのドメインがProductionに関連付けられていることを確認します。
5. GitHubリポジトリの `_config.yml` に、確定したドメインを記載します。

```yaml
url: https://my-portfolio.vercel.app
baseurl: ""
```

6. 変更をコミットし、本番ブランチに反映します。
7. Vercelで新しい本番デプロイメントが生成されたことを確認し、登録したドメインをブラウザで開きます。

`url` はサイトが生成する絶対URLの基準です。Vercelにドメインを登録する機能ではありません。`baseurl` はサイトを配置するサブディレクトリのパスです。今回のようにホスト名の直下に公開する場合は空文字列とします。

例えばGitHub Pagesのプロジェクトサイトで使われる `/my-portfolio` が `baseurl` に残っていると、テーマによって生成されたCSSや内部リンクに余分なパスが付く場合があります。実際の配置先とURL生成の基準を一致させます。

参照：[Vercelのドメイン設定](https://vercel.com/docs/domains/working-with-domains/add-a-domain)、[ドメインとGitブランチの関連付け](https://vercel.com/docs/domains/working-with-domains/assign-domain-to-a-git-branch)、[al-folioのカスタマイズガイド](https://github.com/alshedivat/al-folio/blob/main/docs/CUSTOMIZE.md)

### 6. GitHubの変更を自動的に公開する

Vercelのプロジェクト設定で、Connected Git Repositoryが対象リポジトリになっていることを確認します。次に `Settings` → `Environments` → `Production` のBranch Trackingで、本番ブランチが `main` であることを確認します。

Git連携が有効で、各ブランチがデプロイ対象である場合、pushしたコミットをVercelが取得してビルドします。

| GitHubでの操作 | Vercelでの結果 |
| --- | --- |
| `main` へのpush・マージ | Production Deployment |
| `preview` へのpush・マージ | Preview Deployment |
| 記事用の作業ブランチへのpush | Preview Deployment |

例えば、記事の追加を作業ブランチで行い、Pull Requestを `preview` にマージすると、更新後の `preview` に対応するサイトが生成されます。この時点では本番ブランチは更新されていないため、本番ドメインには反映されません。`main` に変更を取り込むと、そのコミットに対応するProduction Deploymentが作成されます。

確認する際は、Vercelの `Deployments` を開き、対象ブランチ、コミット、デプロイメントの状態を確認します。Previewの場合は、そのデプロイメントのURLを開きます。本番の場合は、登録した公開用ドメインを開きます。新しいビルドが失敗した場合は、その変更が正常な本番デプロイメントとして公開されたわけではありません。

GitHubの変更を自動デプロイするために、Vercel用のGitHub Actionsや独自のデプロイスクリプトを追加する必要はありません。今回の構成ではVercelのGit連携を使用します。

参照：[Git連携によるデプロイ](https://vercel.com/docs/git)、[Production・Preview環境](https://vercel.com/docs/deployments/environments)

### 7. プロフィール、開発実績、ブログを更新する

al-folioの既存のページ・コレクション・ブログ機能を使用します。具体的なファイル名や設定項目はテンプレートの版によって異なるため、取得した版の構成に従います。

| 掲載内容 | 主な編集対象 |
| --- | --- |
| サイト名、説明、フッター | `_config.yml` |
| プロフィール | `_pages/about.md` など |
| 開発したアプリケーション | `_projects/` のMarkdown |
| 技術記事 | `_posts/` のMarkdown |
| 画像 | `assets/img/` |
| SNS・外部リンク | `_data/` やプロフィール設定 |

開発したアプリケーションの紹介には、プロジェクト用MarkdownのFront Matterと本文に説明やGitHubリポジトリへのリンクを記載します。技術記事は `_posts/YYYY-MM-DD-title.md` の形式で追加します。

GitHubのブラウザ画面で編集してコミットする方法と、ローカルPCで編集してpushする方法のどちらも利用できます。例えば、追跡ブランチが設定された作業ブランチで技術記事を追加した場合は、次の操作を行います。

```bash
git status
git add _posts/2026-12-08-example.md
git commit -m "Add technical article"
git push
```

作成されたPreview Deploymentで、記事の本文、画像、リンク、PC・スマートフォンでの表示を確認します。その後、本番ブランチへ変更を取り込みます。

参照：[Jekyllのブログ記事](https://jekyllrb.com/docs/posts/)、[al-folioのカスタマイズガイド](https://github.com/alshedivat/al-folio/blob/main/docs/CUSTOMIZE.md)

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

Framework Preset（設定画面によってはApplication Preset）は、ソースをどの生成ツールやフレームワークで処理するかを指定する設定です。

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

Build Commandでbundle installを再実行する方式は、インストール工程とビルド工程の間の参照先の不一致を直接解消するものではありません。今回は標準の導入経路を使用します。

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

第1部のBuild CommandではRubyの `-E UTF-8` を指定して、読み込み側の外部エンコーディングを明示します。Jekyllの `_config.yml` のencodingを変更するだけでは、外部ライブラリが直接実行するファイル読み込み処理へその値が自動的に渡るわけではありません。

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

プロジェクトのFront Matterでは、項目を文字列の配列として統一します。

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

個別のDeployment URLでは表示されるのに、希望する公開ドメインでは表示されない場合は、第1部のドメイン登録手順を適用します。ホスト名が正しいのにCSSや画像など特定のファイルだけが見つからない場合は、Jekyllの生成物と `baseurl` が実際の配置先に一致しているかを確認します。ホスト名の割り当てとサイト内のパスの問題は区別する必要があります。

参照：[DEPLOYMENT_NOT_FOUND](https://vercel.com/docs/errors/deployment_not_found)、[Vercelの404に関する資料](https://vercel.com/kb/guide/why-is-my-deployed-project-giving-404)

### 17. ビルドの成功と個別機能の動作確認

Vercelの設定だけを変更した場合は、`Deployments` から対象のデプロイメントを選択し、`Redeploy` を実行します。GitHub側のソースを変更した場合は、新しいコミットに対応するデプロイメントを確認します。

2026年12月の対象サイトの既存Preview Deploymentでは、標準の依存関係導入処理でRubyのGemが `vendor/bundle` に導入され、Pythonパッケージも導入されました。Jekyllによる生成の終了、Build Completed、Deployment completedを確認しています。

一方、同じログにはNotebookの変換時に `lab` テンプレートが見つからない例外も記録されていました。デプロイメントの状態はReadyでしたが、Notebook変換の正常終了は確認されていません。この構成でMarkdownの技術記事を公開することと、Notebook変換まで正常に利用できることは別の要件です。本記事は前者を対象とし、後者のエラーを解決済みとは扱いません。

この観測結果は、既存プロジェクトにおけるビルドとデプロイの記録です。第1部で示した初期設定だけを使った新規プロジェクトの検証結果ではありません。

参照：[Vercelのビルドエラーの確認](https://vercel.com/docs/deployments/troubleshoot-a-build)

---

al-folioのページ・ブログ機能を再利用し、GitHubでソースを管理しながら、Vercelの標準の依存関係管理とGit連携によって生成・公開するのが、今回採用した構成です。追加のコマンドや環境変数は、標準処理で満たせない具体的な要件がある場合に選択します。
