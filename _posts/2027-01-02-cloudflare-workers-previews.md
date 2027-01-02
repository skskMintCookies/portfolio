---
title: "Cloudflare Workers PreviewsでGitHubのブランチを本番とは別のURLに公開する方法"
date: 2027-01-02 00:00:00 +0900
description: "PartyQuizを例に、GitHubのdevelopブランチや作業ブランチのゲーム画面・通信・ゲーム状態を本番から分離し、Pull Requestの変更をブラウザで確認する方法を解説します。"
categories:
  - 開発環境・開発ツール
tags:
  - Cloudflare Workers
  - Cloudflare Durable Objects
  - GitHub
  - Pull Request
---

Cloudflare WorkersのWorker Previewsを使うと、GitHubの`develop`や作業ブランチを、本番とは別のURLで確認できます。複数人で遊ぶブラウザゲーム[PartyQuiz](https://github.com/skskMintCookies/party-quiz/tree/develop)では、ゲーム画面と通信先を同じPreviewにまとめ、ゲーム状態を本番から分離します。

本番のGitHub PagesとWorkerはそのまま維持し、検証用の設定ファイルとWorkerの入口を追加します。設定後は、検証対象のブランチで次のコマンドを実行するか、Workers Buildsに同じコマンドを登録して自動実行します。

```sh
npx wrangler preview --config wrangler.preview.jsonc --ignore-base-config
```

このコマンドは指定した設定ファイルを使って現在のブランチのPreviewを公開します。本番のWorkerを更新するコマンドではありません。

| 項目 | 本番 | Preview |
| --- | --- | --- |
| GitHubブランチ | `main` | `develop`、各作業ブランチ |
| ゲーム画面 | GitHub Pages | Workers Static Assets |
| Workerの設定ファイル | `wrangler.jsonc` | `wrangler.preview.jsonc` |
| ゲーム状態 | 本番のDurable Object | PreviewごとのDurable Object |
| 公開URL | `https://skskmintcookies.github.io/party-quiz/` | `https://develop-partyquiz.skskmintcookies.workers.dev/`（URL形式の例） |

既に公開済みのWorker `partyquiz`を使用します。Cloudflareの対象アカウントでWorkerの設定・Previewの公開が可能であり、GitHubで対象ブランチを更新できることを前提とします。基本手順は手動でPreviewを公開する方法です。GitHubへのpushで自動公開し、Pull RequestにURLを表示したい場合は、基本手順で設定を用意した後、[Workers Buildsで自動公開する](#workers-buildsで自動公開する)の設定を行います。

## Previewを公開する手順

### 1. Preview URLを有効にする

[Cloudflareダッシュボード](https://dash.cloudflare.com/)で、PartyQuizを公開しているアカウントのWorkers & Pagesを開き、Worker `partyquiz`を選択します。

`Domains`タブの`Worker URL`にある`Preview`を有効にします。既に有効なら変更は不要です。本番の`Production`の状態と既存のドメイン設定は変更しません。

[workers.devのPreview URL設定](https://developers.cloudflare.com/workers/previews/custom-domains/#enable-workersdev-preview-urls)では、本番URLとPreview URLを別々に制御します。ダッシュボードでPreviewを有効にする方法を選ぶのは、設定の反映に本番への`wrangler deploy`を実行する必要がないためです。Preview URLは既定で公開されるため、公開可能な検証用のゲームを対象とします。

### 2. Preview用の設定ファイルを作成する

`develop`ブランチのリポジトリ直下に`wrangler.preview.jsonc`を作成し、次の内容を保存します。既存の`wrangler.jsonc`は変更しません。

```json
{
  "name": "partyquiz",
  "main": "worker/preview.js",
  "compatibility_date": "2026-12-29",
  "assets": {
    "directory": "./docs",
    "run_worker_first": ["/config.js", "/ws"]
  },
  "exports": {
    "QuizGame": {
      "type": "durable-object",
      "storage": "sqlite"
    }
  },
  "previews": {
    "durable_objects": {
      "bindings": [{ "name": "GAME", "class_name": "QuizGame" }]
    },
    "vars": {
      "QUESTION_SET": "pokemon_gen1"
    }
  }
}
```

`name`には既存Workerの名前を指定します。ブランチごとにWorker名を変更する必要はありません。`compatibility_date`と`exports`は[PartyQuizのwrangler.jsonc](https://github.com/skskMintCookies/party-quiz/blob/0ff26df60feba4c0c441a09c357cc40d287c0ca6/wrangler.jsonc)に対応する設定です。

| 設定 | 役割 |
| --- | --- |
| `main` | Preview専用の入口となるJavaScriptファイル |
| `assets.directory` | ゲーム画面、CSS、JavaScript、画像、音声を公開するディレクトリ |
| `assets.run_worker_first` | `/config.js`と`/ws`だけを静的ファイルより先にWorkerで処理する |
| `exports.QuizGame` | 既存のゲーム状態管理クラスとSQLiteストレージの宣言 |
| `previews.durable_objects.bindings` | Preview内から`env.GAME`でゲーム状態管理クラスに接続する設定 |
| `previews.vars.QUESTION_SET` | Previewで使用する問題集 |

[Previewの設定仕様](https://developers.cloudflare.com/workers/previews/configuration/#what-goes-in-the-previews-block)では、静的ファイルの設定はトップレベルに、実行時の変数と接続設定は`previews`内に置きます。本番の変数や接続設定は自動継承されません。`GAME`を宣言しないと、既存コードが`env.GAME`を利用できません。

Durable Objectsは参加者や得点などの共有状態を保存する機能です。`script_name`で別のWorkerを指定せず、同じWorker内の`QuizGame`に接続すると、CloudflareはPreviewごとに独立した名前空間とストレージを用意します。[Durable ObjectsのPreviewでの分離](https://developers.cloudflare.com/workers/previews/resources/#durable-objects)および[exportsによるクラス宣言](https://developers.cloudflare.com/durable-objects/reference/durable-objects-migrations/)が該当する仕様です。

### 3. ゲーム画面からPreview自身に接続する

`worker/preview.js`を作成し、次の内容を保存します。

```js
import worker from "./index.js";

export { QuizGame } from "./index.js";

export default {
  fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/config.js") {
      return new Response("export const WORKER_URL = location.origin;\n", {
        headers: { "Content-Type": "text/javascript; charset=utf-8" }
      });
    }

    return worker.fetch(request, {
      GAME: env.GAME,
      QUESTION_SET: env.QUESTION_SET,
      PAGES_ORIGIN: url.origin
    });
  }
};
```

このファイルはゲームの処理を作り直すものではありません。既存の`worker/index.js`を呼び出し、Previewで必要になる接続設定だけを変更します。`QuizGame`も既存ファイルから再公開するため、ゲームのルールと状態管理は各ブランチの実装がそのまま使用されます。

[元のdocs/config.js](https://github.com/skskMintCookies/party-quiz/blob/0ff26df60feba4c0c441a09c357cc40d287c0ca6/docs/config.js)では、本番WorkerのURLが固定されています。そのままPreviewの画面を配信すると、ブラウザは本番Workerへ接続しようとします。

Previewでは、`/config.js`への要求に対し、ブラウザが開いているURLのオリジン（通信方式、ホスト名、ポート番号の組み合わせ）を`WORKER_URL`とするJavaScriptを返します。例えば`develop-partyquiz.skskmintcookies.workers.dev`で画面を開くと、[既存のブラウザ側の処理](https://github.com/skskMintCookies/party-quiz/blob/0ff26df60feba4c0c441a09c357cc40d287c0ca6/docs/static/js/app.js#L108-L125)が次の接続先を組み立てます。

```text
wss://develop-partyquiz.skskmintcookies.workers.dev/ws
```

WebSocketはブラウザとサーバーの接続を維持し、回答や他の参加者の状態を双方に伝える通信方式です。[既存Workerの接続受付処理](https://github.com/skskMintCookies/party-quiz/blob/0ff26df60feba4c0c441a09c357cc40d287c0ca6/worker/index.js#L17-L25)は、ブラウザが送信する`Origin`と`PAGES_ORIGIN`の一致を要求します。Previewでは要求先のオリジンを`PAGES_ORIGIN`として渡すため、自分自身のURLからの接続が許可されます。異なるオリジンからの接続は従来どおりHTTP 403になります。

`run_worker_first`に`/config.js`を指定することで、`docs/config.js`が存在していてもPreview専用の応答が優先されます。指定しなければ、元の静的ファイルが配信されます。`/ws`はゲーム通信としてWorkerが処理し、その他のHTML・CSS・画像などは通常どおり静的ファイルとして配信されます。[Static Assetsのルーティング仕様](https://developers.cloudflare.com/workers/static-assets/binding/#run_worker_first)に基づく設定です。

この2ファイルを`develop`にコミットしてGitHubへ反映します。作業ブランチにも同じ2ファイルが必要です。本番の`docs/config.js`や`worker/index.js`を一時的に書き換える方式ではないため、検証後にURLを戻す操作も不要です。

### 4. developのPreviewを公開する

ローカルで`develop`を選択済みの状態にし、リポジトリ直下で実行します。WranglerはCloudflare Workersを操作するコマンドラインツールです。対象Cloudflareアカウントで認証済みの状態から始めます。

```sh
npx wrangler preview --config wrangler.preview.jsonc --ignore-base-config
```

| 指定 | 意味 |
| --- | --- |
| `npx wrangler` | Wranglerを実行する |
| `preview` | 本番とは別のPreviewを作成または更新する |
| `--config wrangler.preview.jsonc` | 本番用ではなく手順2で作成した設定ファイルを読み込む |
| `--ignore-base-config` | ダッシュボードのPreviews Base設定を参照せず、指定ファイルの設定だけを使用する |

[Wranglerのpreviewコマンド](https://developers.cloudflare.com/workers/wrangler/commands/workers/#preview)では、`--name`を省略すると現在のGitブランチ名が使われます。そのため同じコマンドを`develop`と別の作業ブランチで実行しても、同名のPreviewを上書きせず、別のPreviewが作成されます。

公開に成功したら、出力に表示されるPreview URLを開きます。Cloudflareダッシュボードの`partyquiz`にある`Previews`でも確認できます。エラーで公開に失敗した場合は、その実行を成功として扱わず、同じコマンドで本番の公開をやり直す必要もありません。

### 5. ブラウザでゲームの動作と分離を確認する

Preview URLの末尾に`/`を付けてゲームを開きます。公開成功とゲームの動作成功は別の判定です。次の状態を確認してください。

- Preview URLでPartyQuizの入室画面が表示され、`develop`で変更した画面や問題集が反映されている。
- ブラウザの開発者ツールの`Network`で、入室時のWebSocketがPreviewと同じホストの`/ws`に接続し、HTTP 101（WebSocketへの切り替え）が成立する。
- 同じPreview URLを別のタブで開いて異なる名前で入室すると、両方で参加者や回答結果が同期する。
- 本番のGitHub PagesではPreviewの参加者が表示されず、本番Workerの接続先も変更されていない。

別の作業ブランチにもPreviewを公開した場合は、そちらのゲームにも`develop`の参加者が表示されないことを確認します。`/`で404が出る場合は画面配信、入室時に403が出る場合は接続元、`/ws`が本番ホストを指す場合は接続先の設定が成立していません。

ゲーム画面の変更が反映され、複数人で遊べることと本番からの分離を確認できた時点で、手動公開の手順は完了です。

---

## Workers Buildsで自動公開する

手動公開とWorkers Buildsは、どちらも同じ`wrangler preview`でPreviewを作成します。手動公開では自分で対象ブランチを選んでコマンドを実行します。Workers BuildsではGitHubへのpushを契機にCloudflareが対象ブランチを取得して実行し、Pull RequestへURLを通知します。Pull Requestごとにブラウザでレビューしたい場合は自動公開を選びます。

### 既存WorkerをGitHubに接続する

既に`party-quiz`と接続済みの場合は接続操作を省略します。未接続の場合は、Cloudflareダッシュボードの`Workers & Pages`から`partyquiz`を選択し、`Settings` > `Builds`の`Connect`を選択します。

GitHubへの認証を求められた場合は、Cloudflare Workers & Pages GitHub Appを承認し、`skskMintCookies/party-quiz`へのアクセスを許可します。リポジトリを選択し、ビルド設定を登録します。[既存Workerへの接続手順](https://developers.cloudflare.com/workers/ci-cd/builds/#connect-an-existing-worker)と[GitHub Appの権限設定](https://developers.cloudflare.com/workers/ci-cd/builds/git-integration/github-integration/#install-and-authorize-the-app)に対応する操作です。

Workers Buildsを新たに接続すると、本番ブランチへのpushも自動公開の対象になります。本番の公開方法を変更しないことが条件であれば、未接続のWorkerには手動公開を使用します。既に本番の自動公開を利用している場合、以降の設定ではその本番コマンドを維持します。

### ブランチと公開コマンドを設定する

`Settings`の`Build`（既存Workerの接続画面では`Builds`）を開きます。`Branch control`とビルド設定で次の内容を確認・設定します。

| 設定欄 | 値 | 操作 |
| --- | --- | --- |
| Production branch | `main` | 本番ブランチとして維持 |
| Enable Preview Builds | 有効 | 本番以外のブランチを対象にする |
| Build command | 空欄 | PartyQuizは別途コンパイルが不要 |
| Deploy command | `npx wrangler deploy` | 本番用の既存コマンドを維持 |
| Preview command | `npx wrangler preview --config wrangler.preview.jsonc --ignore-base-config` | [手動公開と同じコマンド](#4-developのpreviewを公開する)を設定 |
| Root directory | リポジトリ直下 | サブディレクトリを指定しない |

各設定を保存し、次回のビルドで使用される値を確認します。`Enable Preview Builds`を有効にすると、本番ブランチ以外へのpushでPreview commandが実行されます。無効ならpushだけではPreviewは更新されません。[Build branches](https://developers.cloudflare.com/workers/ci-cd/builds/build-branches/)と[Build settings](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/#build-settings)に設定の役割が記載されています。

以前からWorkers Buildsを利用していて`Set up Worker Previews`が表示されている場合は、`Set up`を選びます。Preview用の変数・接続設定を確認し、新しいPreview commandを確認して`Switch to Worker Previews`を選択します。この切り替えは元に戻せません。切り替え後に、表のPreview commandを設定し直します。既にWorker Previewsを使用しているWorkerでは、この切り替え操作は不要です。

CloudflareはGitHubとの接続・ブランチ・ビルドコマンドをWorkers Builds側に保存します。ゲームの公開設定はGitHub上の`wrangler.preview.jsonc`に保存します。そのため、Preview commandを登録しただけでは、対象ブランチに手順2・3のファイルがなければ公開できません。

### Pull Requestからゲームを開く

`develop`または作業ブランチから`main`へのPull Requestを作成します。対象ブランチへ変更をpushすると、Workers Buildsがそのブランチを取得し、Previewを公開します。

GitHubのPull Requestの`Conversation`でCloudflareが投稿したビルド結果とPreview URLを確認します。`Checks`では対象コミットのビルド結果を確認できます。Cloudflare側では`partyquiz`の`Deployments`にある`View build history`から実行結果を、`Previews`から公開先を確認します。

[GitHub integrationのPull Requestコメント](https://developers.cloudflare.com/workers/ci-cd/builds/git-integration/github-integration/#pull-request-comment)では、Preview URLと特定の公開結果を指すDeployment URLが通知されます。レビュー対象のコミットに対応する結果であることを確認し、[ブラウザでゲームの動作と分離を確認する](#5-ブラウザでゲームの動作と分離を確認する)と同じ判定を行います。

Cloudflareが公開するのはpushされたブランチの内容です。Pull Requestを作成しただけで、`main`と作業ブランチを仮にマージした結果が公開されるわけではありません。

## Preview URLと他の公開方法の違い

ブランチの最新のゲームを継続して確認する場合はPreview URLを、特定の公開結果を確認する場合はDeployment URLを選びます。どちらも同じPreviewに属するため、同じPreviewのゲーム状態を使用します。URLの選択だけではゲーム状態の保存先は変わりません。

| URL | `develop`に変更を追加して再公開した後 |
| --- | --- |
| `https://develop-partyquiz.skskmintcookies.workers.dev/` | 新しい画面・コードを確認する |
| 公開時に発行されたDeployment URL | 発行時の画面・コードを確認する |

一方、[Version URLs](https://developers.cloudflare.com/workers/versions-and-deployments/version-urls/)はWorkerのバージョンを確認する機能で、以前はPreview URLsと呼ばれていました。`wrangler versions upload`は本番へ反映せずにWorkerのバージョンをアップロードしますが、Durable Objectsを実装するWorkerにはVersion URLが生成されません。

| 方法 | 本番を更新せず公開 | 独立したゲーム状態 | PartyQuizの用途 |
| --- | --- | --- | --- |
| `wrangler preview` | はい | Previewごとに分離 | マージ前のゲーム全体を検証 |
| `wrangler versions upload` | はい | 独立したPreviewは作らない | Durable Objectsを使用するためVersion URLでは確認できない |
| `wrangler deploy` | いいえ（本番用の設定で実行する場合） | 本番の状態を使用 | マージ後の本番公開 |

別のWorkerを作る方法でもゲーム状態を分離できますが、ブランチごとにWorkerの名前や設定を管理する必要があります。Worker Previewsでは既存Workerに対してブランチごとの公開先と状態の保存先が作られるため、今回のようなマージ前の確認に適しています。

## PartyQuizでのブランチ運用

作業ブランチ名を`feature-question-screen`とする例では、次のように運用します。

| ブランチ | 操作・確認する内容 | 確認先 |
| --- | --- | --- |
| `feature-question-screen` | 画面や通信処理を変更し、pushして個別に動作確認 | `https://feature-question-screen-partyquiz.skskmintcookies.workers.dev/` |
| `develop` | 開発中の変更を統合し、ゲーム全体を確認 | `https://develop-partyquiz.skskmintcookies.workers.dev/` |
| `main` | レビュー後に変更を統合し、本番の公開処理を行う | `https://skskmintcookies.github.io/party-quiz/` |

PreviewのURLは同じブランチを再公開するたびに更新先が切り替わります。`develop`のゲーム状態と作業ブランチのゲーム状態は分離されますが、同じPreviewを再公開しても保存済みのゲーム状態は維持されます。状態の分離と毎回の初期化は異なるため、問題集を変更したときは新しいゲームで出題内容を確認します。

`main`へのマージはGitHubでソースコードを統合する操作です。GitHub Pagesへの公開とWorkerの本番デプロイは別の処理です。今回のPreview用の2ファイルは本番コマンドが読み込まないため、マージ後も従来の本番公開方法を維持できます。

この構成では、静的ファイルと通信先をPreview内にまとめ、Durable ObjectsもPreviewごとに分離することで、マージ前に実際のゲームを操作して確認できます。既存の本番公開を変更する必要はなく、自動公開が必要な場合はWorkers BuildsのPreview commandを設定することで、Pull Requestから検証用ゲームを開けます。
