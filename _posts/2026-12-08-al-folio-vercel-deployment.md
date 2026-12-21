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

al-folioを使った個人用ポートフォリオは、GitHubにソースファイルを置き、VercelのHobbyプランで公開します。VercelにGitHubリポジトリを接続すると、Jekyllによるページ生成とWebサイトの公開をVercelに任せられます。独自ドメインを購入する必要はなく、Vercelから割り当てられる `.vercel.app` のURLで公開できます。

この記事では、個人の非商用ポートフォリオを新規作成し、公開後もGitHubから更新する構成を扱います。[VercelのHobbyプラン](https://vercel.com/docs/plans/hobby)は無料で、利用できるリソースには上限があります。商用サイトはHobbyプランの対象に含まれません。

初回公開に使用する構成と設定は次のとおりです。リポジトリ名、プロジェクト名、URLは説明用の例です。実際の公開URLはVercelの割り当て結果に合わせます。

| 対象 | 設定・選択 |
| --- | --- |
| GitHubリポジトリ | 自分の個人アカウントに `portfolio-example` を作成 |
| Vercelプラン | Hobby |
| Framework Preset | Jekyll |
| Root Directory | リポジトリのルート |
| Install Command | プリセットの標準設定 |
| Build Command | プリセットの標準設定 |
| Output Directory | プリセットの標準設定（`_site`） |
| Production Branch | `main` |
| `_config.yml` の `url` | `https://portfolio-example.vercel.app` |
| `_config.yml` の `baseurl` | 空文字列 |

新規作成する場合は[無料公開の手順](#publish)で、既に公開済みのポートフォリオを更新する場合は[公開後の更新と確認](#updates)で操作の流れを説明しています。

## 無料公開の手順 {#publish}

GitHubとVercelのアカウントを用意し、自分のGitHubリポジトリをVercelに接続できる状態から始めます。ここでの操作はブラウザで行います。

### 1. al-folioからリポジトリを作成する

[al-folioの公式リポジトリ](https://github.com/alshedivat/al-folio)を開き、ファイル一覧上部の `Use this template` から `Create a new repository` を選択します。

テンプレートからの作成画面で次の項目を指定します。

| 項目 | 入力・選択例 |
| --- | --- |
| Owner | 自分の個人アカウント |
| Repository name | `portfolio-example` |
| Visibility | Public |
| Include all branches | 選択しない |

`Create repository from template` を押します。自分のアカウントにリポジトリが作成され、`main` ブランチに `_config.yml` や `Gemfile` などのファイルが存在することを確認します。

新規サイトを独立して管理する場合はテンプレートから作成し、al-folio本体への変更を提案する場合はForkを使用する方法があります。テンプレートもForkも元のファイルを基に作業を始められますが、Forkは元のリポジトリとの関係とコミット履歴を引き継ぎます。テンプレートから作成したリポジトリは独立したプロジェクトとして始まるため、個人サイトの変更を元のal-folioに提出することを前提としません。al-folioの[インストールガイド](https://github.com/alshedivat/al-folio/blob/main/docs/INSTALL.md#template-vs-fork-which-should-i-use)でも、個人サイトの作成にはテンプレートの利用が推奨されています。

Publicを選ぶと、生成されたWebサイトだけでなく、GitHub上のソースファイルも公開されます。公開したくないソースファイルがある場合はPrivateを選びます。個人アカウント所有のリポジトリを使用する理由は、Hobbyプランでは組織所有の非公開リポジトリからのデプロイに対応していないためです。[VercelのGit連携の契約条件](https://vercel.com/docs/git#deploying-private-git-repositories)では、非公開リポジトリのデプロイに関する所有者・コミット作成者の条件も確認できます。

### 2. 公開URLに合わせて設定する

作成したリポジトリの `main` ブランチで `_config.yml` を開き、鉛筆アイコンの編集ボタンから次の2項目を変更します。既に存在する項目を書き換えるため、同じキーを追加する必要はありません。

```yaml
url: https://portfolio-example.vercel.app
baseurl: ''
```

`url` はサイトの公開先を表します。ここではVercelで指定する予定のプロジェクト名に基づくURLを入力します。実際に異なるドメインが割り当てられた場合は、[公開結果の確認](#verify)で修正します。

`baseurl` はドメインに続くサイト共通のパスです。Vercelでドメインの直下にサイトを公開するため、空文字列にします。例えば画像のパスが `/assets/img/profile.jpg` の場合、空文字列なら `https://portfolio-example.vercel.app/assets/img/profile.jpg` が参照先になります。`baseurl` に `/al-folio` を残すと、同じ画像の参照先に `/al-folio` が含まれ、ドメイン直下に生成したファイルとURLが一致しなくなります。[al-folioの外部サーバー向け公開手順](https://github.com/alshedivat/al-folio/blob/main/docs/INSTALL.md#deployment-to-another-hosting-server-non-github-pages)でも、ドメイン直下への公開では `baseurl` を空にするよう指定されています。

編集画面の `Commit changes...` を押し、Commit messageに `Configure portfolio URL` と入力します。新規リポジトリで直接コミットが許可されている場合は `main` にコミットし、ファイルを開き直して保存した2項目を確認します。

テンプレートの公開内容を自分のプロフィールに変更する場合は、公開したい内容をリポジトリに反映してからVercelに接続します。氏名、自己紹介、プロジェクトなどの編集箇所は[al-folioのカスタマイズガイド](https://github.com/alshedivat/al-folio/blob/main/docs/CUSTOMIZE.md)に掲載されています。

### 3. VercelにGitHubリポジトリを接続する

[Vercelの新規プロジェクト画面](https://vercel.com/new)を開き、Hobbyプランのチームを選択します。GitHubアカウントを接続し、作成した `portfolio-example` の `Import` を押します。

リポジトリが一覧に表示されない場合は、GitHubアカウントの選択を確認します。Vercel GitHub Appに対象リポジトリへのアクセスを許可していない場合は、インポート画面の `Adjust GitHub App Permissions` または `Configure GitHub App` からGitHubの設定を開き、Repository accessで `portfolio-example` を許可して `Save` を押します。インポート画面に戻り、対象リポジトリが表示されたらインポートします。この操作経路とアクセス条件は[VercelのGitHub連携ガイド](https://vercel.com/docs/git/vercel-for-github#missing-git-repository)に記載されています。

インポート後の設定画面では次のように指定します。

| 設定欄 | 入力・確認内容 |
| --- | --- |
| Project Name | `portfolio-example` |
| Framework Preset | Jekyll。自動選択されていれば変更不要 |
| Root Directory | リポジトリのルート（`./`） |
| Install Command | Overrideを無効にして標準設定を使用 |
| Build Command | Overrideを無効にして標準設定を使用 |
| Output Directory | Overrideを無効にして標準設定を使用 |

Jekyllのプリセットを使用すると、Vercelがサイト生成に必要な処理と生成ファイルの取得先を設定します。[Vercelのプリセット定義](https://github.com/vercel/vercel/blob/main/packages/frameworks/src/frameworks.ts#L1722-L1760)では、Jekyllの検出対象が `_config.yml`、インストールコマンドが `bundle install`、ビルドコマンドが `jekyll build` と定義されています。出力先は `_config.yml` の `destination` から取得し、指定がなければ `_site` になります。この定義は開発ブランチの公開コードであり、実際の設定画面では選択したプリセットの標準設定を確認します。

`bundle install` は `Gemfile` と `Gemfile.lock` に基づいて必要なRubyライブラリを用意するコマンドです。al-folioのページ生成に必要なJekyllや各種機能を利用するための処理です。`jekyll build` はMarkdown、設定、レイアウトなどから公開用のHTMLや関連ファイルを生成します。どちらもVercelがビルド環境で実行するため、読者がローカルPCで実行する手順ではありません。

`_site` は生成されたWebサイトの出力先です。例えば `_site/index.html` が公開サイトのトップページになります。GitHubのリポジトリのルートにあるMarkdownや設定ファイルをそのまま配信するわけではありません。[Vercelのビルド設定](https://vercel.com/docs/builds/configure-a-build#output-directory)では、指定されたOutput Directoryの内容が静的ファイルとして配信されることが説明されています。

Jekyllではなく `Other` を選んで手動設定する方法もあります。Jekyllプリセットでは既定の処理をVercelが用意しますが、Otherではビルドコマンドと出力先を自分で指定する必要があります。例えば `bundle exec jekyll build` と `_site` を指定すれば、依存ライブラリのインストールが済んでいる環境で、同じ生成ファイルを公開対象にできます。 `bundle exec` は `Gemfile` に対応するライブラリの組み合わせで後続のコマンドを実行する指定です。al-folioにはJekyllの設定が含まれるため、ここでは専用のプリセットを使用し、手動設定は行いません。

設定を確認したら `Deploy` を押します。Vercelのプロジェクトが作成され、GitHubから取得したソースを使って初回デプロイが実行されます。

### 4. 公開結果を確認する {#verify}

デプロイが完了したら、Vercelのダッシュボードで作成したプロジェクトを開きます。

1. `Deployments` で初回デプロイメントの状態が `Ready` であることと、ソースが `main` のコミットであることを確認します。
2. プロジェクトの `Settings` から `Domains` を開き、本番環境に割り当てられた `.vercel.app` のドメインを確認します。
3. 手順2で設定した `url` と実際のドメインが異なる場合は、GitHubの `main` にある `_config.yml` の `url` を実際のHTTPS URLに変更してコミットします。Vercelの新しいデプロイメントが `Ready` になったことを確認します。
4. 本番ドメインをブラウザで開き、トップページ、画像、ナビゲーション、公開したいページが表示されることを確認します。

`Ready` はデプロイメントが完了したことを示す状態です。画像やリンクを含むページの表示まで確認して初めて、サイトが意図した内容で公開されているか判断できます。Vercelから割り当てられるURLはプロジェクト名に基づきますが、既に使用されているドメインを予約することはできません。[Vercelのドメイン管理](https://vercel.com/docs/domains/working-with-domains#domain-ownership-and-project-assignment)で確認した本番ドメインを、他の人に共有するURLとして使用します。

本番ドメインでサイトを閲覧でき、必要なページと画像が表示されれば、初回公開は完了です。

---

## 公開後の更新と確認 {#updates}

GitHubで `main` を更新すると、Vercelが新しいコミットから本番デプロイメントを作成します。公開済みサイトを更新するために、毎回Vercelへファイルをアップロードする必要はありません。

VercelはGitHubとの接続設定を保持し、ブランチへの変更を検知します。変更されたソースを取得してJekyllでページを再生成し、生成されたファイルを新しいデプロイメントとして配信します。GitHubにコミットが保存された時点と、Vercelの本番ドメインが更新された時点は別です。

公開後の更新を行う場合は次の順序で確認します。

1. GitHubで変更したファイルをコミットします。
2. Vercelの対象プロジェクトの `Deployments` を開き、対象コミットに対応するデプロイメントを確認します。
3. 本番用デプロイメントが `Ready` になった後、本番ドメインを開き、変更内容が表示されることを確認します。

## 公開前に確認できるブランチ構成

公開と確認を分ける場合は、VercelのProduction Branchを `main` に設定し、`preview` を公開前の確認に使用します。直接 `main` を更新する運用では変更後のページが本番ドメインに反映されるため、本番公開の前にVercel上で表示を確認したい場合は別ブランチを使用します。

Vercelのプロジェクトで `Settings` → `Environments` → `Production` → `Branch Tracking` を開き、Production Branchが `main` であることを確認します。異なる場合は `main` を指定して `Save` を押します。新規プロジェクトでは `main` が存在すると既定の本番ブランチとして選択されます。設定経路と既定値は[VercelのProduction branchの説明](https://vercel.com/docs/git#production-branch)に記載されています。

例えば、GitHubで `main` の内容から `preview` ブランチを作成し、プロフィールを更新する場合、次のように運用します。

| 操作 | Vercelのデプロイメント | 本番ドメイン |
| --- | --- | --- |
| `preview` へ変更をコミット | Preview | 更新前の内容を維持 |
| PreviewのURLで変更内容を確認 | 新規デプロイなし | 更新前の内容を維持 |
| Pull Requestで `preview` を `main` へ統合 | Production | 本番デプロイメント成功後に更新 |

Previewとは、本番ブランチ以外の変更から作成される確認用デプロイメントです。Vercelの `Deployments` でブランチ名とコミットを確認し、そのデプロイメント固有のURLを開きます。プレビューの閲覧に認証が必要なプロジェクトでは、許可されたアカウントで閲覧します。

確認した変更を `main` に統合すると、Vercelは本番ブランチから改めてデプロイメントを作成します。GitHubでの統合が成功しても、Vercelの本番ビルドが失敗した場合は目的の変更が本番ドメインに反映されません。本番デプロイメントの `Ready` と本番URLの表示内容を確認して更新を終えます。

## GitHub PagesではなくVercelを使う場合の違い

GitHub PagesとVercelのどちらでも、Jekyllで生成したal-folioの静的サイトを公開できます。GitHub Pagesの標準的なal-folio構成では、GitHub Actionsがサイトを生成し、生成されたファイルをPagesへ公開します。VercelのJekyllプリセットを使用する構成では、VercelがGitHubからソースを取得し、ビルドと配信を行います。

| 比較項目 | GitHub Pages（al-folioの標準構成） | Vercel（この記事の構成） |
| --- | --- | --- |
| ソース管理 | GitHub | GitHub |
| ビルドの実行主体 | GitHub Actions | Vercel |
| 生成ファイルの公開先 | GitHub Pages | Vercel |
| 既定の公開URLの例 | `https://username.github.io/portfolio-example/` | `https://portfolio-example.vercel.app` |
| 変更確認 | 別の公開先や確認用ビルドを用意 | 本番以外のブランチからPreviewを作成 |

例えば同じ `_posts` の記事を更新すると、どちらの方式でもJekyllがHTMLを生成します。異なるのは、その処理を実行するサービスと、生成されたファイルを配信する場所です。GitHub Pagesに公開する手順は[al-folioのデプロイガイド](https://github.com/alshedivat/al-folio/blob/main/docs/INSTALL.md#deployment)に掲載されています。

Vercelのみで公開する場合、GitHub Pagesを有効化したり、Pages向けのデプロイ用ワークフローを実行したりする必要はありません。両方を有効にすると、それぞれが独立してビルド・公開する構成になります。公開先をVercelに統一したい場合は、VercelのGit連携を使用します。

## まとめ

al-folioのリポジトリをGitHubに作成し、公開ドメインに合わせて `url` と `baseurl` を設定したうえで、VercelのJekyllプリセットでデプロイすると、Hobbyプランの利用条件内でポートフォリオを公開できます。

公開後はGitHubのソースを更新するだけでVercelが新しいサイトを生成します。 `main` を本番公開用、`preview` を確認用に分ければ、変更を本番公開する前に実際のWebページとして確認できます。
