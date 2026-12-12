---
layout: post
title: "EditorConfigとは何か？ .editorconfigの役割・対応ツール・使い方"
date: 2026-12-12
description: "EditorConfigの仕組み、対応するエディターやファイル形式、設定項目、適用範囲、フォーマッターとの違いを具体例で解説します。"
categories:
  - 開発環境・開発ツール
tags:
  - EditorConfig
  - Visual Studio Code
  - コーディング規約
---

EditorConfigは、インデント（行頭の字下げ）、改行コード、文字コードなどの編集規則を、異なるエディターやIDE（統合開発環境）間で共有するための仕様と関連ソフトウェアです。`.editorconfig` は、その規則を記述する設定ファイルの名前です。

特定のプログラミング言語やフレームワーク専用ではありません。Python、JavaScript、C#、Javaなどのソースコードだけでなく、JSON、YAML、Markdownなどのテキストファイルにも適用できます。ただし、設定を読み込んで実際に反映するのは対応エディターやツールです。

例えば、共通のインデントをスペース4個、JavaScriptとJSONだけをスペース2個とするプロジェクトでは、プロジェクトのルートディレクトリに次の `.editorconfig` を配置します。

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
```

これは説明用のプロジェクトで採用する設定例であり、EditorConfigがすべてのプロジェクトに指定している既定値ではありません。既に言語やプロジェクトの規約が定められている場合は、その規約に合う値を指定します。

## どのツールで利用できるのか

EditorConfigを内蔵しているエディターでは追加インストールが不要です。拡張機能で対応するエディターでは、その拡張機能を有効にしてから同じ設定ファイルを利用します。

| ツール | 利用条件・対応方法 |
| --- | --- |
| Visual Studio Code | [EditorConfig拡張機能](https://marketplace.visualstudio.com/items?itemName=editorconfig.editorconfig)をインストールして有効にする |
| Visual Studio | 内蔵のEditorConfig対応を有効にする |
| IntelliJ IDEA | 内蔵のEditorConfigプラグインを有効にする |
| Neovim | 0.9以降の内蔵機能を利用する（既定で有効） |
| Prettier | フォーマッターが対応する設定を読み込む |

ほかの対応ツールについては、[EditorConfig公式サイトの対応エディター一覧](https://editorconfig.org/#download)を参照してください。

対応しているツールでも、利用できるプロパティや適用時点は一致するとは限りません。例えば、Visual Studio CodeのEditorConfig拡張機能はインデント関連の設定を編集時に、改行コードや末尾空白などの設定を保存時に反映します。一方、Prettierはフォーマット処理の設定として一部のプロパティを読み込みます。

## どの言語・ファイルに使えるのか

標準のインデントや改行コードの設定は、プログラミング言語の文法ではなく、ファイルのパスや名前を条件にして適用します。そのため、同じエディターで複数の言語を扱う場合でも、一つの設定ファイルに共通規則とファイル別の規則を記述できます。

冒頭の設定例をそのまま利用した場合、次のようになります。

| ファイル | インデント | 改行コード | 保存時の行末空白削除 |
| --- | --- | --- | --- |
| `src/main.py` | スペース4個 | LF | 有効 |
| `src/Main.java` | スペース4個 | LF | 有効 |
| `src/Program.cs` | スペース4個 | LF | 有効 |
| `src/app.js` | スペース2個 | LF | 有効 |
| `config.json` | スペース2個 | LF | 有効 |
| `README.md` | スペース4個 | LF | 無効 |
| `sample.txt` | スペース4個 | LF | 有効 |

ここで示すのは設定の解決結果です。すべてのエディターで実測した保存結果ではありません。

ファイル名に拡張子がない場合でも、パスがセクションの条件に一致すれば設定の対象です。画像や実行ファイルなどのバイナリファイルをテキストに変換する機能ではありません。また、PythonやMakefileなど、空白自体に文法上の意味があるファイルでは、その言語の規則に適合した設定が必要です。

C#の命名規則を指定するVisual Studioの [`dotnet_naming_*`](https://learn.microsoft.com/en-us/dotnet/fundamentals/code-analysis/style-rules/naming-rules) や、IntelliJ IDEAの [`ij_*`](https://www.jetbrains.com/help/idea/editorconfig.html) など、ツール独自の拡張プロパティも存在します。これらは標準の編集規則とは異なり、対応していないツールでは適用されません。

## .editorconfigの導入手順

ここではVisual Studio Codeを使用し、新規の説明用フォルダー `editorconfig-demo` で冒頭の設定を試します。Visual Studio Codeがインストール済みで、フォルダー内のファイルを作成・保存できることが前提です。既にEditorConfigに対応したエディターを利用している場合は、拡張機能の導入を省略し、設定ファイルの作成から進めます。

### 1. 対応する拡張機能を有効にする

Visual Studio CodeのActivity Barにある Extensions を開き、検索欄に `@id:editorconfig.editorconfig` と入力します。

EditorConfig拡張機能を選択し、Install をクリックします。既にインストール済みの場合は再インストールせず、有効であることを確認します。

参考：[Visual Studio Code公式の拡張機能導入手順](https://code.visualstudio.com/docs/configure/extensions/extensions)、[EditorConfig拡張機能の対応プロパティ](https://github.com/editorconfig/editorconfig-vscode/blob/v0.18.1/README.md#supported-properties)

### 2. 設定ファイルを作成する

任意の作業場所に新規フォルダー `editorconfig-demo` を作成し、Visual Studio Codeの File → Open Folder で開きます。

Explorerでフォルダー直下に `.editorconfig` を作成し、冒頭のINI形式の設定例を貼り付けて保存します。ファイル名の先頭のドットを含め、拡張子を追加せず、UTF-8で保存します。

続けて、同じフォルダー内に空の `sample.txt` と `src/app.js` を作成します。後者は先に `src` ディレクトリを作成してから、その中に保存します。

```text
editorconfig-demo/
├── .editorconfig
├── sample.txt
└── src/
    └── app.js
```

`.editorconfig` はプロジェクトの設定です。個人のエディター設定ファイルや拡張機能のインストール先に置くのではなく、設定を適用したいファイルの親ディレクトリに置きます。

### 3. 適用結果を確認する

この例では、保存時に別のフォーマッターやコード修正機能が実行されない状態を前提とします。既存の開発環境でそれらの処理を利用している場合は、別のプロファイルなど、設定が競合しない環境で試してください。

- 空の `sample.txt` を開き、行頭でTabキーを押して `hello` と入力します。先頭にスペース4個が入り、インデント設定は Spaces: 4 となることを確認します。
- `src/app.js` にも同じ入力操作を行います。JavaScript用の設定が優先され、スペース2個になることを確認します。
- `sample.txt` の `hello` の直後にスペースを追加し、Enterキーを押さずに File → Save で保存します。行末のスペースが除去され、ファイル末尾に改行が追加されることを確認します。改行コードの表示はLF、文字コードはUTF-8です。

行末の空白やタブは、必要に応じて Command Palette の Toggle Render Whitespace で可視化します。表示を一時的に変更した場合は、確認後に同じコマンドで元の表示状態に戻します。最終改行は末尾に空の行が表示されることでも確認できます。

以上の結果が得られれば、ファイルごとの編集規則が適用され、保存時に指定した処理が実行されていることを確認できたため、導入手順は完了です。

複数人で開発する場合は、この `.editorconfig` をソースコードとともにGitで管理します。別の開発者も対応するエディターで同じファイルを開けば、同じ規則を参照できます。拡張機能そのものがGitによって自動インストールされるわけではありません。

## 設定項目の意味

冒頭の設定は、テキストファイルの編集に共通する規則を定義し、JavaScriptとJSONでインデント幅を変更する例です。

| プロパティ | 指定できる値 | 設定の意味 |
| --- | --- | --- |
| `root` | `true` | これより上のディレクトリの設定を検索しない |
| `indent_style` | `space`、`tab` | インデントにスペースまたはタブを使用する |
| `indent_size` | 整数、`tab` | インデント1段の幅 |
| `tab_width` | 整数 | タブ文字を表示する列幅 |
| `end_of_line` | `lf`、`crlf`、`cr` | 改行コード |
| `charset` | `utf-8`、`utf-8-bom`、`utf-16be`、`utf-16le`、`latin1` | ファイルの文字コード |
| `trim_trailing_whitespace` | `true`、`false` | 改行直前の空白を除去するか |
| `insert_final_newline` | `true`、`false` | ファイル末尾の改行の有無 |

これらのほか、仕様0.17.2ではスペルチェックに使用する自然言語を指定する `spelling_language` も定義されています。プログラミング言語や文字コードを選択するプロパティではありません。

すべての項目を記述する必要はありません。指定しない項目はエディターなどの設定に委ねられます。`tab_width` は通常 `indent_size` から決まるため、異なる幅が必要なときに指定します。

### インデント幅とタブ文字の違い

`indent_style` は実際に挿入する空白文字の種類を指定し、`indent_size` は1段のインデントに必要な列幅を指定します。スペース4個と幅4のタブ1個は画面上で同じように見える場合がありますが、保存される文字は異なります。

例えば、空の行頭から1段だけ字下げする場合は次のようになります。

| 設定 | 保存するインデント文字 |
| --- | --- |
| `indent_style = space`、`indent_size = 4` | スペース4個 |
| `indent_style = tab`、`indent_size = 4`、`tab_width = 4` | タブ1個 |
| `indent_style = tab`、`indent_size = 4`、`tab_width = 8` | スペース4個（仕様上の1段分） |

最後の例では、タブ1個を入れると必要な4列を超えるため、タブを使用できずスペースで埋めます。実際の編集操作がこの規則に従うかはツールの対応に依存します。プロジェクトがタブを要求する場合は、インデント幅とタブ幅の関係も確認します。

### 改行と文字コード

UTF-8ではLFは1バイトの改行文字（16進数で0A）、CRLFはCRとLFの組み合わせ（0D 0A）です。例えばUTF-8の `hello` を1行保存する場合、最終改行ありのLFは末尾が `6F 0A`、CRLFは `6F 0D 0A` になります。CRLFはWindowsで使用されてきた改行形式ですが、OSだけで選択せず、プロジェクトの規約を統一します。

文字コードは、文字をファイル内のバイト列として保存する規則です。冒頭の例ではUTF-8を採用しています。特定の入出力仕様で別の文字コードを要求されるファイルは、ファイル別の設定を定義します。

Markdownでは行末のスペース2個以上が強制改行を表す場合があります（[CommonMark仕様](https://spec.commonmark.org/0.31.2/#hard-line-breaks)）。このため設定例では `[*.md]` で空白削除を無効にしています。ただし、Visual Studio Codeの `files.trimTrailingWhitespace` が有効な場合など、別の機能が空白を削除することがあります。[拡張機能の既知の制約](https://github.com/editorconfig/editorconfig-vscode/blob/v0.18.1/README.md#known-issues)も参照してください。

## どの設定ファイルが読み込まれるのか

EditorConfigの標準的な処理は、開いているファイルのディレクトリから親ディレクトリに向かって設定ファイルを探し、対象のファイルパスに一致する規則を合成するものです。プロジェクトのルートに一つ置く場合も、下位のディレクトリに追加する場合も、同じ仕組みで解決されます。

- 検索は対象ファイルの親ディレクトリから開始します。
- ファイルシステムのルートに到達するか、セクションより前に `root = true` がある設定ファイルを見つけるまで検索します。その設定ファイルも読み込み対象です。
- 遠いディレクトリの規則から近いディレクトリの規則へと、プロパティ単位で上書きします。
- 同じ設定ファイル内では、対象に一致するセクションのうち後に書かれた規則が同じプロパティを上書きします。

### ファイル名・パスによる適用範囲

セクション名の角括弧内にはglob（ワイルドカードによるファイルパスの照合パターン）を指定します。

| セクション | 一致するファイルの例 |
| --- | --- |
| `[*]` | `sample.txt`、`src/app.js` |
| `[*.js]` | `app.js`、`src/app.js` |
| `[*.{js,json}]` | `src/app.js`、`config.json` |
| `[src/*.js]` | `src/app.js`（`src/sub/app.js`には一致しない） |
| `[src/**.js]` | `src/app.js`、`src/sub/app.js` |
| `[/config.json]` | 設定ファイルと同じディレクトリの `config.json` |

パターン内にスラッシュがない場合は、下位ディレクトリのファイル名にも一致します。パターンにスラッシュがある場合は、その `.editorconfig` の位置を基準にパスを照合します。Windowsでもパターンの区切りには `/` を使用します。

設定ファイルはINIに似た形式です。`root` を除く設定項目はセクションの下に記述します。コメントは `#` または `;` で始まる独立した行に記述します。設定値の後ろにコメントを書いても、現行仕様ではコメントとして扱われません。

### 下位ディレクトリで設定を変更する例

冒頭の設定に加えて、`src` ディレクトリに別の `.editorconfig` を作成し、JavaScriptだけインデント幅を8に変更するとします。

```ini
[*.js]
indent_size = 8
```

保存先は `editorconfig-demo/src/.editorconfig` です。ここでは `root = true` を指定しません。上位の設定から文字コードや改行コードなどの共通規則を引き継ぐためです。

| ファイル | 追加前のインデント幅 | 追加後のインデント幅 |
| --- | --- | --- |
| `src/app.js` | 2 | 8 |
| `src/config.json` | 2 | 2 |
| `sample.txt` | 4 | 4 |

`src/app.js` のインデント幅だけが変更され、スペースによる字下げやLFなど、下位で上書きしなかった設定は維持されます。上位から継承した個別の項目を適用対象から外したい場合は、対応するプロパティに `unset` を指定します。これは別の数値を指定するのではなく、以前に設定されたそのプロパティの効果を取り除く値です。

参考：[EditorConfig仕様 — Glob Expressions / File Processing / Supported Pairs](https://spec.editorconfig.org/)

## 実際に誰がファイルを読み込んで処理するのか

`.editorconfig` は設定データであり、スクリプトや実行プログラムではありません。EditorConfig仕様では、設定を解析するCoreと、解析結果をエディターへ反映するPluginの役割が区別されています。これらの機能がエディターに内蔵されている場合もあります。

例えばVisual Studio CodeのEditorConfig拡張機能では、公開リリースv0.18.1の実装で以下の処理が行われます。

- `DocumentWatcher` が編集対象の切り替えを検知します。
- `resolveCoreConfig` が対象ファイルのパスを取得し、npmパッケージの `editorconfig.parse(fileName)` に渡します。
- `fromEditorConfig` が解析されたインデント設定をVisual Studio Codeの編集オプションに変換し、`applyTextEditorOptions` がエディターに設定します。
- 保存前イベントでは、改行コード、末尾空白、最終改行に対応する処理が実行されます。

根拠：[api.ts（設定解析と変換）](https://github.com/editorconfig/editorconfig-vscode/blob/v0.18.1/src/api.ts)、[DocumentWatcher.ts（イベントと保存処理）](https://github.com/editorconfig/editorconfig-vscode/blob/v0.18.1/src/DocumentWatcher.ts)。

この構造のため、設定ファイルを作成しただけでは、既存のソースコード全体が書き換えられることはありません。対応する機能が編集・保存・フォーマットなどの処理を行うときに、その機能の対応範囲で規則が適用されます。コンパイラーやGitが一般的にこのファイルを解釈する仕組みでもありません。

## エディター固有の設定・フォーマッター・リンターとの違い

異なるエディター間で共通の編集規則を共有する場合はEditorConfigを使用します。エディター固有の機能を設定する場合はそのエディターの設定を使用します。既存コードを構文に従って整形する場合はフォーマッター、コードの問題を検出する場合はリンターを使用します。役割が異なるため、必要に応じて併用します。

| 比較対象 | 主な目的 | 設定や処理の例 |
| --- | --- | --- |
| EditorConfig | ファイルごとの編集規則を共有する | `indent_size = 2` |
| エディター固有設定 | 特定製品の編集やUIの動作を設定する | VS Codeの `editor.tabSize` |
| フォーマッター（Prettierなど） | コードの構文を解析して整形する | 空白、改行、引用符などの整形 |
| リンター（ESLintなど） | 規則に反するコードを検出する | 未使用変数の検出 |

エディター固有の設定でも、同じインデント幅を指定すれば新規入力時の結果は一致します。ただし、別のエディターで同じ設定ファイルを利用できるとは限りません。EditorConfigを共有すると、対応ツールは共通の設定をそれぞれの編集機能へ反映できます。

### EditorConfigとPrettierを組み合わせる場合

新規入力時のインデントや保存時の空白を統一するだけならEditorConfig対応機能で目的を満たせます。既に書かれたJavaScriptの構文上の配置まで統一するなら、Prettierのようなフォーマッターを追加します。

例えば、冒頭の設定を適用した `src/app.js` に、次のコードが既に保存されているとします。

```javascript
function createItem(){
return {name:"pen",price:100};
}
```

EditorConfigだけを有効にして、構文に基づくフォーマットを行わずに保存しても、等号やコロンの周囲に空白を追加する規則はありません。行の内部は変わらず、最終改行などの対応する設定だけが適用されます。

Prettierでフォーマットすると、既定のセミコロン・引用符・スペース関連の設定を使用する条件では次のように整形されます。

```javascript
function createItem() {
  return { name: "pen", price: 100 };
}
```

これは仕様に基づく説明用の出力例です。Prettierで同じファイルを処理する際、`indent_size` や `end_of_line` などの対応項目は `.editorconfig` から読み込まれます。ただし、Prettier固有の設定が同じ項目を指定している場合はそちらが優先されます。例えば `.prettierrc` に次の設定がある場合、フォーマット結果のインデント幅は4です。

```json
{
  "tabWidth": 4
}
```

同じ入力コードに対して、上記の `.prettierrc` を追加した場合のPrettierの出力例は次のとおりです。

```javascript
function createItem() {
    return { name: "pen", price: 100 };
}
```

EditorConfig対応エディターの新規入力では2、Prettierによる整形では4となり得ます。両者で同じ幅を使うなら、Prettier側で重複して指定せずEditorConfigの値を利用するか、両方の値を一致させます。Prettierの設定探索はプロジェクトルートで止まるなど、標準仕様と異なる点もあります。

参考：[Prettierの設定とEditorConfig](https://prettier.io/docs/configuration#editorconfig)

### EditorConfigとリンターを組み合わせる場合

未使用の変数や言語固有の規則違反を検出することは、EditorConfigの標準プロパティの責務ではありません。例えばJavaScriptの `const unused = 1;` がモジュール内で一度も参照されず、ESLintの `no-unused-vars` が有効なら、未使用変数として検出されます。EditorConfig対応機能でこの行を保存しても、標準プロパティだけでは未使用変数の診断は行われません。

EditorConfig対応機能でインデントや最終改行を揃えても、リンターが検出する問題が解消されたとは限りません。反対に、リンターだけを導入しても、エディター間で編集規則が共有されるとは限りません。コードの検査が必要なプロジェクトでは、編集規則の共有と検査を別の処理として利用します。

参考：[Prettier vs. Linters](https://prettier.io/docs/comparison.html)、[ESLint — no-unused-vars](https://eslint.org/docs/latest/rules/no-unused-vars)

## まとめ

`.editorconfig` は、テキストファイルの基本的な編集規則をプロジェクト単位で共有する設定ファイルです。言語ではなくファイルのパスで適用範囲を指定するため、複数の言語やファイル形式を一つのプロジェクトで扱う場合にも使用できます。

プロジェクトの規約に合わせてルートに設定ファイルを作成し、利用するツールのEditorConfig対応機能を有効にします。ファイルごとに異なる規則が必要ならセクションや下位の設定ファイルを利用します。構文に基づく整形やコードの検査も必要な場合は、フォーマッターやリンターを併用し、重複する設定の値と優先順位を確認します。

## 参考資料

2026年12月12日に確認した公式資料に基づきます。Visual Studio Codeなどの操作例は公式仕様・実装から導いたものであり、各製品でのGUI操作の実測結果ではありません。

- [EditorConfig公式サイト](https://editorconfig.org/)
- [EditorConfig Specification 0.17.2](https://spec.editorconfig.org/)
- [EditorConfig for Visual Studio Code — v0.18.1](https://github.com/editorconfig/editorconfig-vscode/tree/v0.18.1)
- [Visual Studio — Define consistent coding styles with EditorConfig](https://learn.microsoft.com/en-us/visualstudio/ide/create-portable-custom-editor-options)
- [IntelliJ IDEA — EditorConfig](https://www.jetbrains.com/help/idea/editorconfig.html)
- [Neovim — Builtin plugin: editorconfig](https://neovim.io/doc/user/plugins/#editorconfig)
- [Prettier — Configuration File](https://prettier.io/docs/configuration)
- [Prettier — Options](https://prettier.io/docs/options)
