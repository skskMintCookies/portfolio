---
layout: post
title: ".gitattributesとは？ Gitの改行コード・ファイル属性の設定方法と仕組み"
date: 2026-12-14
description: ".gitattributesの設定方法、text・eol・binaryの意味、core.autocrlfやEditorConfigとの違いを、Gitの処理と具体例から解説します。"
categories:
  - 開発環境・開発ツール
tags:
  - Git
  - 改行コード
  - EditorConfig
---

`.gitattributes` は、Gitがファイルを登録・展開したり、差分を表示したりするときの扱いを、ファイルのパスごとに指定する設定ファイルです。WindowsとLinuxで同じリポジトリを使用する場合でも、ファイルごとに改行コードの規則を共有できます。

## .gitattributesの設定例

リポジトリ内のテキストファイルをLFで管理し、作業ディレクトリでも原則としてLFを使用する場合は、リポジトリのルート（最上位のディレクトリ）に `.gitattributes` を作成します。次は、シェルスクリプト、CRLFを必要とするバッチファイル、PNG画像を含むプロジェクトの設定例です。

```text
* text=auto eol=lf
*.sh text eol=lf
*.bat text eol=crlf
*.png -text
```

LFは1バイトの改行コード（16進数で `0A`）、CRLFはCRとLFを組み合わせた2バイトの改行コード（`0D 0A`）です。上の設定では、Gitがテキストと判断するファイルの改行をLFに統一し、`.bat` だけはチェックアウト（Gitに登録した内容を作業ディレクトリへ展開する操作）時にCRLFにします。

| 対象 | Gitへの新規登録時 | 新規チェックアウト時 | 指定の理由 |
| --- | --- | --- | --- |
| `app.txt` | LF | LF | テキストの改行を統一する |
| `run.sh` | LF | LF | シェルスクリプトをLFで使用する |
| `run.bat` | LF | CRLF | 作業ディレクトリでCRLFを必要とする場合に対応する |
| `logo.png` | 元のバイト列 | 元のバイト列 | 改行変換によるバイナリデータの変更を防ぐ |

この設定はすべてのプロジェクトに共通する既定値ではありません。例えば、バッチファイルもLFで扱う要件なら `*.bat text eol=crlf` は不要です。`*.sh text eol=lf` は、Gitによるテキスト判定に依存せずシェルスクリプトをテキストとして扱うための指定です。

改行コードの変換以外のフィルターは設定しておらず、既にCRLFで登録されたファイルがないことを前提としています。新規ファイルに導入する場合は次の基本手順を使用します。既に追跡されているファイルの扱いについては、[既存のリポジトリに追加する場合](#existing-files)を参照してください。

## 基本の導入手順 {#setup}

Gitが導入され、リポジトリが初期化されているローカルPCを対象とします。説明用のファイル `app.txt`、`run.sh`、`run.bat`、`logo.png` がルートにあり、まだGitに登録されていない状態を想定します。別の名前のファイルを使用する場合は、以下のコマンドのファイル名を実際の名前に置き換えてください。

### 手順1：設定ファイルを作成する

ターミナルで対象リポジトリの作業ディレクトリを開きます。次のコマンドでルートを確認します。

```sh
git rev-parse --show-toplevel
```

`rev-parse` はGitの参照やリポジトリに関する情報を取得するコマンドです。`--show-toplevel` は作業ツリーのルートの絶対パスを表示します。表示されたディレクトリをエディターで開き、ターミナルもそのディレクトリに移動します。設定やファイルは変更されません。

そのルートに `.gitattributes` という名前で、冒頭の設定例をUTF-8のテキストファイルとして保存します。`.gitattributes.txt` など別の名前ではGitはこのファイルを属性設定として読み込みません。

### 手順2：属性の適用結果を確認する

冒頭の4行の設定を採用した場合は、次のコマンドで各ファイルに適用される属性を確認します。

```sh
git check-attr text eol -- app.txt run.sh run.bat logo.png
```

`check-attr` は指定パスの有効な属性を取得します。`text eol` は確認する属性の名前、`--` はオプション・属性名とファイルパスの境界です。まだ追跡していないファイルについても属性を確認でき、ファイルやインデックスは変更しません。

上位の優先順位を持つ設定がない場合、出力は次のようになります。

```text
app.txt: text: auto
app.txt: eol: lf
run.sh: text: set
run.sh: eol: lf
run.bat: text: set
run.bat: eol: crlf
logo.png: text: unset
logo.png: eol: lf
```

`set` は有効、`unset` は無効を表します。`logo.png` に `eol: lf` が表示されても、`text` が無効なので改行変換は行われません。属性ごとに規則が解決されるため、最初の行の `eol=lf` は残っています。

期待と異なる場合は、[設定の適用範囲と優先順位](#precedence)を参照し、設定を確認してから進みます。

### 手順3：Gitへ登録する

ほかの変更が既にステージングされていないことを前提として、次のコマンドを実行します。

```sh
git add -- .gitattributes app.txt run.sh run.bat logo.png
```

`add` は指定したファイルの内容を次のコミットの準備領域であるインデックスに登録します。`--` 以降はファイルパスです。テキストファイルには、この時点で改行変換が適用されます。編集しているファイル自体をLFやCRLFへ書き換えるコマンドではありません。

次に、インデックスと作業ディレクトリの実際の改行を確認します。

```sh
git ls-files --eol -- app.txt run.sh run.bat logo.png
```

`ls-files` はインデックスなどのファイル情報を取得し、`--eol` は改行の判定結果と適用属性を表示します。例えば各テキストファイルがCRLFで保存されていた場合、登録直後は次のように表示されます。

```text
i/lf    w/crlf  attr/text=auto eol=lf  app.txt
i/-text w/-text attr/-text             logo.png
i/lf    w/crlf  attr/text eol=crlf     run.bat
i/lf    w/crlf  attr/text eol=lf       run.sh
```

| 表示 | 確認対象 |
| --- | --- |
| `i/` | インデックスに登録された内容 |
| `w/` | 作業ディレクトリにあるファイル |
| `attr/` | 改行変換に使用する属性 |

`lf`、`crlf` はそれぞれの改行が存在すること、`mixed` はLFとCRLFの混在、`none` は改行が検出されないこと、`-text` はGitが非テキストと判定したことを表します。`w/crlf` が残っていても、`i/lf` なら登録内容はLFです。作業ディレクトリの改行も揃える場合はエディターで保存形式を指定します。

`check-attr` は規則を確認するコマンド、`ls-files --eol` は登録されたデータと現在の作業ファイルを確認するコマンドです。両者は同じ情報を取得するものではありません。

### 手順4：設定とファイルをコミットする

```sh
git diff --cached
```

`diff` は変更内容を表示し、`--cached` は次のコミットに含まれるインデックスの内容を現在のコミットと比較します。初回コミット前ならステージングされたすべての変更が対象です。意図しないファイルが含まれていないことを確認します。

```sh
git commit -m "Configure Git file attributes"
```

`commit` はインデックスからコミットを作成します。`-m`（`--message`）はコミットメッセージを指定するオプションです。コミットが成功し、設定ファイルと対象のファイルが含まれていれば、ローカルリポジトリへの導入は完了です。

他の開発者にも設定を共有するには、そのコミットをリモートへ送信し、各開発者が取り込む必要があります。コミット作成だけではリモートリポジトリは更新されません。GitHubへの登録と送信は[ローカルプロジェクトをGitHubに登録する方法]({% post_url 2026-12-09-add-local-project-to-github %})で説明しています。

---

## シェルスクリプトだけをLFにする場合

すべてのテキストをLFに統一する要件がなく、シェルスクリプトだけをLFで使用したい場合は、冒頭の4行の代わりに次の設定を採用します。

```text
*.sh text eol=lf
```

基本手順と同じ場所に保存し、手順2では `run.sh` の `text: set` と `eol: lf` を確認します。ほかのファイルの属性は未指定となり、別の属性設定や個々のGit設定に従います。手順3・4では対象ファイルを `.gitattributes` と `run.sh` に限定します。インデックス上で `run.sh` が `i/lf` になっていることを確認し、コミットを作成すれば導入は完了です。

## Gitが改行コードを変換する仕組み

`.gitattributes` はエディターの保存処理ではなく、Gitが作業ツリーとリポジトリの間でファイルの内容を扱う際に参照します。

例えば、2行のテキスト `A` と `B` をCRLFで保存したファイルには、16進数で `41 0D 0A 42 0D 0A` が記録されています。`text eol=lf` が有効な状態で登録すると、GitはCRLFをLFへ正規化し、`41 0A 42 0A` という内容を持つblob（ファイルの内容を表すGitオブジェクト）を作成します。インデックスはそのblobを参照します。コミットでは、そのインデックスの内容が記録されます。

新しくチェックアウトすると、Gitは登録されたblobから作業ファイルを生成します。`eol=lf` ならLFを維持し、`eol=crlf` ならCRLFに変換します。

| 属性の指定 | 登録するバイト列 | 新規チェックアウト時のバイト列 |
| --- | --- | --- |
| `text eol=lf` | `41 0A 42 0A` | `41 0A 42 0A` |
| `text eol=crlf` | `41 0A 42 0A` | `41 0D 0A 42 0D 0A` |
| `-text` | `41 0D 0A 42 0D 0A` | `41 0D 0A 42 0D 0A` |

上の比較は、新規登録する同一のCRLFファイルに対し、改行変換以外のフィルターを設定していない場合です。`eol=lf` と `eol=crlf` は作業ファイルの結果が異なりますが、Gitに登録する内容は同じです。したがって、異なるOSで同じファイルを扱う場合も、改行形式だけの違いをコミット内容に持ち込まずに済みます。

この処理は改行を変換するもので、インデントの変更、文字コードの一般的な変換、最終行への改行の追加は行いません。文字コードの変換が必要な場合の属性は `working-tree-encoding` であり、`text` や `eol` とは別の機能です。

## 属性の書き方と選択基準

1行にファイルパスのパターンと、空白で区切った属性を記述します。`#` で始まる行はコメントです。属性はパスごとに次の4つの状態を取ります。

| 記述例 | `text` の状態 | 改行変換の意味 |
| --- | --- | --- |
| `*.txt text` | Set | テキストとして扱い、登録時にLFへ正規化する |
| `*.png -text` | Unset | 改行変換を無効にする |
| `* text=auto` | Set to a value | Gitが内容からテキストかどうかを判断する |
| `*.dat !text` | Unspecified | 先行する `text` の指定を取り消し、未指定に戻す |

`text=auto` と `text` は、Gitがテキストと判断する新規ファイルでは同じ結果になります。`text=auto` ならバイナリと判断したデータを変換しませんが、`text` は内容の自動判定を行わずに改行変換を適用します。そのため、複数種類のファイルに共通の規則を指定するときは `text=auto`、確実にテキストであるファイルを明示するときは `text` を選びます。

`eol=lf` または `eol=crlf` だけを指定した場合でも、`text` が未指定であればGitはテキストとして扱います。`text=auto eol=lf` は自動判定を維持しながら、テキストのチェックアウト時の改行をLFにする指定です。`-text` が有効なら、`eol` を指定していても改行は変換しません。

### -textとbinaryの違い

`-text` は改行変換だけを無効にし、`binary` は改行変換に加えて、テキストとしての差分表示とマージも無効にする組み込みのマクロ属性です。改行変換だけを止めたい場合は `-text`、差分とマージもバイナリとして扱うことを明示したい場合は `binary` を選びます。

| 設定 | 改行変換 | 差分表示 | ファイル単位のマージ |
| --- | --- | --- | --- |
| `*.png -text` | 無効 | `diff` の設定や内容の判定に従う | `merge` の設定に従う |
| `*.png binary` | 無効 | バイナリとして扱う | 自動的に内容を統合せず、競合を報告する |

`binary` は `-text -diff -merge` に相当します。マージ競合が起きた場合には現在のブランチの内容が暫定的に作業ファイルへ残り、競合の解決は利用者が行います。片方のブランチだけに変更がある場合など、ファイル単位のマージが不要な場合は競合になるとは限りません。両方を指定する必要はありません。また、`binary` はGit LFSを有効にする指定でも、ファイルを管理対象から外す指定でもありません。

### ファイルパスのパターン

| パターン | 一致する例 | 一致しない例 |
| --- | --- | --- |
| `*.sh` | `run.sh`、`scripts/run.sh` | `run.bat` |
| `/run.sh` | `run.sh` | `scripts/run.sh` |
| `scripts/*.sh` | `scripts/run.sh` | `scripts/sub/run.sh` |
| `scripts/**` | `scripts/run.sh`、`scripts/sub/run.sh` | `run.sh` |

上の例はルートに配置した `.gitattributes` に記述した場合です。ディレクトリ名だけの `scripts/` では、その配下のファイルに再帰的に属性は適用されません。配下全体を指定するには `scripts/**` を使用します。

`.gitignore` と異なり、パターンの先頭に `!` を付けて一致を否定することはできません。例外を作るには、後の行で属性を変更します。`!text` はパターンの否定ではなく、属性を未指定に戻す構文です。

## 設定の適用範囲と優先順位 {#precedence}

同じファイルの同じ属性に複数の規則が適用される場合、Gitは次の順序で優先します。異なる属性の指定は独立して解決されます。

| 優先順位 | 設定の保存先 | 適用範囲 |
| --- | --- | --- |
| 1 | `$GIT_DIR/info/attributes` | ローカルのリポジトリ固有の設定 |
| 2 | 対象ファイルに近いディレクトリの `.gitattributes` | そのディレクトリ配下 |
| 3 | 上位ディレクトリの `.gitattributes`（ルートまで） | そのディレクトリ配下 |
| 4 | `core.attributesFile` で指定するファイル | ユーザー単位 |
| 5 | Gitのインストール先の `etc/gitattributes` | システム単位 |

`$GIT_DIR` はGitの管理ディレクトリです。通常のリポジトリでは `.git` を指します。ユーザー単位の属性ファイルの既定の場所は `$XDG_CONFIG_HOME/git/attributes` です。環境変数 `XDG_CONFIG_HOME` が未設定または空の場合は、ホームディレクトリの `.config/git/attributes` になります。

同じ `.gitattributes` 内では後の行が優先されます。例えばルートに `* text=auto eol=lf`、次の行に `*.bat text eol=crlf` があると、`run.bat` の `text` と `eol` の両方が後の指定で上書きされます。

さらに `scripts/.gitattributes` に `*.bat eol=lf` と記述すると、`scripts/run.bat` の `text` はルートの `text` のままですが、`eol` は `lf` になります。ルートの `run.bat` には影響しません。

作業ツリーに `.gitattributes` がない場合、Gitはインデックスにある設定を利用します。チェックアウト時はインデックス側が優先され、作業ツリーが代替になります。

リポジトリの利用者全体で規則を共有するには、追跡対象となる `.gitattributes` を使用します。個人だけで上書きする必要がある場合に限り、`info/attributes` やユーザー単位の設定を使用します。

## core.autocrlf・core.eolとの違い

`.gitattributes` はファイル単位の規則をリポジトリで共有する方法です。`core.autocrlf` と `core.eol` はGitの設定ファイルに保存される変数であり、属性で明示されていない場合の改行変換に関係します。

例えば、新規の `run.sh` をCRLFで保存した状態から登録し、新規チェックアウトする場合を比較します。`core.safecrlf` は無効、他の属性やフィルターは設定していないものとします。

| `.gitattributes` | `core.autocrlf` | 登録時 | 新規チェックアウト時 |
| --- | --- | --- | --- |
| なし | `false` | CRLF | CRLF |
| なし | `true` | LF | CRLF |
| なし | `input` | LF | LF |
| `*.sh text eol=lf` | `false`、`true`、`input` のいずれでも | LF | LF |

`core.autocrlf=input` と属性によるLF指定は、この例では同じ結果になります。しかし `core.autocrlf` はそのGit環境の設定であるため、別の開発者が `true` に設定しているとチェックアウト結果はCRLFになります。プロジェクトとしてLFを要求するなら `*.sh text eol=lf` を共有します。

`core.eol` はテキストをチェックアウトするときの改行形式（`lf`、`crlf`、`native`）を指定する変数です。既定値の `native` はOSの改行形式を使用します。`core.autocrlf` が `true` または `input` の場合、`core.eol` は無視されます。属性で `eol` を明示しているパスでは、その属性がチェックアウト形式を決めます。

個々のGit環境の設定値を変更せずに確認したい場合は、任意で次のコマンドを使用します。

```sh
git config --show-origin --get core.autocrlf
```

`config` はGitの設定を参照・変更するコマンドです。`--get` は指定した設定の値を取得し、`--show-origin` は読み込み元を併記します。例えば `file:.git/config true` はリポジトリ固有の設定を読み込んでいることを示します。値が設定されていない場合は出力されず終了コード1になります。設定を変更する操作ではありません。

属性で目的の改行形式を指定できていれば、`core.autocrlf` や `core.eol` を追加で変更する必要はありません。

## .editorconfig・.gitignoreとの違い

`.gitattributes` はGitでのファイルの取り扱い、`.editorconfig` は対応エディターなどによる編集・保存の規則、`.gitignore` は未追跡ファイルをGitの管理対象から除外する規則を指定します。どれもファイルパスに応じた設定を記述できますが、処理するソフトウェアと処理時点が異なるため、相互に代替するものではありません。

| 設定ファイル | 処理主体 | 指定できる内容の例 |
| --- | --- | --- |
| `.gitattributes` | Git | 改行変換、差分、マージ |
| `.editorconfig` | 対応エディター・IDEなど | 保存時の改行、インデント、文字コード |
| `.gitignore` | Git | 未追跡ファイルの除外 |

例えば `run.sh` を常にLFで編集・保存し、GitへもLFで登録したい場合は、両方の規則を組み合わせます。

`.editorconfig` の該当部分：

```ini
[*.sh]
end_of_line = lf
```

`.gitattributes` の該当部分：

```text
*.sh text eol=lf
```

| 使用する設定 | CRLFで保存しようとした場合 | Gitへの新規登録 |
| --- | --- | --- |
| `.editorconfig` のみ | 対応ツールならLFで保存 | LF |
| `.gitattributes` のみ | エディターの設定に依存 | LF |
| 両方 | 対応ツールならLFで保存 | LF |

この比較では、エディターの設定がCRLFで、EditorConfig対応機能が設定された改行を保存時に適用するものとします。Gitには改行変換以外のフィルターを設定しておらず、ファイルは新規登録するものとします。LFで保存できた場合は、属性を指定しなくても登録時の改行はLFになります。ただし、後で別のGit環境でチェックアウトするときに、属性がなければCRLFに変換される場合があります。EditorConfigがない場合もエディターの個人設定がLFであれば保存結果は同じですが、プロジェクト側からその規則を共有できません。`.gitattributes` だけでは、Gitへの登録前にローカルでシェルスクリプトを実行する際の改行は保証されません。

一方、`.gitignore` に `run.sh` と記述すると未追跡の `run.sh` を通常の追加対象から外します。改行形式を制御する目的には使用しません。

EditorConfigの設定項目や対応ツールについては、[EditorConfigの仕組みと設定方法]({% post_url 2026-12-12-editorconfig-guide %})を参照してください。

## 既存のリポジトリに追加する場合 {#existing-files}

`.gitattributes` を追加するだけでは、既にコミットされているファイルの内容や、現在の作業ファイルが一括で変換されることはありません。特に `text=auto` は、既にCRLFで登録されているファイルについて新規登録と同じ正規化を行わない場合があります。

既に追跡しているファイルには、新規ファイルの追加手順と区別して、まず `git ls-files --eol` でインデックスの改行と作業ファイルの改行を確認します。対象パスを省略するとインデックス内のファイルが確認対象になります。

既存の登録内容も新しい規則に合わせる必要がある場合、Gitには `git add --renormalize`（追跡済みファイルに登録時の変換処理を再適用するオプション）が用意されています。これは既存のファイルを変更する作業であり、新規導入に必須ではありません。意図した正規化以外の変更を含めずにインデックスの差分を確認したうえでコミットする必要があります。詳細は[Gitの正規化に関する公式手順](https://git-scm.com/docs/gitattributes#_end_of_line_conversion)を参照してください。

## 改行以外に指定できる属性

`.gitattributes` は改行専用のファイルではありません。代表的な属性は次のとおりです。

| 属性 | 処理対象 | 設定例 |
| --- | --- | --- |
| `diff` | 差分表示 | `*.dat -diff` |
| `merge` | ファイル内容のマージ | `*.dat -merge` |
| `export-ignore` | `git archive` で生成するアーカイブへの収録 | `docs/** export-ignore` |
| `filter` | Gitへの登録時・展開時の内容変換 | `*.dat filter=custom` |
| `working-tree-encoding` | 作業ツリーとGit内部の文字コード変換 | `*.txt text working-tree-encoding=UTF-16LE eol=crlf` |

これらはそれぞれ独立した処理を指定します。例えば `export-ignore` はGitの追跡を解除するのではなく、アーカイブの生成時に対象パスを除外します。`filter=custom` だけでは変換処理は定義されず、対応するフィルタードライバーをGit設定に登録する必要があります。文字コード変換も対象ファイルの実際のエンコーディングやクライアントの対応状況に合う場合にだけ使用します。改行を統一するためにこれらを追加する必要はありません。

## まとめ

プロジェクトのファイルごとにGitへの登録形式とチェックアウト形式を共有するには `.gitattributes` を使用します。テキストをLFで管理する場合は `text=auto` を共通規則とし、必要なファイルに `text`、`eol=lf`、`eol=crlf` を指定します。改行変換を行わないファイルには `-text` を使用します。

属性の適用結果は `git check-attr` で確認し、実際のインデックスと作業ファイルの改行は `git ls-files --eol` で確認します。エディターの保存形式も共有したい場合は `.editorconfig` を併用し、Gitの登録時の規則と編集時の規則を一致させます。

## 参考資料

2026年12月14日に確認したGit公式ドキュメントに基づく説明です。改行の比較はLinux上のGit 2.47.3の隔離された検証用リポジトリで、`core.autocrlf` の3つの設定を独立して試し、インデックスの改行と新規に展開したファイルのバイト列を確認した結果に基づいています。ファイル名やプロジェクト構成は説明用の例です。検証には実際のPNG画像ではなく、NULとCRLFを含むバイナリのテストデータを使用しました。Windows上での実行結果を記録したものではありません。

- [Git — gitattributes](https://git-scm.com/docs/gitattributes)
- [Git — git-check-attr](https://git-scm.com/docs/git-check-attr)
- [Git — git-ls-files](https://git-scm.com/docs/git-ls-files)
- [Git — git-config](https://git-scm.com/docs/git-config)
- [Git — git-add](https://git-scm.com/docs/git-add)
- [Git — gitignore](https://git-scm.com/docs/gitignore)
- [Git — git-rev-parse](https://git-scm.com/docs/git-rev-parse)
- [Git — git-diff](https://git-scm.com/docs/git-diff)
- [Git — git-commit](https://git-scm.com/docs/git-commit)
