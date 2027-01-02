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

Cloudflare Workers Previewsを利用すると、GitHubの開発ブランチを本番環境とは別のURLで公開できます。

設定は、CloudflareのダッシュボードでPreview URLを有効にし、Wranglerの設定ファイルに`previews`を追加するだけで始められます。公開には`npx wrangler preview`を使用します。GitHubとWorkers Buildsを連携すると、ブランチへのpushに合わせて検証環境を自動更新し、Pull Requestからゲームを開けるようになります。

複数人で遊ぶブラウザゲーム[PartyQuiz](https://github.com/skskMintCookies/party-quiz/tree/develop)を例に、`main`へマージする前に動作を確認する方法を紹介します。ここで紹介する検証環境の構成では、ゲーム画面と通信先を同じPreviewにまとめ、ゲーム状態を本番から分離しています。

Worker名を`partyquiz`、Cloudflareのサブドメインを`skskmintcookies`とした場合、公開先は次のようになります。

| 環境 | GitHubブランチ | URL |
| --- | --- | --- |
| 本番 | `main` | 現在の本番URLを維持 |
| 開発環境 | `develop` | `https://develop-partyquiz.skskmintcookies.workers.dev` |
| 作業ブランチの検証環境 | `feature-question` | `https://feature-question-partyquiz.skskmintcookies.workers.dev` |

本番の公開方法を変更せずに検証環境を追加したい場合は、まず手動で公開します。GitHubへのpushによる自動更新とPull RequestへのURL通知を利用するための設定は、[Workers Buildsによる自動公開](#workers-buildsによる自動公開)で解説しています。

## Previewの設定と公開

### 1. Preview URLを有効にする

[Cloudflareダッシュボード](https://dash.cloudflare.com/)にログインし、対象のアカウントで`Workers & Pages`を開きます。

- Workerの一覧から`partyquiz`を選択します。
- `Domains`タブを開きます。
- `Worker URL`にある`Preview`を有効にします。

既に有効になっている場合は、設定を変更する必要はありません。`Production`は本番URLの設定なので、そのままにします。

Cloudflareでは、本番URLとPreview URLを個別に有効・無効にできます。ダッシュボードで`Preview`だけを有効にすれば、本番への再デプロイは不要です。操作画面は[Preview URLの設定](https://developers.cloudflare.com/workers/previews/custom-domains/#enable-workersdev-preview-urls)に掲載されています。

### 2. Wranglerの設定ファイルにpreviewsを追加する

`develop`ブランチの`wrangler.jsonc`を開きます。`name`がダッシュボードで選んだWorker名（ここでは`partyquiz`）と一致していることを確認します。最上位に次の`previews`を追加してください。これは設定ファイル全体ではなく、追加する項目の例です。

```json
{
  "previews": {}
}
```

`previews`は検証環境で使用する環境変数やサービスへの接続設定をまとめる項目です。Preview専用の設定が不要な場合でも、この項目は必要です。

本番の環境変数やサービスへの接続設定は、Previewに自動で引き継がれません。ゲームが使用する環境変数がある場合は`previews.vars`に検証用の値を指定します。既にダッシュボードの`Previews Base`を設定している場合も、検証用の設定になっていることを確認します。

Cloudflareはブランチごとの設定ファイルを読み込むため、`develop`と作業ブランチで異なる設定を使用できます。設定をファイルで管理すると、GitHub上でも変更内容を確認できます。[Previewの設定仕様](https://developers.cloudflare.com/workers/previews/configuration/)では、設定ファイルによる管理とダッシュボードの設定との関係が説明されています。

#### ゲーム画面をPreviewで公開する設定

ゲーム画面が既にWorkers Static Assetsで配信されている場合は、追加の設定は不要です。GitHub Pagesなど、Workerとは別のサービスでゲーム画面を配信している場合は、Previewからも画面を開けるようにします。

Workers Static Assetsは、HTML、CSS、JavaScript、画像などをWorkerと一緒に公開する機能です。ゲーム画面のファイルを格納しているディレクトリを`assets.directory`に指定します。例えば、`docs`に`index.html`があるプロジェクトでは、`wrangler.jsonc`の最上位に次の項目を追加します。

```json
{
  "assets": {
    "directory": "./docs"
  }
}
```

`directory`はWranglerの設定ファイルから見た公開用ディレクトリのパスです。Cloudflareがそのディレクトリにあるファイルを配信するため、HTMLを返す処理をWorkerに追加する必要はありません。`/ws`など、静的ファイルに該当しない要求はWorkerが受け取ります。

`assets`は`previews`の中には記述しません。これは本番とPreviewで共通の設定項目です。`develop`からPreviewを公開しても現在の本番環境は更新されませんが、将来この設定を`main`にマージして本番をデプロイすると、本番にも適用されます。[Static Assetsの配信仕様](https://developers.cloudflare.com/workers/static-assets/#how-it-works)と[Preview設定の適用範囲](https://developers.cloudflare.com/workers/previews/configuration/#what-goes-in-the-previews-block)に従った構成です。

#### ゲームの通信先をPreviewに合わせる

ゲーム画面がPreviewから配信されていても、通信先が本番Workerになっていると、検証用のゲームとして独立しません。

ゲーム画面とWorkerを同じホストで公開する構成では、ブラウザが開いているページを基準に通信先を指定します。例えば、WebSocket（ブラウザとサーバーが接続を維持しながらデータを送受信する通信方式）の接続先が`/ws`なら、ブラウザ側の接続処理は次のように記述できます。

```js
const socket = new WebSocket("/ws");
```

`/ws`は同じサイト内の接続先を指定しています。[WebSocketの標準仕様](https://websockets.spec.whatwg.org/#dom-websocket)では、相対URLを指定でき、HTTPSのURLはWSSに変換されます。公開先ごとにホスト名を書き換える必要はありません。

| 開いているページ | WebSocket接続先 |
| --- | --- |
| `https://develop-partyquiz.skskmintcookies.workers.dev/` | `wss://develop-partyquiz.skskmintcookies.workers.dev/ws` |
| `https://feature-question-partyquiz.skskmintcookies.workers.dev/` | `wss://feature-question-partyquiz.skskmintcookies.workers.dev/ws` |

Worker側で接続元のサイトを制限している場合は、Preview自身のサイトからの通信を許可するようにします。接続先の変更だけでなく、Workerがその接続を受け付ける必要があるためです。

##### PartyQuizのdocs/config.jsの変更前と変更後

PartyQuizでは、ゲームの接続先を`docs/config.js`で指定しています。本番のGitHub Pagesを引き続き利用するため、本番のページを開いた場合は現在のWorkerのURLを使用し、Previewを開いた場合はそのページ自身のURLを使用するように変更します。

変更前（[`docs/config.js`](https://github.com/skskMintCookies/party-quiz/blob/0ff26df60feba4c0c441a09c357cc40d287c0ca6/docs/config.js) の全文）

```js
export const WORKER_URL = "https://partyquiz.skskmintcookies.workers.dev";
```

変更後（全文）

```js
const PRODUCTION_PAGES_ORIGIN = "https://skskmintcookies.github.io";
const PRODUCTION_WORKER_URL = "https://partyquiz.skskmintcookies.workers.dev";

export const WORKER_URL = location.origin === PRODUCTION_PAGES_ORIGIN ? PRODUCTION_WORKER_URL : location.origin;
```

`PRODUCTION_PAGES_ORIGIN`は本番のゲーム画面の接続元、`PRODUCTION_WORKER_URL`は本番の通信先です。`location.origin`はブラウザで開いているページのオリジン（通信方式、ホスト名、ポート番号）を返します。[`docs/static/js/app.js`](https://github.com/skskMintCookies/party-quiz/blob/0ff26df60feba4c0c441a09c357cc40d287c0ca6/docs/static/js/app.js#L106-L125)は既に`WORKER_URL`から`/ws`のWebSocket接続先を組み立てるため、変更する必要はありません。

| 開いているゲーム画面 | 通信先 |
| --- | --- |
| `https://skskmintcookies.github.io/party-quiz/` | `wss://partyquiz.skskmintcookies.workers.dev/ws` |
| `https://develop-partyquiz.skskmintcookies.workers.dev/` | `wss://develop-partyquiz.skskmintcookies.workers.dev/ws` |
| `https://feature-question-partyquiz.skskmintcookies.workers.dev/` | `wss://feature-question-partyquiz.skskmintcookies.workers.dev/ws` |

##### PartyQuizのworker/index.jsの変更前と変更後

PartyQuizでは`worker/index.js`の`fetch`で、ブラウザが送信する`Origin`と`PAGES_ORIGIN`が一致する場合だけ接続を受け付けています。PreviewではブランチごとにURLが異なるため、固定のURLを登録する代わりに、アクセスされたWorker自身のオリジンを接続元として許可します。

変更前（[`worker/index.js`](https://github.com/skskMintCookies/party-quiz/blob/0ff26df60feba4c0c441a09c357cc40d287c0ca6/worker/index.js) の全文）

```js
import { DurableObject } from "cloudflare:workers";
import { createState, join, leave, applyAction, snapshot, nextQuestion, Phase, RULES } from "./game.js";
import atsumori from "./data/questions/questions_atsumori.json";
import cooking from "./data/questions/questions_cooking.json";
import ghibli from "./data/questions/questions_ghibli.json";
import keigo from "./data/questions/questions_keigo.json";
import mahjong from "./data/questions/questions_mahjong.json";
import pokemon_gen1 from "./data/questions/questions_pokemon_gen1.json";

const QUESTION_SETS = Object.freeze({ atsumori, cooking, ghibli, keigo, mahjong, pokemon_gen1 });
const STATE_KEY = "game";
const GAME_NAME = "partyquiz";
const OPEN = 1;
const MAX_MESSAGE_LENGTH = 4096;
const WS_PATH = "/ws";

export default {
  fetch(request, env) {
    if (new URL(request.url).pathname !== WS_PATH) return new Response("Not Found", { status: 404 });
    if (request.method !== "GET" || request.headers.get("Upgrade")?.toLowerCase() !== "websocket") return new Response("WebSocket required", { status: 426 });
    if (!env.PAGES_ORIGIN || request.headers.get("Origin") !== env.PAGES_ORIGIN) return new Response("Forbidden", { status: 403 });
    if (!Object.hasOwn(QUESTION_SETS, env.QUESTION_SET)) return new Response("Invalid QUESTION_SET", { status: 500 });
    return env.GAME.getByName(GAME_NAME).fetch(request);
  }
};

export class QuizGame extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      const state = await this.read();
      const connected = new Set();
      for (const ws of ctx.getWebSockets()) {
        const session = ws.deserializeAttachment();
        if (ws.readyState === OPEN && session?.joined) connected.add(session.id);
      }
      const departed = new Set(state.players.filter(p => !connected.has(p.id)).map(p => p.id));
      const previousAlarm = state.nextAt;
      if (leave(state, departed, Date.now())) {
        await this.save(state, previousAlarm);
        this.broadcast(state);
      }
    });
  }

  async fetch() {
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ id: crypto.randomUUID(), joined: false });
    return new Response(null, { status: 101, webSocket: client });
  }

  get questions() { return QUESTION_SETS[this.env.QUESTION_SET]; }

  async read() { return await this.ctx.storage.get(STATE_KEY) ?? createState(); }

  save(state, previousAlarm) {
    const writes = [this.ctx.storage.put(STATE_KEY, state)];
    if (state.nextAt !== previousAlarm) writes.push(state.nextAt === null ? this.ctx.storage.deleteAlarm() : this.ctx.storage.setAlarm(state.nextAt));
    return Promise.all(writes);
  }

  send(ws, data) {
    if (ws.readyState === OPEN) ws.send(JSON.stringify(data));
  }

  broadcast(state, event = {}) {
    for (const ws of this.ctx.getWebSockets()) {
      const session = ws.deserializeAttachment();
      if (session?.joined && state.players.some(p => p.id === session.id)) this.send(ws, { type: "state", state: snapshot(state, session.id), ...event });
    }
  }

  async webSocketMessage(ws, raw) {
    if (typeof raw !== "string" || raw.length > MAX_MESSAGE_LENGTH) { this.send(ws, { type: "error", text: "無効なメッセージです。" }); return; }
    let action;
    try { action = JSON.parse(raw); } catch { this.send(ws, { type: "error", text: "無効なメッセージです。" }); return; }
    if (!action || typeof action !== "object" || Array.isArray(action)) return;
    const session = ws.deserializeAttachment();
    if (!session || ws.readyState !== OPEN) return;
    const state = await this.read();
    const previousAlarm = state.nextAt;
    if (action.type === "join") {
      if (session.joined) { this.send(ws, { type: "error", text: "すでに入室しています。" }); return; }
      const error = join(state, this.questions, session.id, action.name, action.iconId);
      if (error) { this.send(ws, { type: "error", text: error }); return; }
      const saved = this.save(state, previousAlarm);
      ws.serializeAttachment({ ...session, joined: true });
      this.send(ws, { type: "joined", messages: state.chat.slice(-RULES.chatInitialCount) });
      this.broadcast(state);
      await saved;
      return;
    }
    if (!session.joined) { this.send(ws, { type: "error", text: "入室してください。" }); return; }
    const result = applyAction(state, this.questions, session.id, action);
    if (result.error) { this.send(ws, { type: "error", text: result.error, state: snapshot(state, session.id) }); return; }
    const saved = this.save(state, previousAlarm);
    this.broadcast(state, result);
    await saved;
  }

  async disconnect(ws) {
    const session = ws.deserializeAttachment();
    if (!session?.joined) return;
    const state = await this.read();
    const previousAlarm = state.nextAt;
    if (!leave(state, new Set([session.id]), Date.now())) return;
    const saved = this.save(state, previousAlarm);
    this.broadcast(state);
    await saved;
  }

  async webSocketClose(ws, code, reason) {
    if (ws.readyState !== 3) ws.close(code === 1006 || code === 1005 ? 1000 : code, reason);
    await this.disconnect(ws);
  }

  async webSocketError(ws) {
    ws.close(1011, "Connection error");
    await this.disconnect(ws);
  }

  async alarm() {
    const state = await this.read();
    if (state.phase !== Phase.RESULT || state.manualMode || state.nextAt === null) return;
    if (state.nextAt > Date.now()) { await this.ctx.storage.setAlarm(state.nextAt); return; }
    nextQuestion(state, this.questions);
    const saved = this.ctx.storage.put(STATE_KEY, state);
    this.broadcast(state);
    await saved;
  }
}
```

変更後（全文）

```js
import { DurableObject } from "cloudflare:workers";
import { createState, join, leave, applyAction, snapshot, nextQuestion, Phase, RULES } from "./game.js";
import atsumori from "./data/questions/questions_atsumori.json";
import cooking from "./data/questions/questions_cooking.json";
import ghibli from "./data/questions/questions_ghibli.json";
import keigo from "./data/questions/questions_keigo.json";
import mahjong from "./data/questions/questions_mahjong.json";
import pokemon_gen1 from "./data/questions/questions_pokemon_gen1.json";

const QUESTION_SETS = Object.freeze({ atsumori, cooking, ghibli, keigo, mahjong, pokemon_gen1 });
const STATE_KEY = "game";
const GAME_NAME = "partyquiz";
const OPEN = 1;
const MAX_MESSAGE_LENGTH = 4096;
const WS_PATH = "/ws";
const SAME_ORIGIN = "same-origin";

export default {
  fetch(request, env) {
    if (new URL(request.url).pathname !== WS_PATH) return new Response("Not Found", { status: 404 });
    if (request.method !== "GET" || request.headers.get("Upgrade")?.toLowerCase() !== "websocket") return new Response("WebSocket required", { status: 426 });
    const allowedOrigin = env.PAGES_ORIGIN === SAME_ORIGIN ? new URL(request.url).origin : env.PAGES_ORIGIN;
    if (!allowedOrigin || request.headers.get("Origin") !== allowedOrigin) return new Response("Forbidden", { status: 403 });
    if (!Object.hasOwn(QUESTION_SETS, env.QUESTION_SET)) return new Response("Invalid QUESTION_SET", { status: 500 });
    return env.GAME.getByName(GAME_NAME).fetch(request);
  }
};

export class QuizGame extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      const state = await this.read();
      const connected = new Set();
      for (const ws of ctx.getWebSockets()) {
        const session = ws.deserializeAttachment();
        if (ws.readyState === OPEN && session?.joined) connected.add(session.id);
      }
      const departed = new Set(state.players.filter(p => !connected.has(p.id)).map(p => p.id));
      const previousAlarm = state.nextAt;
      if (leave(state, departed, Date.now())) {
        await this.save(state, previousAlarm);
        this.broadcast(state);
      }
    });
  }

  async fetch() {
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ id: crypto.randomUUID(), joined: false });
    return new Response(null, { status: 101, webSocket: client });
  }

  get questions() { return QUESTION_SETS[this.env.QUESTION_SET]; }

  async read() { return await this.ctx.storage.get(STATE_KEY) ?? createState(); }

  save(state, previousAlarm) {
    const writes = [this.ctx.storage.put(STATE_KEY, state)];
    if (state.nextAt !== previousAlarm) writes.push(state.nextAt === null ? this.ctx.storage.deleteAlarm() : this.ctx.storage.setAlarm(state.nextAt));
    return Promise.all(writes);
  }

  send(ws, data) {
    if (ws.readyState === OPEN) ws.send(JSON.stringify(data));
  }

  broadcast(state, event = {}) {
    for (const ws of this.ctx.getWebSockets()) {
      const session = ws.deserializeAttachment();
      if (session?.joined && state.players.some(p => p.id === session.id)) this.send(ws, { type: "state", state: snapshot(state, session.id), ...event });
    }
  }

  async webSocketMessage(ws, raw) {
    if (typeof raw !== "string" || raw.length > MAX_MESSAGE_LENGTH) { this.send(ws, { type: "error", text: "無効なメッセージです。" }); return; }
    let action;
    try { action = JSON.parse(raw); } catch { this.send(ws, { type: "error", text: "無効なメッセージです。" }); return; }
    if (!action || typeof action !== "object" || Array.isArray(action)) return;
    const session = ws.deserializeAttachment();
    if (!session || ws.readyState !== OPEN) return;
    const state = await this.read();
    const previousAlarm = state.nextAt;
    if (action.type === "join") {
      if (session.joined) { this.send(ws, { type: "error", text: "すでに入室しています。" }); return; }
      const error = join(state, this.questions, session.id, action.name, action.iconId);
      if (error) { this.send(ws, { type: "error", text: error }); return; }
      const saved = this.save(state, previousAlarm);
      ws.serializeAttachment({ ...session, joined: true });
      this.send(ws, { type: "joined", messages: state.chat.slice(-RULES.chatInitialCount) });
      this.broadcast(state);
      await saved;
      return;
    }
    if (!session.joined) { this.send(ws, { type: "error", text: "入室してください。" }); return; }
    const result = applyAction(state, this.questions, session.id, action);
    if (result.error) { this.send(ws, { type: "error", text: result.error, state: snapshot(state, session.id) }); return; }
    const saved = this.save(state, previousAlarm);
    this.broadcast(state, result);
    await saved;
  }

  async disconnect(ws) {
    const session = ws.deserializeAttachment();
    if (!session?.joined) return;
    const state = await this.read();
    const previousAlarm = state.nextAt;
    if (!leave(state, new Set([session.id]), Date.now())) return;
    const saved = this.save(state, previousAlarm);
    this.broadcast(state);
    await saved;
  }

  async webSocketClose(ws, code, reason) {
    if (ws.readyState !== 3) ws.close(code === 1006 || code === 1005 ? 1000 : code, reason);
    await this.disconnect(ws);
  }

  async webSocketError(ws) {
    ws.close(1011, "Connection error");
    await this.disconnect(ws);
  }

  async alarm() {
    const state = await this.read();
    if (state.phase !== Phase.RESULT || state.manualMode || state.nextAt === null) return;
    if (state.nextAt > Date.now()) { await this.ctx.storage.setAlarm(state.nextAt); return; }
    nextQuestion(state, this.questions);
    const saved = this.ctx.storage.put(STATE_KEY, state);
    this.broadcast(state);
    await saved;
  }
}
```

変更箇所は`SAME_ORIGIN`の定義と、`fetch`内の接続元の判定です。後述する[wrangler.jsoncの変更後の設定](#partyquizのwranglerjsoncの変更前と変更後)では、本番の`PAGES_ORIGIN`にGitHub Pagesのオリジン、Previewの`PAGES_ORIGIN`に`same-origin`を指定します。

- 本番では、従来どおり`https://skskmintcookies.github.io`からの接続を受け付けます。
- Previewでは、`new URL(request.url).origin`でアクセスされたWorker自身のオリジンを取得し、そのオリジンからの接続を受け付けます。
- どちらの場合も、許可された接続元と一致しない要求はHTTP 403になります。

これにより、Preview名を変更したり別の作業ブランチを作成したりしても、接続元を設定し直す必要はありません。ゲームの進行や得点の処理は変更していません。

#### ゲーム状態を本番から分離する

複数人で遊ぶゲームでは、参加者、問題、得点などを共有するためにDurable Objectsを利用できます。Worker Previewsでは、同じWorker内に定義したDurable Objectについて、Previewごとに独立した保存領域が用意されます。

既にDurable Objectを`ctx.exports`から使用している場合は、ゲーム状態の分離のために追加の接続設定は不要です。`env`を通じて使用している場合は、`previews.durable_objects.bindings`にも接続設定を記述します。

例えば、クラス名が`QuizGame`、接続名が`GAME`の場合は、`previews`の中に次の`durable_objects`を追加します。既に記述している`vars`などの項目は残します。

```json
{
  "previews": {
    "durable_objects": {
      "bindings": [
        {
          "name": "GAME",
          "class_name": "QuizGame"
        }
      ]
    }
  }
}
```

`name`にはプログラムが利用する接続名、`class_name`にはWorkerで公開しているクラス名を指定します。Durable Objectのクラス宣言は最上位の既存設定を使用します。

`script_name`で本番Workerや別のWorkerを指定しないことが、ゲーム状態を分離する条件です。同じゲームを開始しても、`develop`の参加者と作業ブランチの参加者は別々に管理されます。[Durable Objectsの分離仕様](https://developers.cloudflare.com/workers/previews/resources/#durable-objects)に接続方法ごとの設定が掲載されています。

##### PartyQuizのwrangler.jsoncの変更前と変更後

PartyQuizの[`develop`ブランチ](https://github.com/skskMintCookies/party-quiz/tree/0ff26df60feba4c0c441a09c357cc40d287c0ca6)にある設定を使用すると、`wrangler.jsonc`は次のようになります。これまでのゲーム画面、通信先、ゲーム状態の設定をまとめた内容です。

変更前（[`wrangler.jsonc`](https://github.com/skskMintCookies/party-quiz/blob/0ff26df60feba4c0c441a09c357cc40d287c0ca6/wrangler.jsonc) の全文）

```json
{
  "name": "partyquiz",
  "main": "worker/index.js",
  "compatibility_date": "2026-12-29",
  "workers_dev": true,
  "durable_objects": {
    "bindings": [{ "name": "GAME", "class_name": "QuizGame" }]
  },
  "exports": {
    "QuizGame": { "type": "durable-object", "storage": "sqlite" }
  },
  "vars": {
    "PAGES_ORIGIN": "https://skskmintcookies.github.io",
    "QUESTION_SET": "pokemon_gen1"
  }
}
```

変更後（全文）

```json
{
  "name": "partyquiz",
  "main": "worker/index.js",
  "compatibility_date": "2026-12-29",
  "workers_dev": true,
  "assets": {
    "directory": "./docs"
  },
  "durable_objects": {
    "bindings": [{ "name": "GAME", "class_name": "QuizGame" }]
  },
  "exports": {
    "QuizGame": { "type": "durable-object", "storage": "sqlite" }
  },
  "vars": {
    "PAGES_ORIGIN": "https://skskmintcookies.github.io",
    "QUESTION_SET": "pokemon_gen1"
  },
  "previews": {
    "durable_objects": {
      "bindings": [{ "name": "GAME", "class_name": "QuizGame" }]
    },
    "vars": {
      "PAGES_ORIGIN": "same-origin",
      "QUESTION_SET": "pokemon_gen1"
    }
  }
}
```

追加するのは、ゲーム画面を公開する`assets`と、検証環境の設定をまとめる`previews`です。

| 設定項目 | 変更後の値と役割 |
| --- | --- |
| `assets.directory` | `./docs`：ゲーム画面を公開する |
| `previews.durable_objects.bindings` | `GAME`を`QuizGame`に接続し、Preview内のゲーム状態を管理する |
| `previews.vars.PAGES_ORIGIN` | `same-origin`：[worker/index.js](#partyquizのworkerindexjsの変更前と変更後)でPreview自身からの通信を許可する |
| `previews.vars.QUESTION_SET` | `pokemon_gen1`：Previewで使用する問題集を指定する |

最上位の`vars`、`durable_objects`、`exports`は本番の設定を維持しています。`QUESTION_SET`は本番から自動で引き継がれないため、Previewにも指定します。`same-origin`はCloudflareの予約値ではなく、PartyQuizの接続元を判定するために上記の`worker/index.js`で定義した値です。

設定ファイルとゲーム画面・通信処理の変更を、検証対象のブランチに保存します。

### 3. developブランチをPreviewに公開する

Wranglerで対象のCloudflareアカウントに認証済みの状態で、`develop`ブランチのプロジェクト直下から次のコマンドを実行します。

```sh
npx wrangler preview
```

`npx wrangler`はCloudflare Workersの操作ツールであるWranglerを実行します。`preview`は現在のブランチのコード、設定、静的ファイルをCloudflareへ送信し、検証環境を作成または更新するコマンドです。

[previewコマンドの仕様](https://developers.cloudflare.com/workers/wrangler/commands/workers/#preview)では、Preview名を指定しなければ現在のGitブランチ名が使用されます。`develop`から実行すると`develop`のPreviewが作成され、別の作業ブランチから実行すると、そのブランチ用のPreviewが作成されます。

公開後に表示されるPreview URLを確認します。ダッシュボードでも`partyquiz`の`Previews`から公開先を確認できます。現在公開されている本番Workerや本番のゲーム状態は更新されません。

Pull Requestの変更内容を確認する場合は、Pull Requestの作成元ブランチの最新コミットに対応する状態で同じコマンドを実行します。未コミットの変更を含んだ状態で公開すると、Pull Requestの内容と公開内容が一致しなくなるためです。発行されたURLをPull Requestのコメントに掲載すれば、レビューする人もゲームを開けます。

### 4. ブラウザで動作を確認する

公開されたPreview URLをブラウザで開きます。

- ゲーム画面に検証対象のブランチの変更が反映されていることを確認します。
- 2つのタブでゲームを開き、入室や回答結果が双方の画面に反映されることを確認します。
- 本番のゲームを開き、Previewの参加者や得点が本番に反映されていないことを確認します。

この3つを確認できれば、ゲーム画面、通信、ゲーム状態を含めたマージ前の動作確認が完了です。以降は同じブランチを再公開するたびに、そのPreview URLで新しい変更を確認できます。

---

## Workers Buildsによる自動公開

GitHubへのpushに合わせてPreviewを更新し、Pull RequestにURLを自動で掲載したい場合はWorkers Buildsを利用します。手動公開も自動公開も、同じ`npx wrangler preview`を使用します。違いは、コマンドを実行する人が開発者なのかCloudflareなのかという点です。

### 1. GitHubと連携する

Workerが既にGitHubと連携している場合は、接続し直す必要はありません。

未連携の場合は、接続すると本番ブランチへのpushもWorkers Buildsの公開処理の対象になります。本番の公開方式を維持したい場合は、新たに接続せず、[手動公開](#3-developブランチをpreviewに公開する)を使用します。今後の本番公開もWorkers Buildsで管理する場合は、次の手順で接続します。

- Cloudflareダッシュボードの`Workers & Pages`から`partyquiz`を選択します。
- `Settings` > `Builds`を開き、`Connect`を選択します。
- GitHubの認証とCloudflare Workers & Pagesアプリの承認を行い、`skskMintCookies/party-quiz`へのアクセスを許可します。
- 接続するリポジトリを`party-quiz`に指定し、ビルド設定を登録します。

操作経路は[既存WorkerとGitHubの接続方法](https://developers.cloudflare.com/workers/ci-cd/builds/#connect-an-existing-worker)に記載されています。

### 2. Preview Buildsを有効にする

`Settings` > `Build` > `Branch control`を開きます。既にWorkers Buildsを利用しており、`Set up Worker Previews`が表示されている場合は、先に`Settings` > `Builds`の`Set up`を選びます。Preview用の設定と公開コマンドを確認し、`Switch to Worker Previews`を選択します。この切り替えは元に戻せません。既にWorker Previewsを使用している場合は不要です。

次の設定を確認し、変更した項目を保存します。

| 設定項目 | 設定値 |
| --- | --- |
| Production branch | `main`（本番ブランチとして使用している場合は維持） |
| Enable Preview Builds | 有効 |
| Build command | 既存のビルド設定を維持。追加のビルドが不要なら空欄 |
| Deploy command | 既存の本番公開コマンドを維持。新規接続の標準値は`npx wrangler deploy` |
| Preview command | `npx wrangler preview` |
| Root directory | Wranglerの設定ファイルがあるプロジェクトのディレクトリ |

`Deploy command`は本番ブランチ用、`Preview command`はそれ以外のブランチ用です。`npx wrangler deploy`は本番を更新するコマンドなので、Preview commandには指定しません。変更した設定は次のビルドから適用されます。

[ブランチの設定](https://developers.cloudflare.com/workers/ci-cd/builds/build-branches/)と[ビルドの設定](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/#build-settings)に従うと、本番とPreviewの公開処理を分けられます。

### 3. Pull Requestからゲームを開く

`develop`から`main`へのPull Requestを作成し、Pull Requestを開いた状態でPreview用の設定やゲームの変更を`develop`にpushします。Cloudflareがそのブランチを取得し、Previewを公開します。

Pull Requestの作成前に既に公開している場合は、ダッシュボードの`Previews`からURLを確認できます。Pull Requestを開いた状態で次の変更をpushすると、CloudflareがPreviewを更新し、ビルド結果をコメントに投稿します。

Pull Requestを開いた状態でpushした場合は、GitHubの`Conversation`にCloudflareから投稿されたビルド結果とPreview URLが表示されていることを確認します。`Checks`では、対象コミットのビルドが成功したか確認できます。Cloudflareの`Deployments`タブにある`View build history`からもビルド結果を確認できます。

Preview URLを開き、[ゲームの動作確認](#4-ブラウザで動作を確認する)と同じ条件で確認できれば、自動公開の設定は完了です。以降、変更をpushするたびに同じURLで新しいゲームを確認できます。

## Preview URLとDeployment URLの違い

Preview URLはブランチの最新の変更を継続して確認するためのURLです。Deployment URLは公開した時点のコードと画面を確認するためのURLです。どちらも同じPreviewに属するため、ゲーム状態は共有されます。

例えば、`develop`で問題画面を変更して再公開した場合、次の違いがあります。

| URL | 再公開した後に表示されるゲーム |
| --- | --- |
| Preview URL | 変更後の問題画面 |
| 変更前に発行されたDeployment URL | 変更前の問題画面 |

Pull Requestの最新の変更を確認する場合はPreview URLを使用します。特定のコミットに対応する公開結果をレビューしたい場合は、その公開時に発行されたDeployment URLを使用します。GitHub連携では、これらのURLをPull Requestのコメントで確認できます。[GitHub連携のPull Requestコメント](https://developers.cloudflare.com/workers/ci-cd/builds/git-integration/github-integration/#pull-request-comment)に表示例が掲載されています。

同じPreviewを再公開しても、Durable Objectsに保存されたゲーム状態は維持されます。再公開とゲームの初期化は別の操作です。

## Version URLsや別のWorkerとの違い

ブランチごとにゲーム全体を検証する場合はWorker Previewsを使用します。Version URLsは本番と同じ接続設定で特定のWorkerのバージョンを確認する機能です。Wrangler environmentsは開発環境やステージング環境を別のWorkerとして継続運用する場合に使用します。

| 方法 | 公開先 | ゲーム状態の分離 |
| --- | --- | --- |
| Worker Previews | ブランチごとのPreview | Durable Objectsは自動で分離 |
| Version URLs | 特定のWorkerバージョン | 独立した検証環境は作成しない |
| Wrangler environments | 個別に名前を持つWorker | 環境ごとの設定で分離 |

従来Preview URLsと呼ばれていた機能は、現在のVersion URLsです。Durable Objectsを実装するWorkerにはVersion URLが生成されないため、ゲーム状態も含めて確認するPartyQuizの用途にはWorker Previewsが適しています。[Cloudflareの公開方式の比較](https://developers.cloudflare.com/workers/previews/compare-workflows/)でも、Pull Requestの検証にはWorker Previewsが案内されています。

## PartyQuizでのブランチ運用

個別の変更は作業ブランチで確認し、変更を`develop`へ統合した後にゲーム全体を確認します。

| ブランチ | 確認する内容 |
| --- | --- |
| `feature-question` | 問題画面の変更など、個別の作業内容 |
| `develop` | 複数の変更を統合したゲーム |
| `main` | レビューを終えた本番公開用のコード |

Pull Requestで変更内容を確認し、検証環境でゲームを操作してから`main`へマージします。マージはGitHub上のコードを統合する操作であり、本番への公開は別の工程です。Workers Buildsで本番の自動公開を設定している場合は、マージによって本番ブランチが更新された後に本番の公開処理が実行されます。

Worker Previewsを使えば、マージ前のブランチごとにゲームを公開し、現在の本番環境に影響を与えずに動作を確認できます。
