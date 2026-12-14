---
layout: post
title: ".gitattributesとは？ Gitの改行コード・ファイル属性の仕組みと設定方法"
date: 2026-12-14
description: "Gitの.gitattributesによる改行コードの統一、ファイル別の属性、core.autocrlfやEditorConfigとの違い、設定の適用結果を確認する方法を解説します。"
categories:
  - 開発環境・開発ツール
tags:
  - Git
  - EditorConfig
  - 改行コード
---

`.gitattributes` は、Gitがファイルを登録・取り出し・比較・マージするときの扱いを、ファイルごとに指定する設定ファイルです。リポジトリに含めてコミットすれば、同じ規則を共同開発者と共有できます。Gitの標準機能であり、追加の拡張機能は不要です。

## 目的別の設定例と選択基準
{: #gitattributes-example }

WindowsやLinuxで共同開発し、新規テキストの改行をGitへの登録時にも取り出し時にもLF（改行文字1バイト）に統一する場合は、リポジトリのルートに `.gitattributes` を作成し、次のように記述します。CRLF（復帰文字と改行文字の2バイト）を必要とするファイルだけ、取り出し時の例外を指定します。

```text
* text=auto eol=lf
*.sh text eol=lf
*.bat text eol=crlf
*.bin binary
```

これはLFを基本とし、シェルスクリプト、CRLFを必要とするバッチファイル、行単位で比較・マージできないバイナリを含むプロジェクトの設定例です。すべてのプロジェクトにこの4行が必要なわけではありません。Gitの既定設定でもありません。

| 実現したいこと | 設定例 | 選択条件 |
| --- | --- | --- |
| 登録時だけLFに統一する | `* text=auto` | 取り出し時は個人のGit設定に委ねる |
| 登録時も取り出し時もLFにする | `* text=auto eol=lf` | OSにかかわらず作業ファイルもLFにする |
| シェルスクリプトをLFで取り出す | `*.sh text eol=lf` | テキストと確定しておりLFが必要 |
| バッチファイルをCRLFで取り出す | `*.bat text eol=crlf` | 実行環境がCRLFを要求する |
| 改行変換だけを止める | `*.bin -text` | 他の差分・マージ規則は維持する |
| 改行変換・テキスト差分・内容の自動マージを止める | `*.bin binary` | 行単位で比較・マージできないデータ |

表の最初の2項目は共通規則の選択肢なので、目的に応じてどちらか一方を選びます。上の設定ファイルでは2番目を採用しています。`*.sh` の行はテキストであることを明示するための指定です。共通規則の自動判定でテキストになるファイルなら、この行を省略しても結果は同じです。`*.bat` の行はCRLFが必要な場合だけ追加します。バッチファイルすべてにCRLFが必須という意味ではありません。

次の表は、上の4行を使用してCRLFのテキストとバイナリを初めて登録し、そのコミットから取り出した場合の結果です。

| 対象 | Gitに登録した内容 | 取り出した作業ファイル |
| --- | --- | --- |
| 一般のテキスト | LF | LF |
| `*.sh` | LF | LF |
| `*.bat` | LF | CRLF |
| `*.bin` | 元のバイト列 | 元のバイト列 |

`binary` は改行変換を無効にするため、共通規則の `eol=lf` を別途解除する必要はありません。差分・マージまで変更したくない場合は `-text` を選びます。[属性の違いと選択基準](#gitattributes-text)で具体的なデータを比較します。

- 新規プロジェクトに導入する場合は、[基本の導入手順](#gitattributes-setup)を実行します。
- 登録済みファイルがある場合は、[既存リポジトリへの導入手順](#gitattributes-existing)を使用します。
- 自分のプロジェクトとは別に設定の動作を試したい場合は、[任意の比較検証](#gitattributes-verification)を参照してください。

## .gitattributesで制御できるGitの処理

Gitに登録する内容と、エディターで現在編集しているファイル（作業ファイル）は別です。`.gitattributes` が制御するのはGitによる処理であり、エディターの保存処理ではありません。

| 処理 | 読み取り元 | 結果 | 関係する設定 |
| --- | --- | --- | --- |
| エディターで保存 | 編集中の内容 | 作業ファイル | エディターの設定 |
| `git add` | 作業ファイル | インデックス（次のコミット用の内容） | `text`、`filter` など |
| `git commit` | インデックス | コミット | 登録済みの内容を記録 |
| チェックアウト（ファイルの取り出し） | インデックスなど | 作業ファイル | `eol`、`filter` など |
| 差分・マージ | 比較・統合する内容 | 差分表示・マージ結果 | `diff`、`merge` |
| アーカイブ作成 | コミットなど | 配布用アーカイブ | `export-ignore` など |

例えばバッチファイルをCRLFで保存し、`text eol=crlf` を適用すると、GitにはLFで登録されます。その内容を取り出すとCRLFになります。改行だけが異なるファイルでも登録時の内容が同じになれば、改行の違いによる不要な差分を防げます。

[Gitの改行変換の仕様](https://git-scm.com/docs/gitattributes#_checking_out_and_checking_in)では、登録時の正規化と取り出し時の変換を区別しています。設定を保存するだけで、既存の作業ファイルやコミットが書き換わるわけではありません。

## 基本の導入手順：新規プロジェクト
{: #gitattributes-setup }

Gitで初期化した実際のプロジェクトに設定を追加し、登録結果を確認してコミットします。検証用ファイルを新たに作る必要はありません。

ここではGitが使用でき、コミット用の氏名とメールアドレスが設定済みで、まだ追跡済みファイルのないリポジトリを対象にします。Gitが未初期化なら[リポジトリの初期化](/blog/2026/add-local-project-to-github/#initialize)、氏名・メールアドレスが未設定なら[コミットの作成](/blog/2026/add-local-project-to-github/#commit)を参照してください。個人用の属性や独自のフィルターは適用されていないものとします。GitHubへの登録はこの手順には不要です。

以下は実際の管理対象として `note.txt`、`run.sh`、`run.bat`、`data.bin` がある場合の例です。これらは説明用の名前なので、自分のプロジェクトでは実際の相対パスに置き換え、存在しないファイル名はコマンドから除きます。バイナリがなければ `data.bin` は不要です。

### 1. 現在の状態を確認する

```bash
git status --short
```

[`git status`](https://git-scm.com/docs/git-status) はインデックスと作業ファイルの状態を表示します。`--short` は短い形式にする指定です。新規ファイルは `??` で表示されます。既に登録済みの変更がある場合は、その内容が意図せず今回のコミットに含まれないよう、先に別の作業として扱います。このコマンドはファイルを変更しません。

### 2. 設定ファイルを保存する

リポジトリ直下に `.gitattributes` を作成し、LF統一が目的なら[設定例](#gitattributes-example)をUTF-8・LFで保存します。ファイル名に `.txt` などの拡張子を追加しないでください。目的と管理対象に応じて例外の行を選択します。

取り出し時もLFにするファイルを編集時からLFに統一したい場合は、エディターでもLFを選びます。`core.safecrlf=true` を利用していると、例えばCRLFをLFに正規化する際に元の改行状態を再現できず、Gitが登録を拒否する場合があります。その場合はGitの個人設定を変更せず、対象を意図した改行コードで保存します。

### 3. 適用される属性を確認する

```bash
git check-attr text eol diff merge -- note.txt run.sh run.bat data.bin
```

[`git check-attr`](https://git-scm.com/docs/git-check-attr) は各パスに適用される属性を表示します。`text eol diff merge` は確認する属性名、`--` は属性名と対象パスの区切りです。設定を保存した直後でも確認でき、ファイルやコミットを変更しません。

上の設定例を使用した場合の出力です。

```text
note.txt: text: auto
note.txt: eol: lf
note.txt: diff: unspecified
note.txt: merge: unspecified
run.sh: text: set
run.sh: eol: lf
run.sh: diff: unspecified
run.sh: merge: unspecified
run.bat: text: set
run.bat: eol: crlf
run.bat: diff: unspecified
run.bat: merge: unspecified
data.bin: text: unset
data.bin: eol: lf
data.bin: diff: unset
data.bin: merge: unset
```

`set` は属性を設定した状態、`unset` は明示的に解除した状態、`unspecified` は未指定、`auto` や `lf` は文字列の値です。`data.bin` の `eol` は共通規則から継承されていますが、`text` が `unset` なので改行変換は無効です。

期待する値と異なる場合は、ファイルの配置・パターン・[属性の優先順位](#gitattributes-priority)を確認してから登録します。

### 4. ファイルを登録する

```bash
git add -- .gitattributes note.txt run.sh run.bat data.bin
```

[`git add`](https://git-scm.com/docs/git-add) は指定したファイルの内容をインデックスに登録します。`--` より後は対象パスです。管理対象を明示して、関係のないファイルを登録しない方式を使用します。この操作でテキストの改行がLFに正規化されますが、現在の作業ファイルは書き換わりません。エラーが出た場合はコミットへ進まず、対象ファイルと設定を確認します。

### 5. 登録結果を確認する
{: #gitattributes-index-check }

```bash
git ls-files --eol -- .gitattributes note.txt run.sh run.bat data.bin
```

[`git ls-files --eol`](https://git-scm.com/docs/git-ls-files) はインデックスと作業ファイルの改行コード、および改行変換に使用される属性を表示します。`--eol` が改行情報の指定、`--` より後は対象パスです。データを変更しません。

設定ファイルをLF、各テキストをCRLFで保存し、バイナリと判定されるデータを登録した場合の出力例です。

```text
i/lf    w/lf    attr/text=auto eol=lf  .gitattributes
i/-text w/-text attr/-text             data.bin
i/lf    w/crlf  attr/text=auto eol=lf  note.txt
i/lf    w/crlf  attr/text eol=crlf     run.bat
i/lf    w/crlf  attr/text eol=lf       run.sh
```

| 表示 | 意味 |
| --- | --- |
| `i/` | インデックスの内容 |
| `w/` | 現在の作業ファイル |
| `attr/` | 改行変換に使う属性 |
| `lf`、`crlf` | LF、CRLFによる改行 |
| `mixed` | LFとCRLFが混在 |
| `none` | LF・CRLFによる改行なし |
| `-text` | テキストでないと判定された内容、または改行変換を無効にする属性 |

改行のあるテキストで `i/lf` なら、登録時のLF統一が行われています。`w/crlf` が残ることは登録失敗を意味しません。実際にLFで保存していたファイルは `w/lf` になります。改行がないファイルは `none` でも目的に反しません。`data.bin` の `i/` と `w/` は内容に依存し、`attr/-text` が改行変換の無効を表します。

`git check-attr` は規則の解決結果、`git ls-files --eol` は実データと改行属性の確認に使います。片方だけでは両方の確認はできません。

```bash
git diff --cached --stat
```

[`git diff`](https://git-scm.com/docs/git-diff) の `--cached` はコミット予定の変更、`--stat` はファイル別の変更量を表示します。意図したファイルだけが含まれていることを確認します。

```bash
git diff --cached
```

`--stat` を外すと、テキストの具体的な変更内容も表示されます。設定値と登録予定の内容が意図どおりか確認してください。どちらも読み取り操作で、バイナリの内容そのものを比較するものではありません。

### 6. コミットする

```bash
git commit -m "Add Git attributes"
```

[`git commit`](https://git-scm.com/docs/git-commit) はインデックスの内容をローカルのコミットとして記録します。`-m`（`--message`）はコミットメッセージです。リモートへの送信は行われません。

```bash
git status --short
```

コミットした対象に未登録・未コミットの変更が残っていないことを確認します。ほかに変更がない場合は出力が空になります。

### 7. 取り出し時の改行を確認する（取り出し規則も指定した場合）
{: #gitattributes-checkout }

取り出したファイルの改行まで統一する場合は、ここで実際の取り出し結果も確認します。登録時だけの統一が目的で、取り出し時の規則を指定していない場合は省略します。

元の作業ファイルを変更しないよう、現在のリポジトリを別ディレクトリにローカルでCloneします。親ディレクトリに `gitattributes-check` が存在しないことを確認してください。

```bash
git clone . ../gitattributes-check
```

[`git clone`](https://git-scm.com/docs/git-clone) の `.` は現在のリポジトリ、`../gitattributes-check` は新しいリポジトリの保存先です。現在のコミットからファイルを取り出すため、元の作業ファイルの未コミットの状態は引き継ぎません。新しいリポジトリ側の個人用属性などが結果に影響する場合がある点に留意します。

```bash
git -C ../gitattributes-check ls-files --eol -- .gitattributes note.txt run.sh run.bat data.bin
```

[`git -C`](https://git-scm.com/docs/git) は直後に指定したディレクトリでGitコマンドを実行します。現在の端末の作業ディレクトリは変更されません。`ls-files --eol` によりClone先の登録内容と作業ファイルを確認します。

```text
i/lf    w/lf    attr/text=auto eol=lf  .gitattributes
i/-text w/-text attr/-text             data.bin
i/lf    w/lf    attr/text=auto eol=lf  note.txt
i/lf    w/crlf  attr/text eol=crlf     run.bat
i/lf    w/lf    attr/text eol=lf       run.sh
```

上の例では、`note.txt` と `run.sh` が `w/lf`、`run.bat` が `w/crlf` になれば、取り出し規則が目的どおりです。登録内容の `i/lf` は変化しません。

### 導入完了

設定の解決結果、登録時の改行、指定した場合は取り出し時の改行が目的と一致し、`.gitattributes` がコミットされていれば、ローカルへの導入は完了です。共同開発者と共有する場合は、別工程として通常の[Push](/blog/2026/add-local-project-to-github/#push)を行います。後続の説明や検証専用リポジトリの作成は、基本の導入を完了するための条件ではありません。

---

## 既存リポジトリへの導入手順
{: #gitattributes-existing }

既に追跡されているファイルがある場合は、新しい規則の適用と、登録済みデータを実際に変換することを区別します。新規ファイルだけが対象なら、既存の内容を再登録する必要はありません。既存のコミットそのものは、設定ファイルを追加しても変わりません。

### 1. 既存の設定と登録状態を確認する

リポジトリのルートで `git status --short` を実行し、今回の設定変更と関係のない未コミットの変更がない状態から開始します。既存の `.gitattributes` がある場合は、必要な規則を判断し、既存規則を無条件に置き換えません。

```bash
git ls-files --eol -- note.txt
```

`note.txt` は既存の対象ファイルの例です。`ls-files --eol` は読み取り専用で、例えば次の表示なら登録済みの内容も現在の作業ファイルもCRLFです。

```text
i/crlf  w/crlf  attr/                  note.txt
```

### 2. 規則を追加して適用結果を確認する

新規テキストをLFで登録・取り出しする目的なら、`.gitattributes` に `* text=auto eol=lf` を保存します。既存の規則と両立するか確認し、`git check-attr text eol -- note.txt` で対象の属性が `auto` と `lf` になったことを確認します。属性の指定を追加しただけでは、既にCRLFで登録されている内容はLFに変化しません。

### 3. 登録済みファイルも変換するかを判断する

`text=auto` は、既にCRLFで登録されたファイルを通常の登録では正規化しない場合があります。[Gitの仕様](https://git-scm.com/docs/gitattributes#_checking_out_and_checking_in)が定める動作です。

CRLFでコミット済みの `note.txt` に `* text=auto eol=lf` を追加した場合の実測結果です。ファイルの内容は変更せず、同じファイルを通常登録した後に再正規化しました。

| 操作 | インデックス | 作業ファイル |
| --- | --- | --- |
| 属性の追加前 | CRLF | CRLF |
| 属性の追加後 | CRLF | CRLF |
| `git add note.txt` | CRLF | CRLF |
| `git add --renormalize -- note.txt` | LF | CRLF |

[`--renormalize`](https://git-scm.com/docs/git-add) は、追跡済みファイルの内容に現在の登録時変換を再適用するオプションです。通常の `git add` と異なり、上の開始状態でも改行をLFへ変換します。未追跡の設定ファイルを追加する機能ではなく、作業ファイルそのものを書き換える操作でもありません。

既存のデータもLFへ統一することを明示的に目的とする場合に限り、対象ファイルを指定して再正規化します。設定の追加のみが目的なら再正規化は行いません。例えば `note.txt` だけを対象とするなら、表の `git add --renormalize -- note.txt` を実行し、`git ls-files --eol -- note.txt` で `i/lf` になったことを確認します。ほかの既存ファイルは対象に含めません。

### 4. 設定を登録し、変更内容を確認してコミットする

```bash
git add -- .gitattributes
```

設定ファイルをインデックスに登録します。既存データを変更しない場合は設定だけがコミット対象となり、再正規化を実施した場合はその対象も含まれます。

`git diff --cached --stat` と `git diff --cached` で対象と変更内容を確認し、意図した内容なら `git commit -m "Add Git attributes"` で記録します。`git status --short` で対象に残存変更がないことを確認します。各コマンドの意味と判定方法は[登録結果の確認](#gitattributes-index-check)からの手順と共通です。

既存ファイルの取り出し時の改行まで統一する場合は、対象が正規化済みであることを確認し、[取り出し結果の確認](#gitattributes-checkout)を行います。既存データを変更しない方針なら、そのデータまでLFに統一されたとは判定しません。設定がコミットされ、選択した適用範囲に応じた確認結果が得られれば、導入完了です。

---

## 属性の記述方法と優先順位
{: #gitattributes-priority }

### 属性の4つの状態

属性の設定・解除と、未指定状態に戻す操作は異なります。Gitの[属性ファイルの仕様](https://git-scm.com/docs/gitattributes#_description)には次の4状態が定義されています。

| 状態 | 記述例 | `git check-attr` の表示 | 意味 |
| --- | --- | --- | --- |
| Set | `text` | `set` | 属性を設定する |
| Unset | `-text` | `unset` | 属性を明示的に解除する |
| Set to a value | `text=auto` | `auto` | 文字列の値を設定する |
| Unspecified | `!text` | `unspecified` | 属性を未指定状態に戻す |

例えば、共通規則が `* text` で、ほかに `eol` は指定されていない場合を考えます。後の行に `*.bin -text` を書けば、改行変換を禁止します。`*.bin !text` なら共通規則の `text` を未指定状態に戻し、改行変換するかは `core.autocrlf` に委ねます。共通の `eol` が残る場合は、未指定の `text` が暗黙に設定されるため、`!text` 単独で改行変換を止めることはできません。改行変換の禁止には `-text` を選びます。

同様に `!eol` は取り出し時の明示的な改行指定を解除するための構文です。例えば共通の `eol=lf` を特定のテキストだけ個人設定に委ねたい場合に使います。`binary` の効果を得るために追加する必要はありません。

### パスの指定方法

1行にパスのパターンと、そのパスに適用する属性を空白で区切って記述します。`#` で始まる行はコメントです。

| パターン | 一致するパスの例 |
| --- | --- |
| `*.sh` | `run.sh`、`scripts/run.sh` |
| `/run.sh` | 設定ファイルと同じディレクトリの `run.sh` |
| `scripts/*.sh` | `scripts/run.sh`（`scripts/sub/run.sh` は対象外） |
| `scripts/**` | `scripts/run.sh`、`scripts/sub/run.sh` |

`.gitignore` と似た構文ですが、ディレクトリの末尾に `/` を付けるだけでは配下のファイルに再帰的に適用されません。また、除外パターンとして先頭に `!` を付ける指定は使えません。`!eol` のように属性名の前に付ける `!` は、その属性だけを未指定状態に戻す別の構文です。[公式の属性ファイルの構文](https://git-scm.com/docs/gitattributes#_description)にこれらの違いが記載されています。

同じファイルに複数行のパターンが一致すると、属性ごとに後の行が優先されます。パターンがより具体的だから優先されるわけではありません。

例えば共通設定に `* text=auto eol=lf`、後の行に `*.bat eol=crlf` と書けば、`run.bat` の `text` は `auto` のままで `eol` だけが `crlf` になります。

### 設定の配置先と優先順位

チームで共有する規則はリポジトリ内の `.gitattributes`、特定のローカルリポジトリだけの個人用規則は `.git/info/attributes`、複数のリポジトリで使用する個人用規則は `core.attributesFile` が指すファイルに記述します。

| 優先順位 | 配置先 | 共有範囲 |
| --- | --- | --- |
| 最優先 | `$GIT_DIR/info/attributes`（通常は `.git/info/attributes`） | ローカルリポジトリのみ |
| 次 | 対象ファイルと同じディレクトリの `.gitattributes` | コミットすれば共有 |
| 次 | 上位ディレクトリの `.gitattributes`（リポジトリのルートまで） | コミットすれば共有 |
| 次 | `core.attributesFile` のファイル | ユーザーの共通設定 |
| 最後 | Gitのインストール先に対応するシステム共通の属性ファイル | システム単位 |

個人用の属性ファイルの既定の場所は `$XDG_CONFIG_HOME/git/attributes` です。環境変数 `XDG_CONFIG_HOME`（ユーザー設定ディレクトリ）が未設定または空なら、ホームディレクトリの `.config/git/attributes` が使われます。通常は個人用ファイルを新たに作る必要はありません。

例えば、ルートで `* text=auto eol=lf` を指定し、`scripts/.gitattributes` に `*.bat eol=crlf` を記述すると、`scripts/run.bat` は `text=auto eol=crlf`、ルートの `run.bat` は `text=auto eol=lf` になります。

作業ファイル側に属性ファイルがない場合はインデックス内の設定が利用され、チェックアウト時は逆にインデックス内の属性ファイルが優先されます。チェックアウトする内容と一緒に属性規則を適用するためです。

## text・eol・binaryの違いと選択基準
{: #gitattributes-text }

`text` は改行変換の有無、`eol` は取り出したテキストの改行コード、`binary` は改行変換・差分・マージをまとめて変更する指定です。テキストの扱いだけを決めるなら `text` と `eol`、行単位で比較・マージできないデータには `binary` を使用します。

### textとtext=auto、eol

`text` と `text=auto` はどちらもテキストをLFで登録しますが、`text` は内容にかかわらず変換対象とし、`text=auto` は内容からテキストかどうかを判定します。したがって、全ファイルを対象にする規則には `text=auto`、テキストと確定している形式には `text` を選びます。取り出し時も改行を固定するなら `eol` を追加します。

同じUTF-8・CRLFの `note.txt` を初めて登録し、そのコミットから取り出した場合の実測比較です。他の属性・フィルターはなく、登録元とClone先のGit設定は `core.autocrlf=false`、`core.eol=lf` 相当です。入力は `hello` と `world` の2行で、末尾にもCRLFがあります。各行は別々のリポジトリで試した結果です。

| 指定 | 登録後 | 取り出し後 |
| --- | --- | --- |
| `text` | LF | LF |
| `text=auto` | LF | LF |
| `text eol=lf` | LF | LF |
| `text eol=crlf` | LF | CRLF |
| `-text` | CRLF | CRLF |
| 指定なし | CRLF | CRLF |

この条件では `text` と `text=auto` の結果は同じです。一方、同じ条件で、4バイトのバイナリ（16進表記で `00 0D 0A 01`）を登録して取り出すと次の差が生じます。`0D 0A` はCRLF、`0A` はLFと同じバイト列です。

| 指定 | 登録後のバイト列 | 取り出し後のバイト列 |
| --- | --- | --- |
| `text` | `00 0A 01` | `00 0A 01` |
| `text=auto` | `00 0D 0A 01` | `00 0D 0A 01` |
| `-text` | `00 0D 0A 01` | `00 0D 0A 01` |
| `binary` | `00 0D 0A 01` | `00 0D 0A 01` |

`text` ではバイナリにもCRLFからLFへの変換が行われ、元の4バイトが3バイトに変わりました。`text=auto` ではこのデータがバイナリと判定され、変換されません。`-text` と `binary` は自動判定に頼らず改行変換を停止します。

`eol` だけを指定すると、`text` が未指定なら暗黙に設定されます。`text=auto` が既に指定されていれば自動判定を維持し、`-text` が指定されていれば改行変換は行いません。`eol` が未指定なら、取り出す改行は `core.autocrlf`、`core.eol`、OSの既定値に従います。両属性の関係は[Gitの公式仕様](https://git-scm.com/docs/gitattributes#_checking_out_and_checking_in)で定義されています。

### -text、-diff、-merge、binary

改行変換だけを止めるなら `-text`、テキスト形式の差分だけを止めるなら `-diff` を使います。行単位のマージに適さないファイルを、改行変換やテキスト差分の対象からも外すなら `binary` を使います。

| 属性 | 改行変換 | テキスト差分 | ファイル内容の自動マージ |
| --- | --- | --- | --- |
| `-text` | 無効 | 変更しない | 変更しない |
| `-diff` | 変更しない | 無効 | 変更しない |
| `-merge` | 変更しない | 変更しない | 内容のマージが必要なら競合として扱う |
| `binary` | 無効 | 無効 | 内容のマージが必要なら競合として扱う |

「変更しない」は、同じパスに適用される他の設定やGitの通常の処理が維持されるという意味です。

[`binary` の公式定義](https://git-scm.com/docs/gitattributes#_defining_macro_attributes)は `-diff -merge -text` の組み合わせです。`-merge` でも片方のブランチでしか変更されていないファイルは通常のマージで取り込まれることがあります。双方の変更をファイル内容としてマージする必要がある場合は、現在のブランチ側の内容が作業ファイルに残り、競合として利用者による解決が必要になります。単に差分を読みやすくする目的で `binary` を指定すると、このマージ動作まで変わる点に注意します。

## core.autocrlf・core.eolとの違い

`.gitattributes` はパスごとの規則をコミットで共有するために使います。`core.autocrlf` と `core.eol` はGitの設定値であり、対象となるリポジトリやユーザーの環境単位の動作を指定します。ファイル別の改行を共有する目的なら `.gitattributes` を選びます。

[Gitの設定仕様](https://git-scm.com/docs/git-config#Documentation/git-config.txt-coreautocrlf)で定められた `core.autocrlf` の動作を、属性が未指定で、他の変換設定がない状態で同じCRLFの新規テキストを登録して取り出す場合について比較します。

| `core.autocrlf` | 登録後 | 取り出し後 |
| --- | --- | --- |
| `false` | CRLF | CRLF |
| `true` | LF | CRLF |
| `input` | LF | LF |

`true` と `input` では登録時の結果が一致し、取り出し時に差が生じます。`core.eol` はテキストとして扱われるファイルの取り出し時の改行を `lf`、`crlf`、またはOSに応じた `native`（既定値）にする設定です。`core.autocrlf` が `true` または `input` の場合は `core.eol` は無視されます。

例えば `core.autocrlf=true` を個人設定で使用している開発者でも、プロジェクトの `.gitattributes` で `*.sh text eol=lf` を指定すれば、対象のシェルスクリプトをLFで取り出せます。ほかのファイルで属性が未指定なら、従来どおり個人設定に従います。

これらのGit設定は、例えばリポジトリ単位なら通常 `.git/config`、ユーザー単位ならホームディレクトリの `.gitconfig` などに保存されます。設定ファイル自体をコミットして共有する `.gitattributes` とは異なります。

`core.autocrlf=false` に変更することは、上の設定例を利用するための必須条件ではありません。既存の個人設定を変更せずに、パス別の規則を追加できます。

## .editorconfig・.gitignoreとの違い

`.editorconfig` は編集・保存時の規則、`.gitattributes` はGitで管理する内容の扱い、`.gitignore` は未追跡ファイルを登録対象から除外する規則です。名前が似ていても、同じ操作を行うファイルではありません。

| 設定ファイル | 読み取る主体 | 具体的な設定例 |
| --- | --- | --- |
| `.editorconfig` | 対応エディターなど | `end_of_line = lf` |
| `.gitattributes` | Git | `*.sh text eol=lf` |
| `.gitignore` | Git | `build/` |

例えば、`run.sh` をCRLFで保存するエディターを使用し、最初はどちらの設定ファイルもない状態から、新しいファイルを編集・保存し、Gitに登録して再度取り出す場合を考えます。他の改行変換設定はなく、エディターはEditorConfigの改行指定に対応し、指定に従って保存するものとします。

| 利用する規則 | 保存直後 | Gitに登録した内容 | 取り出し後 |
| --- | --- | --- | --- |
| どちらもなし | CRLF | CRLF | CRLF |
| `.editorconfig` だけでLFを指定 | LF | LF | LF |
| `.gitattributes` だけでLFを指定 | CRLF | LF | LF |
| 両方でLFを指定 | LF | LF | LF |

EditorConfigだけでも、対応エディターで全ファイルを規則どおり保存する条件では結果が一致します。しかし、非対応のエディターや別のツールがCRLFで保存すれば、その内容がGitに登録される可能性があります。

一方で、Gitの属性だけでは、登録前の作業ファイルをLFに統一したことにはなりません。登録前にシェルスクリプトを実行する場合など、編集・保存時にもLFが必要なら両方に規則を指定します。`.editorconfig` の具体的な設定方法は、[EditorConfigの基本の導入手順](/blog/2026/editorconfig-guide/#editorconfig-basic-setup)で解説しています。

`.gitignore` の場合、例えば `build/` は未追跡のビルド生成物を通常の登録対象から外します。既に追跡されているファイルにはこの除外は適用されません。[gitignoreの公式仕様](https://git-scm.com/docs/gitignore)が定義するのは登録対象の除外であり、改行変換を停止する機能ではありません。

## 改行コード以外の属性と具体例

`.gitattributes` は改行だけでなく、文字コード、差分、マージ、登録・取り出し時の変換、配布用アーカイブも制御します。次は[Gitの属性仕様](https://git-scm.com/docs/gitattributes)に基づく独立した例です。必要な機能がある場合にだけ追加します。

| 処理対象 | 属性の指定例 | 具体的な動作 |
| --- | --- | --- |
| 文字コード | `*.ps1 text working-tree-encoding=UTF-16LE eol=crlf` | BOMなしUTF-16LEの作業ファイルをUTF-8で登録し、取り出し時に戻す |
| 差分 | `*.java diff=java` | Java用の差分ドライバーを選択する |
| マージ | `*.bin -merge` | 内容の自動マージが必要な場合に競合として扱う |
| 内容変換 | `*.c filter=indent` | 設定済みのindentフィルターを使用する |
| アーカイブからの除外 | `docs/** export-ignore` | `git archive` で配布用アーカイブに含めない |
| アーカイブでの置換 | `VERSION.txt export-subst` | アーカイブ作成時に対応する書式を展開する |
| 属性の一括指定 | `*.bin binary` | `-diff -merge -text` をまとめて設定する |

### 文字コードと改行コード

`working-tree-encoding` は作業ファイルとGit内の文字コードを変換する属性です。`eol` が選ぶのは行の区切り方であり、文字コードをUTF-8へ変えるものではありません。UTF-8のファイルには文字コード変換を追加する必要はありません。

例えばBOMなしUTF-16LEのPowerShellスクリプトを作業ファイルとして保持する必要がある場合に、表の `working-tree-encoding=UTF-16LE` を使用します。実際の文字コードが指定と一致し、利用するすべてのGitクライアントがこの属性に対応することが条件です。[公式の文字コード属性の説明](https://git-scm.com/docs/gitattributes#_checking_out_and_checking_in)には、BOM付きの場合の指定も記載されています。

### 差分表示

`diff=java` はJavaのメソッド宣言などを差分の見出しとして表示するための組み込み規則を選びます。Javaの構文全体を解析して意味的な差分を生成する機能ではありません。Javaのファイルで該当するメソッドを見つけやすくしたい場合に使用します。

例えば `Example.java` の `class Example` 内の `public void greet()` メソッドに複数の行があり、7行目の `System.out.println("hello");` を `System.out.println("world");` に変えた場合です。変更行だけを表示する同一条件で比較した差分の抜粋です。

属性なし：

```diff
@@ -7 +7 @@ class Example {
-        System.out.println("hello");
+        System.out.println("world");
```

`*.java diff=java` の適用後：

```diff
@@ -7 +7 @@ public void greet() {
-        System.out.println("hello");
+        System.out.println("world");
```

変更された行は同じで、見出しの表示だけが変わっています。Gitの[差分ドライバーの仕様](https://git-scm.com/docs/gitattributes#_generating_diff_text)ではこの見出しの規則が定義されています。`-diff` のようにテキスト差分そのものを無効にする指定とは用途が異なります。

### 登録・取り出し時の内容変換

`filter` はGitの標準的な改行変換とは別に、登録時・取り出し時に指定した変換処理を適用する属性です。表の `filter=indent` はフィルター名を選ぶだけで、整形プログラムを導入したり実行方法を定義したりするものではありません。フィルターの定義はGit設定側にも必要です。単なる改行統一なら `text` と `eol` で成立するため、追加のフィルターは不要です。[フィルターの仕様](https://git-scm.com/docs/gitattributes#_checking_out_and_checking_in)を参照してください。

### 配布用アーカイブ

`export-ignore` と `export-subst` はどちらも `git archive` の出力を制御します。前者は対象を含めないための指定、後者はファイルを含めたうえで特定の書式を展開するための指定です。例えば `VERSION.txt` に `$Format:%H$` を記述し、`export-subst` を設定してコミットからアーカイブを作成すると、その書式はコミットIDに置き換わります。通常の作業ファイルやコミットされた内容を書き換える機能ではありません。[アーカイブ属性の公式仕様](https://git-scm.com/docs/gitattributes#_creating_an_archive)に適用条件が記載されています。

独自の属性マクロは、複数の属性を一つの名前で設定する必要がある場合に利用できます。組み込みの `binary` と同じ組み合わせが目的なら独自マクロは不要です。[属性マクロの定義](https://git-scm.com/docs/gitattributes#_defining_macro_attributes)を参照してください。

## 任意：別のリポジトリで設定の動作を比較検証する
{: #gitattributes-verification }

実際のプロジェクトに設定を加える前に、設定なしの状態と設定ありの状態を比べたい場合の手順です。既存のファイルを変更せず、新規の検証用リポジトリで試します。基本の導入手順を終えた読者は、この検証を実行する必要はありません。

### 1. 検証用の入力を用意する

検証用の新規ディレクトリをそれぞれ `gitattributes-before` と `gitattributes-demo` という名前で作成し、Gitで初期化します。[リポジトリの初期化](/blog/2026/add-local-project-to-github/#initialize)と[コミット作成者の設定](/blog/2026/add-local-project-to-github/#commit)を参照してください。どちらにも既存のコミット、属性設定、独自フィルターがなく、`core.autocrlf=false`、`core.safecrlf` が未設定または `false`、Linuxの既定のLF取り出しを使用する条件で比較します。

両方に同じ次のファイルを保存します。すべてのテキストの行末はCRLFにします。

| ファイル名 | 内容 |
| --- | --- |
| `note.txt` | 1行目に `hello`、2行目に `world` |
| `run.sh` | 1行目に `#!/bin/sh`、2行目に `echo hello` |
| `run.bat` | 1行目に `@echo off`、2行目に `echo hello` |
| `data.bin` | 16進表記で `00 0D 0A 01` の4バイト |

バイナリは16進数を編集できるツールで実際の4バイトとして保存するか、同じデータを複製します。文字列 `00 0D 0A 01` をそのままテキストとして保存すると別のデータになります。手元にバイナリがなければ省略しても、テキストの比較は成立します。

### 2. 設定なしの登録結果を確認する

`gitattributes-before` のルートで実行します。

```bash
git add -- note.txt run.sh run.bat data.bin
```

指定した入力をインデックスに登録します。このリポジトリには属性規則がなく、今回のGit設定では改行変換は行われません。

```bash
git ls-files --eol -- note.txt run.sh run.bat data.bin
```

登録内容と作業ファイルの改行を確認します。

```text
i/-text w/-text attr/                  data.bin
i/crlf  w/crlf  attr/                  note.txt
i/crlf  w/crlf  attr/                  run.bat
i/crlf  w/crlf  attr/                  run.sh
```

### 3. 設定ありの登録結果と取り出し結果を比較する

`gitattributes-demo` のルートで、[設定例](#gitattributes-example)の4行を保存し、[基本の導入手順](#gitattributes-setup)の属性確認、登録、コミット、取り出し確認を行います。`core.safecrlf=true` の場合、CRLF入力をLFにする登録は拒否されることがあるため、ここで示す同一入力による比較の条件には該当しません。個人設定を変えずに基本の導入を行う場合は、該当するファイルをLFで保存する方式を選びます。

比較するのは両方のリポジトリで `git add` が終わった直後です。属性を追加した方は3つのテキストが `i/lf`、設定なしの方は `i/crlf` になります。作業ファイルはどちらも `w/crlf` のままです。

取り出し結果も同じ時点で比較するため、設定なしの `gitattributes-before` に戻り、`git commit -m "Add sample files"` で入力をコミットします。親ディレクトリに `gitattributes-before-check` が存在しない状態で `git clone . ../gitattributes-before-check` を実行し、`git -C ../gitattributes-before-check ls-files --eol -- note.txt run.sh run.bat data.bin` で取り出し結果を表示します。コマンドの意味は[取り出し時の改行の確認](#gitattributes-checkout)と共通です。

| ファイル | 設定なしの取り出し後 | 設定ありの取り出し後 |
| --- | --- | --- |
| `note.txt` | CRLF | LF |
| `run.sh` | CRLF | LF |
| `run.bat` | CRLF | CRLF |
| `data.bin` | 元のバイト列 | 元のバイト列 |

テキストは `w/` の値で確認します。バイナリは改行情報だけでは内容の一致を判定できないため、16進数を表示できるツールで元の4バイトと取り出した内容を比較します。この結果が得られれば、登録規則と取り出し規則の違いを確認できています。

## まとめ

テキストを新たに登録するときのLF統一が目的なら `* text=auto`、作業ファイルもLFに統一するなら `* text=auto eol=lf` を使用します。取り出し時にCRLFが必要なファイルだけ例外を設け、改行変換だけを止めたいファイルには `-text`、テキスト差分・内容の自動マージも無効にするデータには `binary` を選びます。

`git check-attr` で設定の解決結果、`git ls-files --eol` で実際の登録結果と取り出し結果を確認します。登録済みのCRLFを維持するか変換するかは、新しい規則の追加とは別に判断します。エディターによる保存時も規則を統一するなら、EditorConfigを併用します。

## 参考資料

2026年12月14日時点の公式ドキュメントに基づく説明です。基本手順の属性解決・登録・ローカルClone、設定なしと設定ありの比較、テキストとバイナリの属性比較、既存CRLFの通常登録と再正規化、Javaの差分見出しは、Linux上のGit 2.47.3で個人・システム共通の設定を除外したリポジトリにおいて確認した結果です。出力例の列間隔は読みやすさのため調整しています。それ以外の比較や属性の使用例は記載した条件での仕様に基づきます。

- [Git — gitattributes](https://git-scm.com/docs/gitattributes)
- [Git — git-config](https://git-scm.com/docs/git-config)
- [Git — git-check-attr](https://git-scm.com/docs/git-check-attr)
- [Git — git-ls-files](https://git-scm.com/docs/git-ls-files)
- [Git — git-add](https://git-scm.com/docs/git-add)
- [EditorConfig Specification](https://spec.editorconfig.org/)
