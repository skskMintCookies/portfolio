---
layout: post
title: ".gitattributes の使い方：改行コードとファイルの扱いを Git で統一する"
date: 2026-12-14 21:42:00 +0900
description: ".gitattributes の設定例、改行コードの変換、バイナリファイルの扱い、core.autocrlf や EditorConfig との違い、設定結果の確認方法を解説します。"
categories:
  - 開発環境・開発ツール
tags:
  - Git
  - .gitattributes
  - 改行コード
---

## 設定例と選択基準
{: #line-ending-scope}

Git でファイルを登録するときの改行コードと、登録されたファイルを取り出すときの改行コードをプロジェクト単位で指定するには、リポジトリの最上位ディレクトリに `.gitattributes` を作成します。

改行には LF（Line Feed）と CRLF（Carriage Return と Line Feed の組み合わせ）などの表現があります。例えば UTF-8 では LF は `0A` の1バイト、CRLF は `0D 0A` の2バイトで記録されます。画面上では同じ改行でも、ファイルに記録されているデータは異なります。

新規に登録する、改行を含む通常のテキストファイルに対する設定を、目的別に比較します。ほかの属性や変換処理による上書きがなく、登録時の変換が拒否されない場合の結果です。

| 目的 | 設定 | Git に登録 | 取り出し時 |
| --- | --- | --- | --- |
| テキストの登録形式を統一し、取り出し形式は利用者に任せる | `* text=auto` | LF | Git の設定・OS に従う |
| 取り出し形式も LF に統一する | `* text=auto eol=lf` | LF | LF |
| シェルスクリプトを必ずテキストとして扱い、LF で取り出す | `*.sh text eol=lf` | LF | LF |
| バッチファイルを CRLF で取り出す必要がある | `*.bat text eol=crlf` | LF | CRLF |
| バイナリデータの改行変換だけを禁止する | `*.bin -text` | 変換なし | 変換なし |
| 改行変換に加え、テキストとしての差分表示・自動結合を禁止する | `*.bin binary` | 変換なし | 変換なし |

OS や個人の Git 設定にかかわらず、プロジェクト内のテキストを LF で取り出すことを基本方針とする場合は、次の設定を使用します。CRLF が必要なファイル形式と、テキストとして扱わないファイル形式だけを例外にします。

```text
* text=auto eol=lf
*.bat text eol=crlf
*.bin binary
```

この例では、Windows 向けのバッチファイルの配布形式を CRLF と定め、`.bin` をバイナリデータ専用の拡張子としています。すべてのバッチファイルに CRLF が必須という意味ではありません。LF で扱える場合は `*.bat` の行を省略します。Git の自動判定に任せてよいバイナリ形式については、拡張子を一つずつ列挙する必要はありません。

特定のファイル形式にだけ規則を適用し、それ以外を従来の Git 設定に任せるなら、全体に一致する `*` の行を設けず、必要な形式だけを指定します。例えば、Unix 系環境で実行するシェルスクリプトだけを LF にする場合は、`*.sh text eol=lf` を記載します。スクリプトの先頭行に CR が残ると、その CR が実行プログラムのパスの一部として解釈され、実行に失敗する場合があるためです。

既に CRLF のまま Git に登録されているテキストは、`text=auto` を設定しただけでは LF にならないことがあります。登録済みファイルにも新しい規則を適用する手順は [登録済みファイルに適用する場合](#existing-files) で解説しています。

新規登録から始める場合は [基本手順](#initial-setup) を使用します。

### Git に登録する内容と、編集するファイルの違い

Git は、普段編集するファイルと、次のコミットに含める内容を区別します。後者を準備する領域をインデックスと呼びます。

例えば、CRLF で保存した `build.bat` に `text eol=crlf` を適用した場合、次のようになります。

| 処理 | 内容の所在 | 改行 |
| --- | --- | --- |
| ファイルを保存 | 作業ディレクトリ | CRLF |
| `git add` で登録 | インデックス | LF |
| `git commit` で記録 | リポジトリ | LF |
| 記録された内容から新しくファイルを取り出す | 作業ディレクトリ | CRLF |

`git add` は元のファイルを書き換えず、登録する内容を変換します。`git commit` はインデックスの内容を記録するため、コミット時に再び改行を変換するわけではありません。

`eol=crlf` は取り出し時の形式を指定する属性です。Git に CRLF のまま記録する指定ではありません。このように、利用者が編集する形式を維持しながら、Git に記録する形式を統一できます。[gitattributes の公式仕様](https://git-scm.com/docs/gitattributes#_checking_out_and_checking_in) では登録時と取り出し時の変換を区別しています。Git 2.56.0 の実装でも [登録時の変換](https://github.com/git/git/blob/v2.56.0/convert.c#L1456) と [取り出し時の変換](https://github.com/git/git/blob/v2.56.0/convert.c#L1502) は別の処理です。

## 属性の書き方と設定の組み合わせ

### 対象ファイルの指定

各行は、対象ファイルを選ぶパターンと、それに適用する属性を空白で区切って記載します。

| パターン | 対象 |
| --- | --- |
| `*` | すべての階層のファイル |
| `*.sh` | すべての階層の `.sh` ファイル |
| `/build.sh` | 設定ファイルと同じディレクトリの `build.sh` |
| `reports/**` | `reports` ディレクトリ内のすべての階層のファイル |

`reports/` だけでは配下のファイルに適用されません。また、`.gitignore` のようにパターンの先頭に `!` を付けて対象を除外することはできません。例外を設ける場合は、後続の行で属性を指定し直します。

### text と eol の使い分け

`text` は改行変換を行うかを決め、`eol` は変換対象のファイルを取り出す際の改行形式を決めます。ファイル形式がテキストだと分かっている場合は `text`、複数の形式をまとめて指定する場合は `text=auto`、改行変換を行わない場合は `-text` を使用します。

| text の指定 | 改行変換の判断 |
| --- | --- |
| `text` | テキストとして変換する |
| `text=auto` | Git が内容を判定する。既に CRLF で登録されている場合などは変換しない |
| `-text` | 改行変換を行わない |
| `!text` | text を未指定に戻す |

`text` が未指定の場合は、`eol` の指定によってテキスト扱いが有効になり、どちらも未指定なら `core.autocrlf` が変換の判断に用いられます。

| eol の指定 | 取り出し時の形式 |
| --- | --- |
| `eol=lf` | 正規化された LF のまま |
| `eol=crlf` | CRLF に変換 |
| 未指定・`!eol` | Git の設定・OS に従う |

`-text` のファイルには `eol` を指定しても改行変換は行われません。

例えば、次の二つは、通常のテキストファイルである新規の `build.sh` を CRLF で作成して登録する場合、どちらも LF に変換します。

設定A（自動判定を維持）：

```text
* text=auto
*.sh eol=lf
```

設定B（テキストとして明示）：

```text
* text=auto
*.sh text eol=lf
```

一方、既に CRLF で登録されている `build.sh` に対して通常の登録操作を行った場合は結果が異なります。次の表は Linux 上の Git 2.47.3 で、`core.autocrlf=false`、ほかの変換設定なしの条件で確認した結果です。いずれも入力ファイルの内容と改行は同じです。

| 開始状態 | 設定A：登録後 | 設定B：登録後 |
| --- | --- | --- |
| 未登録の CRLF テキスト | LF | LF |
| CRLF で登録済みの同じテキスト | CRLF | LF |

設定Aでは `text=auto` が残るため、既に CRLF で登録されたファイルは通常の登録では変換されません。設定Bでは `text` を指定することでこの自動判定の条件を外しています。内容の判定でバイナリと判定される場合にも両者の差が生じるため、テキストかどうか分からない形式を強制的に `text` として扱う必要はありません。

通常のテキストであり、拡張子によって変換を確実に指定したい場合は設定Bを選びます。自動判定を維持したい場合は設定Aを選びます。登録済みの内容をまとめて再評価する方法は [登録済みファイルに適用する場合](#existing-files) に掲載しています。

### -text・-diff・-merge・binary の違い

改行変換だけを禁止するなら `-text`、差分表示だけをテキスト扱いにしないなら `-diff`、マージ時にファイル内容をテキストとして自動結合させないなら `-merge` を指定します。三つとも必要なら `binary` を使用します。

| 指定 | 改行変換 | テキスト差分 | テキスト結合 |
| --- | --- | --- | --- |
| `-text` | 無効 | 指定しない | 指定しない |
| `-diff` | 指定しない | 無効 | 指定しない |
| `-merge` | 指定しない | 指定しない | 無効 |
| `binary` | 無効 | 無効 | 無効 |

指定しない処理は、別の属性や Git の設定・判定に従います。`binary` は `-diff -merge -text` を一括で設定する標準の属性です。[Git 2.56.0 の attr.c](https://github.com/git/git/blob/v2.56.0/attr.c#L639) に定義されています。

例えば、三つの値を含むデータファイル `data.bin` を想定します。比較のため、Git が自動判定ではテキストとみなす次の内容を使用します。改行は LF です。

```text
first
second
third
```

二つのブランチで、一方は1行目を `FIRST`、もう一方は3行目を `THIRD` に変更してコミットしたとします。それぞれの属性を単独で指定した場合の差分表示と、変更を統合するマージの結果は次のとおりです。Git 2.47.3 で同じ開始状態から検証しています。

| 指定 | 1行目の変更の表示 | マージ後 |
| --- | --- | --- |
| `-text` | `-first` と `+FIRST` | FIRST / second / THIRD |
| `-diff` | Binary files … differ | FIRST / second / THIRD |
| `-merge` | `-first` と `+FIRST` | 競合。現在の側の内容を保持 |
| `binary` | Binary files … differ | 競合。現在の側の内容を保持 |

正常に結合した場合は両方の変更が残り、競合した場合は利用者が採用する内容を決める必要があります。上の例では `-diff` を指定してもマージの動作は変わりません。また、`-merge` はファイル内容の結合が必要な場合の指定なので、片方だけに変更がある場合まで必ず競合するわけではありません。

画像や ZIP など、行単位の自動結合に適さない形式を明示的に扱う場合には、例えば `*.png binary` や `*.zip binary` を設定します。改行変換だけを禁止し、テキスト差分や結合の扱いは維持したい場合には `-text` を選びます。

`binary` はファイルを Git の管理対象から除外したり、別途指定されたフィルターによる変換まで禁止したりする設定ではありません。差分と結合の仕様は [gitattributes の diff・merge の説明](https://git-scm.com/docs/gitattributes#_generating_diff_text) に記載されています。

### 複数の設定が一致する場合の優先順位

同じ `.gitattributes` 内では、後の行が先の行に優先します。ただし上書きするのは同じ属性だけです。

```text
* text=auto
*.txt text eol=lf
reports/** eol=crlf
```

この設定では `notes.txt` と `reports/monthly.txt` はともに `text` が有効になります。`reports/monthly.txt` だけは後続の行によって `eol=crlf` になります。

複数のディレクトリや設定ファイルから属性が指定される場合は、次の優先順位に従います。上にあるものほど優先されます。

| 設定ファイル | 適用範囲 | 通常のコミットで共有 |
| --- | --- | --- |
| `.git/info/attributes`（通常のリポジトリの場合） | そのリポジトリ固有のローカル設定 | しない |
| 対象ファイルと同じディレクトリの `.gitattributes` | そのディレクトリ以下 | する |
| 親ディレクトリの `.gitattributes` | そのディレクトリ以下。近い親を優先 | する |
| `core.attributesFile` が指定するファイル | 利用者の設定 | しない |
| Git のインストール先の `etc/gitattributes` | システム全体 | しない |

利用者全体の属性ファイルの既定の保存先は、`$XDG_CONFIG_HOME/git/attributes` です。`XDG_CONFIG_HOME` が未設定または空の場合は `$HOME/.config/git/attributes` になります。利用者全体の属性ファイルは、リポジトリの共有設定より優先されません。共有設定を個別に上書きできるのは、より優先順位の高い `.git/info/attributes` です。

例えば、ルートの設定が先ほどの例で、`reports/.gitattributes` に `*.txt eol=lf` を記載すると、`reports/monthly.txt` の取り出し形式は LF になります。属性を未指定に戻したい場合には `!eol` を記載します。無効化する `-text` と、未指定に戻す `!text` は別の指定です。

共有する規則は `.gitattributes` に記載します。実際に適用された属性の確認方法は [基本手順の属性確認](#check-attributes) で解説しています。パターン、属性の状態、優先順位の詳細は [gitattributes の DESCRIPTION](https://git-scm.com/docs/gitattributes#_description) に定義されています。

## 基本手順：新しくファイルを登録する場合
{: #initial-setup}

Git がインストールされ、コミット用のユーザー名とメールアドレスを設定したローカルリポジトリで操作します。ターミナルをリポジトリのルートディレクトリで開いてください。リモートリポジトリや GitHub アカウントは不要です。

説明用の共通例として、まだ Git に登録していない次のファイルが存在する状態から始めます。テキストの各行の末尾には CRLF を含め、バイナリデータの値は16進数で示しています。

| ファイル | 内容 |
| --- | --- |
| `build.sh` | 1行目 `#!/bin/sh`、2行目 `echo hello` |
| `build.bat` | 1行目 `@echo off`、2行目 `echo hello` |
| `notes.txt` | `hello` |
| `data.bin` | `00 0D 0A FF` の4バイト |

実際のプロジェクトでは、この例のファイルを新たに作成する必要はありません。コマンドに指定するファイル名を実際の登録対象に置き換えます。対象のファイルに対し、別のフィルターや優先順位の高い属性による変換はないものとします。

### 1. 作業状態と改行変換の設定を確認する

```bash
git status --short
```

`status` は登録済みの変更と作業ディレクトリの変更を表示します。`--short` は簡潔な表示形式です。この例の未登録ファイルには `??` が付きます。他の作業の変更が既にコミット対象に含まれている場合は、それらを今回のコミットと区別してから進めます。

次に、変換が拒否される条件を確認します。

```bash
git config get --show-origin core.safecrlf
```

`config get` は Git の設定値を取得し、`--show-origin` はその設定元も表示します。例えばリポジトリの設定が有効なら、次のように表示されます。

```text
file:.git/config    true
```

| core.safecrlf の値 | Git の動作 |
| --- | --- |
| 未設定・false | この設定による変換の拒否や警告は行わない |
| warn | 元の改行に戻せない変換を警告するが許可する |
| true | 元の改行に戻せない変換を拒否する |

未設定の場合は何も表示されず、コマンドの終了コードは1です。現在の設定が `true` の場合でも、この段階で永続設定を変更する必要はありません。意図した変換を実行する方法は [ファイルの登録](#stage-files) に掲載しています。

設定値の意味は [git-config の core.safecrlf](https://git-scm.com/docs/git-config#Documentation/git-config.txt-coresafecrlf) に定義されています。

### 2. .gitattributes を保存する

リポジトリの最上位ディレクトリに次の内容のファイルを保存します。名前は `.gitattributes` であり、末尾に `.txt` などは付けません。改行は LF で保存します。

```text
* text=auto eol=lf
*.bat text eol=crlf
*.bin binary
```

この設定では `build.sh` と `notes.txt` は取り出し時も LF、`build.bat` は CRLF、`data.bin` は改行変換なしになります。既に `.gitattributes` が存在する場合は、関係のない設定を残し、優先順位を考慮して必要な行を変更します。

### 3. 適用される属性を確認する
{: #check-attributes}

```bash
git check-attr text eol diff merge -- build.sh build.bat notes.txt data.bin
```

`check-attr` はパスに対して有効な属性を表示します。`text eol diff merge` は確認する属性名、`--` より後ろは対象ファイルのパスです。この操作はファイルの内容や登録状態を変更しません。

この例では次の結果になります。

```text
build.sh: text: auto
build.sh: eol: lf
build.sh: diff: unspecified
build.sh: merge: unspecified
build.bat: text: set
build.bat: eol: crlf
build.bat: diff: unspecified
build.bat: merge: unspecified
notes.txt: text: auto
notes.txt: eol: lf
notes.txt: diff: unspecified
notes.txt: merge: unspecified
data.bin: text: unset
data.bin: eol: lf
data.bin: diff: unset
data.bin: merge: unset
```

`set` は有効、`unset` は無効、`unspecified` は未指定を表します。`data.bin` の `eol: lf` は先頭の共通設定から継承された値ですが、`text: unset` なので改行変換は行われません。`diff` と `merge` も無効になっています。

結果が意図と異なる場合は、設定の優先順位を確認して規則を修正します。各属性の出力形式は [git-check-attr の公式マニュアル](https://git-scm.com/docs/git-check-attr) に記載されています。

### 4. ファイルをコミット対象に登録する
{: #stage-files}

`core.safecrlf` が未設定・`false`・`warn` の場合は、次のコマンドを実行します。

```bash
git add -- .gitattributes build.sh build.bat notes.txt data.bin
```

`add` は指定したファイルの内容をインデックスに登録します。`--` 以降は登録対象のファイルです。

`core.safecrlf=true` の場合、同じコマンドを実行すると、例えば次のエラーが発生します。

```text
fatal: CRLF would be replaced by LF in build.sh
```

元の CRLF に戻せない変換を Git が拒否したためです。改行の変更が意図したものであることを確認し、変換すべきでないファイルに `-text` または `binary` が適用されているなら、通常のコマンドに代えて次を実行します。

```bash
git -c core.safecrlf=false add -- .gitattributes build.sh build.bat notes.txt data.bin
```

`-c` は Git 全体のオプションであり、後続の一回のコマンドに限って設定値を上書きします。この場合は、明示的に選んだ改行の変換を登録時にだけ許可します。`.git/config` やユーザーの設定ファイルは変更されないため、成功・失敗にかかわらず設定を復元する操作は不要です。

元が `true` だった場合は、次のコマンドを再実行し、値と設定元が変化していないことを確認します。

```bash
git config get --show-origin core.safecrlf
```

コマンド単位で指定する設定の有効範囲は [git の -c オプション](https://git-scm.com/docs/git#Documentation/git.txt--cltnamegtltvaluegt) に記載されています。

### 5. 登録された改行コードと内容を確認する

```bash
git ls-files --eol -- build.sh build.bat notes.txt data.bin
```

`ls-files` は登録されたファイルを表示します。`--eol` を指定すると、インデックスと作業ディレクトリのそれぞれの改行情報、および改行変換に関係する属性を確認できます。

Git 2.47.3 で先の入力例を登録した直後の結果は次のとおりです。列の空白は読みやすいように調整しています。

```text
i/lf    w/crlf  attr/text eol=crlf     build.bat
i/lf    w/crlf  attr/text=auto eol=lf  build.sh
i/-text w/-text attr/-text             data.bin
i/lf    w/crlf  attr/text=auto eol=lf  notes.txt
```

| 表示 | 意味 |
| --- | --- |
| `i/` | インデックスに登録された内容 |
| `w/` | 現在の作業ディレクトリのファイル |
| `attr/` | 改行変換に関係する属性 |
| `lf`、`crlf`、`mixed` | LF、CRLF、改行形式の混在 |
| `none` | 改行がない |
| `-text` | 内容の判定がバイナリ、または text 属性の無効化（表示欄による） |

この例では3つのテキストファイルの `i/lf` と `data.bin` の `attr/-text` が登録結果の確認条件です。`w/crlf` が残るのは `git add` が作業ディレクトリを書き換えないためであり、変換失敗ではありません。バイナリファイルの `i/-text` だけでは、元のバイト列との一致までは確認できません。

`git check-attr` は登録前でも使える属性確認コマンドです。`git ls-files --eol` は登録された内容の確認にも使えますが、差分や結合に関する属性までは表示しません。目的に応じて使い分けます。[git-ls-files の公式マニュアル](https://git-scm.com/docs/git-ls-files) に出力の意味が記載されています。

続けて、コミットに含まれる変更を確認します。

```bash
git status --short
git diff --cached
```

`git diff` は変更内容を表示します。`--cached` は次のコミットに含まれる変更を確認する指定です。設定ファイルと対象ファイルだけが登録され、意図した内容になっていることを確認します。

### 6. コミットする

```bash
git commit -m "Add Git attributes"
```

`commit` はインデックスの内容を記録します。`-m`（`--message`）はコミットメッセージを指定するオプションです。

```bash
git status --short
```

ほかに作業中の変更がなければ、何も表示されません。意図した属性、登録内容、コミット対象を確認し、コミットが成功すればローカルでの設定作業は完了です。

設定を他の利用者と共有する場合は、このコミットをリモートリポジトリに送信し、利用者が取得する必要があります。ローカルでのコミットだけでは配布されません。

現在編集中のファイルも LF に変更する必要がある場合は、エディターで改行形式を選んで保存します。新たに取り出すファイルについては、設定された取り出し形式が使用されます。

---

## 登録済みファイルに適用する場合
{: #existing-files}

すでに CRLF のまま記録されたテキストファイルを LF に揃える場合には、`git add --renormalize` を使用します。通常の登録では `text=auto` の既存 CRLF が維持される場合がありますが、再正規化は登録済みファイルに対して変換処理を改めて実行します。

新規登録だけを行う場合や、対象が既に LF で登録されていて登録内容を変更する必要がない場合は、この操作は不要です。

以下では、CRLF の `build.sh` と `notes.txt` が既にコミットされている場合を例にします。新規の基本手順とは別の開始状態です。

### 1. 開始状態を確認する

```bash
git status --short
git ls-files --eol -- build.sh notes.txt
```

作業中の変更がなく、再正規化の対象が `i/crlf` または `i/mixed` であることを確認します。既に LF の対象は除外して構いません。

### 2. 設定を保存して対象を確認する

[冒頭の設定例](#line-ending-scope) と同じ規則を `.gitattributes` に LF で保存します。既存の規則がある場合は、必要な変更を行い、関係のない属性は維持します。

```text
* text=auto eol=lf
*.bat text eol=crlf
*.bin binary
```

```bash
git check-attr text eol -- build.sh notes.txt
```

両方のファイルについて `text: auto` と `eol: lf` が適用されることを確認します。

```bash
git add -- .gitattributes
```

LF で保存した設定ファイルをコミット対象に登録します。この操作だけでは `build.sh` と `notes.txt` の登録内容は変更されません。

### 3. 再正規化する

```bash
git add --renormalize -- build.sh notes.txt
```

`--renormalize` は登録済みのファイルに対する登録時の変換処理を再実行し、インデックスに結果を登録します。`--` 以降のパスで対象を限定しています。未登録のファイルを新しく登録するオプションではありません。

Git 2.47.3 で、先の設定を使って CRLF のまま記録されていたテキストを再正規化すると、`i/crlf` が `i/lf` になりました。作業ディレクトリの元の CRLF は変更されませんでした。この再正規化の操作は `core.safecrlf=true`、`false`、`warn` の各設定で成功しました。

再正規化の対象がプロジェクト全体の登録済みファイルである場合には、対象パスの代わりにルートを表す `.` を指定する方法もあります。対象の範囲が限定される場合には、例のようにパスを指定します。[git-add の --renormalize](https://git-scm.com/docs/git-add) に処理対象と変換の仕様が記載されています。

### 4. 結果を確認してコミットする

```bash
git ls-files --eol -- build.sh notes.txt
git diff --cached
git status --short
```

両方が `i/lf` となり、差分に意図した改行と設定の変更だけが含まれていることを確認します。意図しない内容変更がある場合はコミットしません。

```bash
git commit -m "Normalize text file line endings"
```

```bash
git status --short
```

ほかに変更がなく、コミットが成功し、最後の確認で何も表示されなければ設定変更は完了です。既存のコミットを書き換える操作ではなく、新しいコミットに正規化した内容を記録する操作です。

## 関連設定との違いと併用方法

### core.autocrlf・core.eol との使い分け

プロジェクト固有の改行規則を共有する場合は `.gitattributes`、属性で指定していないファイルの Git の改行変換を利用者やリポジトリ単位で設定する場合は `core.autocrlf` と `core.eol` を使用します。明示的な属性が必要な動作を指定しているなら、全員の個人設定を変更する必要はありません。

`core.autocrlf` を指定している場合の違いを、同じ CRLF の `build.sh` を新規登録し、登録された内容から新しく取り出す条件で比較します。Linux 上の Git 2.47.3 で、ほかの変換設定なしの条件で確認した結果です。

| core.autocrlf | 属性なし：登録 | 属性なし：取り出し | `*.sh text eol=lf` あり：登録 | 同：取り出し |
| --- | --- | --- | --- | --- |
| true | LF | CRLF | LF | LF |
| input | LF | LF | LF | LF |
| false | CRLF | CRLF | LF | LF |

属性がない場合は個人の設定によって結果が変わります。`core.autocrlf=input` なら、属性なしでもこの例では同じ結果です。しかし、すべての開発者が同じ設定を使用するとは限りません。共有された属性は、対象パスの処理を明示するために使用します。

`core.eol` は、テキストとして扱われるファイルで取り出し形式が属性によって指定されていない場合に、LF、CRLF、OS の標準形式（native）を選ぶ設定です。次の順で取り出し形式が決まります。

| 条件 | 使用する形式 |
| --- | --- |
| `eol` 属性が有効 | 属性の値（LF または CRLF） |
| 属性なし、`core.autocrlf=true` | CRLF |
| 属性なし、`core.autocrlf=input` | LF（取り出し時の変換なし） |
| 上記以外でテキストとして正規化 | `core.eol`。既定は native |

ここでいう属性なしは `eol` が未指定であることを表します。`-text` で変換を無効にしたファイルは、これらの取り出し形式の選択対象ではありません。

現在の設定を確認する場合には、次のコマンドを使用します。

```bash
git config get --show-origin core.autocrlf
git config get --show-origin core.eol
```

どちらも設定値と取得元を表示する読み取り専用の操作です。値が未設定であれば何も表示されず、終了コードは1になります。`core.autocrlf` と `core.eol` は通常 `.git/config` やユーザーの `.gitconfig` などに保存され、プロジェクトの通常のコミットには含まれません。

設定値・保存先・優先順位は [git-config の公式マニュアル](https://git-scm.com/docs/git-config) に記載されています。

### EditorConfig との使い分け

エディターで保存する時点の改行を揃える場合は `.editorconfig`、Git に登録する内容と取り出す内容を揃える場合は `.gitattributes` を使用します。両方を統一するなら併用します。

例えば、`build.sh` を LF で扱うために、リポジトリのルートにあるそれぞれの設定ファイルへ次の規則を記載します。

`.editorconfig` の追加設定例：

```ini
[*.sh]
end_of_line = lf
```

`.gitattributes` の追加設定例：

```text
*.sh text eol=lf
```

比較条件として、エディターの既定の保存形式が CRLF、`core.autocrlf=true`、新規の通常のテキストファイルであり、登録時の変換が拒否されない場合を考えます。EditorConfig に対応するエディターが設定を適用する場合の仕様に基づく比較例です。

| 適用する設定 | エディターで保存 | Git に登録 | Git から取り出す |
| --- | --- | --- | --- |
| どちらも使わない | CRLF | LF | CRLF |
| EditorConfig のみ | LF | LF | CRLF |
| .gitattributes のみ | CRLF | LF | LF |
| 両方 | LF | LF | LF |

EditorConfig のみを使用すると、保存した時点では LF でも、Git から新しく取り出したファイルが CRLF になることがあります。`.gitattributes` のみなら、Git から取り出した時点では LF でも、エディターによる保存時に CRLF に変わることがあります。

Git とエディターは別々の設定を読むため、双方で同じ改行形式を指定することで処理の違いを揃えます。エディターが EditorConfig に対応していない場合は、そのエディター自体の保存設定が必要です。[EditorConfig の公式仕様](https://spec.editorconfig.org/#supported-pairs) に `end_of_line` が定義されています。

### .gitignore との使い分け

ファイルを登録したうえで扱い方を指定する場合は `.gitattributes`、未登録のファイルを通常の登録対象から除く場合は `.gitignore` を使用します。

例えば、未登録の `data.bin` に対する結果を比較します。ほかに無視する規則がなく、登録時の変換が拒否されない場合です。

| 設定 | 通常の登録操作の結果 |
| --- | --- |
| .gitattributes に `*.bin binary` | 登録され、改行変換されない |
| .gitignore に `*.bin` | 通常の登録対象から除外される |
| 両方 | 通常は登録されない。明示的に強制登録した場合は binary が適用される |

生成物などをそもそも管理対象に含めないなら `.gitignore`、管理対象に含めるバイナリデータなら `.gitattributes` を使用します。既に登録されているファイルに `.gitignore` を追加しても管理対象から外れるわけではありません。[gitignore の公式マニュアル](https://git-scm.com/docs/gitignore) に適用対象が定義されています。

## まとめ

新規のテキストファイルについて、Git に記録する改行だけを統一したいなら `text=auto`、取り出し形式まで統一したいなら `text=auto eol=lf` などを共通の規則にします。既知のテキスト形式を確実に変換する必要があれば `text` を指定し、バイナリの扱いや異なる取り出し形式が必要なファイルは例外として記載します。

設定を保存しただけでは既に記録されている内容は変わりません。新規登録時は適用属性とインデックスの改行を確認し、既存の内容に変更が必要な場合だけ再正規化します。目的に合う規則がコミットに含まれ、登録された内容が意図した結果になっていれば、Git による改行規則の管理を開始できます。
