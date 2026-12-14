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

`.gitattributes` は、Gitがファイルを登録・取り出し・比較・マージする際の扱いを、ファイルのパスごとに指定する設定ファイルです。Gitで管理するプロジェクトのルートに配置し、ほかのファイルと一緒にコミットすることで、利用者間で規則を共有します。追加の拡張機能は不要です。

例えば、WindowsとLinuxの両方で開発するプロジェクトで、テキストをGitにLF（行の区切りを1バイトで表す改行コード）で記録し、取り出したファイルもLFに統一する場合は、次の設定を使用します。CRLF（2バイトで表す改行コード）が必要なファイルだけ例外を設けます。

## .gitattributesの設定例
{: #gitattributes-example }

次の内容をリポジトリ直下の `.gitattributes` に保存します。

```text
* text=auto eol=lf
*.sh text eol=lf
*.bat text eol=crlf
*.bin binary !eol
```

この設定は、UTF-8のテキストを基本的にLFで扱い、シェルスクリプトはLF、CRLFを要求する実行環境向けのバッチファイルはCRLF、バイナリデータは内容を変換せずに扱うプロジェクトを想定した例です。Gitの既定設定ではありません。

| 対象 | Gitに新規登録する内容 | Gitから取り出した内容 | 選択理由 |
| --- | --- | --- | --- |
| 一般のテキスト | LF | LF | OS間で改行コードを統一する |
| `*.sh` | LF | LF | LFを必要とするシェルで実行する |
| `*.bat` | LF | CRLF | CRLFを要求する実行環境で利用する |
| `*.bin` | 元のバイト列 | 元のバイト列 | 改行と見なしてデータを変換しない |

`*.sh` の行は、共通の自動判定に任せずテキストとして扱うことを明示するために記述しています。`*.bat` の例外は、CRLFが必要な場合にだけ使用します。すべてのバッチファイルにCRLFが必須という意味ではありません。

改行を統一するだけなら、`*.bin -text` でも変換を停止できます。上の例では、行単位の差分や自動マージにも適さないバイナリデータを想定し、これらの扱いをまとめて指定する `binary` を選択しています。`!eol` は共通設定で指定した取り出し時の改行コードを解除します。

新規ファイルへの導入は、次の[基本手順](#gitattributes-setup)で行います。既に登録されているファイルへの影響は、[既存リポジトリで設定を変更する場合](#gitattributes-existing)で解説しています。

## 基本手順：設定の作成・登録・確認
{: #gitattributes-setup }

Gitが利用でき、コミット用の氏名とメールアドレスを設定済みであることを前提とします。説明用の新規リポジトリ `gitattributes-demo` は初期化済みで、まだコミットや属性設定がない状態から開始します。個人用の属性設定や独自の変換処理も適用されていないものとします。Gitの初期化は[ローカルリポジトリの初期化](/blog/2026/add-local-project-to-github/#initialize)、氏名とメールアドレスの設定は[コミットの作成](/blog/2026/add-local-project-to-github/#commit)で解説しています。今回の確認にGitHubへの登録は必要ありません。

### 1. 設定ファイルを保存する

リポジトリのルートに `.gitattributes` を作成し、[設定例](#gitattributes-example)の内容をUTF-8・LFで保存します。ファイル名に `.txt` などの拡張子を追加しないでください。

動作を確認するため、同じディレクトリに次のファイルを用意します。テキストは各行をCRLFで区切り、最後の行もCRLFで終える状態にします。エディターの改行コード設定を利用してください。CRLFからLFへの変換を拒否する `core.safecrlf=true` を使用している場合は、個人設定を変更せず `note.txt` と `run.sh` をLFで保存します。その場合は登録直後から両ファイルが `w/lf` となります。

| ファイル名 | 内容 |
| --- | --- |
| `note.txt` | 1行目に `hello`、2行目に `world` |
| `run.sh` | 1行目に `#!/bin/sh`、2行目に `echo hello` |
| `run.bat` | 1行目に `@echo off`、2行目に `echo hello` |
| `data.bin` | 任意のバイナリファイルをコピーしたもの |

実際のプロジェクトに導入する場合は、説明用ファイルを作成する必要はありません。管理対象の実ファイルを使用します。バイナリの登録が不要なら `data.bin` は省略し、以降のコマンドからもその名前を取り除きます。

### 2. 適用される属性を確認する

リポジトリのルートで次を実行します。

```bash
git check-attr text eol diff merge -- note.txt run.sh run.bat data.bin
```

[`git check-attr`](https://git-scm.com/docs/git-check-attr) は、パスごとの属性の解決結果を表示するコマンドです。`text eol diff merge` は確認する属性名、`--` は属性名と対象パスの区切りです。ファイルの内容やコミットの状態は変更されません。

出力は次のとおりです。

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
data.bin: eol: unspecified
data.bin: diff: unset
data.bin: merge: unset
```

`set` は有効、`unset` は明示的に無効、`unspecified` は未指定を意味します。`auto` や `lf` は設定された文字列の値です。未指定の `diff` や `merge` についてはGitの通常の処理が使われます。

期待する属性と異なる場合は、ファイル名、配置場所、[設定の優先順位](#gitattributes-priority)を確認してから登録します。

### 3. ファイルを登録する

```bash
git add -- .gitattributes note.txt run.sh run.bat data.bin
```

[`git add`](https://git-scm.com/docs/git-add) は指定したファイルの内容をインデックス（次のコミットに含める内容の準備場所）へ登録します。`--` より後は対象パスです。設定ファイルと対象ファイルを明示的に指定し、関係のないファイルを登録しません。

この時点で、テキストのCRLFがLFに変換されます。ただし変換された内容はインデックスに記録されるのであって、エディターで保存したファイル自体が書き換わるわけではありません。

### 4. 登録結果を確認する
{: #gitattributes-index-check }

```bash
git ls-files --eol -- note.txt run.sh run.bat data.bin
```

[`git ls-files --eol`](https://git-scm.com/docs/git-ls-files) は、登録済みのファイルについて、インデックスと現在の作業ファイルの改行コード、および変換に使う属性を表示します。`--eol` が改行情報を表示するオプションで、`--` の後は対象パスです。

先ほどの入力を登録した直後の出力例です。

```text
i/-text w/-text attr/-text             data.bin
i/lf    w/crlf  attr/text=auto eol=lf  note.txt
i/lf    w/crlf  attr/text eol=crlf     run.bat
i/lf    w/crlf  attr/text eol=lf       run.sh
```

| 表示 | 意味 |
| --- | --- |
| `i/` | インデックス内の内容 |
| `w/` | 作業ディレクトリ内の実ファイル |
| `attr/` | 改行変換に使用される属性 |
| `lf`、`crlf` | LF、CRLFで区切られた内容 |
| `mixed` | LFとCRLFが混在 |
| `none` | LF・CRLFによる改行なし |
| `-text` | Gitが改行情報の表示でテキストとして扱わない内容、または変換しない属性 |

`data.bin` の `i/` と `w/` の値は実際の内容に依存します。この例ではバイナリと判定されるデータを使用しています。`attr/-text` なら、改行変換は無効です。

3つのテキストが `i/lf` となり、`w/crlf` のままでも、登録時の変換は目的どおりです。`git check-attr` だけでは実際の改行コードを確認できず、`git ls-files --eol` だけでは差分・マージ属性を確認できません。両方を確認する理由は、設定の解決結果と実データの状態が別だからです。

コミットする前に、次のコマンドで登録対象も確認します。

```bash
git diff --cached --stat
```

[`git diff`](https://git-scm.com/docs/git-diff) の `--cached` は次のコミット用に登録した変更を比較する指定で、`--stat` はファイル別の変更量を表示します。初回コミット前は登録したファイルが新規追加として表示されます。意図した設定ファイルと対象ファイル以外が含まれていないことを確認します。

### 5. コミットする

```bash
git commit -m "Add Git attributes"
```

[`git commit`](https://git-scm.com/docs/git-commit) はインデックスの内容をコミットとして記録します。`-m`（`--message`）はコミットメッセージを指定するオプションです。この操作はリモートのリポジトリを変更しません。

```bash
git status --short
```

[`git status --short`](https://git-scm.com/docs/git-status) は未登録・未コミットの変更を短い形式で表示します。説明用リポジトリでは出力が空なら、残っている変更はありません。

属性が意図した値で、登録内容の改行コードが目的と一致し、設定ファイルがコミットされていれば、基本の導入は終了です。共同開発の場合は、通常のPushでこのコミットを共有します。

---

## 任意：取り出したファイルの改行コードも確認する
{: #gitattributes-checkout }

基本手順でコミットしたファイルを実際に取り出したときの改行コードを確認する場合は、別のディレクトリへローカルでCloneします。元の作業ファイルを上書きする必要はありません。

`gitattributes-demo` のルートで次を実行します。親ディレクトリに `gitattributes-check` が存在しないことを前提とします。

```bash
git clone . ../gitattributes-check
```

[`git clone`](https://git-scm.com/docs/git-clone) の第1引数 `.` は現在のローカルリポジトリ、第2引数は新しいリポジトリの保存先です。コミットされた内容から作業ファイルを取り出すため、元の作業ファイルのCRLFがそのままコピーされるわけではありません。

```bash
git -C ../gitattributes-check ls-files --eol -- note.txt run.sh run.bat data.bin
```

[`git -C`](https://git-scm.com/docs/git) は、その直後に指定したディレクトリを作業場所としてGitコマンドを実行するオプションです。現在の端末の作業ディレクトリは変更しません。

```text
i/-text w/-text attr/-text             data.bin
i/lf    w/lf    attr/text=auto eol=lf  note.txt
i/lf    w/crlf  attr/text eol=crlf     run.bat
i/lf    w/lf    attr/text eol=lf       run.sh
```

登録直後にはすべてのテキストが `w/crlf` でしたが、取り出し後は `note.txt` と `run.sh` が `w/lf` になります。`run.bat` は `i/lf` と `w/crlf` の組み合わせです。この違いが得られれば、ファイル別の取り出し規則が適用されています。

## なぜ登録時と取り出し時で改行コードが異なるのか

Gitが管理する内容と、現在編集しているファイルの内容は別です。エディターが保存したファイルをGitが読み取り、登録用の内容へ変換します。取り出し時には逆方向の処理が行われます。

| 処理 | 読み取り元 | 書き込み先 | 改行コードの扱い |
| --- | --- | --- | --- |
| エディターで保存 | 編集中の内容 | 作業ファイル | エディターの設定 |
| `git add` | 作業ファイル | インデックス | `text` などによるLFへの変換 |
| `git commit` | インデックス | コミット | 登録済みの内容を記録 |
| チェックアウト（コミットからファイルを取り出す操作） | 登録された内容 | 作業ファイル | `eol` などによるLF・CRLFの選択 |

例えば、LFで記録されたバッチファイルをCRLFへ変換して取り出しても、その後に変更せず登録すればLFに戻ります。取り出し時にCRLFを使う開発者とLFを使う開発者がいても、登録時の規則が同じなら、改行コードの違いだけでコミット内容が変わることを防げます。

[Gitの改行変換の仕様](https://git-scm.com/docs/gitattributes#_end_of_line_conversion)では、こうした登録時の正規化と取り出し時の変換を区別しています。`.gitattributes` 自体を保存しただけでは、作業ディレクトリや過去に登録された内容が一括で書き換わることはありません。

## text・eol・binaryの違いと選択基準

`text` は改行変換の有無、`eol` は取り出したテキストの改行コード、`binary` は改行変換・差分・マージをまとめて変更する指定です。テキストの扱いを決めるだけなら `text` と `eol` を使い、行単位で比較・マージできないバイナリデータには `binary` を使います。

### textとeol

同じUTF-8・CRLFの `note.txt` を初めて登録し、そのコミットから取り出す場合の比較です。他の属性や独自の変換処理はなく、`core.autocrlf=false`、`core.eol=lf` とします。各行は独立した設定例です。

| 指定 | 登録後 | 取り出し後 | 選択条件 |
| --- | --- | --- | --- |
| `text` | LF | LF | テキストと確定している |
| `text=auto` | LF | LF | 内容からGitに判定させる |
| `text eol=lf` | LF | LF | 取り出し時もLFに固定する |
| `text eol=crlf` | LF | CRLF | 取り出し時にCRLFが必要 |
| `-text` | CRLF | CRLF | 改行変換を行わない |
| 指定なし | CRLF | CRLF | Gitの個別設定に委ねる |

この条件では `text` と `text=auto` の結果は一致します。しかし、内容がバイナリの場合には `text` が強制的に変換対象とするのに対し、`text=auto` は内容を判定します。したがって、全ファイルには `text=auto` を指定し、テキストと分かっている形式には `text` を使うという選択が成立します。

また、`eol=lf` だけを記述した場合、`text` が未指定ならGitはテキストとして扱います。`text=auto` が既に指定されていれば自動判定は維持されます。`-text` が指定されていれば `eol` による改行変換は行われません。両属性の関係は[公式のtext・eol属性の説明](https://git-scm.com/docs/gitattributes#_checking_out_and_checking_in)に記載されています。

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

## ファイルの指定方法と設定の優先順位
{: #gitattributes-priority }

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

作業ファイル側に属性ファイルがない場合はインデックス内の設定が利用され、チェックアウト時は逆にインデックス内の属性ファイルが優先されます。Gitは設定ファイルそのものも登録対象として扱うからです。

## core.autocrlf・core.eolとの違い

`.gitattributes` はパスごとの規則をコミットで共有するために使います。`core.autocrlf` と `core.eol` はGitの設定値であり、対象となるリポジトリやユーザーの環境単位の動作を指定します。ファイル別の改行を共有する目的なら `.gitattributes` を選びます。

[Gitの設定仕様](https://git-scm.com/docs/git-config#Documentation/git-config.txt-coreautocrlf)で定められた `core.autocrlf` の動作を、属性が未指定の状態で同じCRLFの新規テキストを登録して取り出す場合について比較します。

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

## 改行以外に指定できる属性

`.gitattributes` は改行コード専用の設定ではありません。例えば次の属性もGitの処理を変更します。

| 属性 | 指定例 | 結果・利用条件 |
| --- | --- | --- |
| `diff` | `*.java diff=java` | Java向けの差分表示を使用 |
| `merge` | `*.bin -merge` | 内容のマージが必要なら競合として扱う |
| `export-ignore` | `docs/** export-ignore` | `git archive` で作成する配布用アーカイブから対象を除外 |
| `working-tree-encoding` | `*.ps1 text working-tree-encoding=UTF-16LE eol=crlf` | 作業ファイルを指定した文字コードで扱い、GitにはUTF-8で登録 |

表は属性ごとの独立した使用例です。[gitattributesの公式仕様](https://git-scm.com/docs/gitattributes)に各属性の動作が定義されています。

`working-tree-encoding` は、UTF-8で保存できないファイルをGit内ではUTF-8として扱う必要がある場合に使用します。指定した文字コードと作業ファイルが一致し、関係するすべてのGitクライアントがこの属性に対応していることが条件です。UTF-8のファイルに新たに指定する必要はありません。

## 既存リポジトリで設定を変更する場合
{: #gitattributes-existing }

既にファイルをコミットしているプロジェクトでは、まず既存の属性ファイルとプロジェクトの改行規約を確認します。設定ファイルを新たに置いても、過去のコミットや現在の作業ファイルは一括で変換されません。

特に `text=auto` では、既にCRLFで登録されたテキストを自動的にLFに変換しない条件があります。設定を導入しただけで登録済みファイルがすべてLFになったとは判定できないため、[登録結果の確認](#gitattributes-index-check)と同様に `git ls-files --eol` でインデックス側の内容を確認します。

Gitには、追跡済みファイルに新しい変換規則を再適用する [`git add --renormalize`](https://git-scm.com/docs/git-add) というオプションもあります。これは既存ファイルを改めて登録する操作であり、設定ファイルを作成することとは異なります。既存の内容を一括で変更する必要があるかどうかは、対象ファイルの規約と現在の登録状態に基づいて判断します。新規ファイルへの設定の導入だけなら、この操作は不要です。

また、`core.safecrlf=true` を設定している環境では、Gitが取り出し時に元の改行状態を再現できない変換を検出して、登録を拒否する場合があります。例えば、LFへの統一を指定したファイルがCRLFで保存されている場合です。目的の作業ファイルの改行コードを確認し、意図した規約で保存してから登録します。`core.safecrlf=warn` では同じ条件で警告が出ても登録は継続します。この動作は[core.safecrlfの仕様](https://git-scm.com/docs/git-config#Documentation/git-config.txt-coresafecrlf)に記載されています。

## まとめ

OSや個人のGit設定に依存せず改行コードを統一するには、リポジトリの `.gitattributes` に共通規則とファイル別の例外を記述します。GitへLFで登録することと、作業ファイルをLFまたはCRLFで取り出すことは別の設定です。改行変換を行わないバイナリについても明示的に扱えます。

設定の解決結果は `git check-attr`、実際に登録した内容と作業ファイルの改行は `git ls-files --eol` で確認します。編集・保存時の規則も共有したい場合は、EditorConfigの対応機能を併用します。

## 参考資料

2026年12月14日時点の公式ドキュメントに基づく説明です。基本手順の属性解決・登録・ローカルClone後の出力はLinux上のGit 2.47.3で、個人・システム共通のGit設定を除外した説明用リポジトリにおいて確認した結果です。バイナリの試験入力には16進表記で `00 0D 0A 01` の4バイトを使用し、取り出し後の内容が一致することも確認しています。出力例では列の間隔を読みやすく調整しています。各比較表は、記載した条件での仕様上の結果です。

- [Git — gitattributes](https://git-scm.com/docs/gitattributes)
- [Git — git-config](https://git-scm.com/docs/git-config)
- [Git — git-check-attr](https://git-scm.com/docs/git-check-attr)
- [Git — git-ls-files](https://git-scm.com/docs/git-ls-files)
- [Git — git-add](https://git-scm.com/docs/git-add)
- [EditorConfig Specification](https://spec.editorconfig.org/)
