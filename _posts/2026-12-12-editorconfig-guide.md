---
layout: post
title: "EditorConfig（.editorconfig）とは？ 仕組み・対応ツール・対応言語・設定方法を解説"
date: 2026-12-12
description: "EditorConfigの仕組み、対応するエディターやファイル形式、設定項目、適用範囲、フォーマッターとの違いを具体例で解説します。"
categories:
  - 開発環境・開発ツール
tags:
  - EditorConfig
  - Visual Studio Code
  - コーディング規約
---

EditorConfigは、エディターやIDE（統合開発環境）が異なっていても、インデント（行頭の字下げ）や改行コード、文字コードなどの編集規則をプロジェクト単位で共有するための仕組みです。特定のプログラミング言語やフレームワークではありません。

使い方は、プロジェクトに `.editorconfig` という名前のテキストファイルを置き、利用するツールのEditorConfig対応機能を有効にするというものです。設定ファイルそのものは実行されず、対応ツールが読み込んで編集・保存・整形などに利用します。具体的な設定内容と導入方法は、[設定例](#editorconfig-example)と[基本の導入手順](#editorconfig-basic-setup)で解説しています。設定の導入前後で動作がどのように変わるかを確認する方法は、[設定追加前後を比較する検証手順](#editorconfig-verification)で解説しています。

## EditorConfigは何のために使うのか

例えば、同じプロジェクトのJavaScriptファイルをVisual Studio CodeとIntelliJ IDEAで編集するとします。次の表では、新しい行のインデントを入力して保存する操作を比較します。両ツールが対象の設定に対応し、ほかの整形処理が介入しない場合の説明例です。

| 使用する設定 | Visual Studio Codeでの編集結果 | IntelliJ IDEAでの編集結果 |
| --- | --- | --- |
| 個人設定のみ（VS Codeは2個・LF、IDEAは4個・CRLF） | スペース2個・LF | スペース4個・CRLF |
| 共通の `.editorconfig`（4個・LF） | スペース4個・LF | スペース4個・LF |

編集するたびに異なる空白文字や改行コードを保存すると、処理内容を変更していなくても、Gitの差分に書式の変更が現れることがあります。プロジェクト側で規則を共有すれば、開発者全員が同じエディターを使ったり、個人設定を手作業で合わせたりする必要がなくなります。

一人で開発する場合にも同じ仕組みを利用できます。プロジェクトAの `.editorconfig` にインデント幅2、プロジェクトBに幅4を指定すると、エディターの個人設定を書き換えず、開いたファイルの所属先に応じて設定を切り替えられます。

### EditorConfig、.editorconfig、対応機能の関係

[EditorConfigの公式仕様](https://spec.editorconfig.org/#terminology)では、設定を解析するCoreと、その結果をエディターへ反映するPluginを区別しています。

| 名称 | 実体と役割 |
| --- | --- |
| EditorConfig | 設定ファイルの形式と解釈方法を定義する仕様、および関連ソフトウェアのプロジェクト |
| `.editorconfig` | 編集規則をキーと値の組み合わせで記述する設定ファイル |
| EditorConfig Core | 対象ファイルのパスから設定を探索・解析し、有効な設定項目を取得する処理 |
| EditorConfig Plugin | Coreの解析結果をエディターの機能や設定に反映する処理 |
| エディター・IDE | 実際にファイルを編集・保存するアプリケーション |

CoreやPluginは別のソフトウェアとして提供される場合と、エディターに組み込まれている場合があります。全利用者がCoreを個別にインストールする必要はありません。フォーマッターやコードアナライザーも、独自の処理に設定を利用することがあります。

## .editorconfigの設定例と適用結果
{: #editorconfig-example }

説明用のプロジェクトでは、UTF-8、LF、スペース4個を共通規則とします。JavaScriptとJSONはスペース2個、Markdownは行末空白を保持し、Makefileはタブを使用する規則にします。`.editorconfig` はプロジェクトのルートディレクトリ（最上位のフォルダー）に配置します。

各設定項目の意味、指定できる値、プロジェクトに適した設定値の選び方は、[標準プロパティの意味と選択基準](#editorconfig-standard-properties)で解説しています。

```ini
root = true

[*]
charset = utf-8
end_of_line = lf
indent_style = space
indent_size = 4
insert_final_newline = true
trim_trailing_whitespace = true

[*.{js,json}]
indent_size = 2

[*.md]
trim_trailing_whitespace = false

[Makefile]
indent_style = tab
indent_size = tab
```

`[*]` はすべてのファイル名に一致する条件です。その後に書いたセクション（角括弧で始まる設定のまとまり）で特定のファイルだけ規則を変更します。例えば `[*.{js,json}]` は拡張子が `.js` または `.json` のファイルに一致します。

| 対象ファイル | インデント | 文字コード・改行 | 行末空白削除 |
| --- | --- | --- | --- |
| `src/main.py` | スペース4個 | UTF-8・LF | 有効 |
| `src/Main.java` | スペース4個 | UTF-8・LF | 有効 |
| `src/Program.cs` | スペース4個 | UTF-8・LF | 有効 |
| `src/app.js` | スペース2個 | UTF-8・LF | 有効 |
| `config.json` | スペース2個 | UTF-8・LF | 有効 |
| `README.md` | スペース4個 | UTF-8・LF | 無効 |
| `Makefile` | タブ（1段をタブ幅に合わせる） | UTF-8・LF | 有効 |
| `sample.txt` | スペース4個 | UTF-8・LF | 有効 |

表は設定の解決結果を示しています。実際の反映には各プロパティに対応したツールが必要です。上の値は説明用に選んだプロジェクト規約であり、EditorConfigの既定値でも、すべての言語で推奨される値でもありません。

## どのツール・言語・ファイルで利用できるのか

### 対応ツール

エディターやIDEで編集・保存の規則を揃える場合はEditorConfig対応機能を利用します。フォーマッターでも、対応する設定をコード整形に利用できます。ツールごとに設定を利用する処理、対応プロパティ、ファイルパスの照合方法が異なります。

| ツール | 種類 | 利用方法と処理 |
| --- | --- | --- |
| [Visual Studio Code](https://marketplace.visualstudio.com/items?itemName=editorconfig.editorconfig) | エディター | EditorConfig拡張機能を有効にし、編集・保存時に利用 |
| [Vim](https://github.com/editorconfig/editorconfig-vim) | エディター | EditorConfigプラグインを利用（同梱されている環境では有効化） |
| [Neovim](https://neovim.io/doc/user/plugins/#editorconfig) | エディター | 0.9以降の内蔵機能を利用 |
| [サクラエディタ](https://github.com/sakura-editor/sakura/releases/tag/v2.4.3) | エディター | Ver.2.4.3で内蔵の簡易対応を導入。ファイル読み込み時のインデントスタイル検出を有効にして利用 |
| [Notepad++](https://github.com/editorconfig/editorconfig-notepad-plus-plus) | エディター | EditorConfigプラグインをインストールして利用 |
| [Visual Studio](https://learn.microsoft.com/en-us/visualstudio/ide/create-portable-custom-editor-options) | IDE | 内蔵機能で編集・コードスタイルを設定 |
| [IntelliJ IDEA](https://www.jetbrains.com/help/idea/editorconfig.html) | IDE | 内蔵のEditorConfigプラグインを有効にし、コードスタイルを設定 |
| [Prettier](https://prettier.io/docs/configuration#editorconfig) | フォーマッター | 対応項目をコード整形の設定として読み込む |

ほかの対応ツールは[公式サイトの対応エディター一覧](https://editorconfig.org/#download)に掲載されています。内蔵機能で対応するツールでは追加プラグインは不要ですが、内蔵されていることと標準仕様のすべてに対応することは別です。

サクラエディタVer.2.4.3では、タイプ別設定の「支援」にある「ファイル読み込み時にインデントスタイルを検出して一時設定する」が有効な場合に `.editorconfig` を読み込みます。対応する編集項目は `indent_style`、`indent_size`、`tab_width` です。文字コードや改行コード、行末空白、最終改行の設定には対応していません。また、[Ver.2.4.3の設定解析・インデント検出の実装](https://github.com/sakura-editor/sakura/blob/v2.4.3/sakura_core/parse/DetectIndentationStyle.cpp#L76-L235)では、対象ファイルの拡張子を使って照合し、最初に一致したセクションでインデント設定を判断する実装のため、`[*]` による全ファイル指定や複数セクションに分けた規則の合成は標準仕様と同じようには動作しません。

例えば、JavaScriptとJSONにスペース2個のインデントを適用する場合、サクラエディタでも利用するには、必要な項目を同じセクションに記述します。次はこの2種類のファイルにインデント設定を適用するための独立した設定例です。

```ini
root = true

[*.{js,json}]
indent_style = space
indent_size = 2
```

この例は[共通設定例](#editorconfig-example)のすべての規則を再現するものではなく、サクラエディタの対応範囲内でインデントを指定する例です。対応範囲の詳細は[サクラエディタのEditorConfig対応に関するPR #2279](https://github.com/sakura-editor/sakura/pull/2279)に記載されています。

Notepad++のEditorConfigプラグインは、[公式READMEの対応プロパティ一覧](https://github.com/editorconfig/editorconfig-notepad-plus-plus#supported-properties)で `indent_style`、`indent_size`、`tab_width`、`end_of_line`、`trim_trailing_whitespace`、`insert_final_newline`、`charset` を対応項目として挙げています。`root` はCoreが処理します。対応する値や実際の動作についてはプラグインの実装に依存します。

### 対応言語・ファイル形式

EditorConfigの標準設定は、プログラミング言語の構文を解析するものではなく、対象ファイルのパスに対して解決されます。Python、JavaScript、TypeScript、C、C++、C#、Javaなどのソースコードのほか、HTML、CSS、JSON、YAML、XML、Markdown、拡張子のないテキストファイルにも指定できます。

したがって、ある言語の専用プラグインがなくても、エディターがテキストを扱い、対象のEditorConfigプロパティに対応していれば、共通の編集規則を利用できます。画像や実行ファイルなどをテキストに変換する機能ではありません。

ただし、PythonのインデントやMakefileのレシピ行など、空白が文法上の意味を持つ場合は言語の規則に合う設定値を選んでください。設定値を変更しても言語の文法は変わりません。ツール固有の言語別プロパティは、[標準仕様とツール独自の拡張設定](#editorconfig-tool-extensions)で解説しています。

## .editorconfigの導入方法と動作確認
{: #editorconfig-setup }

基本の導入に必要なのは、対応機能と設定ファイルです。Visual Studio Code（以下、VS Code）を例に説明しますが、内蔵機能で対応するエディターでは拡張機能のインストールは不要です。VS Codeがインストール済みで、フォルダーとファイルを作成・保存できることを前提とします。

### 基本の導入手順
{: #editorconfig-basic-setup }

1. VS CodeのActivity Barにある Extensions を開き、検索欄に `@id:editorconfig.editorconfig` と入力します。EditorConfig拡張機能を選択し、Install をクリックします。既に導入済みなら有効であることを確認します。
2. 新規の `editorconfig-demo` フォルダーを作成して File → Open Folder で開きます。Explorerでフォルダー直下に `.editorconfig` を作成し、[設定例](#editorconfig-example)の全文を貼り付け、UTF-8で保存します。既存プロジェクトへ導入する場合は、そのルートにプロジェクトの規約に合う設定を記述します。
3. 説明用フォルダーに空の `sample.txt` と `src/app.js` を作成します。`src` は先にフォルダーを作成してください。各ファイルを開き、行頭でTabキーを1回押して `hello`（`sample.txt`）または `let value = 1;`（`src/app.js`）と入力します。`sample.txt` はスペース4個、`src/app.js` はスペース2個になり、ステータスバーのインデント設定もそれぞれ4と2になることを確認します。
4. `sample.txt` の `hello` の直後にスペース2個を入力し、Enterキーを押さずに File → Save で保存します。ステータスバーでLFとUTF-8を確認します。行末のスペース2個が削除され、末尾に空の行が表示される（最終改行が追加される）ことも確認します。

意図したファイルごとの設定と保存結果が得られれば、基本の導入は終了です。共同開発では `.editorconfig` をGitで管理し、各開発者が利用するツールの対応機能を有効にします。設定だけが共有され、拡張機能が自動で導入されるわけではありません。

別のフォーマッターが同じ操作結果を生んでいる場合など、基本手順だけではEditorConfigによる変化か判定できないことがあります。EditorConfigによる変化を確認するための比較方法は、[設定追加前後を比較する検証手順](#editorconfig-verification)で解説しています。通常の利用には検証用プロファイルやVS Code専用のワークスペース設定は不要です。

### 任意：設定追加前後を比較する検証手順
{: #editorconfig-verification }

VS Codeで設定の追加前後に同じ操作を行い、EditorConfigによる変化を確認します。[基本の導入手順](#editorconfig-basic-setup)とは独立した、新しい説明用フォルダー `editorconfig-check` を使用します。既存プロジェクトの設定は変更しません。

開始条件はVisual Studio Codeがインストール済みで、拡張機能を取得できること、作業フォルダーを作成・保存できることです。設定の比較では、対象フォルダーより上のディレクトリに `.editorconfig` が存在しない場所を選んでください。

#### 1. 検証環境を作成する

任意の作業場所に `editorconfig-check` フォルダーを作成します。Visual Studio Codeの File → Open Folder でそのフォルダーを開きます。

既存の拡張機能や個人設定の影響を分離するため、左下の Manage（歯車）から Profiles を開き、New Profile を選択します。名前を `EditorConfig Check` とし、Copy from で Empty Profile を選択します。[Empty Profile](https://code.visualstudio.com/docs/configure/profiles)は個人設定や追加拡張機能をコピーしない方式です。Createで作成して使用し、現在のプロファイル名が `EditorConfig Check` であることを確認します。既存プロファイルには変更を加えません。

Command Palette（View → Command Palette）で Preferences: Open Workspace Settings (JSON) を実行し、新規フォルダーの[ワークスペース設定](https://code.visualstudio.com/docs/configure/settings)に次の内容を保存します。

```json
{
  "editor.insertSpaces": true,
  "editor.tabSize": 4,
  "editor.indentSize": "tabSize",
  "editor.detectIndentation": false,
  "editor.renderWhitespace": "all",
  "editor.formatOnSave": false,
  "editor.codeActionsOnSave": {},
  "files.autoSave": "off",
  "files.eol": "\\r\\n",
  "files.encoding": "utf8",
  "files.trimTrailingWhitespace": false,
  "files.insertFinalNewline": false,
  "files.trimFinalNewlines": false
}
```

保存先は `editorconfig-check/.vscode/settings.json` です。これは比較用のVS Code固有設定であり、通常のEditorConfig導入に必須ではありません。

| 設定の目的 | 比較の開始条件 |
| --- | --- |
| インデント | スペース4個、既存コードからの自動検出を無効化 |
| 空白の確認 | スペースやタブを可視化 |
| 保存処理 | 自動保存・自動整形・保存時コード修正を実行しない |
| ファイルの形式 | UTF-8、CRLF |
| 保存時の空白・最終改行 | 自動削除・自動追加・最終空行の削除を無効化 |

#### 2. EditorConfig対応機能を有効にする

[VS Codeの拡張機能導入手順](https://code.visualstudio.com/docs/configure/extensions/extensions)に従い、Activity Barの Extensions を開き、検索欄に `@id:editorconfig.editorconfig` と入力します。[EditorConfig拡張機能](https://github.com/editorconfig/editorconfig-vscode/tree/v0.18.1)を選択し、Install をクリックします。インストール済みの場合は有効であることを確認します。

この時点ではまだ `.editorconfig` を作成しません。拡張機能が存在するだけでは、プロジェクトの編集規則は設定されないことも確認するためです。

#### 3. 設定ファイルを作成する前の結果を確認する
{: #editorconfig-before-check }

Explorerから `sample.txt` と `src/app.js` を作成します。後者は `src` フォルダーを作成してから、その中に保存します。

- `src/app.js` の空の行頭でTabキーを1回押し、`let value = 1;` と入力して保存します。先頭にスペース4個が入り、ステータスバーのインデント幅が4であることを確認します。
- `sample.txt` に `hello` と入力してEnterキーを1回押し、2行目に `world` とスペース2個を入力します。2行目の末尾ではEnterキーを押さずに File → Save で保存します。2行目の末尾にスペース2個が残り、最終改行がないことを確認します。1行目の改行コードはCRLFです（ステータスバーもCRLF）。

ここまでの結果がワークスペース設定の値と一致することを確認してください。期待と異なる場合は、設定ファイルを追加する前に、検証用プロファイルとワークスペース設定が適用されていることを確認してください。

#### 4. .editorconfigを作成する

Explorerで `editorconfig-check` の直下に `.editorconfig` を作成します。[設定例](#editorconfig-example)のINI形式の設定全文を貼り付け、UTF-8で保存します。ファイル名の先頭のドットを含め、拡張子は追加しません。

作成後の構成は次のとおりです。

```text
editorconfig-check/
├── .editorconfig
├── .vscode/
│   └── settings.json
├── sample.txt
└── src/
    └── app.js
```

`.editorconfig` はプロジェクトの編集規則を記述するファイルです。個人の設定ファイルや拡張機能のインストール先に置く必要はありません。

#### 5. 設定追加後の結果を確認する

比較用のワークスペース設定はそのままにし、`src/app.js` と `sample.txt` を開き直します。それぞれのテスト用ファイルの内容を選択して空にし、[手順3の入力と保存操作](#editorconfig-before-check)を繰り返してください。

| 確認対象 | 追加前 | 追加後 |
| --- | --- | --- |
| `src/app.js` の新規インデント | スペース4個 | スペース2個 |
| `sample.txt` の行末スペース | 2個残る | 削除される |
| `sample.txt` の最終改行 | なし | あり |
| 保存後の改行コード表示 | CRLF | LF |
| ワークスペースの元の設定 | 上記JSON | 変更なし |

最終改行が追加された場合は、末尾に空の行が表示されます。空白文字はワークスペース設定で可視化済みです。UTF-8もステータスバーで確認できますが、この項目は追加前もUTF-8なので、表示の一致だけでEditorConfigによる文字コード変更を実証したことにはなりません。

上記の追加前後の差が確認できれば、編集設定と保存処理にEditorConfigが反映されたと判定でき、導入の確認は終了です。

検証用フォルダーとプロファイルは個人の開発環境から分離しています。作業を終える場合、または中断する場合は元のプロファイルを選び直してください。プロファイル名が元に戻ったことを確認してください。元のプロファイルの設定を復元する操作は不要です。通常のプロジェクトでは、利用するエディターの対応機能と `.editorconfig` だけを用意し、検証用の `.vscode/settings.json` をコピーする必要はありません。

## 標準プロパティの意味と選択基準
{: #editorconfig-standard-properties }

[EditorConfig仕様0.17.2の標準プロパティ一覧](https://spec.editorconfig.org/#supported-pairs)で定義されている項目は次のとおりです。`root` はセクションより前に記述する探索制御用のキーであり、ほかの項目は対象ファイルを指定するセクション内に記述します。

| プロパティ | 値 | 意味 |
| --- | --- | --- |
| `root` | `true`（停止）、`false` または省略（継続） | 上位の設定ファイルを探索するか |
| `indent_style` | `space`、`tab` | インデントに使用する空白文字 |
| `indent_size` | 正の整数、`tab` | インデント1段の列幅 |
| `tab_width` | 正の整数 | タブ文字の表示幅 |
| `end_of_line` | `lf`、`crlf`、`cr` | 改行コード |
| `charset` | `utf-8`、`utf-8-bom`、`utf-16be`、`utf-16le`、`latin1` | 文字コード |
| `trim_trailing_whitespace` | `true`、`false` | 改行直前の空白を削除するか |
| `insert_final_newline` | `true`、`false` | 保存時に最終改行を置くか |
| `spelling_language` | 2文字の言語コード、または言語-地域コード（例：`en`、`en-US`） | スペルチェックに使用する自然言語 |

すべての項目を指定する必要はありません。上位の設定から継承した値もなく、他のプロパティから導かれる値もない項目は、対応ツールの設定に委ねられます。たとえば `spelling_language` には仕様上の既定値がなく、プログラミング言語や文字コードを指定する項目でもありません。

### root：プロジェクト外の設定を読み込むか

プロジェクト内で規則を完結させるなら、ルートの設定に `root = true` を指定します。これより上位のディレクトリに別の設定があっても読み込みません。上位の共通規則を引き継ぐ必要がある場合は、`root = true` を指定せず探索を継続させます。下位ディレクトリへの適用を禁止する指定ではありません。

### インデント：スペースとタブの違い

スペースは空白文字の個数で幅が決まります。タブはタブ文字を保存し、エディターの表示設定に従って次のタブ位置まで表示します。プロジェクトの規約に合わせて選択します。Makefileの標準的なレシピ行（ビルド時に実行するコマンドの行）のようにタブが文法上必要な場合、スペースで代用できないため、ファイル別にタブを指定します。ただし、GNU Makeで `.RECIPEPREFIX` を指定した場合は別の文字をレシピ行の先頭に利用できます。

| 行頭から1段字下げする設定 | 保存される文字（仕様上の例） |
| --- | --- |
| `indent_style = space`、`indent_size = 4` | スペース4個 |
| `indent_style = tab`、`indent_size = 4`、`tab_width = 4` | タブ1個 |
| `indent_style = tab`、`indent_size = 4`、`tab_width = 8` | スペース4個 |

最後の例では、タブ1個では必要な4列を超えるためスペースで埋めます。タブ指定はインデントに可能な限りタブを使う規則であり、必ずタブだけを挿入するという意味ではありません。

`tab_width` は通常、数値で指定した `indent_size` から決まります。`indent_size = tab` の場合は、明示したタブ幅、またはエディター側のタブ幅に1段分を合わせます。個々のキー操作がこの規則どおりに動くかはツールの対応に依存します。

設定例の4個と2個は、言語別に異なる規約を説明するための値です。既存のコーディング規約、例えばPythonプロジェクトで [PEP 8](https://peps.python.org/pep-0008/#indentation) を採用するなら、インデント1段にスペース4個を指定します。

### 改行コードと文字コード

改行コードは行の区切り方、文字コードは文字をバイト列として保存する方法です。この二つは独立して選択します。

| 改行コード | UTF-8での改行のバイト列 | 選択条件 |
| --- | --- | --- |
| LF | `0A` | LFを共通規約とするプロジェクト |
| CRLF | `0D 0A` | CRLFを要求する仕様・既存規約 |
| CR | `0D` | CRを要求する入出力仕様 |

例えばUTF-8で `hello` の末尾に改行を置く場合、LFなら最後の2バイトは `6F 0A`、CRLFなら最後の3バイトは `6F 0D 0A` です。OSだけではなく、利用ツールやファイルを受け取るシステムの要求に合わせます。

文字コードの設定例では、日本語を含むUnicodeのテキストを扱い、BOM（ファイル先頭の識別用バイト列）を付けないUTF-8を採用します。`utf-8-bom` はBOMを要求する外部仕様がある場合、UTF-16やLatin-1はその形式を必要とする入出力仕様がある場合に選択します。EditorConfig仕様はUTF-8 BOM付きの使用を推奨していません。既存ファイルを異なる文字コードで開くことと、内容を正しくデコードして別の文字コードで保存することは別の操作です。

### 行末空白と最終改行

`trim_trailing_whitespace = true` は不要な行末空白を取り除く指定です。ただし、[CommonMark仕様](https://spec.commonmark.org/0.31.2/#hard-line-breaks)では、行末のスペース2個以上が強制改行を表すことがあります。そのため設定例ではMarkdownだけ `false` とし、意味を持つ空白を残します。

`insert_final_newline = true` は非空のファイルの最後の行も改行で終わらせる指定です。最終行に内容がある状態で別のファイルを連結する場合、改行がなければ次のファイルの先頭が同じ行に続くため、行を区切る規約を共有する意味があります。

| 設定 | 内容があるファイルの保存時に要求する結果（標準仕様） |
| --- | --- |
| `insert_final_newline = true` | 末尾を改行で終える |
| `insert_final_newline = false` | 末尾を改行で終えない |

空ファイルには `true` でも改行を追加しません。なお、標準仕様と個々の製品の実装は区別する必要があります。VS Code拡張機能v0.18.1の [InsertFinalNewline.ts](https://github.com/editorconfig/editorconfig-vscode/blob/v0.18.1/src/transformations/InsertFinalNewline.ts) は `false` の場合に処理を行わない実装であり、既存の末尾改行を削除する動作は保証されません。

## ファイル別・ディレクトリ別の設定方法

同じ設定ファイルの中でファイル別に規則を変えるならセクションを追加します。特定ディレクトリの担当範囲だけで異なる規則を管理するなら、そのディレクトリ内に別の `.editorconfig` を置く方法もあります。両者で同じファイルに同じ設定値を指定した場合、解決結果は一致します。

### ファイルパスを指定するセクション

角括弧内にはglob（ファイルパスを照合するパターン）を記述します。

| セクション | 一致する例 |
| --- | --- |
| `[*]` | `sample.txt`、`src/app.js` |
| `[*.js]` | `app.js`、`src/app.js` |
| `[*.{js,json}]` | `src/app.js`、`config.json` |
| `[src/*.js]` | `src/app.js`（`src/sub/app.js` は対象外） |
| `[src/**.js]` | `src/app.js`、`src/sub/app.js` |
| `[/config.json]` | 設定ファイルと同じディレクトリの `config.json` |

スラッシュを含まないパターンは下位ディレクトリのファイル名にも一致します。スラッシュを含む場合は `.editorconfig` がある位置を基準にパスを照合します。Windowsでも区切り文字には `/` を使います。ファイルパスのパターンは大文字・小文字を区別します。

設定ファイルはINIに似た形式です。`.editorconfig` 自体はUTF-8で、LFまたはCRLFを使って保存します。これは設定対象のファイルに指定する `charset` や `end_of_line` の値とは別の条件です。`root` を除く設定はセクションの下に記述します。コメントは `#` または `;` で始まる独立した行に記述し、設定値の後ろには書きません。

### 下位ディレクトリで上書きする

[共通設定例](#editorconfig-example)を維持し、`src` 内のJavaScriptだけインデント幅を8に変えるとします。ルートの設定ファイルに次のセクションを末尾へ追加する方法が一つです。

```ini
[src/**.js]
indent_size = 8
```

別の方法は、ルートのファイルをそのままにして `editorconfig-demo/src/.editorconfig` に次の内容を記述することです。

```ini
[*.js]
indent_size = 8
```

どちらか一方を選択してください。両方の例で `src/app.js` の幅は2から8になります。`src/config.json` は2、ルートの `sample.txt` は4のままです。変更していない文字コードや改行コードも引き継ぎます。設定を一か所で管理したいなら前者、ディレクトリ側でその規則を管理したいなら後者を使います。

### 省略とunsetの違い

下位の設定で項目を省略すると、上位の設定値が維持されます。`unset` を指定すると、上位で指定された同じ項目の効果を取り除きます。

例えばルートの設定で `indent_size = 2` が適用される `src/app.js` に対して、下位の `src/.editorconfig` の `[*.js]` で次のいずれかを設定するとします。

| 下位の指定 | 解決結果 |
| --- | --- |
| `indent_size` の記述なし | 上位の幅2を引き継ぐ |
| `indent_size = 8` | 幅8に上書きする |
| `indent_size = unset` | 上位のインデント幅の指定を解除する |

解除した項目に対応するエディターの設定や、残っている関連プロパティによる動作はツールに依存します。`unset` は必ず幅4に戻す指定ではありません。

## 設定の探索・解析・適用の仕組み

EditorConfigの処理は、設定の探索と合成、そして各ツールによる反映の二段階に分かれます。設定ファイル同士の優先順位と、エディター・フォーマッター独自設定との優先順位を同じものとして扱わないことが必要です。

### .editorconfig同士の優先順位

例えば `editorconfig-demo/src/app.js` を開き、ルートと `src` に設定ファイルがある場合です。

| 処理順 | 読み取り対象・結果 |
| --- | --- |
| 探索開始 | `src/app.js` の親ディレクトリ `src` を調べる |
| 上位の探索 | `editorconfig-demo` の設定を調べる。ここで `root = true` を発見し、それより上は調べない |
| 上位設定の合成 | ルートの `[*]` の幅4を取得し、後続の `[*.{js,json}]` によって幅2へ上書き |
| 下位設定の合成 | `src/.editorconfig` の `[*.js]` によって幅8へ上書き |
| 解析結果 | インデント幅8、スペース、UTF-8、LFなどを対応機能へ渡す |

[EditorConfigの公式仕様で定められたファイル処理](https://spec.editorconfig.org/#file-processing)では、探索は近いディレクトリから上へ進みますが、設定の合成では遠いディレクトリから近いディレクトリへとプロパティごとに上書きします。同じファイルの中では対象に一致する後のセクションが優先されます。特定の拡張子を指定したセクションが常に優先されるわけではありません。

### 各ツールに設定が反映される仕組み

解析された設定をどのように反映するかは、利用するツールが決めます。

| 処理主体 | 参照する設定 | 実行する処理 |
| --- | --- | --- |
| エディター | 解析されたEditorConfig設定と製品固有設定 | 編集オプションの変更、保存時の処理 |
| フォーマッター | 対応するEditorConfig設定と独自の整形設定 | コードを解析して整形 |
| コードアナライザー | 対応する診断規則 | 規則違反を検出 |

実際の保存時にこれらがどの順序で実行されるかは、エディターやフォーマッターの統合方法、設定によって異なります。

例えばVS CodeのEditorConfig拡張機能v0.18.1では、次の処理が実装されています。

- 編集対象の切り替えを [`DocumentWatcher`](https://github.com/editorconfig/editorconfig-vscode/blob/v0.18.1/src/DocumentWatcher.ts) が検知します。[`resolveCoreConfig`](https://github.com/editorconfig/editorconfig-vscode/blob/v0.18.1/src/api.ts) が対象パスを npmパッケージの `editorconfig.parse(fileName)` に渡します。
- `fromEditorConfig` が解析結果をVS Codeのインデント関連オプションに変換し、`applyTextEditorOptions` が反映します。
- `handleDocumentEncoding` が `charset` をVS Codeの文字コード指定に変換し、対応する値で、現在の文字コードと異なり、未保存の変更がない場合に対象文書を開き直します。
- 保存前イベントでは改行コード、行末空白、最終改行に対応する処理を実行します。

VS Codeの `files.trimTrailingWhitespace = true` が有効な場合、EditorConfig側の `trim_trailing_whitespace = false` ではその削除を阻止できないという制約が[拡張機能のREADME](https://github.com/editorconfig/editorconfig-vscode/blob/v0.18.1/README.md#known-issues)に記載されています。Markdownの空白を残したい場合は、VS Code側の該当設定も無効にする必要があります。[行末空白を処理する実装](https://github.com/editorconfig/editorconfig-vscode/blob/v0.18.1/src/transformations/TrimTrailingWhitespace.ts)でも、この制約を確認できます。

## 標準仕様とツール独自の拡張設定
{: #editorconfig-tool-extensions }

[EditorConfigの標準プロパティ](https://spec.editorconfig.org/#supported-pairs)は対応する複数のツールで共有するための規則です。製品独自のプロパティは、その製品が備える編集・整形・診断機能を設定するための規則です。同じファイルに記述できますが、すべての製品で同じ意味を持つわけではありません。

| プロパティの例 | 定義元・利用先 | 設定対象 |
| --- | --- | --- |
| `indent_size`、`charset`、`spelling_language` | EditorConfig標準仕様 | インデント、文字コード、スペルチェック言語 |
| `max_line_length` | 対応ツールによる拡張（Prettierなど） | 行の幅など |
| `dotnet_naming_*` | .NET | 命名規則 |
| `csharp_style_var_for_built_in_types` | .NET | C#の型宣言のスタイル |
| `ij_visual_guides`、`ij_java_blank_lines_after_imports` | [JetBrains](https://www.jetbrains.com/help/idea/editorconfig.html) | IDEのガイド表示やJavaの空行の規則 |

`max_line_length` はPrettierなどが利用する設定ですが、EditorConfig仕様0.17.2の標準項目一覧には含まれていません。

例えば、次のセクションは標準のインデント設定と.NET固有のスタイル設定を組み合わせた例です。

```ini
[*.cs]
indent_size = 4
csharp_style_var_for_built_in_types = true
```

前者は対応エディターでインデント幅として利用されます。後者はC#の組み込み型の変数宣言で、例えば `int count = 1;` より `var count = 1;` を優先する[.NETのコードスタイル設定](https://learn.microsoft.com/en-us/dotnet/fundamentals/code-analysis/style-rules/ide0007-ide0008)です。設定だけでは既存コードが書き換えられたり、ビルドが失敗したりするわけではなく、対応するアナライザー、診断の重大度、整形・検査の実行条件によって結果が決まります。

Coreは構文上有効な未知のキーも解析結果に含めます。一方、Pluginは認識できないキーや未対応の値を無視します。したがって拡張設定を同じファイルに書いても、他のツールがその設定を理解するとは限りません。

## エディター固有設定・フォーマッター・リンターとの違い

異なるツール間で編集規則を共有する場合はEditorConfigを使い、特定製品だけの設定には製品固有の設定を使います。コードの構文に基づく整形にはフォーマッター、コードの問題や規則違反の検出にはリンターを利用します。共通する設定があっても、処理の目的は異なります。

| 比較対象 | 役割 | 設定・処理の例 |
| --- | --- | --- |
| EditorConfig | ファイル別の規則の共有 | `indent_size = 2` |
| エディター固有設定 | 特定製品の編集やUIの設定 | VS Codeの `editor.tabSize` |
| フォーマッター | コードの構文を解析して整形 | Prettierによる空白・引用符の整形 |
| リンター | 規則違反や問題を検出（規則によって修正も可能） | ESLintによる未使用変数の検出 |

同じエディターで個人設定とEditorConfigが同じインデント幅・空白文字を指定し、ほかの条件も同じなら、新規入力時の結果は一致します。相違点は設定の保存先と適用範囲です。VS Codeのワークスペース設定もプロジェクトで共有できますが、IntelliJ IDEAがそのファイルを同じように読み込むわけではありません。EditorConfigを使う理由は、対応する別製品間でも共通の規則を利用できることです。

### EditorConfigとPrettierを組み合わせる

新規入力や保存時の基本的な空白を揃える目的なら、EditorConfig対応機能で扱えます。既存コードの内部の空白や構文上の配置まで揃える場合は、Prettierなどのフォーマッターが必要です。Prettierは一部のEditorConfig設定を取り込みますが、独自設定が同じ項目を指定していれば独自設定が優先されます。

以下は[共通設定例](#editorconfig-example)だけが存在する状態で、`src/app.js` に既に保存されたコードを処理する説明例です。下位のインデント幅8の設定は適用していません。

入力コード：

```javascript
function createItem(){
return {name:"pen",price:100};
}
```

EditorConfig対応機能だけで保存し、構文に基づく整形を行わない場合、関数内部の字下げやコロンの周囲は変わりません。Prettierでフォーマットすると、セミコロン・引用符などは既定のPrettier設定を使用する条件で次の出力になります。

```javascript
function createItem() {
  return { name: "pen", price: 100 };
}
```

さらに、同じプロジェクトのルートに次の `.prettierrc` を追加したとします。

```json
{
  "tabWidth": 4
}
```

同じ入力をPrettierでフォーマットした結果は次のようになります。

```javascript
function createItem() {
    return { name: "pen", price: 100 };
}
```

Prettierが既にローカルに導入されている場合は、上記の入力コードを `src/app.js` に保存し、プロジェクトのルートで次を実行すると整形結果を確認できます。

```bash
npx prettier src/app.js
```

`src/app.js` は整形対象のパスです。`--write` を付けていないので、ファイルを変更せず、整形したコードを標準出力に表示します。`.prettierrc` を追加する前と追加した後で同じコマンドを実行すれば、同じ入力に対する2個と4個のインデントの差を比較できます。

新規入力では幅2、フォーマット時には幅4となるのは、異なる処理主体が異なる設定を採用するためです。共通の幅で整形したい場合は、Prettier側で重複して指定せずEditorConfigの値を利用するか、両方の値を一致させます。

| EditorConfigの項目 | Prettierへの反映 |
| --- | --- |
| `indent_style` | `useTabs` |
| `indent_size`、`tab_width` | `tabWidth`（スペース使用時は数値の `indent_size` を優先。タブ使用時は `tab_width` を使用） |
| `end_of_line` | `endOfLine` |
| `max_line_length` | `printWidth`（折り返しの目安であり、厳密な最大行長ではない） |
| `charset`、`insert_final_newline` | 対応する変更可能なPrettierオプションはない |
| `trim_trailing_whitespace` | 同等のオプションはない。文字列内の空白などは構文に応じて扱う |
| `spelling_language` | 対応するオプションはない |

表は[Prettierの公開オプション](https://prettier.io/docs/options)と、3.10.2の[設定変換の公式実装](https://github.com/prettier/prettier/blob/3.10.2/src/config/editorconfig/editorconfig-to-prettier.js)に基づきます。標準仕様ではインデント1段の幅とタブの表示幅を別々に指定できますが、Prettierでは一つの `tabWidth` に変換されるため、両者が異なる設定の全てをそのまま再現することはできません。

[Prettierの設定ファイルに関する公式ドキュメント](https://prettier.io/docs/configuration#editorconfig)によると、通常のPrettier CLIはEditorConfig設定を読み込みますが、プロジェクトのルートより上には探索しません。JavaScript APIを直接利用する場合は、[`prettier.resolveConfig(filePath, { editorconfig: true })`](https://prettier.io/docs/api#prettierresolveconfigfileurlorpath--options) でEditorConfigも含めて設定を解決し、その結果を `prettier.format` のオプションに渡します。整形APIを呼び出すだけでCLIと同じ設定解決が自動的に行われるわけではありません。

### EditorConfigとリンターを組み合わせる

EditorConfigは共通設定を記述する仕組みであり、リンターはコードを解析して問題を検出する処理です。[Prettierの公式ドキュメントでも、フォーマッターとリンターの役割を区別しています](https://prettier.io/docs/comparison.html)。例えば、JavaScriptモジュールに `const unused = 1;` という宣言があり、参照もエクスポートもされていないとします。

対象のJavaScriptファイルがESLintの検査範囲内にあり、[`no-unused-vars`](https://eslint.org/docs/latest/rules/no-unused-vars) が有効で、この変数を除外する指定がなければ未使用変数として診断されます。標準のEditorConfigプロパティだけではこの診断は行われません。インデントや改行コードの規則を共有することと、コードの問題を検出することは別です。

## EditorConfigで実現できること・できないこと

`.editorconfig` を置くだけで、既存のソースコード全体を書き換えたり、規則に反する変更を拒否したりするわけではありません。どの段階で何を保証したいのかに応じて必要な処理が異なります。

| 目的 | 必要な構成・処理 |
| --- | --- |
| 規則を定義・共有する | `.editorconfig` を配置・共有 |
| 編集・保存に規則を反映する | 対応エディター・Plugin |
| 既存コードを整形する | 対応する整形機能の実行 |
| 規則違反を検出する | 対応する検査・診断機能の実行 |
| 規則に違反したコミットを拒否する | 検査結果に応じて失敗するコミット用のGitフックなど |
| 規則に違反したPRの統合を禁止する | CIの検査と、失敗時にマージを拒否する条件 |

例えば、Prettierをローカルに導入済みのプロジェクトでは、ルートディレクトリから次のコマンドを実行して、対応するEditorConfig設定とPrettier固有設定を反映した整形結果に `src/app.js` が一致するか検査できます。

```bash
npx prettier src/app.js --check
```

[PrettierのCLI仕様](https://prettier.io/docs/cli#--check)で定義されている `--check` はファイルを書き換えずに整形済みかを検査するオプションです。終了コード0は整形済み、1は整形が必要、2はPrettierのエラーを表します。これはPrettierが対応するファイル形式・整形規則に対する検査であり、EditorConfigの全プロパティへの適合を検査するものではありません。Gitやコンパイラーが一般にEditorConfig設定を解釈するわけでもありません。

## まとめ

EditorConfigは、特定のエディターやプログラミング言語に依存せず、基本的な編集規則をプロジェクト単位で共有する仕組みです。

プロジェクトの規約に従って `.editorconfig` を作成し、利用するツールが対象プロパティに対応していることを確認します。ファイル別の規則はセクション、ディレクトリ別に管理する規則は下位の設定ファイルで指定できます。

規則の定義と実際の処理は別なので、既存コードの整形や規則違反の検査が必要なら、対応する機能を併用します。標準設定と製品固有の拡張設定、各ツールの優先順位を区別することで、複数の開発環境で同じ規約を利用できます。

## 参考資料

2026年12月12日・13日に確認した公式資料と、VS Code拡張機能v0.18.1およびPrettier 3.10.2の実装に基づく説明です。操作手順・比較出力は記載した条件における期待結果であり、すべての製品のGUI操作やフォーマット処理を実測したものではありません。

- [EditorConfig公式サイト](https://editorconfig.org/)
- [EditorConfig Specification 0.17.2](https://spec.editorconfig.org/)
- [EditorConfig for Visual Studio Code — v0.18.1](https://github.com/editorconfig/editorconfig-vscode/tree/v0.18.1)
- [Visual Studio — Define consistent coding styles with EditorConfig](https://learn.microsoft.com/en-us/visualstudio/ide/create-portable-custom-editor-options)
- [IntelliJ IDEA — EditorConfig](https://www.jetbrains.com/help/idea/editorconfig.html)
- [EditorConfig Vim plugin](https://github.com/editorconfig/editorconfig-vim)
- [Neovim — Builtin plugin: editorconfig](https://neovim.io/doc/user/plugins/#editorconfig)
- [サクラエディタ Ver.2.4.3 — リリース情報](https://github.com/sakura-editor/sakura/releases/tag/v2.4.3)
- [サクラエディタ Ver.2.4.3 — EditorConfigの実装](https://github.com/sakura-editor/sakura/blob/v2.4.3/sakura_core/parse/DetectIndentationStyle.cpp)
- [EditorConfig Notepad++ Plugin](https://github.com/editorconfig/editorconfig-notepad-plus-plus)
- [.NET code-style rule options](https://learn.microsoft.com/en-us/dotnet/fundamentals/code-analysis/code-style-rule-options)
- [Prettier — Configuration File](https://prettier.io/docs/configuration)
- [Prettier — API](https://prettier.io/docs/api)
- [Prettier — CLI](https://prettier.io/docs/cli)
