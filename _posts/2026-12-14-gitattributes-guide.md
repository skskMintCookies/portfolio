---
layout: post
title: ".gitattributesとは？ Gitのファイル属性・改行コードの設定方法を解説"
date: 2026-12-14
description: "Gitの.gitattributesの役割、LF・CRLFの変換、テキストとバイナリの扱い、設定の優先順位、EditorConfigやcore.autocrlfとの違いを具体例で解説します。"
categories:
  - 開発環境・開発ツール
tags:
  - Git
---

Gitで管理するファイルの改行コードや差分の表示方法を、リポジトリ単位・ファイル別に指定するには `.gitattributes` を使用します。Git自身が設定を読み込むため、エディターの種類や追加プラグインに依存しません。

例えば、Gitに記録するテキストと作業中のソースコードをLFで統一し、CRLFが必要なバッチファイルだけ作業時にCRLFで取り出すプロジェクトでは、リポジトリのルートディレクトリ（最上位のフォルダー）に次のファイルを配置します。

```text
* text=auto eol=lf
*.sh text eol=lf
*.bat text eol=crlf
*.bin binary
```

| 対象ファイル | Gitに記録する改行 | Gitが取り出す際の改行 |
| --- | --- | --- |
| `sample.txt` などGitがテキストと判定した新規ファイル | LF | LF |
| `run.sh` | LF | LF |
| `run.bat` | LF | CRLF |
| `data.bin` | 変換しない | 変換しない |

これは新規プロジェクトの説明用の設定例です。WindowsのバッチファイルすべてにCRLFが必須という意味ではありません。使用する実行環境やファイル形式の要件に合わせて例外を指定します。既にGitで管理しているファイルへ設定を追加する場合は、保存済みの内容が自動的には変わらない点にも注意が必要です。

設定ファイルを導入する操作は[基本の導入手順](#attributes-setup)、既存ファイルへの影響は[既にGitで管理している場合](#attributes-existing)で解説しています。

## .gitattributesが作用する範囲

`.gitattributes` はGitがファイルを取り扱う際の規則を定義するテキストファイルです。Gitに登録するファイルの内容や、登録済みの内容を取り出す際の変換、差分表示、マージ（複数の変更の統合）、アーカイブの作成などに作用します。対応する属性は[Git公式のgitattributesマニュアル](https://git-scm.com/docs/gitattributes)で定義されています。

改行コードの変換では、次の3つの場所を区別します。

| 場所 | 内容 |
| --- | --- |
| 作業ツリー | エディターで開いて編集・保存する実際のファイル |
| インデックス（ステージング領域） | 次のコミットに含めるために登録したファイルの内容 |
| コミット | インデックスから記録したプロジェクトの状態 |

LFは改行を1バイト（16進数で `0A`）、CRLFは2バイト（`0D 0A`）で表します。例えば、UTF-8で保存された `hello` の直後の改行は、LFなら `6F 0A`、CRLFなら `6F 0D 0A` で終わります。文字として見える内容が同じでも、ファイルのデータは異なります。

エディターでCRLFのファイルを保存し、Gitに追加すると、改行変換が有効な場合はインデックスにLFの内容が登録されます。その時点では作業ツリーのCRLFは変わりません。コミットはインデックスの内容を記録します。別の作業ツリーへファイルを取り出すときに、Gitは指定された改行コードを適用します。

したがって、Gitに記録する改行をLFに揃えることと、現在エディターで開いているファイルの改行をLFに変更することは別です。

## 基本の導入手順
{: #attributes-setup }

Gitがインストール済みで、ローカルリポジトリにファイルを追加できることを前提とします。以下は初回コミット前のプロジェクトを例にした手順です。`sample.txt`、`run.sh`、`run.bat` はルート直下に存在し、それぞれUTF-8で保存したテキストファイルとします。内容は次のとおりです。

`sample.txt`：

```text
hello
world
```

`run.sh`：

```bash
#!/bin/sh
echo hello
```

`run.bat`：

```bat
@echo off
echo hello
```

3ファイルとも各行を改行で終わらせます。改行変換を観察する場合は、最初に3ファイルをCRLFで保存してください。各コマンドはリポジトリのルートで実行します。バイナリファイルを実際に用意する必要はありません。

### 1. 設定ファイルを作成する

ルート直下に `.gitattributes` というファイルを作成します。先頭のドットを含め、末尾に `.txt` などの拡張子を付けないでください。冒頭の4行の設定をUTF-8のテキストとして保存します。

`* text=auto eol=lf` は、Gitがテキストと判断したファイルをLFで記録し、取り出す際にもLFを使用する指定です。`*.sh` と `*.bat` は拡張子ごとにテキストとして扱うことを明示します。`*.bin binary` は該当ファイルをバイナリとして扱い、改行変換などを無効にします。設定項目の選択基準は[改行コードを制御する属性](#attributes-eol)で説明しています。

### 2. ファイル別の属性を確認する

```bash
git check-attr text eol -- sample.txt run.sh run.bat
```

[git check-attr](https://git-scm.com/docs/git-check-attr) は指定したパスに有効な属性を表示します。`text` と `eol` は確認する属性名、`--` は属性名とファイルパスを区切る記号です。ファイルを変更しません。

期待する出力は次のとおりです。

```text
sample.txt: text: auto
sample.txt: eol: lf
run.sh: text: set
run.sh: eol: lf
run.bat: text: set
run.bat: eol: crlf
```

`set` は値を付けずに属性を有効にした状態です。出力が異なる場合は、設定ファイルの名前・配置先・パターン・[優先順位](#attributes-precedence)を確認します。意図した属性が適用されてから次へ進みます。

### 3. ファイルをGitに追加する

```bash
git add -- .gitattributes sample.txt run.sh run.bat
```

[git add](https://git-scm.com/docs/git-add) は指定したファイルの内容をインデックスに登録します。`--` より後ろは対象ファイルのパスです。`.gitattributes` も登録することで、後のコミットに規則そのものを含められます。

CRLFのファイルがLFに変換される際には、Gitの設定によって警告が表示されることがあります。警告が表示されたことと登録処理が失敗したことは同じではありません。コマンドが成功したことを確認したうえで、次の確認を行います。変換が拒否された場合は、[core.safecrlf](#attributes-safecrlf)の説明に従ってファイルの実際の改行と規則を確認します。

### 4. 記録される改行コードを確認する
{: #attributes-check-eol }

```bash
git ls-files --eol -- sample.txt run.sh run.bat
```

[git ls-filesの --eol オプション](https://git-scm.com/docs/git-ls-files)は、インデックス・作業ツリーの改行コードと改行関連の属性を表示します。`--` の後ろに対象パスを指定します。

3ファイルをCRLFで保存したまま追加した場合の出力例です。列の間隔は環境によって見え方が異なります。

```text
i/lf    w/crlf  attr/text eol=crlf       run.bat
i/lf    w/crlf  attr/text eol=lf         run.sh
i/lf    w/crlf  attr/text=auto eol=lf    sample.txt
```

| 表示 | 確認対象 |
| --- | --- |
| `i/lf` | インデックスにはLFの内容が記録されている |
| `w/crlf` | 作業ツリーのファイルはCRLFのままである |
| `attr/text eol=lf` | テキスト扱いで、取り出す際はLFを使用する |
| `attr/text eol=crlf` | テキスト扱いで、取り出す際はCRLFを使用する |

`i/lf` が3ファイルとも表示され、`attr/` が設定どおりであれば、GitへLFで登録する目的は達成されています。最初からLFで保存していたファイルでは `w/lf` になります。

手順2のコマンドは規則の確認、手順4のコマンドは実際に登録された改行と規則の確認です。前者で正しい属性が表示されても、実データが変換されたことまでは分かりません。

### 5. コミットして設定を共有する
{: #attributes-commit }

コミット前に対象を確認します。

```bash
git diff --cached
```

`--cached` は次のコミットに含まれる変更を表示します。`.gitattributes` と意図したファイルの内容だけが含まれていることを確認します。別の変更が含まれている場合は、そのままコミットせず、意図した内容だけが登録されるようにします。

コミット作成者の設定が済んでいる状態で、次を実行します。

```bash
git commit -m "Define file attributes"
```

`-m`（`--message`）はコミットメッセージを指定するオプションです。インデックスの内容がコミットとして記録されます。コミットが成功し、変更対象に `.gitattributes` が含まれることを確認します。コミット作成者の設定やGitHubへの共有操作は、[ローカルの既存プロジェクトをGitHubに登録する方法]({% post_url 2026-12-09-add-local-project-to-github %}#commit)で解説しています。

### 導入完了

属性が意図どおりに解決され、インデックスに期待する改行コードでファイルが登録され、設定ファイルを含むコミットが作成されれば導入は終了です。他の開発者にも共有する場合は、そのコミットをリモートリポジトリへ送信し、各開発者が変更を取り込みます。

追加のGitプラグインや、全開発者の個人設定の変更は不要です。以降は設定項目の選択、既存ファイルへの適用、他の設定との使い分けが必要な場合の説明です。

## 改行コードを制御する属性
{: #attributes-eol }

### text、text=auto、-textの違い

必ずテキストとして変換したいファイルには `text`、Gitにテキストかどうかを判定させる場合は `text=auto`、元のバイト列を改行変換せず保持したい場合は `-text` を指定します。

次の比較は、初めて登録する `sample.txt` に `hello` とCRLFを保存し、`core.autocrlf=false`、`core.eol=lf`、他の属性・変換なしという同じ条件でGitへ追加する場合です。

| 設定 | インデックスの内容 | 新たに取り出す内容 |
| --- | --- | --- |
| `sample.txt text` | `hello + LF` | `hello + LF` |
| `sample.txt text=auto` | `hello + LF` | `hello + LF` |
| `sample.txt -text` | `hello + CRLF` | `hello + CRLF` |
| 属性の指定なし | `hello + CRLF` | `hello + CRLF` |

このテキスト入力では `text` と `text=auto` の結果は同じです。違いは変換対象の決め方にあります。`text` は内容による自動判定を行わず改行変換の対象にします。`text=auto` はGitがバイナリと判断した場合に改行変換しません。例えばNUL（値が0のバイト）を含むファイルをテキストとして強制指定すると、データの中にあるCRLFまで変更するおそれがあります。

新しいファイルの種類が増えるプロジェクトでは `* text=auto` を共通規則とし、確実にテキストとして変換するファイルや、変換してはいけないファイルに個別の属性を設定します。

### eol=lfとeol=crlfの違い

`eol=lf` と `eol=crlf` は、テキストファイルをGitが作業ツリーに取り出すときの改行形式を選ぶ指定です。どちらもGitに新規登録するテキストはLFになります。実行環境でLFが必要なら前者、CRLFが必要なら後者を選びます。

同じCRLFのテキストをGitに追加した後、新しい作業ツリーへ取り出す場合の比較です。`text` が有効で、ほかの変換処理がないものとします。

| 属性 | 追加直後の作業ツリー | インデックス | 新たに取り出すファイル |
| --- | --- | --- | --- |
| `text eol=lf` | CRLF | LF | LF |
| `text eol=crlf` | CRLF | LF | CRLF |

`eol` だけを指定して `text` が未指定の場合は、Gitが `text` を有効にします。`-text` が明示されている場合は `eol` が指定されていても改行変換しません。

シェルスクリプトをLFにするだけなら、例えば `*.sh text eol=lf` の1行でも目的を達成できます。すべてのファイルに共通規則を設ける必要はありません。冒頭の設定例で共通規則を採用したのは、対象をシェルスクリプトだけでなく、プロジェクトのテキスト全体としたためです。

これらの変換条件は[公式マニュアルのtext・eol属性の説明](https://git-scm.com/docs/gitattributes)に定められています。

### -textとbinaryの違い

改行変換だけを無効にするなら `-text`、改行変換に加えてテキスト形式の差分表示と自動マージも無効にするなら `binary` を選択します。どちらもファイルをGitの管理対象から除外するものではありません。

| 指定 | 改行変換 | 差分表示 | ファイル内容のマージ |
| --- | --- | --- | --- |
| `-text` | 無効 | 他の設定・自動判定による | 他の設定・通常の処理による |
| `binary` | 無効 | 通常の行単位のテキスト差分を表示しない | 内容の自動統合を行わず、必要に応じて競合を報告 |

`binary` はGitが用意している複数属性の一括指定で、`-text -diff -merge` と同じ効果を持ちます。例えば画像や独自バイナリ形式のように、行単位で内容を比較・統合する意味がないファイルには適しています。一方、改行を変換せず保持したいテキスト形式のデータで差分も確認したいなら `-text` だけを使用します。

バイナリと指定してもGitはファイル全体の変更を記録します。詳細は[公式マニュアルのbinary属性とマージ属性](https://git-scm.com/docs/gitattributes)に記載されています。

## 設定の書き方と優先順位
{: #attributes-precedence }

1行に対象パスのパターンと、その対象に設定する属性を空白で区切って記述します。`#` から始まる行はコメントです。

| 記述例 | 適用対象 |
| --- | --- |
| `*` | 配下の全ファイル名 |
| `*.sh` | 下位ディレクトリも含め、拡張子が .sh のファイル |
| `/sample.txt` | 設定ファイルと同じディレクトリのsample.txt |
| `scripts/*.sh` | scripts直下の .sh ファイル |
| `scripts/**` | scripts内の全階層のファイル |

`.gitignore` と類似したパターンを使用しますが、先頭の `!` によるパターンの否定は使用できません。`scripts/` のようにディレクトリだけに一致する指定では配下へ再帰的に適用されないため、配下全体が対象なら `scripts/**` と記述します。

### 属性の4つの状態

| 指定例 | 状態 | `git check-attr` の表示 |
| --- | --- | --- |
| `text` | 有効 | `set` |
| `-text` | 無効 | `unset` |
| `text=auto` | 値を指定 | `auto` |
| `!text` | 未指定の状態に戻す | `unspecified` |

`-text` と `!text` は異なります。前者は改行変換を禁止します。後者は `text` 属性の指定を解除するため、他の属性やGit設定によって改行変換が行われる場合があります。

例えば `* text` の後に `sample.txt !text` を書き、`core.autocrlf=true` とした場合、`sample.txt` の変換は個別に無効化されず、Gitの自動判定に委ねられます。`sample.txt -text` と書いた場合は変換しません。この例では `eol` は指定していません。

### 同じファイル内・複数ファイル間の優先順位

同じ `.gitattributes` では対象パスに一致する後の行が、属性ごとに前の行を上書きします。パターンが具体的かどうかでは決まりません。

例えば次の2行では `scripts/run.sh` は `text=auto eol=lf`、`sample.txt` は `text=auto eol=crlf` になります。

```text
* text=auto eol=crlf
scripts/** eol=lf
```

2行目が上書きしたのは `eol` だけなので、`text=auto` が維持されます。ルートの共通規則を後ろに移動すると、個別規則と競合する属性が共通値で上書きされる場合があります。共通規則を先に、例外を後に記述するのはこのためです。

複数の設定ファイルが存在する場合の優先順位は次のとおりです。上ほど優先されます。

| 優先順位 | ファイル・設定 | 適用範囲 |
| --- | --- | --- |
| 1 | `$GIT_DIR/info/attributes`（通常は `.git/info/attributes`） | ローカルリポジトリ固有 |
| 2 | 対象ファイルに近いディレクトリの `.gitattributes` | そのディレクトリの配下 |
| 3 | 上位ディレクトリの `.gitattributes`（ルートまで） | 各ディレクトリの配下 |
| 4 | `core.attributesFile` で指定するユーザー属性ファイル | ユーザーのリポジトリ |
| 5 | Gitのシステム属性ファイル | システム全体 |

ユーザー属性ファイルの既定の場所は `$XDG_CONFIG_HOME/git/attributes`、その環境変数が未設定または空なら `$HOME/.config/git/attributes` です。全開発者に規則を共有する場合は、コミットできる `.gitattributes` に記述します。個人固有の設定ファイルはコミットされません。

例えばルートで `*.txt text eol=lf` を指定し、`windows/.gitattributes` に `*.txt eol=crlf` を記述すると、`windows/sample.txt` では `text` が維持されて `eol=crlf` が優先されます。ルートの `sample.txt` はLFのままです。

Gitは通常、作業ツリーの属性ファイルを使用し、存在しない場合はインデックスの内容を使用します。チェックアウト時にはインデックス側を先に使用するため、現在の作業ツリーで確認した属性と、取り出す側で使う属性が常に同じとは限りません。探索範囲と優先順位は[公式マニュアルのDESCRIPTION](https://git-scm.com/docs/gitattributes)に定められています。

## core.autocrlf、core.eolとの違い
{: #attributes-config }

`.gitattributes` はファイルごとに共有する規則です。`core.autocrlf` と `core.eol` はGitの設定で、ファイルごとの属性で決まっていない改行変換を制御します。チーム内で同じファイルの改行規則を保証するなら、`.gitattributes` に明示する方式を選びます。

次の表は新規の `sample.txt` をCRLFで保存し、改行属性が未指定の状態で追加してから新たに取り出す場合の比較です。

| `core.autocrlf` | インデックス | 新たに取り出すファイル |
| --- | --- | --- |
| `false` | CRLF | CRLF |
| `true` | LF | CRLF |
| `input` | LF | LF |

`core.eol` はテキスト扱いのファイルで `eol` 属性が未指定の場合に、取り出す際の改行形式を指定します。値は `lf`、`crlf`、`native`（実行環境の標準形式）で、既定値は `native` です。`core.autocrlf=true` または `input` の場合は `core.eol` は使用されません。

同じ新規テキストファイルについて `*.txt text eol=lf` を指定すると、`core.autocrlf` が上のいずれの値でも、Gitに登録する内容と新たに取り出す内容はLFになります。逆に `-text` の場合は改行変換しません。このため、明示した属性と同じ結果にする目的だけで、全員の `core.autocrlf` を変更する必要はありません。

Git設定の現在値と読み取り元を調べる必要がある場合は、次のコマンドを実行します。

```bash
git config --show-origin --get core.autocrlf
```

`--get` は指定した設定の有効な値を取得し、`--show-origin` はその読み取り元も表示します。例えばリポジトリ固有の `.git/config` またはユーザーの設定ファイルが表示されます。未指定の場合は値が出力されず、終了コード1になります。このコマンドは設定を変更しません。各設定の仕様は[git-config](https://git-scm.com/docs/git-config)に記載されています。

### core.safecrlfによる警告・拒否
{: #attributes-safecrlf }

`core.safecrlf` が `true` の場合、Gitが不可逆と判定した改行変換は拒否されます。`warn` の場合は警告を表示して処理を継続します。混在したLFとCRLFを一種類に揃えると元の改行の配置を復元できないためです。

変換が拒否された場合は、対象ファイルが本来テキストか、規則に合う改行を使用しているかを確認します。テキストならエディターで必要な改行に保存し直してから追加します。改行に見えるバイト列も内容として保持する必要があるファイルなら `-text` または `binary` を選択します。警告を消すためだけにGit全体の設定を無効化する必要はありません。

## 既にGitで管理している場合
{: #attributes-existing }

`.gitattributes` の保存やコミットだけでは、過去のコミットや現在の作業ツリーにあるファイルの内容は一括変換されません。既にCRLFで登録されたテキストは `text=auto` を追加してもそのまま維持される場合があります。

新規ファイルに規則を適用するだけでよければ、設定ファイルを共有し、新しいファイルを追加するときに属性を確認するだけで足ります。既に登録されたファイルにも新しい改行規則を適用する場合は、追跡済みファイルの変換処理を再実行します。例えば、既にCRLFで登録済みの `sample.txt` に冒頭のLF規則を適用する場合、次の操作を行います。設定ファイル以外の未コミット変更がない状態を前提とします。

まず、変更前の改行を確認します。

```bash
git ls-files --eol -- sample.txt
```

`i/crlf` が表示されるなら、インデックスにはまだCRLFが記録されています。既に `i/lf` で規則を満たしている場合、改行を変換するための再登録は不要です。

CRLFが記録されていてLFへ変更する必要がある場合に限り、次のコマンドを実行します。

```bash
git add --renormalize -- sample.txt
```

[git addの --renormalize オプション](https://git-scm.com/docs/git-add) は追跡済みファイルの登録時の変換処理を再実行し、インデックスへ反映します。対象を `sample.txt` に限定するので、ほかのファイルを一括登録しません。未追跡の `.gitattributes` 自体は別途 `git add -- .gitattributes` で登録します。

同じ `git ls-files --eol -- sample.txt` で `i/lf` になったことを確認し、[基本手順のコミット](#attributes-commit)と同じ方法で差分を確認してから設定と対象ファイルをコミットします。過去のコミットを書き換えたり、現在の作業ツリーを直ちにLFへ変更したりする処理ではありません。

## .editorconfigと.gitignoreとの違い

`.editorconfig` はエディターなどの対応ツールが編集・保存するときの規則を指定します。`.gitattributes` はGitがファイルを登録・取り出す際などの規則を指定します。`.gitignore` は未追跡ファイルを通常のGit追加対象から除外する規則です。3つのファイルは代替関係ではなく、制御する処理が異なります。

| ファイル | 設定例 | 結果 |
| --- | --- | --- |
| `.editorconfig` | `end_of_line = lf` | 対応ツールで保存するファイルをLFにする |
| `.gitattributes` | `*.txt text eol=lf` | GitへLFで登録し、LFで取り出す |
| `.gitignore` | `*.log` | 未追跡の .log ファイルを通常の追加対象から除く |

### EditorConfigと組み合わせる場合

エディターでの保存からGitへの登録・取り出しまで同じ改行を使うなら、両方に一致する規則を記述します。Gitの保存内容だけ揃えればよい場合は `.gitattributes` だけで足ります。

例えば `sample.txt` をLF、`run.bat` をCRLFで保存するようエディター側も設定する場合、冒頭の `.gitattributes` と一緒に次の `.editorconfig` をルートに配置します。既に設定ファイルがあれば、既存のほかの編集規則を維持して改行の指定を合わせます。

```ini
root = true

[*]
end_of_line = lf

[*.bat]
end_of_line = crlf
```

次の比較は、エディターの個人設定がCRLF、EditorConfigの改行設定に対応している、Gitの改行変換設定が `core.autocrlf=false` という条件で、新規の `sample.txt` を保存・追加する場合です。

| 使用する設定 | エディター保存後 | Gitへの追加後 | Gitが新たに取り出すファイル |
| --- | --- | --- | --- |
| どちらもなし | CRLF | CRLF | CRLF |
| .editorconfigのみ | LF | LF | LF |
| .gitattributesのみ | CRLF | LF | LF |
| 両方 | LF | LF | LF |

この例でEditorConfigだけでもGitにLFが記録されるのは、エディターが既にLFで保存しているためです。対応しないエディターでCRLFを保存した場合、EditorConfigだけではGitへの登録時に変換されません。逆に `.gitattributes` だけでは保存直後の作業ツリーのCRLFは変わりません。

両者に異なる改行規則を指定すると、エディターで保存する形式とGitが取り出す形式が異なります。どちらが常に優先されるという関係ではありません。インデントや文字コードなどの編集規則、対応ツールの詳細は[EditorConfigの記事]({% post_url 2026-12-12-editorconfig-guide %}#editorconfig-standard-properties)で解説しています。

### .gitignoreと組み合わせる場合

Gitに登録したいファイルの扱いは `.gitattributes`、登録不要な未追跡ファイルの除外は `.gitignore` で設定します。

例えば実行時に生成される `output.log` をGitに含めないなら、`.gitignore` に `*.log` を記述します。`.gitattributes` に `*.log -text` と書くだけではファイルは除外されません。既に追跡しているファイルは `.gitignore` に追加しても追跡対象から外れないという仕様もあります。

これは[gitignoreの公式マニュアル](https://git-scm.com/docs/gitignore)で説明されています。

## 改行コード以外に指定できること

Gitのファイル属性には改行以外の処理を指定するものもあります。必要な処理に応じて個別に設定します。

| 属性 | 作用する処理 |
| --- | --- |
| `diff` | 差分表示方法の指定 |
| `merge` | ファイル内容の統合方法の指定 |
| `filter` | Gitに追加するとき、または取り出すときの内容変換 |
| `working-tree-encoding` | 作業ツリーとGit内部の文字コードの変換 |
| `whitespace` | Gitが空白に関する問題として検出する条件 |
| `export-ignore` | git archiveで作成するアーカイブから除外 |

例えば `docs/internal/** export-ignore` と設定すれば、Gitで追跡している内部資料をコミットに含めたまま、`git archive` による配布用アーカイブから除外できます。Gitの追跡を除外する `.gitignore` とは結果が異なります。

独自の変換を指定する `filter` などでは、属性に名前を記述することと、実際の変換処理をGitの設定に定義することは別です。`.gitattributes` を共有するだけで外部ツールが導入されるわけではありません。改行規則を共有する目的だけならこれらの追加設定は不要です。

## まとめ

Gitへ記録する内容と取り出す際の形式をプロジェクトで共有するなら、ルートの `.gitattributes` に規則を記述します。LFで統一するテキストには `text=auto eol=lf`、作業ツリーだけCRLFが必要なファイルには `text eol=crlf`、改行変換を避けるファイルには `-text` または `binary` を指定します。

`git check-attr` で有効な規則、`git ls-files --eol` でインデックスと作業ツリーの改行を確認し、設定ファイルをコミットして共有します。エディターの保存形式も揃えたい場合は、EditorConfigの規則を合わせます。

## 参考資料

2026年12月14日に確認したGitの公式マニュアルに基づく説明です。基本手順の改行変換とバイナリ属性については、Linux上のGit 2.47.3の独立した検証用リポジトリでも確認しています。`text`・`text=auto`・`-text` と `core.autocrlf` の比較についても、同じ入力の追加と取り出しを行って確認しています。各設定値は説明用であり、すべてのプロジェクトに同じ値を指定する必要はありません。

- [Git — gitattributes](https://git-scm.com/docs/gitattributes)
- [Git — git-check-attr](https://git-scm.com/docs/git-check-attr)
- [Git — git-ls-files](https://git-scm.com/docs/git-ls-files)
- [Git — git-config](https://git-scm.com/docs/git-config)
- [Git — git-add](https://git-scm.com/docs/git-add)
- [Git — git-diff](https://git-scm.com/docs/git-diff)
- [Git — git-commit](https://git-scm.com/docs/git-commit)
- [Git — gitignore](https://git-scm.com/docs/gitignore)
