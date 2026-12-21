---
layout: post
title: "al-folioとVercelでポートフォリオを無料公開する方法"
date: 2026-12-08 00:00:00 +0900
description: "al-folioをGitHubで管理し、VercelのHobbyプランと無料サブドメインで公開する手順、ビルド設定の選び方、公開後の更新方法を解説します。"
categories:
  - 開発環境・開発ツール
tags:
  - GitHub
  - Vercel
  - Jekyll
  - al-folio
  - Bundler
---

al-folioをGitHubのリポジトリに配置し、そのリポジトリをVercelに接続すると、独自ドメインを購入せずにポートフォリオを公開できます。GitHub Pagesでの公開やVercel CLIによるデプロイは必要ありません。GitHub上でプロフィールや技術記事を更新するたびに、Vercelがサイトを生成し直します。

この記事では、個人の非商用ポートフォリオを新規に公開する場合を扱います。GitHubとVercelのアカウントを作成済みで、自分のリポジトリとVercelプロジェクトを管理する権限があることを前提とします。VercelのHobbyプランは無料ですが、[利用条件と使用量の上限](https://vercel.com/docs/plans/hobby)が適用されます。

## 公開に使用する設定

| 設定場所 | 項目 | 設定値・状態 |
| --- | --- | --- |
| GitHub | リポジトリ | 個人アカウント所有の `my-portfolio`（例） |
| GitHub | GitHub Pages | 公開しない |
| GitHub Actions | `Deploy site` | 無効にする |
| Vercel | プラン | Hobby |
| Vercel | Framework Preset | Jekyll |
| Vercel | Root Directory | リポジトリのルート（変更不要） |
| Vercel | Install Command | Override OFF（標準処理） |
| Vercel | Build Command | Override ON（下記コマンド） |
| Vercel | Output Directory | Override OFF（標準処理） |
| Vercel | Environment Variables | `JEKYLL_ENV=production`（Production・Preview） |
| Vercel | ProductionのBranch Tracking | `main` |
| Vercel | Domains | 割り当てられた `vercel.app` サブドメイン |
| al-folio | `_config.yml` の `baseurl` | 空文字列 |
| al-folio | `_config.yml` の `url` | 確定した本番URL |
| al-folio | `imagemagick.enabled` | 派生画像を生成しない場合のみ `false` |

Build Commandには次のコマンドを指定します。

```bash
bundle exec ruby -E UTF-8 -S jekyll build
```

この設定は、プロジェクトで指定されたRubyパッケージを使い、日本語を含むUTF-8のファイルを読み込んでサイトを生成するためのものです。各指定の意味と、標準のコマンドだけで生成する場合との違いは、[ビルド設定](#build-settings)で説明します。追加のBundler設定やPython仮想環境は初期設定に含めません。

GitHubには編集可能なソースファイルを保存し、Vercelには生成したHTML、CSS、JavaScript、画像などを配信させます。al-folioはこれらのページを作るためのJekyllのスターター（サイトのひな型）です。JekyllはMarkdownなどのソースから静的なWebページを生成するツールです。

以下の設定と操作は、2026年12月21日時点の公式資料とal-folioの[リリース v1.2](https://github.com/alshedivat/al-folio/releases/tag/v1.2)の設定・ワークフローを基にした手順です。テンプレートの既定ブランチは更新されるため、作成したリポジトリのファイルも確認します。新規プロジェクトでの一連の実行結果ではなく、公式仕様に基づく構築方法です。Notebookや派生画像など、通常のページ生成以外の機能も利用する場合の条件は、初回ビルド前の手順で扱います。

- 初めて公開する場合は、[構築・公開手順](#publish)を順に実施します。
- 既にVercelプロジェクトが存在し、設定だけを変更する場合の操作は、[公開後にビルド設定を変更する方法](#edit-build-settings)に掲載しています。
- 公開済みのサイトに記事や開発実績を追加する場合の操作は、[公開後の更新手順](#update-content)に掲載しています。

## 構築・公開手順 {#publish}

### 1. al-folioを自分のGitHubリポジトリに配置する

独立したポートフォリオを作るため、al-folioをフォークするのではなく、テンプレートとして使用します。

| 作成方法 | 作成されるリポジトリ | 選ぶ場面 |
| --- | --- | --- |
| Use this template | ファイル構成をコピーした独立したリポジトリ | 自分のサイトを作る |
| Fork | 元のリポジトリとの関係を保持したリポジトリ | 元のプロジェクトへの変更の提案などを行う |

どちらもal-folioのファイルを編集できますが、今回は公式リポジトリへ変更を提案することが目的ではありません。[al-folioのREADME](https://github.com/alshedivat/al-folio#readme)と[GitHubのテンプレート作成手順](https://docs.github.com/en/repositories/creating-and-managing-repositories/creating-a-repository-from-a-template)に従って、自分のリポジトリを作成します。

1. GitHubにログインし、[alshedivat/al-folio](https://github.com/alshedivat/al-folio)を開きます。
2. ファイル一覧上部の `Use this template` を開き、`Create a new repository` を選択します。
3. `Owner` で自分の個人アカウントを選択し、`Repository name` に `my-portfolio` などの名前を入力します。`Description` は任意です。
4. `Public` または `Private` を選択します。ソースも公開するならPublic、生成したサイトだけを公開するならPrivateを選択します。
5. `Include all branches` は選択せず、`Create repository from template`をクリックします。必要な作業ブランチは自分のリポジトリで作成します。
6. 作成されたリポジトリの `Code` タブで、ルートに `Gemfile` と `_config.yml` が存在すること、既定ブランチが `main` であることを確認します。既定ブランチが異なる場合、以下の `main` は本番用に使用する実際のブランチ名に読み替えます。

リポジトリ名を `ユーザー名.github.io` にする必要はありません。GitHub Pagesのユーザーサイトの命名規則であり、Vercelの公開URLはVercel側で決まります。

Public・PrivateはGitHub上のソースへのアクセスを制御します。Vercelが生成したサイトの公開範囲とは別です。Hobbyでは個人所有のPrivateリポジトリも接続できますが、Organization所有のPrivateリポジトリは対象外です。Privateリポジトリから自動デプロイする際は、コミット作成者が接続先のHobbyチームの所有者である必要があります。VercelはGitHubアカウントとの関連付け（Login Connections）で照合します。[VercelのGit連携の条件](https://vercel.com/docs/git#deploying-private-git-repositories)にこの制約が記載されています。

### 2. GitHub Pagesによる公開を使用しない設定にする

VercelへのGit連携とGitHub Actionsは別の処理です。GitHub Actionsをすべて無効にしなくても、Pages向けのワークフローだけを無効にすれば、他の検査などのワークフローを残せます。

| 操作 | 停止するもの | 選ぶ条件 |
| --- | --- | --- |
| Disable workflow | 選択したワークフローの実行 | 他のActionsを残す場合（本手順） |
| Disable actions | リポジトリ内のすべてのActions | Actionsを一切使用しない場合 |
| Pagesの公開元をNoneにする | GitHub Pagesの公開設定 | Pagesが設定済みの場合 |

Pagesの公開を停止しても、GitHub AppによるVercelへのソース提供は停止しません。反対に、Actionsを停止しただけでは以前に公開済みのPagesサイトは削除されません。

#### Pages向けワークフローを無効にする

al-folioの[公開ワークフロー](https://github.com/alshedivat/al-folio/blob/v1.2/.github/workflows/deploy.yml)は `.github/workflows/deploy.yml` に定義され、名前は `Deploy site` です。このワークフローはJekyllでサイトを生成し、生成物をPages向けに配置します。Vercelが独立して同じソースからサイトを生成する構成では、その処理は不要です。

1. 作成したGitHubリポジトリの `Actions` タブを開きます。
2. ワークフロー一覧から `Deploy site` を選択します。名称が異なる場合は、`Code` タブで `.github/workflows/deploy.yml` の `name` を確認して対応するワークフローを選びます。
3. `Show workflow options`（三点メニュー）から `Disable workflow` を選択します。
4. ワークフローを再開する `Enable workflow` が表示されることを確認します。既に無効なら変更は不要です。

操作方法は[GitHubのワークフロー無効化手順](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/disable-and-enable-workflows#disabling-a-workflow)に掲載されています。

Actionsを一切使用しない場合は、上の個別操作の代わりにリポジトリの `Settings` → `Actions` → `General` → `Actions permissions` で `Disable actions` を選択し、`Save` をクリックします。選択状態を確認すれば完了です。この方法では個別のActionsも実行されないため、両方を設定する必要はありません。[GitHub Actionsのリポジトリ設定](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/enabling-features-for-your-repository/managing-github-actions-settings-for-a-repository)で設定対象を確認できます。

#### Pagesの公開設定を確認する

自分のリポジトリの `Settings` → `Pages` を開きます。新規リポジトリでPagesの公開元が設定されていなければ、変更せず次へ進みます。プランによってPages自体が利用できない場合も追加設定は不要です。

既にPagesを設定したリポジトリを使用している場合は、`Build and deployment` の `Source` で `Deploy from a branch` を選び、`Branch` の選択欄を `None` にして `Save` をクリックします。保存後、公開元がNoneであることを確認します。これは[GitHub Pagesの公開元を解除する手順](https://docs.github.com/en/pages/getting-started-with-github-pages/deleting-a-github-pages-site#deleting-your-site-by-changing-the-source)です。

現在の公開だけを停止し、公開設定は維持したい場合は `Unpublish site` という別の操作があります。ただし、後続のワークフローで再公開され得るため、Vercelだけを公開先とする構成ではPagesの公開元を解除する方法を選びます。[Unpublishing a GitHub Pages site](https://docs.github.com/en/pages/getting-started-with-github-pages/unpublishing-a-github-pages-site)では、この操作の範囲が説明されています。

### 3. al-folioの設定を変更する {#initial-build}

al-folioの[既定の設定ファイル](https://github.com/alshedivat/al-folio/blob/v1.2/_config.yml#L22-L23)は、`https://alshedivat.github.io/al-folio/` でサイトを公開するための値を持っています。Vercelではホストのルートで公開するので、初回ビルド前にルートの `_config.yml` の `baseurl` を変更します。

```yaml
baseurl: ""
```

`baseurl` はサイトが置かれるホスト内のパスです。例えば `/al-folio` を残した場合、生成されるリンクは `/al-folio/assets/...` となることがあります。ルート公開用の空文字列にすると、対応するリンクは `/assets/...` になります。`url` は[Vercelの公開URL確定後](#domain-settings)に変更します。

画像の派生サイズを生成する機能は、使うかどうかで設定が異なります。[al-folioの画像設定](https://github.com/alshedivat/al-folio/blob/v1.2/_config.yml#L446-L447)の既定値は `imagemagick.enabled: true` です。派生画像を生成しないサイトでは、既存の `imagemagick` セクションの `enabled` だけを次の値に変更します。

```yaml
imagemagick:
  enabled: false
```

これは設定ファイルの一部です。他の項目を置き換える必要はありません。派生画像の生成を使う場合は `true` のままにし、ImageMagickの実行ファイルがビルド環境で利用できることが条件になります。画像の派生ファイルを生成しないことと、ブラウザ上で画像やページが画面幅に合わせて表示されないことは別です。

通常のMarkdown記事を掲載するだけならNotebook変換は必要ありません。ただし、テンプレートにNotebookを参照するサンプル記事が残っている場合、その記事もJekyllの生成対象になります。公開する内容として必要のないサンプル記事は公開対象から外し、Notebookを掲載する場合は変換結果も確認します。`requirements.txt` はNotebook以外の機能の依存関係も定義しているため、Notebookを使わないという理由でファイル全体を削除する必要はありません。

#### GitHub上で既存の設定ファイルを編集する方法 {#edit-file}

1. 自分のリポジトリの `Code` タブで編集するブランチ（初回は `main`）を選択し、`_config.yml` を開きます。
2. ファイル表示欄の鉛筆アイコン（`Edit this file`）をクリックします。
3. 既存の `baseurl` や `imagemagick` の項目を変更します。同名の項目を追加するのではなく、既存の値を置換します。
4. `Preview` で変更箇所を確認し、`Commit changes...` をクリックします。
5. `Commit message` に、例えば `config: 公開先のパスを設定` と入力します。直接コミットが許可されている場合は現在のブランチへのコミットを選び、`Commit changes` をクリックします。
6. 直接コミットできない場合は、新しいブランチへコミットする選択肢を選び、`Propose changes` からPull Requestを作成します。Pull Requestは別のブランチに変更を取り込むための依頼です。`base` を `main`、`compare` を変更したブランチにし、差分を確認して `Create pull request` で確定します。許可されているマージ方式で取り込みを完了します。
7. `Code` タブで `main` の `_config.yml` を開き、変更した値が保存されていることを確認します。

[GitHubのファイル編集手順](https://docs.github.com/en/repositories/working-with-files/managing-files/editing-files)にも、この操作が掲載されています。

### 4. VercelにGitHubリポジトリを接続する {#import-vercel}

1. [Vercel Dashboard](https://vercel.com/dashboard)を開き、自分のHobbyチームを選択します。
2. `Add New…` → `Project` を選択します。
3. `Import Git Repository` でGitHubアカウントを選択します。未接続の場合はGitHubとの接続操作を行います。
4. VercelのGitHub Appのインストール画面が表示された場合は、リポジトリ所有者として自分の個人アカウントを選択します。`Only select repositories` を選び、`Select repositories` で `my-portfolio` を追加して `Install` をクリックします。
5. Vercelのリポジトリ一覧で `my-portfolio` の横にある `Import` をクリックします。

`All repositories` を選んでも接続は成立しますが、対象外のリポジトリへのアクセスも許可します。このポートフォリオだけを接続する場合は `Only select repositories` で対象を限定します。

GitHub Appが既にインストールされているのに対象リポジトリが一覧に表示されない場合は、GitHubの個人アカウントの `Settings` → `Applications` → `Installed GitHub Apps` でVercelの `Configure` を開きます。`Repository access` が `Only select repositories` なら、対象リポジトリを追加し `Save` をクリックしてからVercelに戻ります。

GitHub Appのアクセス許可によってVercelはコミットの取得と自動デプロイを行います。GitHub Pagesを有効にする必要はありません。[VercelのGitHub連携](https://vercel.com/docs/git/vercel-for-github)および[GitHub Appのアクセス範囲の変更](https://docs.github.com/en/apps/using-github-apps/reviewing-and-modifying-installed-github-apps)に操作と仕組みが記載されています。

### 5. Vercelのビルド設定を指定する {#build-settings}

VercelのNew Project画面で、`Project Name` に `my-portfolio` などの名前を入力します。`Application Preset`（既存プロジェクトの設定ではFramework Preset）でJekyllを選び、`Root Directory` はリポジトリのルートのままにします。`Gemfile` と `_config.yml` がその位置にあるためです。

#### Framework Presetの選択

al-folioにはJekyllを選びます。OtherでもJekyllを使った生成コマンドと出力先を明示すれば静的サイトを公開できますが、Jekyllの設定ファイルから生成先を取得する既定処理は利用しません。

| Preset | 生成コマンドの選択 | 生成先の選択 |
| --- | --- | --- |
| Jekyll | Jekyll用の既定値を利用可能 | `_config.yml` の `destination`、未指定なら `_site` |
| Other | 必要な生成コマンドを自分で指定 | 生成したディレクトリを自分で指定 |

Vercelの[Jekyll Presetの定義](https://github.com/vercel/vercel/blob/1171826449869b98c484b5932583f70cace3f924/packages/frameworks/src/frameworks.ts#L1730-L1769)では `_config.yml` を検出し、`jekyll build` を生成コマンドの既定値としています。HugoやNext.jsなどのPresetは異なる生成ツールに対応するため、al-folioの生成方法として選択しません。

#### Build and Output Settings

`Build and Output Settings` を展開し、次のように設定します。

| 入力項目 | Override | 内容 |
| --- | --- | --- |
| Install Command | OFF | 標準処理 |
| Build Command | ON | `bundle exec ruby -E UTF-8 -S jekyll build` |
| Output Directory | OFF | 標準処理（`destination` 未指定なら `_site`） |

Override OFFは既定処理を使うという意味です。空文字列を上書き値として保存すると処理を省略する指定になり得るため、同じ操作ではありません。[VercelのConfiguring a Build](https://vercel.com/docs/builds/configure-a-build)で各設定の役割を確認できます。

#### Install Commandを上書きしない理由 {#install-command}

標準処理は依存関係ファイルを検出して必要なパッケージを導入し、その導入先を後続の生成処理から参照できるようにします。カスタムInstall Commandはその導入処理を置き換えるため、標準処理では満たせない独自の導入要件がある場合に使用します。

例えば、次の3種類の依存関係ファイルが同じal-folioリポジトリに存在する場合を考えます。

| ファイル | 標準処理で導入するもの | 後続処理の参照先 |
| --- | --- | --- |
| `Gemfile`・`Gemfile.lock` | JekyllやRubyプラグイン | `vendor/bundle`、Gemの実行ファイル |
| `requirements.txt` | nbconvertなどのPythonパッケージ | Pythonのパッケージ導入先と実行ファイル |
| `package.json`・`package-lock.json` | Node.jsの依存パッケージ | `node_modules/.bin` など |

2026年12月15日のVercel公式実装では、[依存関係の導入処理](https://github.com/vercel/vercel/blob/1171826449869b98c484b5932583f70cace3f924/packages/static-build/src/index.ts#L582-L640)がこれらのファイルを検出して順に処理します。Rubyパッケージの導入先を `vendor/bundle` とし、Pythonパッケージは `requirements.txt` に従って導入します。[ビルドに渡す環境の構成](https://github.com/vercel/vercel/blob/1171826449869b98c484b5932583f70cace3f924/packages/static-build/src/index.ts#L649-L727)では、実行ファイルの探索先であるPATH、RubyのGEM_HOME、Pythonのモジュール探索先であるPYTHONPATHを構成します。公開されている実装で確認した内容であり、個々のクラウドビルドに適用された実装のコミットを特定したものではありません。

同じリポジトリでInstall Commandだけを変更した場合の違いは次のとおりです。コマンドは比較用であり、基本手順として実行するものではありません。

| Install Command | Ruby | Python | Node.js |
| --- | --- | --- | --- |
| Override OFF | ファイルから導入 | ファイルから導入 | ファイルから導入 |
| `bundle install` | ファイルから導入 | このコマンドでは導入しない | このコマンドでは導入しない |
| `bundle install && pip3 install nbconvert` | ファイルから導入 | nbconvertとその依存関係 | このコマンドでは導入しない |
| `npm ci` | このコマンドでは導入しない | このコマンドでは導入しない | ロックファイルから導入 |

`&&` は左のコマンドが成功した場合に右のコマンドを実行する指定です。al-folioの[requirements.txt](https://github.com/alshedivat/al-folio/blob/v1.2/requirements.txt)にはnbconvert以外も定義されています。そのため、nbconvertだけを指定したコマンドは、ファイル全体を導入する操作と同じではありません。

カスタムコマンド実行後も、Vercelの実装はRuby・Python・Node.jsの導入が行われたものとして一部の参照先を構成します。しかし、標準Python導入処理が返す導入先は取得されません。独自の場所へ導入したパッケージは、その場所から実際に読み込めるように設定する必要があります。単にインストールが成功したことと、Jekyllから依存パッケージを利用できることは異なります。

以上の理由から、依存関係ファイルに定義されたパッケージを使用する構成では、Install Commandを上書きしません。独自の導入手順を必要とする場合の設定は、[追加のビルド設定](#build-environment)で扱います。

#### Build Commandの選択 {#build-command}

Build Commandには `bundle exec ruby -E UTF-8 -S jekyll build` を指定します。`jekyll build` と生成目的は同じですが、使用するRubyパッケージと外部ファイルの文字エンコーディングを明示します。

| コマンド | パッケージの選択 | Rubyの外部エンコーディング |
| --- | --- | --- |
| `jekyll build` | 実行環境のJekyllを起動 | 実行環境に従う |
| `bundle exec jekyll build` | Gemfileに基づくBundlerの実行環境 | 実行環境に従う |
| `bundle exec ruby -E UTF-8 -S jekyll build` | 同上 | UTF-8を明示 |

`bundle exec` は、プロジェクトのGemfileに基づいて使用するRubyパッケージを制御するBundlerのコマンドです。パッケージをインストールし直す操作ではありません。`ruby -E UTF-8` はファイル読み込みなどに使用する既定の外部エンコーディングをUTF-8にし、`-S jekyll` はPATHからJekyllの実行ファイルを検索します。`build` はJekyllで静的ファイルを生成するサブコマンドです。

例えば同じ日本語Markdownファイルを処理するとき、Rubyの外部エンコーディングが既にUTF-8であり、同じGemfileの依存関係で実行されるなら、後者2つのコマンドで明示した条件は一致します。外部エンコーディングがUS-ASCIIの環境では、文字コードを明示せずに読み込む処理の条件が異なります。本記事では日本語を含むUTF-8のサイトを扱うのでUTF-8を明示します。これはRubyで明示的なエンコーディング指定なしにファイルを読み込む場合の既定値であり、すべてのファイルの文字コードを変換する指定ではありません。

[Bundlerのbundle exec](https://guides.rubygems.org/command-reference/bundle-exec/)と[Rubyの起動オプション](https://docs.ruby-lang.org/ja/3.4/doc/spec%3D2frubycmd.html)に、それぞれの指定が説明されています。

#### Output Directoryを上書きしない理由

Build Commandは静的ファイルを生成します。Output Directoryは、生成されたファイルのうちVercelが公開するディレクトリを選ぶ設定です。Jekyllの[設定仕様](https://jekyllrb.com/docs/configuration/options/)では生成先を `destination` で指定します。Jekyll Presetはその値を読み取るため、通常は上書きする必要がありません。

例えばJekyllの生成先が `_site` であるとき、Output Directoryを `dist` に変更してもJekyllの生成先は変わりません。生成に成功しても配信対象が一致しなくなります。

### 6. 環境変数を設定し、初回デプロイする {#first-deployment}

New Project画面の `Environment Variables` を展開して次の値を登録します。

| Key | Value |
| --- | --- |
| JEKYLL_ENV | production |

`JEKYLL_ENV` はJekyllがページを生成するときに参照する環境名です。既定値は `development` です。al-folioの[公開ワークフロー](https://github.com/alshedivat/al-folio/blob/v1.2/.github/workflows/deploy.yml#L91-L97)でもproductionを指定してJekyllを起動しています。

一方、VercelのProduction・Previewは公開先や設定の適用範囲を区別するものです。Previewに `JEKYLL_ENV=production` を設定しても、本番ドメインが更新されるわけではありません。例えば同じソースをPreviewとProductionで生成する場合、両方に同じ値を指定すればJekyllの環境名に関する生成条件は一致します。実際に出力が変化するかは、テンプレートやプラグインがその環境名を参照しているかによります。[Jekyll Environments](https://jekyllrb.com/docs/configuration/environments/)で環境名による生成条件を確認できます。

1. 環境変数の適用先を選択できる場合はProductionとPreviewを選択します。
2. `Deploy` をクリックします。Vercelはリポジトリを取得し、依存関係を導入し、Jekyllを実行して生成物を配信します。
3. 作成したプロジェクトの `Deployments` を開き、初回デプロイメントを選択します。`Ready` になっていることを確認します。初回はProduction Deploymentになります。[Vercelの環境に関する仕様](https://vercel.com/docs/deployments/environments)で初回とそれ以降の区分を確認できます。
4. `Settings` → `Environment Variables` で `JEKYLL_ENV` がProductionとPreviewに登録されていることを確認します。不足している環境があれば変数を編集し、対象を選び `Save` をクリックします。

この時点では `_config.yml` の `url` がテンプレートのままなので、次の手順で実際の公開先と一致させます。

### 7. 本番ブランチと公開URLを確定する {#domain-settings}

1. Vercelの対象プロジェクトの `Settings` → `Git` で、接続先が自分の `my-portfolio` リポジトリであることを確認します。
2. `Settings` → `Environments` → `Production` の `Branch Tracking` で `main` を本番ブランチとして確認します。異なる場合は `main` を指定して保存します。
3. 同じプロジェクトの `Settings` → `Domains` を開きます。本番環境に割り当てられた `vercel.app` のホスト名を確認します。
4. 割り当てられた名前を使うなら追加操作は不要です。別の利用可能な名前にする場合は `Add Domain` で `my-portfolio.vercel.app` など希望するホスト名を入力し、Productionに関連付けて追加します。`https://` やページのパスは入力しません。
5. Domains一覧で確定したホスト名がProductionに割り当てられていることを確認します。

Vercelは[プロジェクト名に基づく無料サブドメイン](https://vercel.com/docs/domains/working-with-domains)を割り当てます。独自ドメインを購入する必要はありません。独自ドメインとの違いは公開URLの名前を自分で所有・管理するかどうかであり、どちらもHTTPSで生成したページを配信できます。

GitHubに戻り、[既存ファイルの編集方法](#edit-file)に従って `main` の `_config.yml` を変更します。次のURLは説明用の例です。実際にDomainsで確定したホスト名に置き換えます。

```yaml
url: https://my-portfolio.vercel.app
baseurl: ""
```

`url` はサイトが生成する絶対URLの基準です。例えばサイトのURLを含むフィードやサイトマップのリンクに使われます。Vercelにドメインを登録する設定ではありません。

VercelのDomainsとJekyllの `url` は異なる対象を設定します。Domainsで配信先を割り当て、`url` で生成するリンクの基準を合わせる必要があります。変更後は `main` にコミットするかPull Requestで取り込みます。

### 8. 公開したサイトを確認する {#verify-deployment}

GitHubとVercelの連携では、ローカルPCでファイルを変更しただけではデプロイされません。GitHubにコミットが届くことで、Vercelがそのコミットを取得してビルドします。

1. GitHubの `Code` タブで `main` を選び、先ほどの設定変更が含まれる最新コミットを確認します。
2. Vercel Dashboardで対象プロジェクトの `Deployments` を開きます。
3. 一覧から `main` の該当コミットに対応するProduction Deploymentを選択します。詳細画面でコミット識別子と対象環境を照合します。
4. 状態が `Ready` であることを確認します。`Error` の場合はBuild Logsに失敗した処理が記録されており、公開成功とは判定できません。
5. Domainsに登録した本番URLをブラウザで開き、サイトのトップページが表示されること、CSSが適用されていること、プロフィールやブログへのリンクが開くことを確認します。Notebookや派生画像を使用する場合は、その出力も確認します。

Readyはデプロイメントの作成が成功した状態です。個々のページの表示やリンクの動作はブラウザで別に確認します。[Vercelのデプロイメント管理](https://vercel.com/docs/deployments/managing-deployments)で各デプロイメントを確認できます。

本番URLでポートフォリオが表示され、使用するページに移動できれば、初回公開の手順は完了です。以降の章は、公開内容を更新する場合や初期設定を変更する必要がある場合の説明です。

---

## 公開後の更新手順 {#update-content}

### 公開前に確認するブランチ構成

本番公開だけを行うなら `main` と個別の作業ブランチで運用できます。複数の変更をまとめた状態で公開前に確認したい場合は、中間の `preview` ブランチを設けます。どちらも作業ブランチのPreview Deploymentを確認した後に本番へ反映できます。

| 運用 | 編集から本番反映まで | 選ぶ条件 |
| --- | --- | --- |
| 作業ブランチとmain | 作業ブランチ → main | 変更を個別に確認して本番へ反映する |
| 作業ブランチ・preview・main | 作業ブランチ → preview → main | 複数の変更を統合した状態を確認してから本番へ反映する |

例えばプロフィールの更新とブログの追加を別々に行う場合、前者では個々のPull Requestをmainへ取り込むたびに本番が更新されます。後者では両方の変更をpreviewへ取り込んで確認し、mainへの取り込み時にまとめて公開できます。`preview` はGitのブランチ名の例であり、VercelのPreview環境を使うために必須の名前ではありません。

以下では、公開前の統合確認を行う構成を例にします。本番ブランチは `main`、各ブランチは自動デプロイ対象とします。

### 1. 作業用のブランチを作成する

GitHubの `Code` タブでブランチ選択欄を開き、`View all branches` → `New branch` を選択します。

- `New branch name` に `preview`、`Source` に `main` を指定して `Create new branch` をクリックします。既にpreviewが存在する場合はこの作成を省略します。
- 同じ画面で `New branch name` に `blog/example`、`Source` に `preview` を指定し、`Create new branch` をクリックします。

`Code` タブで `blog/example` を選択できることを確認します。previewを設けない運用では、`blog/example` のSourceをmainにし、取り込み先もmainにします。[GitHubのブランチ作成手順](https://docs.github.com/en/pull-requests/how-tos/commit-changes/managing-branches-within-your-repository#creating-a-branch)に操作が掲載されています。

### 2. プロフィールや記事を編集する

al-folioの標準機能では、掲載内容ごとに編集する場所が異なります。

| 掲載内容 | 編集するファイル・ディレクトリ |
| --- | --- |
| サイト名・説明 | `_config.yml` |
| プロフィール | `_pages/about.md` |
| 開発実績 | `_projects/` 内のMarkdown |
| ブログ | `_posts/` 内のMarkdown |
| 画像 | `assets/img/` |
| SNS・外部リンク | `_data/` 内の対応する設定 |

具体的な項目は取得したal-folioの版のファイル構成に従います。[al-folioのカスタマイズガイド](https://github.com/alshedivat/al-folio/blob/v1.2/docs/CUSTOMIZE.md)に掲載内容別の編集方法があります。

既存のプロフィールや開発実績を変更するときは、[既存ファイルの編集方法](#edit-file)と同じ操作を `blog/example` などの作業ブランチで行います。ここでは新しいブログ記事を作成する場合を例にします。

1. `Code` タブで `blog/example` を選び、`_posts/` を開きます。
2. `Add file` → `Create new file` を選択します。
3. ファイル名に `2026-12-21-example.md` と入力します。Jekyllのブログ記事は `YYYY-MM-DD-title.md` 形式で作成します。日付とタイトル部分は実際の記事に合わせて変更します。
4. 編集欄に次の例のように、ファイル先頭のFront Matterと本文を入力します。Front Matterは `---` で囲むYAML形式のメタデータで、タイトルや使用するレイアウトを指定します。

```markdown
---
layout: post
title: "開発したアプリケーションの紹介"
date: 2026-12-21 00:00:00 +0900
---

アプリケーションの概要を記載します。
```

`layout: post` はブログ記事のレイアウトを選択する値です。日付は説明用の値なので、公開する記事の日付に合わせます。Jekyllは通常、未来の日付の記事を公開対象に含めません。[Jekyllのブログ記事の仕様](https://jekyllrb.com/docs/posts/)にファイル名とFront Matterの扱いが記載されています。

編集が終わったら `Commit changes...` をクリックします。`Commit message` に `docs: アプリケーション紹介記事を追加` と入力し、作業ブランチへのコミットを選んで `Commit changes` を確定します。

### 3. Previewで確認し、本番へ取り込む {#merge-changes}

GitHubの変更がどのVercel環境に反映されるかは本番ブランチの設定で決まります。初回デプロイ後、通常の自動デプロイでは次のようになります。

| GitHubで更新されたブランチ | Vercelで作成されるデプロイメント |
| --- | --- |
| `blog/example` | Preview |
| `preview` | Preview |
| `main` | Production |

[Git連携の仕様](https://vercel.com/docs/git)に従い、本番以外のブランチも個別の確認用URLで確認できます。GitHub Appのアクセス権やコミット作成者の条件を満たさない場合、あるいはビルドを省略する設定がある場合は、デプロイが作成されないことがあります。

1. Vercelの `Deployments` で `blog/example` の該当コミットのPreview Deploymentを選択します。Readyになったら、そのデプロイメントのURLを開いて変更した記事とブログ一覧を確認します。アクセス制限がある場合は許可されたアカウントで認証します。
2. GitHubで対象リポジトリの `Pull requests` → `New pull request` を選択します。`base` を `preview`、`compare` を `blog/example` にします。差分を確認して `Create pull request` をクリックします。
3. `Title` に `docs: アプリケーション紹介記事を追加` と入力します。説明欄には、例えば次の内容を記載します。確認結果は実際に確認した内容に置き換えます。

   ```markdown
   ## 変更内容

   - アプリケーション紹介記事を追加

   ## 確認内容

   - Previewでブログ一覧と記事の表示を確認
   ```

4. `Create pull request` をクリックして作成を確定します。差分と必要な検査を確認した後、許可されているマージ方式でpreviewに取り込みます。通常のマージが許可されている場合は `Merge pull request` → `Confirm merge` を選択します。
5. Vercelで更新されたpreviewのコミットに対応するPreview Deploymentを確認します。ここまでの操作ではmainの本番公開内容は変わりません。
6. 本番に反映するときは新しいPull Requestで `base: main`、`compare: preview` を指定し、差分を確認して取り込みます。previewを設けない運用では、手順2〜4でbaseをmainに指定するため、この追加の取り込みは不要です。
7. [公開確認](#verify-deployment)と同じ方法でmainの新しいコミットに対応するProduction DeploymentがReadyになり、本番URLに新しい記事が表示されることを確認します。

Pull Requestの取り込みが成功した時点ではGitHub側の変更が成立しただけです。Vercel側のビルドと配信の成功を確認して、更新作業が完了します。[Pull Requestの作成](https://docs.github.com/en/pull-requests/how-tos/create-pull-requests/creating-a-pull-request)と[マージ](https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/merging-a-pull-request)にGitHub側の操作が記載されています。

### ローカルPCで編集する場合

ブラウザだけで記事の公開・更新は成立します。エディターなどを利用してローカルPCで編集する場合も、最終的には同じGitHubの作業ブランチにコミットを送ります。GitとGitHubへの認証は用意済みとします。

例えば、リモートのpreviewは作成済みで、`blog/example` はまだ作成していない状態から作業を開始する場合です。保存先のディレクトリを開き、次のコマンドを実行します。

```bash
git clone https://github.com/YOUR-USERNAME/my-portfolio.git
cd my-portfolio
```

`git clone` はGitHubからローカルにリポジトリをコピーします。`YOUR-USERNAME` は自分のGitHubアカウント名に置き換えます。実際のURLは対象リポジトリの `Code` メニューのHTTPS欄で取得します。`cd` は作成されたリポジトリのディレクトリへ移動する操作です。

続いて、リポジトリのルートで以下を実行します。

```bash
git switch preview
git pull --ff-only
```

`git switch` は編集するブランチを切り替えます。`git pull --ff-only` はリモートの更新を取得し、分岐を伴うマージなしで取り込める場合だけローカルのpreviewを進めます。成功したら、previewから新しい作業ブランチを作成します。

```bash
git switch -c blog/example
```

`-c`（`--create`）は新しいブランチを作成して切り替える指定です。既にリモートに作業ブランチが存在する場合は、この作成コマンドを使用せず、そのブランチに切り替えます。

エディターで `_posts/2026-12-21-example.md` を作成したら、変更内容を確認します。

```bash
git status
```

`git status` は現在のブランチと変更されたファイルを表示します。`On branch blog/example` であることと、追加する記事が `Untracked files` に表示されていることを確認します。確認だけの操作で、ファイルは変更されません。

```bash
git add _posts/2026-12-21-example.md
git commit -m "docs: アプリケーション紹介記事を追加"
```

`git add` は指定したファイルを次のコミットに含めるための登録です。`git commit` は登録済みの内容をローカルのコミットとして確定します。`-m`（`--message`）はコミットメッセージの指定です。成功するとコミット識別子が表示されます。この時点ではGitHub上に変更は届いていません。

```bash
git push -u origin blog/example
```

`git push` はローカルのコミットをリモートへ送信します。`origin` はclone時に設定されるリモート名、`blog/example` は送信対象のブランチ名です。`-u`（`--set-upstream`）は以後のpush・pullの追跡先を設定します。GitHubのCodeタブで作業ブランチと記事が表示されたら、[Previewでの確認と取り込み](#merge-changes)の手順に従います。

コマンドの仕様は[git clone](https://git-scm.com/docs/git-clone)、[git switch](https://git-scm.com/docs/git-switch)、[git pull](https://git-scm.com/docs/git-pull)、[git status](https://git-scm.com/docs/git-status)、[git add](https://git-scm.com/docs/git-add)、[git commit](https://git-scm.com/docs/git-commit)、[git push](https://git-scm.com/docs/git-push)に掲載されています。

## 公開方法を選ぶ基準

### GitHub Pages・VercelのGit連携・Drop・CLIの違い

GitHub PagesとVercelはどちらも生成済みの静的サイトを公開できます。Vercel内ではGit連携、Drop、CLIのいずれもデプロイを作成する手段ですが、ソースの更新を起点に自動で処理するか、利用者がデプロイを実行するかが異なります。

| 公開方法 | 初回公開 | ソース変更後 |
| --- | --- | --- |
| GitHub Pages | Pagesの公開元・Actionsを設定 | 公開元やActionsに従って更新 |
| Vercel Git連携 | GitHubリポジトリをImport | GitHubへのコミットを起点に自動生成・配信 |
| Vercel Drop | ファイルやフォルダーをアップロード | アップロードによる更新、またはGit連携 |
| Vercel CLI | ターミナルからデプロイ | CLIの実行、または自動化した処理から実行 |

例えば、同じポートフォリオに新しいブログ記事を追加する場合、Git連携ではGitHubへ変更を送ればVercelが生成を開始します。Dropだけを使用している場合は、GitHubを更新してもアップロードした内容は変わりません。CLIを手動で実行する場合も、実行しなければ公開先は更新されません。

[Drop](https://vercel.com/docs/drop)はGitを使わずに静的ファイルなどを配信したいときに適しています。[Vercel CLI](https://vercel.com/docs/cli/deploy)はローカルや独自の自動化処理からデプロイを制御したいときに使用します。今回はGitHubを更新元として自動公開するため、Git連携だけを使用します。GitHub Pagesも同時に稼働させると公開先が二つになりますが、Vercelの自動公開に必要な機能が増えるわけではありません。

[AcademicPages](https://github.com/academicpages/academicpages.github.io)もJekyllを使用するため、生成した静的ファイルをVercelで公開する構成を選べます。ただし、テーマによってプラグインや依存関係が異なるため、al-folio向けの設定値をそのまま採用できるとは限りません。プロフィール・開発実績・ブログを既存の構成に沿って掲載する本記事ではal-folioを使用します。

## 追加のビルド設定 {#build-environment}

以下は、初期設定だけでは必要なビルド条件を満たせない場合に選択する設定です。基本手順で公開できているなら、すべて追加する必要はありません。

### Pythonの仮想環境を手動で用意する場合

Vercelの標準処理と手動のPython仮想環境は、どちらも必要なPythonパッケージを導入する方法です。標準処理ではVercelが導入先と後続の参照先を構成します。手動の仮想環境では利用者がその両方を管理します。特定の仮想環境を使う要件がないなら、[標準Install処理](#install-command)を使用します。

| 比較項目 | Vercel標準処理 | 手動のvenv |
| --- | --- | --- |
| 依存関係の入力 | `requirements.txt` | 同じファイルを指定可能 |
| 導入先 | Vercelの処理が決定 | 利用者が指定した仮想環境 |
| ビルド時の参照 | VercelがPATHとPYTHONPATHを構成 | 利用者が参照先を指定 |

Notebookはコード・実行結果・説明などを含む `.ipynb` ファイルです。al-folioのNotebook掲載機能はJekyllのプラグインを通じてPython側の変換ツールを使用します。例えば `analysis.ipynb` をHTMLに変換する操作は次のとおりです。

```bash
jupyter nbconvert --to html analysis.ipynb
```

`nbconvert` はNotebookの変換を行うサブコマンドで、`--to html` は出力形式、`analysis.ipynb` は入力ファイルです。通常は同名のHTMLファイルを生成します。Notebook内のコードの再実行は別の指定です。このコマンドは変換の仕組みを示す例であり、本記事の公開手順で手動実行するものではありません。[nbconvertの公式使用方法](https://nbconvert.readthedocs.io/en/latest/usage.html)に詳細があります。

同じrequirements.txtを自分で用意した仮想環境へ導入する場合、例えばLinux系のビルド環境のリポジトリのルートで次の操作を行います。以下はPythonに関する処理部分の例で、カスタムInstall Command全体ではありません。

```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
```

`-m venv` はPythonのvenvモジュールを実行して `.venv` に仮想環境を作成します。2行目ではその環境のPythonを指定し、`-m pip install` でパッケージを導入します。`-r`（`--requirement`）はファイルから依存関係を読み取る指定です。成功すれば仮想環境内にパッケージが導入されます。

`pip3 install nbconvert` はPATHで見つかるpip3を実行するのに対し、`python3 -m pip install nbconvert` は指定したPythonのpipモジュールを実行します。仮想環境に導入したい場合は `.venv/bin/python -m pip` のようにその環境を直接指定すれば、導入先が明確になります。

仮想環境を作成しただけでは、別のシェルから実行されるBuild Commandが自動的にその環境を参照するわけではありません。仮想環境内の実行ファイルを使用する方法には、activateとPATHの指定があります。

| 方法 | 変化する実行環境 |
| --- | --- |
| activateを実行する | 現在のシェルのPATHを変更し、VIRTUAL_ENVなどを設定 |
| Jekyll起動時のPATHだけを指定する | Jekyllとその子プロセスの実行ファイル探索先を変更 |

activateを使用する場合のBuild Commandの例は次のとおりです。

```bash
. .venv/bin/activate && bundle exec ruby -E UTF-8 -S jekyll build
```

`.` は指定したファイルを現在のシェルで実行するコマンドです。仮想環境を有効にしてからJekyllを起動します。

実行ファイルの探索先だけを指定する場合は、代わりに次のコマンドを使用します。

```bash
PATH="$PWD/.venv/bin:$PATH" bundle exec ruby -E UTF-8 -S jekyll build
```

`$PWD` は現在の作業ディレクトリ、`$PATH` は元の探索先です。仮想環境のbinを先頭に追加したPATHをJekyllの起動時に渡します。仮想環境のPythonコマンドを探索する目的ではどちらも成立しますが、VIRTUAL_ENVを参照する処理がある場合はactivateの方が設定範囲に合います。[Pythonのvenv公式資料](https://docs.python.org/3/library/venv.html#how-venvs-work)では有効化と実行ファイルの直接指定の関係が説明されています。

Install Commandをカスタム設定に変更すると、PythonだけでなくRuby・Node.jsの標準導入処理も置き換えます。仮想環境を使用する場合は、必要な依存関係全体の導入と参照先の設定を一体として設計し、生成したページでNotebookの出力を確認する必要があります。初期設定ではこの管理をVercelに任せます。

### Bundlerの設定を明示する場合 {#bundler-settings}

標準Install処理が適用する導入先を使用するだけなら、追加のBundler設定は不要です。ロックファイルを変更させないことや独自の導入先を管理することが要件となる場合は、その目的に対応する設定を選びます。

| 環境変数 | 値の例 | 変更されること |
| --- | --- | --- |
| BUNDLE_PATH | `vendor/bundle` | Gemの導入・参照先を指定 |
| BUNDLE_FROZEN | `true` | Gemfile.lockの更新を禁止 |
| BUNDLE_DEPLOYMENT | `true` | frozenとvendor/bundleへのpath設定を組み合わせる |
| BUNDLE_DISABLE_SHARED_GEMS | `true` | 通常の共有Gemからの参照を制限 |

例えばGemfileに新しい依存関係を追加し、Gemfile.lockを更新しない状態では、frozenを有効にすると不整合を解消するためのロックファイルの書き換えを行わず失敗します。BUNDLE_PATHだけを指定しても、この制約は追加されません。BUNDLE_DEPLOYMENTを選ぶ場合は、整合するGemfile.lockを用意したうえで使用します。同じ目的でpathとfrozenを重ねて指定する必要はありません。

Vercelの標準処理は既に `vendor/bundle` を使用します。独自Install処理で導入先を明示する場合は、導入時とJekyllを起動するときに同じ値を参照する必要があります。環境変数で管理する場合は、[既存プロジェクトの設定変更](#edit-build-settings)で対象環境に登録します。

Bundlerの設定はプロジェクトローカルの設定、環境変数、ユーザーのグローバル設定、既定値の順に参照されます。ローカル設定は通常 `.bundle/config` に保存されます。環境変数を指定しても、それより優先されるローカル設定に別の値があればそちらが使用されます。[Bundlerのbundle config](https://guides.rubygems.org/command-reference/bundle-config/)に保存場所、優先順位、各設定の仕様が記載されています。

### 文字コードの指定を環境変数で管理する場合

Rubyの外部エンコーディングだけをUTF-8にする目的なら、基本手順のBuild Commandで指定する方法と、`RUBYOPT=-EUTF-8` を設定して `bundle exec jekyll build` を実行する方法を選べます。両方を重ねる必要はありません。Ruby以外のコマンドにも言語・地域設定を適用したい場合はロケールを指定します。

| 環境変数 | 値の例 | 適用範囲 |
| --- | --- | --- |
| RUBYOPT | `-EUTF-8` | Rubyの起動時オプション |
| LANG | `C.UTF-8` | 個別指定がない場合のロケール |
| LC_ALL | `C.UTF-8` | ロケールの全カテゴリを上書き |

例えば `LANG=C.UTF-8` でも `LC_ALL=C` が設定されていれば、ロケールの選択ではLC_ALLが優先されます。両方に同じ値を入れても効果が二重になるわけではありません。ロケールの値は利用可能なものを使用します。

RUBYOPTはRubyの動作を変更するためのものであり、Ruby以外の実行ファイルのロケールを変更しません。初期設定では[Build Command](#build-command)でRubyの文字コードを指定しているため、この3つの環境変数を追加しません。環境変数で指定する場合は、[Vercelの環境変数の設定方法](#edit-build-settings)で登録します。

### ImageMagickとPurgeCSSを追加する条件 {#additional-tools}

ImageMagickは画像変換、PurgeCSSは使用されていないCSSの削減を行います。いずれもJekyllそのものを実行するための必須コマンドではなく、使用する機能によって必要性が決まります。

[al-folioの公開ワークフロー](https://github.com/alshedivat/al-folio/blob/v1.2/.github/workflows/deploy.yml#L90-L103)では、ImageMagickを用意してからJekyllを実行し、その後にPurgeCSSを実行しています。これはGitHub Actionsでの公開処理です。Vercelの標準Install処理が依存関係ファイルを処理することから、OS側の実行ファイルまで必ず利用できるとは判断できません。

派生画像を生成する場合は `imagemagick.enabled` をtrueにして、その機能に必要な実行ファイルを使用できることが条件です。派生画像を生成しない場合は[初回ビルド前の設定](#initial-build)でfalseにします。PurgeCSSによる追加の最適化を行わない場合は、そのコマンドをBuild Commandに追加しません。

## 公開後にビルド設定を変更する方法 {#edit-build-settings}

既存プロジェクトの設定だけを変更したい場合、新しいVercelプロジェクトを作成する必要はありません。

1. Vercel Dashboardで対象プロジェクトを開き、`Settings` → `Build and Deployment` のFramework Settingsを開きます。
2. Framework Preset、Install Command、Build Command、Output Directoryを確認します。基本手順の設定にする場合は、Jekyllを選び、InstallとOutputのOverrideをOFF、BuildのOverrideをONにして `bundle exec ruby -E UTF-8 -S jekyll build` を入力します。変更箇所の `Save` をクリックします。
3. `Settings` → `Environment Variables` を開きます。`Add New`（新規変数の追加）で変数名と値を入力します。例えばNameに `JEKYLL_ENV`、Valueに `production` を入力します。既に存在する場合は該当する変数の編集操作を使用します。
4. 適用するProduction・Previewを選択して `Save` をクリックし、一覧に設定した変数と対象環境が表示されることを確認します。条件付きの追加設定についても、必要な環境のみ指定します。

Vercelの[環境変数の管理](https://vercel.com/docs/environment-variables/managing-environment-variables)にあるように、設定はプロジェクト単位・環境単位で保存され、新しいデプロイメントに適用されます。設定を保存しただけでは既に生成されたページは変わりません。

### 設定変更後の再デプロイ {#redeploy-and-verify}

ソースコードを変更しない場合は、`Deployments` で対象コミットと環境を確認し、そのデプロイメントの三点メニューから `Redeploy` を選びます。確認画面で対象を確認して `Redeploy` を確定します。新しいビルドが完了したら、[公開したサイトを確認する方法](#verify-deployment)と同様に、該当する環境のURLで結果を確認します。ソースを変更した場合は古いコミットを再デプロイするのではなく、新しいコミットに対応するデプロイメントを確認します。

## まとめ

al-folioのプロフィール・開発実績・ブログ機能をGitHub上で管理し、VercelのJekyll Presetと標準の依存関係導入処理を使ってサイトを生成します。公開先のルートに合わせて `baseurl` を空にし、実際に割り当てられた無料サブドメインを `url` に設定すれば、GitHub Pagesや独自ドメインを使わない構成になります。

通常のページ生成に必要なパッケージは依存関係ファイルで管理し、独自の導入先や変換機能が必要な場合だけ追加のビルド設定を選びます。公開後は作業ブランチのPreviewで変更を確認し、必要に応じてpreviewブランチで複数の変更をまとめ、mainに取り込んでから本番URLで公開結果を確認します。
