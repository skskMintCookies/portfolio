---
layout: post
title: "al-folioとVercelでポートフォリオを無料公開する方法"
date: 2026-12-08 00:00:00 +0900
description: "GitHub Pagesを使用せず、al-folioのJekyllサイトをVercelの無料サブドメインで公開する手順、ビルド設定の採用理由、自動デプロイ、ビルドエラーの解決方法、一時的な公開停止を解説します。"
categories:
  - 開発環境・開発ツール
tags:
  - GitHub
  - Vercel
  - Jekyll
  - al-folio
  - Bundler
---

## 1. 採用する構成と設定

GitHubでal-folioのソースコードを管理し、VercelでJekyllを実行してサイトを生成・公開します。公開先にはVercelが提供する無料の `vercel.app` サブドメインを使用します。GitHub Pagesへの公開は行いません。

GitHubとVercelのアカウントは作成済みで、個人のポートフォリオとして利用することを前提とします。記事中の `my-portfolio` はリポジトリ名・プロジェクト名の説明用の例です。実際の名前や取得したドメインに置き換えてください。

### Vercelの設定値

GitHubリポジトリのルートにal-folioの `Gemfile`、`_config.yml` などが配置されている場合は、次の設定から始めます。

| 設定項目 | 採用する設定 |
| --- | --- |
| Framework Preset | Jekyll |
| Root Directory | リポジトリのルート（既定） |
| Install Command | Override OFF |
| Build Command | Override ON：下記コマンド |
| Output Directory | Override OFF（通常は `_site`） |
| Production Branch | `main` |
| 公開ドメイン | プロジェクトに割り当てられた `vercel.app` サブドメイン |

Build Commandに入力するコマンドです。

```bash
bundle exec ruby -E UTF-8 -S jekyll build
```

Environment Variablesには次の値を設定します。本番とプレビューを同じ条件で生成したい場合は、ProductionとPreviewの両方を選択します。

| Key | Value | 用途 |
| --- | --- | --- |
| `JEKYLL_ENV` | `production` | Jekyllの本番用生成処理 |
| `BUNDLE_PATH` | `vendor/bundle` | Bundlerの依存Gemの保存・参照先 |
| `LANG` | `C.UTF-8` | ロケールの既定値 |
| `LC_ALL` | `C.UTF-8` | ロケールカテゴリ全体の指定 |

後者の3項目は、資料中のビルド環境に合わせた明示設定です。Vercel標準のインストール処理はRuby依存関係の保存先も設定するため、`BUNDLE_PATH` を別途設定しなければ必ず失敗するわけではありません。また、対象環境で利用できるロケールを前提とします。Rubyの外部エンコーディングはBuild Commandの `-E UTF-8` で指定しているため、同じ目的で `RUBYOPT=-EUTF-8` を重ねて設定する必要はありません。

ここで示すのは、後述する依存関係エラーと文字エンコーディングエラーを踏まえた採用設定です。すべてのal-folioの版・機能構成でそのまま動作することを保証する設定ではありません。ImageMagickやNotebookを利用する場合の追加条件も後述します。

### 全体の作業順序

1. al-folioの公式テンプレートからGitHubリポジトリを作成する。
2. GitHub Pagesへの公開を行わない設定にする。
3. VercelでGitHubリポジトリをインポートし、上記のビルド設定を指定する。
4. 初回デプロイを実行し、割り当てられたURLを確認する。
5. 必要に応じて無料サブドメインを追加し、al-folioの `url` と `baseurl` を確定する。
6. 本番ブランチとPreview Deploymentの動作を確認する。
7. GitHubでプロフィール、プロジェクト、ブログ記事を編集する。

サービスやプラン、設定画面に関する記述は2026年12月8日時点の公式情報に基づきます。ビルドの記録は、個別のal-folioサイトで観測された結果として区別します。

## 2. GitHubとVercelを使う理由

### al-folio、Jekyll、GitHub、Vercelの役割

| 構成要素 | 担当する処理 |
| --- | --- |
| al-folio | プロフィール、プロジェクト、ブログなどのページ構造と表示機能 |
| Jekyll | Markdown、Liquid、YAMLなどのソースから静的サイトを生成 |
| GitHub | ソースコードと変更の管理 |
| Vercel | ソースの取得、依存関係の導入、サイトの生成、公開 |
| `vercel.app` | 公開されたサイトにアクセスするためのホスト名 |

al-folioはJekyll用のテーマです。AcademicPagesもJekyllを使用しているため、どちらも生成した静的ファイルをVercelに配置する方式を採用できます。ただし、使用するGemやプラグイン、設定ファイルはテンプレートごとに異なります。Jekyllを使用しているという共通点だけで、両者のInstall Commandまで共通化できるとは限りません。

al-folioでは、既存のブログやプロジェクトの仕組みを利用できるため、サイトの各ページや一覧表示を新たに実装する必要がありません。今回の用途では、アプリケーションの紹介とGitHubへのリンク、技術記事を既存の構成で掲載します。

GitHubはソースを保管する場所であり、今回の公開先ではありません。VercelがGitHubからソースを取得して生成したHTML、CSS、JavaScript、画像などを配信します。したがって、閲覧者のブラウザでJekyllやRuby、Pythonを動かす必要はありません。

### GitHub Pages、Vercel Drop、CLIとの違い

| 方式 | 公開の仕組み | 更新の仕組み |
| --- | --- | --- |
| GitHub Pages | GitHub自身がサイトを公開 | Pagesの公開元やActionsに従って更新 |
| VercelのGit連携 | Vercelが接続したリポジトリをビルド・公開 | 対象ブランチへのpushで自動デプロイ |
| Vercel Drop | ファイルやフォルダをブラウザからアップロード | 再アップロード、または後からGit連携 |
| Vercel CLI | ターミナルからソースやビルド済み成果物をデプロイ | CLIの実行または別途構成した自動化 |

GitHub Pagesでも静的なポートフォリオは公開できますが、今回はVercelを公開先とする構成を選びます。両方を稼働させると公開先が二つになり、各公開環境に対する設定やリンクの管理が必要になります。Vercelに公開するためにGitHub Pagesを経由する必要はありません。

Vercel Dropは、生成済みの `_site` を直接アップロードする用途にも使用できます。現行のDropには対応フレームワークのビルド機能もあるため、静的ファイル専用と考えるのは正確ではありません。ただし、ファイルのアップロードだけではGitHubの変更を継続的に取り込む仕組みにはなりません。CLIも手動デプロイや独自のCI/CDに適していますが、Git連携によって目的を達成する今回の手順に追加する必要はありません。

参照：[al-folio](https://github.com/alshedivat/al-folio)、[AcademicPages](https://github.com/academicpages/academicpages.github.io)、[VercelのGit連携](https://vercel.com/docs/git)、[Vercel Drop](https://vercel.com/changelog/vercel-drop)、[Vercel CLI](https://vercel.com/docs/cli/deploy)

### ドメインを購入する必要はない

Vercelはプロジェクトやデプロイメントに対して `vercel.app` のURLを割り当てます。GitHub Pagesにも `github.io` の無料公開URLがありますが、Vercelで公開する今回の構成では前者を使用します。

独自ドメインは、独自の名称でサイトを公開したい場合に取得するものです。HTTPSでアクセスできる個人のポートフォリオを公開するための必須条件ではありません。Vercelのサブドメインを使用しても、GitHubへのリンクや技術記事の掲載、自動デプロイの仕組みは変わりません。

VercelのHobbyプランは、個人の非商用利用を対象とする無料プランです。利用条件・使用量の上限があり、無料で無制限に利用できるという意味ではありません。商用利用に該当する場合はプラン条件を確認します。ドメインの購入費用とホスティングサービスの利用料金は別の費用です。

参照：[Hobbyプラン](https://vercel.com/docs/plans/hobby)、[Vercelのドメイン](https://vercel.com/docs/domains/working-with-domains)、[利用上限](https://vercel.com/docs/limits)

## 3. GitHubにal-folioのリポジトリを作成する

### テンプレートから作成する

1. [al-folioの公式リポジトリ](https://github.com/alshedivat/al-folio)を開きます。
2. `Use this template` → `Create a new repository` を選択します。
3. Ownerに自身のアカウント、Repository nameに任意の名前（例：`my-portfolio`）を指定します。
4. リポジトリの公開範囲を選択し、`Create repository` を実行します。

テンプレートから作成するのは、al-folioのファイル構成を利用しながら、自分のポートフォリオとして独立したリポジトリを管理するためです。GitHub Pagesを使わない場合、リポジトリ名を `ユーザー名.github.io` にする必要はありません。Vercelの公開ドメインとGitHubのリポジトリ名は別々に設定されます。

参照：[GitHubのテンプレートからリポジトリを作成する方法](https://docs.github.com/en/repositories/creating-and-managing-repositories/creating-a-repository-from-a-template)

### GitHub PagesとGitHub Actionsの扱い

対象リポジトリの `Settings` → `Pages` を開きます。公開済みのPagesサイトがあればUnpublishを実行し、ブランチ公開方式を使用している場合は公開元のBranchを `None` に設定します。新規リポジトリでPagesが公開されていなければ、公開を有効にする必要はありません。

al-folioにはGitHub Pages向けのデプロイワークフローが含まれる版があります。リポジトリの `Actions` タブから該当する公開用ワークフローを選択し、メニューの `Disable workflow` で停止します。

GitHub Pagesの公開を停止することと、Actionsの実行を停止することは異なります。ワークフローだけを無効にしても、既に公開されたPagesサイトが直ちに非公開になるとは限りません。一方、Pagesの公開を停止しただけでは、ワークフローが今後も実行される場合があります。

GitHub Actionsを一切使用しない場合は、`Settings` → `Actions` → `General` のActions permissionsで全Actionsを無効化する選択肢もあります。ただし、これはPagesへの公開だけでなく他のワークフローにも影響します。検査などを継続する場合は公開用のワークフローだけを無効にします。

VercelのGit連携はGitHub Actionsの公開ワークフローとは別の仕組みです。Actionsの公開ワークフローを無効にしても、接続したVercelによる自動デプロイまで停止するわけではありません。

参照：[GitHub Pagesの公開停止](https://docs.github.com/en/pages/getting-started-with-github-pages/unpublishing-a-github-pages-site)、[ワークフローの無効化](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/disable-and-enable-workflows)、[al-folioの公開ワークフロー](https://github.com/alshedivat/al-folio/blob/main/.github/workflows/deploy.yml)

## 4. VercelにGitHubリポジトリを登録する

1. [Vercel Dashboard](https://vercel.com/dashboard)を開き、利用するアカウントまたはチームを選択します。
2. `Add New` → `Project` を選択します。
3. GitHubを接続します。GitHub Appのインストール画面が表示された場合は、対象のリポジトリへのアクセスを許可します。
4. `Import Git Repository` で作成したリポジトリを選択し、`Import` を実行します。
5. Project Name、Framework Preset、Root Directoryを第1章の設定に合わせます。
6. Build and Output SettingsでInstall CommandとOutput DirectoryのOverrideを無効にし、Build CommandのOverrideを有効にして第1章のコマンドを入力します。
7. Environment Variablesを設定して、`Deploy` を実行します。

GitHub Appへのアクセス許可は、Vercelがソースコードを取得するための設定です。GitHub Pagesの有効化とは関係ありません。リポジトリが一覧に表示されない場合は、接続したGitHubアカウントと対象リポジトリへのアクセス許可を確認します。

プロジェクト作成後に設定する場合は、プロジェクトのBuild and Deployment、Environment Variablesに相当する設定画面から変更します。画面の名称や配置はVercelの更新により変わることがあります。

参照：[Vercel for GitHub](https://vercel.com/docs/git/vercel-for-github)、[ビルドの設定](https://vercel.com/docs/builds/configure-a-build)、[環境変数](https://vercel.com/docs/environment-variables)

## 5. Framework Preset、Install Command、Build Commandの意味

### Framework PresetはなぜJekyllなのか

Framework Presetは、完成したサイトの見た目や掲載内容ではなく、ソースをどの仕組みで処理するかを指定するものです。al-folioの `Gemfile` にはJekyllが定義され、`_config.yml` にサイト生成の設定が記述されています。

| Preset | 対象 |
| --- | --- |
| Jekyll | Jekyllによるサイト生成 |
| Hugo、Hexo、Astroなど | それぞれ別の静的サイト生成ツール |
| Next.js、Nuxtなど | それぞれのWebフレームワーク |
| Other | 専用のPresetを使わず個別にビルド設定を指定 |

例えば、al-folioをNext.jsとして設定しても、MarkdownやLiquidをNext.jsのサイトへ変換する機能が付加されるわけではありません。OtherでもJekyllの実行コマンドと生成先を正しく指定すれば公開できる構成は考えられますが、Jekyll用Presetの既定値を利用する利点を失います。

Vercelの[フレームワーク定義](https://github.com/vercel/vercel/blob/main/packages/frameworks/src/frameworks.ts)では、Jekyllの検出条件に `_config.yml` があり、既定の生成コマンドは `jekyll build` です。生成先は設定ファイルの `destination` を参照し、未指定の場合は `_site` です。

### Install CommandはなぜOverrideを無効にするのか

Install Commandはサイトを生成する前に、ビルドで使用する依存パッケージを導入する工程です。

al-folioでは依存関係が複数のファイルに分かれています。

| ファイル | 管理対象 |
| --- | --- |
| `Gemfile`、`Gemfile.lock` | Jekyll、al-folio、Rubyプラグイン |
| `requirements.txt` | Notebook変換などのPython依存関係 |
| `package.json`、`package-lock.json`（存在する場合） | Node.js依存関係 |

Vercelの[static-buildの実装](https://github.com/vercel/vercel/blob/main/packages/static-build/src/index.ts)では、カスタムInstall Commandが指定されていない標準構成において、これらの依存関係ファイルを検出してインストール処理を行います。Rubyの標準処理では `BUNDLE_PATH=vendor/bundle` などを指定し、後続のビルド工程で利用するパスも設定します。Pythonについても、導入先をPATHやPYTHONPATHに反映する処理が存在します。

Overrideを有効にして独自のコマンドを入力すると、この標準の依存関係導入経路を置き換えることになります。その場合、記述したコマンドが成功するだけでなく、後続工程から各パッケージを参照できる条件を満たさなければなりません。

| Install Command | 実際に担当する処理 |
| --- | --- |
| Override OFF | Vercelの標準の依存関係検出・導入 |
| `bundle install` | Ruby依存関係のみを明示的に導入 |
| `bundle install && pip3 install nbconvert` | Ruby依存関係と指定したPythonパッケージを導入 |
| `npm ci` | ロックファイルに従ってNode.js依存関係を導入 |

例えば、`bundle install && pip3 install nbconvert` はシェルコマンドとして成立します。`&&` は左側が正常終了した場合にのみ右側を実行するため、Bundlerが失敗すればpipは実行されません。

しかし、al-folioの `requirements.txt` にnbconvert以外のパッケージが定義されていても、このコマンドはそれらを導入する指定にはなっていません。また、Node.js依存関係の導入も含まれていません。コマンド自体が正しいことと、プロジェクトの依存関係管理として適切であることは別です。

Node.jsの依存関係についても、`npm ci` をすべてのal-folioサイトで追加する必要があるとは限りません。既存の依存関係定義とビルド処理を確認し、Vercel標準で導入されるなら重複して実行する必要はありません。

標準処理で必要な依存関係が導入される構成では、Override OFFを選びます。これはVercelのソースコードと後述する実際のビルドログに基づく判断です。

### Build Commandはなぜbundle execを付けるのか

Install Commandが依存関係を用意する工程であるのに対し、Build Commandは用意された依存関係を使用してサイトを生成する工程です。

`jekyll build` はJekyllを起動しますが、単独ではプロジェクトのGemfileに基づく実行環境を明示していません。`bundle exec jekyll build` はBundlerを経由して、プロジェクトの依存関係の範囲でJekyllを実行します。

日本語を含むUTF-8のサイトで、後述のRubyエンコーディングエラーに対処する場合は、第1章のコマンドを使用します。

| コマンドの要素 | 役割 |
| --- | --- |
| `bundle exec` | プロジェクトのGem依存関係を使用して実行 |
| `ruby` | Rubyインタプリタを起動 |
| `-E UTF-8` | Rubyの既定の外部エンコーディングをUTF-8に指定 |
| `-S jekyll` | PATHからJekyllの実行ファイルを探索 |
| `build` | 静的サイトを生成 |

UTF-8の読み込み条件が既に満たされ、文字エンコーディングエラーが発生しない構成であれば、通常の `bundle exec jekyll build` でも構いません。ビルドのたびに依存関係のインストールをBuild Commandから繰り返す必要はありません。

参照：[bundle exec](https://guides.rubygems.org/command-reference/bundle-exec/)、[Rubyの起動オプション](https://docs.ruby-lang.org/ja/3.3/doc/spec=2frubycmd.html)、[al-folioのインストールガイド](https://github.com/alshedivat/al-folio/blob/main/docs/INSTALL.md)

### Output Directoryはなぜ_siteなのか

Jekyllはソースをそのまま公開するのではなく、既定で `_site` に生成済みのHTMLなどを出力します。Output Directoryは、そのうちVercelが配信対象とするディレクトリです。

`_site` を生成する構成で、存在しない `dist` などをOutput Directoryに指定すると、Jekyllのビルドが正常でも公開工程で失敗したり、必要なページが配信されなかったりします。

Jekyll Presetの既定値が生成先と一致するため、Overrideは不要です。`_config.yml` の `destination` を変更する場合は、その値をPresetが参照できる構成か確認します。

参照：[Jekyllの設定オプション](https://jekyllrb.com/docs/configuration/options/)、[Vercelのビルド設定](https://vercel.com/docs/builds/configure-a-build)

## 6. Python、Notebook、仮想環境は必要か

### Notebook変換とは何か

Jupyter Notebookはコード、実行結果、説明文などを一つの `.ipynb` ファイルに保持する形式です。例えばPythonでデータを分析し、コードと出力されたグラフを記事に掲載する用途に使用されます。

al-folioのNotebook掲載機能では、JekyllプラグインがPython側のJupyter関連ツールを利用して、NotebookをWebページに掲載できる形式へ変換します。nbconvertはその変換を行うツールです。NotebookをHTMLへ変換するコマンドの例は次のとおりです。

```bash
jupyter nbconvert --to html analysis.ipynb
```

この操作は変換の例であり、Notebookのコードを必ず再実行するという意味ではありません。再実行は別の指定によって行います。

Markdownだけで技術記事を書く場合、Notebook変換そのものは必要ありません。ただし、テンプレートにNotebookを参照するサンプル記事や有効なプラグインが残っていれば、利用者が新しいNotebook記事を作成していなくてもビルド中に変換が実行される場合があります。

また、Python依存関係がNotebookだけに使用されるとは限りません。例えばal-folioの版によってはCV関連のPythonツールも `requirements.txt` に定義されています。Notebookが不要であることだけを理由に、Python依存関係の定義全体を削除するべきではありません。

参照：[nbconvertの使用方法](https://nbconvert.readthedocs.io/en/latest/usage.html)、[al-folioのカスタマイズガイド](https://github.com/alshedivat/al-folio/blob/main/docs/CUSTOMIZE.md)、[al-folio FAQ](https://github.com/alshedivat/al-folio/blob/main/docs/FAQ.md)

### なぜ手動で.venvを作らないのか

Pythonの仮想環境は、プロジェクトが使用するPythonパッケージを他のプロジェクトやシステム側のパッケージから分離する仕組みです。長期間使用するローカルPCでは、複数のプロジェクト間で異なるパッケージ構成を保持するために使用されます。

Vercelではサイトをクラウドのビルド環境で生成し、依存関係ファイルに従ってパッケージを導入できます。ローカルPCと同じ理由で独自の仮想環境を作成する必要があるとは限りません。

手動で仮想環境を作成する方式では、例えば以下のような設定が必要になります。

```bash
python3 -m venv .venv
.venv/bin/python -m pip install nbconvert
```

後続のJekyllプラグインが仮想環境内のコマンドを探索できるようにするには、Build Command側でもその環境を参照させる必要があります。

```bash
. .venv/bin/activate && bundle exec jekyll build
```

または、対象コマンドに対してのみPATHを変更する方式もあります。

```bash
PATH="$PWD/.venv/bin:$PATH" bundle exec jekyll build
```

いずれもLinux系シェルの設定例です。前者は現在のシェルでactivateを実行し、後者は対象プロセスへ渡すPATHの先頭に仮想環境の実行ファイルの位置を追加します。

仮想環境を作っただけでは、その中のnbconvertが後続のJekyllから自動的に見えるとは限りません。Install CommandとBuild Commandは別の工程であり、一方のシェルでの環境変更が他方へそのまま持続することを前提にしてはいけません。

標準の依存関係管理で目的を達成する構成では、この仮想環境の作成、パッケージの手動導入、PATHの変更を追加しません。仮にシステムPythonへの導入が禁止されていて、標準処理でも依存関係を導入できないなど、仮想環境が必要となる条件がある場合は別の判断になります。

### python、python3、pip3の違い

`python` と `python3` は実行ファイルの名前です。どのPythonを指すかは実行環境に依存します。`python3` と書くのはPython 3を使用する意図を表すためですが、必ず希望するバージョンのPythonを指すとは限りません。

`pip3 install nbconvert` はPATHからpip3を探索して実行します。`python3 -m pip install nbconvert` は指定したPythonのpipモジュールを実行します。後者はPythonとpipの対応関係を指定したい場合に適しています。仮想環境を使用するなら `.venv/bin/python -m pip` とすることで、導入先のPythonを明示できます。

これらは手動インストールを行う場合の違いです。Vercelの標準処理が `requirements.txt` を読み込んで依存関係を導入する今回の設定では、手動のpipコマンドを追加する必要はありません。

### 他の利用者もVercelで仮想環境を作っているのか

[Pythonのvenv公式資料](https://docs.python.org/3/library/venv.html)では仮想環境の目的と利用方法が説明されています。al-folioの[インストールガイド](https://github.com/alshedivat/al-folio/blob/main/docs/INSTALL.md)にもローカル環境向けの手順があります。一方、[al-folioの公式公開ワークフロー](https://github.com/alshedivat/al-folio/blob/main/.github/workflows/deploy.yml)やVercelの標準static-build処理は、それぞれの実行環境に応じた依存関係の導入方法を採用しています。

ローカルPCでvenvを使用することと、Vercelのビルド時に独自のvenvを作成することは同じ判断ではありません。Vercelでal-folioを使用する利用者全体の仮想環境利用率を示す資料は確認できていないため、利用者の多数が手動でvenvを作る、または作らないとは断定できません。採用基準は、対象のビルド環境で必要な依存関係を導入・参照できるかどうかです。

### ImageMagickとPurgeCSS

ImageMagickは画像の変換に使用されます。al-folioのレスポンシブ画像生成機能を有効にする場合、使用するImageMagickの実行ファイルをビルド環境で利用できる必要があります。

`imagemagick.enabled: false` として生成機能を使用しない構成では、画像生成のために `dnf install -y ImageMagick` を追加する必要はありません。ただし、ImageMagickを使用する機能を維持する場合は、実行ファイルの有無と導入方法を確認します。ImageMagickを無効化することと、Webページのレスポンシブレイアウト全体を無効にすることは別です。前者では画像変換機能を使用しなくなるため、既存の画像の参照方法と表示結果は別途確認します。

PurgeCSSは使用していないCSSを削減するツールです。al-folioの公式公開ワークフローで追加の最適化が実行される場合がありますが、JekyllによるHTML生成そのものとは異なる工程です。その最適化を要件としないなら、VercelのBuild Commandに無条件に追加する必要はありません。

参照：[al-folioのインストールガイド](https://github.com/alshedivat/al-folio/blob/main/docs/INSTALL.md)、[al-folioのカスタマイズガイド](https://github.com/alshedivat/al-folio/blob/main/docs/CUSTOMIZE.md)

## 7. Environment VariablesとBundlerの設定

### 環境変数を使用する理由

インストールとサイト生成の双方が同じ設定を参照する必要がある場合は、VercelのEnvironment Variablesを利用します。コマンドごとに同じ設定を繰り返すよりも、どのデプロイメントへ適用するかを管理できます。

`JEKYLL_ENV=production` はJekyllの処理条件です。既定のdevelopmentとは異なり、テーマ内の本番向けの条件分岐が有効になります。VercelのProduction Branchを指定する設定ではありません。

例えばPreviewに対しても `JEKYLL_ENV=production` を指定すると、Jekyllは本番と同じ環境名でサイトを生成しますが、Vercel上のデプロイメントはPreviewのままです。この二つの環境区分を混同しないようにします。

参照：[Jekyllの環境変数](https://jekyllrb.com/docs/configuration/environments/)、[Vercelの環境変数の適用範囲](https://vercel.com/docs/environment-variables/manage-across-environments)

### BUNDLE_PATH、BUNDLE_FROZEN、BUNDLE_DEPLOYMENT

| Bundler設定 | 意味 |
| --- | --- |
| `BUNDLE_PATH=vendor/bundle` | 依存Gemをプロジェクト固有の場所で管理 |
| `BUNDLE_FROZEN=true` | Gemfile.lockの変更を禁止 |
| `BUNDLE_DEPLOYMENT=true` | frozenとvendor/bundleへのpath設定を組み合わせる |
| `BUNDLE_DISABLE_SHARED_GEMS=true` | 通常の共有Gemの参照を制限 |

`BUNDLE_FROZEN=true` を指定すると、GemfileとGemfile.lockが整合しない状態をデプロイ時に黙って解決し直すのではなく、エラーとして扱います。これは依存関係を固定するための設定であり、保存先の不一致を単独で解消するものではありません。

`BUNDLE_DEPLOYMENT=true` はデプロイ用の依存関係管理に適した設定ですが、Gemfile.lockが存在し、整合していることが前提です。これを採用する場合、同じ意味のpathとfrozenの指定をさらに重ねる必要はありません。

Bundlerにはプロジェクト固有のローカル設定もあります。

```bash
bundle config set --local path vendor/bundle
bundle config set --local disable_shared_gems true
bundle install
```

この方式では、プロジェクトの `.bundle/config` などに設定を保存して、後続のBundlerの実行からも参照できます。環境変数だけでの指定と違い、同じプロジェクトディレクトリのローカル設定が残っていれば、プロセスが異なっても同じ設定を参照できます。

ただし、Bundlerの設定はローカル設定、環境変数、グローバル設定、既定値という優先順位で解決されます。両方を設定して値が異なる場合、通常はローカル設定が優先されるため、環境変数を変更しても期待した値にならないことがあります。

Vercelの標準処理でインストールと実行の参照先が一致する場合は、これらのローカル設定を作成するためだけに独自のInstall Commandを追加しません。カスタムInstall Commandが必要な構成で参照先を統一する場合に、ローカル設定やデプロイメントモードの採用を判断します。

参照：[bundle config](https://guides.rubygems.org/command-reference/bundle-config/)、[bundle install](https://guides.rubygems.org/command-reference/bundle-install/)

### LC_ALL、LANG、RUBYOPT

LANGは個別のロケールが指定されていない場合の既定値で、LC_ALLはロケールカテゴリ全体を上書きする指定です。両者を同じ値にした場合、LC_ALLが優先されるため、Rubyのエンコーディングが二重に設定されるという意味ではありません。

RUBYOPTはRuby起動時のオプションを指定する環境変数です。UTF-8を指定する場合の通常の表記は `-EUTF-8` です。Build CommandにRubyの `-E UTF-8` を指定する方法では、そのJekyll生成処理に対する外部エンコーディングの指定が直接確認できます。

ロケールとRubyのエンコーディング指定は同じ設定ではありません。ロケールは外部コマンドなどにも関係し、Rubyの `-E` は起動したRubyプロセスのエンコーディング設定です。環境変数がPreviewに適用されていなければ、Productionに登録した値をPreviewが自動的に利用するわけではありません。

設定を変更した場合は新しいデプロイメントを作成します。既に作成された静的HTMLは、環境変数を変更しただけでは生成し直されません。

参照：[Rubyの外部エンコーディング](https://docs.ruby-lang.org/ja/3.3/method/Encoding/s/default_external.html)、[Vercelの環境変数](https://vercel.com/docs/environment-variables)

## 8. 無料サブドメインとal-folioのURLを設定する

初回デプロイの終了後、Vercelのプロジェクト画面でDeploymentsを開き、対象のデプロイメントが `Ready` になっていることを確認します。次に、プロジェクトのDomains画面で実際の公開用ドメインを確認します。

例えば希望する名前を追加する場合は、Domainsの `Add Domain` を選択し、`my-portfolio.vercel.app` のようにホスト名を入力します。既に他のプロジェクトなどで使用されている名前は取得できないことがあります。利用可能な名前を選択し、本番環境に関連付けられていることを確認します。

確定したドメインが `my-portfolio.vercel.app` であれば、GitHubのリポジトリの `_config.yml` は次のように設定します。

```yaml
url: https://my-portfolio.vercel.app
baseurl: ""
```

`url` はサイトのURL生成に利用するホスト名を含む基準URLです。`baseurl` はサイトをホストのサブディレクトリへ配置する場合のパスです。

GitHub Pagesでプロジェクトサイトを公開する場合は、`/my-portfolio` のようなパスを使用することがあります。Vercelでホスト名の直下へ公開する今回の構成では、そのパスを付ける必要がないため `baseurl` を空文字列にします。

例えば `baseurl: /my-portfolio` のままにすると、テーマが生成するCSSやページへのリンクに余分なパスが含まれる場合があります。Vercelが実際に配信している場所と一致しなければ、ページや画像などが見つからない原因になります。

`_config.yml` では必要に応じてタイトル、氏名、説明、フッターのホスティング表記も変更します。フッターの表記は公開先の設定ではなく、ページに表示する情報です。

### Readyなのに404になる理由

Vercelのデプロイメントに割り当てられるURLと、プロジェクトの本番公開ドメイン、Jekyllの `url` は別の設定です。

| 設定・状態 | 意味 |
| --- | --- |
| Deployment URL | 個別のデプロイメントにアクセスするURL |
| Production Domain | 本番として割り当てられたデプロイメントへの公開URL |
| Jekyllの `url` | サイト内部のURL生成に使用する設定 |
| `Ready` | デプロイメントが正常に作成された状態 |

例えば `_config.yml` に希望するURLを書いてビルドが成功しても、そのホスト名をVercelに登録したことにはなりません。登録されていないドメインからアクセスすると、Vercelは対応するデプロイメントを見つけられず、`404 DEPLOYMENT_NOT_FOUND` が発生する場合があります。

この場合は、実際のDeployment URLでサイトが表示されるか、希望するドメインがDomainsに存在し、本番デプロイメントに関連付けられているかを確認します。そのうえでJekyllの `url` を実際に割り当てたドメインと一致させます。

一方、ホスト名は正しいのに特定のCSSや記事のURLだけが404になる場合は、生成物や `baseurl` など、サイト内部のリンクを確認する必要があります。二つの404は同じ原因ではありません。

参照：[Vercelのドメイン設定](https://vercel.com/docs/domains/working-with-domains/add-a-domain)、[DEPLOYMENT_NOT_FOUND](https://vercel.com/docs/errors/deployment_not_found)、[404の原因](https://vercel.com/kb/guide/why-is-my-deployed-project-giving-404)、[al-folioのURL設定](https://github.com/alshedivat/al-folio/blob/main/docs/CUSTOMIZE.md)

## 9. GitHubの変更内容を自動的に公開する

VercelプロジェクトのGit設定でConnected Git Repositoryを確認し、Production環境のBranch Tracking（本番ブランチの設定）を `main` とします。

GitHubリポジトリとの接続が有効で、対象のブランチへのpushがデプロイ対象となる設定であれば、Vercelは変更されたコミットを取得してビルドします。

| GitHubでの操作 | Vercelでの結果 |
| --- | --- |
| `main` へのpush・マージ | Production Deployment |
| `preview` へのpush・マージ | Preview Deployment |
| 記事用の作業ブランチへのpush | Preview Deployment |
| GitHub上でファイルを編集したがコミットしていない | 新しいGitコミットがないためデプロイされない |

例えば記事を作業ブランチに追加し、Pull Requestを `preview` にマージした場合、更新された `preview` に対するPreview Deploymentが作成されます。`main` が本番ブランチであれば、この操作だけで本番ドメインが更新されるわけではありません。`main` に変更を取り込んだときに本番デプロイの対象になります。

ビルドが失敗した場合には、新しいコミットのサイトが正常なデプロイメントとして公開されたわけではありません。Deploymentsの状態、対象ブランチ、コミット、公開用URLを確認します。

この仕組みはGitHub Pagesの公開用ワークフローを経由しません。Vercel専用のGitHub Actionsや `vercel.json` を追加しなくても、ダッシュボードのGit連携とビルド設定で要件を満たせる場合は、それらを追加する必要はありません。

参照：[Git連携によるデプロイ](https://vercel.com/docs/git)、[Production・Preview環境](https://vercel.com/docs/deployments/environments)、[プロジェクト設定](https://vercel.com/docs/project-configuration/project-settings)

### ポートフォリオを編集する

| 掲載・変更する情報 | 主な編集対象 |
| --- | --- |
| サイトの基本情報 | `_config.yml` |
| プロフィール | `_pages/about.md` など |
| 開発したアプリケーション | `_projects/` 配下のMarkdown |
| 技術記事 | `_posts/` 配下のMarkdown |
| 画像 | `assets/img/` |
| SNS・外部リンク | 対象版の `_data/` やプロフィール設定 |

例えばアプリケーションの紹介は、プロジェクト用MarkdownのFront Matterと本文に説明やGitHubリポジトリへのリンクを記載します。技術記事は既存のブログ機能を使用し、`_posts/YYYY-MM-DD-title.md` の形式で追加します。テーマのページ構成は版によって異なるため、実際のテンプレートを参照してください。

GitHubのブラウザ画面から編集してコミットしても、ローカルPCで編集してGitでpushしても、Vercelが受け取る変更はGitコミットです。ローカルで編集する場合は、例えば次の流れになります。

```bash
git status
git add _posts/2026-12-08-example.md
git commit -m "Add technical article"
git push
```

ここでは既に作業ブランチに切り替えてあり、リモートの追跡ブランチが設定されていることを前提とします。記事の追加に必要なファイルだけをコミットし、対象のブランチにpushします。

公開後はPCとスマートフォンの縦画面・横画面で、ナビゲーション、画像、表、コードブロックなどが表示領域に収まるかを確認します。al-folioの既存のレイアウトを利用し、ページ追加のためだけに固定幅のレイアウトを新設する必要はありません。

参照：[Jekyllのブログ記事](https://jekyllrb.com/docs/posts/)、[al-folioのカスタマイズガイド](https://github.com/alshedivat/al-folio/blob/main/docs/CUSTOMIZE.md)

## 10. ビルドで発生したエラーと解決方法

以下は個別のポートフォリオで発生したエラーです。いずれもVercel上で観測されましたが、失敗した処理はそれぞれ異なります。

### Git依存Gemの読み込みに失敗する

```text
... is not yet checked out. Run bundle install first.
```

対象サイトのGemfileには、jekyll-terserをGitHubから取得する定義がありました。

```ruby
gem 'jekyll-terser', :git => "https://github.com/RobertoJBeltran/jekyll-terser.git"
```

jekyll-terserは、Jekyllの生成処理でJavaScriptの圧縮を行うプラグインです。GitHubのリポジトリはVercelのサービスではなく、このプラグインのソースの取得元です。BundlerはGemfile.lockに記録されたGitリビジョンを含めて依存関係を扱います。

RubyGemsから公開パッケージを取得する方式とGitから特定の実装を取得する方式は、配布元と固定方法が異なります。エラーにGitHubのURLが含まれているからといって、RubyGems版へ差し替える根拠にはなりません。GemfileとGemfile.lockが定める依存関係や、テンプレート側の互換性に影響するからです。

このケースではインストール処理が完了したとログに出力されていた一方で、Jekyll起動時にGit依存Gemを参照できませんでした。インストールの成功と、そのGemを後続のプロセスが参照できることは異なります。

カスタムInstall Commandを使用した場合、Bundlerが導入したディレクトリと、Vercelがビルド実行時に設定するGemの参照先が一致していない可能性があります。元のエラーについて、どの環境設定がどの時点で有効にならなかったかまでをログから確定することはできませんでした。

そこでカスタムInstall Commandを使用する前提自体を再評価し、Vercel標準の依存関係導入へ戻します。

| 対処 | 判断 |
| --- | --- |
| Install CommandのOverrideを無効化 | 標準のインストールと後続の参照設定を利用 |
| ローカルBundler設定で保存先を統一 | カスタムインストールが必要な場合の方式 |
| BUNDLE_DEPLOYMENTを指定 | 整合するロックファイルを使用するデプロイメントモード |
| 同じBuild Commandでbundle installを繰り返す | 導入工程と実行工程の不整合を残すため不採用 |
| jekyll-terserを削除・差し替え | プラグイン自体の不具合を示す証拠がないため不採用 |

実際の後続ログでは、Bundlerが `vendor/bundle` に依存関係を導入したことが出力され、Jekyllの起動とページ生成まで処理が進みました。これは当該Git依存Gemの読み込みエラーを通過したことを示しています。サイトの全機能の正常動作を意味するわけではありません。

参照：[jekyll-terser](https://github.com/RobertoJBeltran/jekyll-terser)、[Vercel static-buildのソース](https://github.com/vercel/vercel/blob/main/packages/static-build/src/index.ts)、[Bundlerの設定仕様](https://guides.rubygems.org/command-reference/bundle-config/)

### 日本語のファイル読み込みでUS-ASCIIエラーが発生する

```text
invalid byte sequence in US-ASCII
```

当時のログでは `al_folio_core` 1.0.15の `legacy_hits` 内で例外が発生していました。この処理は旧Bootstrap形式の記述が残っていないか、Markdownやテンプレートを読み込んで確認するものです。

ファイル読み込みの構造は次のようになっています。

```ruby
File.foreach(path).with_index(1) do |line, index|
  next unless line.match?(LEGACY_PATTERN)
end
```

File.foreachに外部エンコーディングを指定していないため、Rubyの既定の外部エンコーディングに依存します。日本語を含むUTF-8のバイト列をUS-ASCIIとして扱って正規表現で処理すると、この例外が発生し得ます。

解決方法は、Build CommandでRubyの外部エンコーディングをUTF-8に指定することです。

```bash
bundle exec ruby -E UTF-8 -S jekyll build
```

`_config.yml` のJekyllのencoding設定だけを変更しても、ライブラリが直接実行するFile.foreachにその設定が自動で渡されるわけではありません。また、Bootstrap互換モードの有効化や日本語の削除は、ファイルの読み込み条件の不一致を解消するものではありません。

ライブラリ側でUTF-8を前提とするなら、File.foreachの引数にUTF-8を明示する設計も成立します。これは外部ライブラリの実装側で検討する内容であり、利用側のポートフォリオにモンキーパッチを追加する必要はありません。

なお、当時指定されていたRUBYOPTにハイフンがなかったことだけを原因とは断定できません。同種のRuby処理を用いた過去の検証では、ハイフンなしの指定でもUTF-8が適用されたためです。Vercel上で実際にUS-ASCIIが選ばれた経緯や対象ファイルはログから確定していません。Productionの環境変数がPreviewにも適用されているかは別途区別して確認します。

後続のログでは前述のエラー箇所を通過し、Liquidによるページ生成まで進みました。

参照：[al-folio-coreの実装](https://github.com/al-org-dev/al-folio-core/blob/main/lib/al_folio_core.rb)、[Rubyの外部エンコーディング](https://docs.ruby-lang.org/ja/3.3/method/Encoding/s/default_external.html)、[Jekyllの設定オプション](https://jekyllrb.com/docs/configuration/options/)

### Liquidのconcatフィルターで配列エラーが発生する

```text
Liquid error (line 5):
concat filter requires an array argument
in _pages/projects.md
```

このエラーは、各プロジェクトのカテゴリや使用技術を集約して絞り込み機能に使用する、対象サイト固有のページ実装で発生しました。すべてのal-folioサイトにこの実装が存在するわけではありません。

Liquidのconcatは配列を結合する処理です。対象ページでは、`site.projects` 内の各プロジェクトの `categories` と `technologies` を配列として集約していました。ところが、結合する値が配列ではない場合、LiquidはArgumentErrorを発生させます。

| Front Matterの記述 | YAMLとしての意味 | 配列結合への適合 |
| --- | --- | --- |
| `technologies: [Python, JavaScript]` | 配列 | 適合 |
| `technologies: [Python]` | 1要素の配列 | 適合 |
| `technologies: []` | 空配列 | 適合 |
| `technologies: Python` | 文字列 | 不適合 |
| `technologies: Python, JavaScript` | 文字列 | 不適合 |
| `technologies:` | NULL | 不適合 |
| 項目省略 | 既定値がなければ未定義 | 不適合 |

各プロジェクトでカテゴリと使用技術を文字列の配列として定義することで、供給するデータと利用側の処理を一致させます。

```yaml
categories:
  - ソフトウェア開発
technologies:
  - Python
  - JavaScript
```

未登録を許容する設計なら、JekyllのFront Matter Defaultsでプロジェクトコレクションに対する既定値を定義できます。既存のdefaultsリストへ次の要素を追加する例です。

```yaml
- scope:
    path: ""
    type: projects
  values:
    categories: []
    technologies: []
```

この既定値は、省略された項目に空配列を供給するためのものです。明示的に記述した文字列やNULLを配列へ変換する機能ではありません。したがって、不適合なデータの型を統一する必要は残ります。

ブラウザ側でも同じ値をJSONとして取得し、JavaScriptのincludesで絞り込む処理がある場合、文字列を許容すると部分文字列検索になり、配列の要素の完全一致とは異なる結果になります。NULLではメソッド呼び出しが失敗します。Liquid側だけで不正な値を分割・読み飛ばしする方式では、このデータ契約の問題が残ります。

当時の調査では、配列以外の値が渡された直接の失敗条件までは確認しましたが、不適合な個別ファイルは特定できませんでした。上記はデータ契約を統一する解決方針と説明用の例です。Vercelの設定変更で解消する種類のエラーではありません。

また、同じログにBootstrap互換モードの無効化に関する警告が出る場合があります。これはページに旧形式の記述が残る問題であり、concatの引数の型が不正であることとは区別します。

参照：[Liquid 4.0.4のフィルター実装](https://github.com/Shopify/liquid/blob/v4.0.4/lib/liquid/standardfilters.rb)、[JekyllのFront Matter Defaults](https://jekyllrb.com/docs/configuration/front-matter-defaults/)

### 再デプロイとログの確認

設定変更のみを行った場合は、VercelのDeploymentsから対象のデプロイメントを選び、Redeployを実行します。ProductionとPreviewを取り違えないよう、元のブランチとデプロイ対象を確認します。GitHub側の修正を行った場合は、新しいコミットに対応するデプロイメントを確認します。

ログのエラーが消えたこと、Build Completedが記録されたこと、DeploymentがReadyになったこと、実際にサイトへアクセスできることは別々の確認項目です。

本記事作成時の既存Preview Deploymentでは、標準のRuby依存関係導入により `vendor/bundle` へGemがインストールされ、Pythonパッケージも導入され、Jekyllの生成とデプロイメントの正常終了が記録されていました。一方、Notebook変換時に `lab` テンプレートが見つからないという例外も記録されていました。そのデプロイメントはReadyになっていますが、Notebook変換まで成功したとは扱いません。Notebookを掲載する構成では、変換機能自体の動作も確認する必要があります。

参照：[Vercelのビルドエラーの確認](https://vercel.com/docs/deployments/troubleshoot-a-build)

## 11. Vercelの公開を一時的に停止する

サイトの公開を一時的に止めたい場合、一般閲覧者からのアクセスを制限するのか、本番の配信を停止するのかを区別します。ソースコードやプロジェクトを削除する必要はありません。

### 一般公開だけを停止する：Deployment Protection

1. Vercelの対象プロジェクトを開きます。
2. サイドバーの `Security` → `Deployment Protection` を開きます。
3. Vercel Authenticationを有効にし、保護範囲を `All Deployments` に設定して保存します。

All Deploymentsを選択すると、本番とPreviewを含むデプロイメントへのアクセスにVercelの認証が必要になります。プロジェクトへのアクセス権を持つ利用者は、認証してサイトを確認できます。例外ドメインや共有リンク、認証バイパスを設定している場合は、それらが別途アクセスを許可することがあります。

この設定はGitHubとの接続やビルドを停止するものではないため、一般公開を停止した状態で修正と確認を継続できます。再開時は保護範囲を元の設定へ戻します。配信するHTMLを変更する設定ではないため、公開範囲を戻すためだけにJekyllの再ビルドは必要ありません。

2026年9月9日の[Vercel公式変更告知](https://vercel.com/changelog/protect-production-deployments-for-free-on-every-plan)により、Vercel AuthenticationのAll Deploymentsによる本番ドメイン保護もHobbyを含む全プランで追加料金なしに利用できるようになりました。旧来のStandard Protectionでは本番用ドメインが保護の対象外となる構成があるため、一般公開を停止する目的ではStandard Protectionだけを選択しないようにします。

### 本番配信を停止する：Pause Project

Vercelには本番デプロイメントを停止するPause Projectもあります。プロジェクト管理画面やプラン上で該当する停止操作が提供されている場合は、それを実行します。Vercelの公式仕様では、停止中の本番デプロイメントへのアクセスはHTTP 503（DEPLOYMENT_PAUSED）となります。

再開する場合は対応するResume操作を実行します。利用可能な操作の配置や契約プランについては、対象プロジェクトの管理画面と公式のプロジェクト管理資料を確認してください。

### 公開停止方法の違い

| 方法 | 一般閲覧への影響 | Git連携・開発 |
| --- | --- | --- |
| Vercel Authentication / All Deployments | 認証されていない閲覧者のアクセスを制限 | 継続可能 |
| Pause Project | 本番デプロイメントの配信停止 | 本番停止とPreviewは区別 |
| GitHub連携の解除 | 既存サイトは通常そのまま | Git由来の自動更新が停止 |
| 公開ドメインの解除 | 解除したドメインからのアクセスに影響 | 別URLで閲覧できる場合がある |
| プロジェクトの削除 | プロジェクト自体を失う | 再設定が必要 |

一時的に一般公開を停止し、開発中のPreviewも第三者から閲覧できないようにする目的には、Deployment ProtectionのAll Deploymentsを使用します。本番配信を停止して503を返すことが目的ならPause Projectを選択します。GitHub連携の解除は今後の自動デプロイを止める操作であり、既存のサイトを非公開にする設定ではありません。

参照：[Vercel Authentication](https://vercel.com/docs/deployment-protection/methods-to-protect-deployments/vercel-authentication)、[Deployment Protection](https://vercel.com/docs/deployment-protection)、[プロジェクト管理](https://vercel.com/docs/projects/managing-projects)、[DEPLOYMENT_PAUSED](https://vercel.com/docs/errors/deployment_paused)

## 12. 設定の採用基準

今回の構成では、GitHubでソースを管理し、VercelのGit連携で変更を取り込み、Jekyll Presetでal-folioを生成し、無料のサブドメインで公開します。

設定の判断は、どの工程に必要な処理かによって行います。標準の依存関係管理で必要なパッケージを導入できるなら、Install Commandを上書きしません。日本語のUTF-8ファイルの読み込みにはRubyのエンコーディング指定を適用し、プロジェクトデータの型の問題はGitHub上のデータ定義で解消します。公開ドメインの設定はVercelで行い、JekyllのURL生成設定をその結果に合わせます。

Notebook変換や画像変換など、使用する機能によって追加の依存関係や設定が必要となる場合は、その機能に対応した設定を選択します。利用する機能を確認せずに仮想環境やインストール処理を追加するのではなく、既存のal-folioとVercelが担当している処理を利用することが、この構成を維持するための判断基準です。
