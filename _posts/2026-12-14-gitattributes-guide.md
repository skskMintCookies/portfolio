---
layout: post
title: ".gitattributesとは？ Gitの改行コード・ファイル属性の設定方法と仕組み"
date: 2026-12-14
description: ".gitattributesの設定方法と選択基準、改行変換、差分・マージ・フィルター・文字コード・アーカイブの属性、EditorConfigとの違いを解説します。"
categories:
  - 開発環境・開発ツール
tags:
  - Git
  - 改行コード
  - EditorConfig
---

`.gitattributes` は、Gitがファイルを登録・展開する際の内容変換、差分表示、マージ、アーカイブへの収録などの処理を、ファイルのパスごとに指定する設定ファイルです。リポジトリと一緒に管理することで、開発者間で規則を共有できます。

## 目的別の設定例と選択基準

次の表からプロジェクトの要件に合う設定を選びます。各行は独立した設定例であり、すべてを記述する必要はありません。

| 目的 | 設定例 |
| --- | --- |
| Gitへの登録時にテキストのCRLFをLFへ正規化する | `* text=auto` |
| 新規登録とチェックアウトの両方でテキストをLFにする | `* text=auto eol=lf` |
| シェルスクリプトだけをLFにする | `*.sh text eol=lf` |
| バッチファイルを作業ツリーでCRLFにする | `*.bat text eol=crlf` |
| 特定のファイルの改行変換を禁止する | `*.png -text` |
| 差分やマージもバイナリとして扱う | `*.png binary` |
| 配布用アーカイブからルートのdocsディレクトリを除外する | `/docs export-ignore` |

改行の設定例は新規登録するファイルを対象とし、ほかの属性やフィルターによる上書きがない場合です。LFは16進数の `0A`、CRLFは `0D 0A` で表されます。

### 共通規則と例外を組み合わせる場合

テキストを原則LFで使用し、CRLFが必要なバッチファイルと改行変換を禁止する画像を区別するプロジェクトでは、ルートディレクトリの `.gitattributes` に次のように記述します。

```text
* text=auto eol=lf
*.sh text eol=lf
*.bat text eol=crlf
*.png -text
```

| 対象 | Gitへの新規登録 | 新規チェックアウト | 選択理由 |
| --- | --- | --- | --- |
| `app.txt` | LF | LF | Gitがテキストと判定するファイルに共通規則を適用する |
| `run.sh` | LF | LF | 自動判定に依存せずテキストとして扱う |
| `run.bat` | LF | CRLF | CRLFが必要な実行環境に合わせる |
| `logo.png` | 元のバイト列 | 元のバイト列 | 改行変換を明示的に禁止する |

バッチファイルにもLFを使用するプロジェクトなら、CRLFの例外は不要です。画像に対する `-text` は、自動判定だけに依存せず改行変換を禁止したい場合の指定です。

シェルスクリプトだけをLFにする要件なら、共通規則を指定せず `*.sh text eol=lf` の1行を使用します。その他のパスは別の属性やGit設定に従います。

## Gitが属性を使用する処理

`.gitattributes` はエディターの保存処理ではなく、Gitの処理に作用します。改行コードを指定するときは、作業ツリー（実際に編集するファイル）、インデックス（次のコミットを準備する領域）、Gitオブジェクトの内容を区別します。

`text eol=lf` を設定したCRLFファイルの処理経路は次のとおりです。

```text
作業ツリー：CRLF
  │
  │ git add（CRLF → LF）
  ▼
インデックス：LFのblobを参照
  │
  │ git commit
  ▼
コミット：ツリーを介してLFのblobを参照
  │
  │ 新規チェックアウト（LFを維持）
  ▼
展開先の作業ツリー：LF
```

blobはファイルの内容を保持するGitオブジェクトです。例えば `A` と `B` の2行をCRLFで保存したファイルは `41 0D 0A 42 0D 0A` というバイト列になります。

| 属性 | 登録したblobのバイト列 | 新規展開したファイルのバイト列 |
| --- | --- | --- |
| `text eol=lf` | `41 0A 42 0A` | `41 0A 42 0A` |
| `text eol=crlf` | `41 0A 42 0A` | `41 0D 0A 42 0D 0A` |
| `-text` | `41 0D 0A 42 0D 0A` | `41 0D 0A 42 0D 0A` |

同一のCRLFファイルを新規登録し、他の内容変換を設定していない場合の比較です。`git add` は元の作業ファイルを直接書き換えません。`eol=crlf` であっても、正規化されたblobはLFです。`text` と `eol` は、インデントや文字コード、最終行の改行の有無を一般的に整形する機能ではありません。

## 基本の導入手順（新規ファイル） {#setup}

Gitを導入し、リポジトリを初期化済みのローカルPCで操作します。例として `app.txt`、`run.sh`、`run.bat`、`logo.png` がルートに存在し、まだ追跡されていない状態を想定します。ほかの変更はステージングしていないものとします。実際のプロジェクトに合わせて対象ファイル名を置き換えます。追跡済みファイルの登録形式を変更する場合は[既存リポジトリへの導入](#existing-files)を参照してください。

### 手順1：設定ファイルを作成する

対象リポジトリの作業ディレクトリで次のコマンドを実行します。

```sh
git rev-parse --show-toplevel
```

`rev-parse` はリポジトリに関する情報を取得するコマンドで、`--show-toplevel` は作業ツリーのルートの絶対パスを表示します。表示先をエディターで開き、ターミナルもそのディレクトリに移動します。

ルートに `.gitattributes` というファイル名で、冒頭の共通規則と例外の4行をUTF-8のテキストとして保存します。`.gitattributes.txt` は属性ファイルとして認識されません。既に属性ファイルがある場合は、既存の規則との関係を[優先順位](#precedence)で確認し、必要な規則を記述します。

### 手順2：属性を確認する

```sh
git check-attr text eol -- app.txt run.sh run.bat logo.png
```

`check-attr` は指定パスの有効な属性を取得します。`text eol` は属性名、`--` は属性名とファイルパスの区切りです。未追跡ファイルにも使用でき、ファイルやインデックスを変更しません。

他の規則による上書きがない場合の出力例です。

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

`set` は属性を設定した状態、`unset` は無効化した状態を表します。`logo.png` には共通規則の `eol=lf` が残りますが、`text` が無効なので改行変換は行われません。期待と異なる場合は[優先順位](#precedence)を確認します。

### 手順3：ファイルを登録し、登録された改行を確認する

```sh
git add -- .gitattributes app.txt run.sh run.bat logo.png
```

`add` は指定パスの内容をインデックスへ登録します。`--` 以降がファイルパスです。改行変換はこの時点で適用されます。エラーで拒否された場合は[core.safecrlfの説明](#safecrlf)に従って、対象ファイルの保存形式と属性を確認してから再実行します。

```sh
git ls-files --eol -- app.txt run.sh run.bat logo.png
```

`ls-files` はインデックスなどのファイル情報を取得し、`--eol` は改行判定と関連属性を表示します。テキスト3ファイルがCRLFで保存され、`core.safecrlf` によって登録が拒否されず、`logo.png` が非テキストと判定される場合の出力例です。

```text
i/lf    w/crlf  attr/text=auto eol=lf  app.txt
i/-text w/-text attr/-text             logo.png
i/lf    w/crlf  attr/text eol=crlf     run.bat
i/lf    w/crlf  attr/text eol=lf       run.sh
```

| 表示 | 確認対象 |
| --- | --- |
| `i/` | インデックスに登録された内容 |
| `w/` | 現在の作業ファイル |
| `attr/` | 改行変換に関係する属性 |

`lf`、`crlf` はそれぞれの改行が存在すること、`mixed` はLFとCRLFの混在、`none` は改行が検出されないこと、`-text` は非テキストと判定したことを表します。`attr/-text` は属性の指定であり、`i/-text` や `w/-text` という内容の判定結果とは区別します。

`w/crlf` が残っていても `i/lf` なら登録された改行はLFです。現在の作業ファイルもLFにするには、エディターで保存形式をLFに指定します。改行のないテキストでは `i/none` も正常です。

`check-attr` は規則の確認、`ls-files --eol` は登録済みデータと作業ファイルの確認に使用します。両方を確認することで、規則と実際の内容を区別できます。

### 手順4：コミットする

```sh
git diff --cached
```

`diff` は変更内容を表示し、`--cached` はインデックスと現在のコミットを比較します。初回コミット前はステージングされた全変更が対象です。意図したファイルだけが登録されていることを確認します。

```sh
git commit -m "Configure Git file attributes"
```

`commit` はインデックスからコミットを作成し、`-m` はコミットメッセージを指定します。属性と登録内容が期待どおりで、コミットが成功した時点でローカルへの導入は終了です。

シェルスクリプトだけを対象にする場合は、手順1で1行の規則を保存し、手順2と手順3の対象を `run.sh` に限定します。`git add` には `.gitattributes` も含め、`text: set`、`eol: lf` と `i/lf`（改行のないファイルなら `i/none`）を確認してコミットします。

他の開発者と共有するには、そのコミットをリモートへ送信し、各開発者が取り込む必要があります。GitHubへの登録・送信は[ローカルプロジェクトをGitHubに登録する方法]({% post_url 2026-12-09-add-local-project-to-github %})を参照してください。

## 既存リポジトリへの導入 {#existing-files}

既存の追跡済みファイルに属性を追加する操作と、その登録内容を新しい規則で正規化する操作は別です。属性ファイルを追加しただけでは、以前のコミットや現在の作業ファイルが一括で変換されることはありません。

例えば `core.autocrlf=false` の状態でCRLFの `sample.txt` を登録した後、`* text=auto eol=lf` を追加した場合です。

| 操作 | インデックス | 作業ファイル |
| --- | --- | --- |
| 属性追加前 | CRLF | CRLF |
| 属性追加後に通常の `git add` | CRLF | CRLF |
| `git add --renormalize` | LF | CRLF |

`text=auto` は既にCRLFで登録されているファイルを通常の追加操作では変換しないことがあります。登録済みデータを正規化する必要がある場合に限り、以下の手順を使用します。過去のコミットを変更する操作ではありません。

### 手順1：既存の状態を確認する

リポジトリのルートディレクトリで実行します。ルートが不明な場合は、[新規ファイルの導入手順](#setup)と同様に `git rev-parse --show-toplevel` で確認して移動します。

```sh
git status --short
git ls-files --eol
```

`status --short` は作業ツリーとインデックスの変更を簡潔に表示します。ここでは既存の変更がなく、未追跡ファイルもない状態から開始します。`ls-files --eol` はパスを省略すると追跡済みファイルを対象にします。現在の登録形式と作業ファイルの形式を確認します。

### 手順2：規則を記述する

`.gitattributes` をルートに作成、または編集し、目的に合う規則を指定します。例では `* text=auto eol=lf` を使用します。

```sh
git check-attr text eol -- sample.txt
git add -- .gitattributes
```

`check-attr` で `text: auto` と `eol: lf` を確認し、`add` で属性ファイルを登録します。

### 手順3：追跡済みファイルに登録時の変換を再適用する

```sh
git add --renormalize -- .
```

`--renormalize` は追跡済みファイルに登録時の変換処理を改めて適用するオプションです。`.` は現在のディレクトリ以下を指定します。ルートから実行するとリポジトリ全体が対象となります。対象を特定のファイルに限定するなら、`.` の代わりにそのパスを指定します。新規ファイルの登録や作業ファイルの一括書き換えを行うコマンドではありません。改行以外の登録時フィルターも再適用されるため、設定している場合はその影響も確認します。

```sh
git ls-files --eol
git diff --cached
```

対象テキストのインデックスが期待した改行になり、属性の追加と意図した変換以外の変更が含まれていないことを確認します。改行のないファイルや変換対象外のファイルはLFに変更する必要がありません。

### 手順4：変更をコミットする

```sh
git commit -m "Normalize tracked file line endings"
```

意図した規則と正規化されたデータがコミットされれば登録内容の変更は終了です。現在の作業ファイルの改行も統一する要件がある場合は、エディターで保存形式を合わせます。

## text・eol・binaryの違いと組み合わせ

属性の状態と実際の変換処理を区別すると、同じ効果を持つ指定や、属性を省略できる条件を判断できます。

### textとeolの比較

`text` はテキストとしての改行正規化を制御し、`eol` は変換が有効なファイルのチェックアウト形式を指定します。`text` が未指定であれば `eol=lf` や `eol=crlf` の指定だけでもテキスト扱いになります。

次はそれぞれの属性を単独の規則として指定し、新規のCRLFテキストとNUL・CRLFを含む非テキストデータを登録した比較です。`core.autocrlf=true`、`core.safecrlf=false`、その他の変換なしとしています。

| 指定 | 自動判定 | テキストの登録 | テキストの新規展開 | 非テキストのCRLF |
| --- | --- | --- | --- | --- |
| `text` | なし | LF | CRLF | LFへ変換 |
| `text=auto` | あり | LF | CRLF | 維持 |
| `eol=lf` | なし | LF | LF | LFへ変換 |
| `text eol=lf` | なし | LF | LF | LFへ変換 |
| `text=auto eol=lf` | あり | LF | LF | 維持 |
| `-text` | なし | CRLF | CRLF | 維持 |

`text` と `text=auto` はテキストと判定される新規ファイルでは同じ登録結果になりますが、非テキストに対する処理が異なります。複数のファイル形式に共通規則を設定する場合は `text=auto`、確実にテキストとして処理する場合は `text` を選びます。

`eol=lf` と `text eol=lf` は、他の `text` 属性がない条件では同じ変換結果になります。ただし `eol=lf` は、既存の `text=auto` を上書きしません。テキスト扱いを明示する目的なら `text eol=lf` を使用します。`-text` が有効なら `eol` が残っていても改行変換を行いません。

### 属性の4つの状態

1行にパスのパターンと空白で区切った属性を記述します。`#` から始まる行はコメントです。

| 記述例 | 状態 | 意味 |
| --- | --- | --- |
| `*.txt text` | Set | 属性を設定する |
| `*.png -text` | Unset | 属性を無効化する |
| `* text=auto` | Set to a value | 属性に値を設定する |
| `*.dat !text` | Unspecified | 属性を未指定に戻す |

無効化と未指定は異なります。例えば次の設定を考えます。

```text
* text=auto eol=lf
*.dat !text
```

```sh
git check-attr text eol -- sample.dat
```

```text
sample.dat: text: unspecified
sample.dat: eol: lf
```

`text` が未指定でも `eol=lf` が残るので、CRLFの `sample.dat` を新規登録するとLFになります。パス単位で変換を禁止するなら `*.dat -text` とします。`*.dat !text !eol` なら両属性を未指定に戻し、Git設定などに判定を委ねます。未指定に戻すだけでは変換禁止にはなりません。

### -textとbinaryの比較

`-text` は改行変換だけを無効にします。`binary` は改行変換、テキスト差分、ファイル単位の自動テキストマージをまとめて無効化する組み込みマクロで、`-text -diff -merge` に相当します。

| 設定 | 改行変換 | 差分表示 | ファイル単位のマージ |
| --- | --- | --- | --- |
| `*.png -text` | 無効 | diff属性や内容の判定に従う | merge属性や既定の処理に従う |
| `*.png binary` | 無効 | バイナリとして表示する | 内容を自動統合せず競合として扱う |

改行変換だけを禁止するなら `-text`、差分とマージもバイナリとして扱いたい場合は `binary` を選びます。片方のブランチにしか変更がない場合など、ファイル単位のマージが不要であれば必ず競合するわけではありません。`binary` はGit LFSを有効にする設定でも、追跡を解除する設定でもありません。

## ファイルパスの指定方法

ルートの `.gitattributes` に記述する場合の例です。

| パターン | 一致するパス | 一致しないパス |
| --- | --- | --- |
| `*.sh` | `run.sh`、`scripts/run.sh` | `run.bat` |
| `/run.sh` | `run.sh` | `scripts/run.sh` |
| `scripts/*.sh` | `scripts/run.sh` | `scripts/sub/run.sh` |
| `scripts/**` | `scripts/run.sh`、`scripts/sub/run.sh` | `run.sh` |

`scripts/` のようなディレクトリ名だけのパターンでは、配下へ再帰的に属性が適用されません。配下のファイル全体には `scripts/**` を使用します。

`.gitignore` と異なり、パターンの先頭に `!` を付けた否定パターンは使用できません。例外は後の行で属性を変更します。`!text` はパターンの否定ではなく、属性を未指定にする構文です。

## 属性の適用範囲と優先順位 {#precedence}

同じパスの同じ属性に複数の指定がある場合、次の優先順位が適用されます。異なる属性は独立して解決されます。

| 優先順位 | 保存先 | 適用範囲 |
| --- | --- | --- |
| 1 | `$GIT_DIR/info/attributes` | ローカルリポジトリ |
| 2 | 対象ファイルに最も近い `.gitattributes` | そのディレクトリ配下 |
| 3 | 上位ディレクトリの `.gitattributes`（ルートまで） | そのディレクトリ配下 |
| 4 | `core.attributesFile` で指定するファイル | ユーザー単位 |
| 5 | Gitのインストールプレフィックス配下の `etc/gitattributes` | システム単位 |

`$GIT_DIR` はGit管理ディレクトリで、通常は `.git` を指します。ユーザー単位の既定ファイルは `$XDG_CONFIG_HOME/git/attributes` で、`XDG_CONFIG_HOME` が未設定または空ならホームディレクトリの `.config/git/attributes` です。

同じファイル内では後の規則が属性ごとに優先されます。ルートに次の規則がある場合を考えます。

```text
* text=auto eol=lf
*.bat text eol=crlf
```

さらに `scripts/.gitattributes` に次の規則を記述します。

```text
*.bat eol=lf
```

| パス | text | eol |
| --- | --- | --- |
| `run.bat` | set | crlf |
| `scripts/run.bat` | set | lf |

近い属性ファイルが `eol` だけを変更しているため、`text` はルートの指定を引き継ぎます。

リポジトリ内の規則をローカルで上書きする場合に限り `$GIT_DIR/info/attributes` を使用します。ユーザー単位とシステム単位の規則は、リポジトリ内で未指定の属性を補うための設定であり、リポジトリ内で明示された同じ属性を上書きできません。

作業ツリーに属性ファイルが存在しない場合はインデックスの属性ファイルを使用します。チェックアウト時はインデックスが先に参照され、作業ツリーが代替となります。

## core.autocrlf・core.eol・core.safecrlfとの関係

`.gitattributes` はパス単位の規則、`core.autocrlf` と `core.eol` はGit設定に保存する変換の既定動作、`core.safecrlf` は変換の可逆性を確認する設定です。役割が異なります。

新規のCRLFテキスト `run.sh` を登録し、新規チェックアウトした結果を比較します。`core.safecrlf=false`、他の属性やフィルターなしの条件です。

| .gitattributes | core.autocrlf | 登録 | 新規チェックアウト |
| --- | --- | --- | --- |
| なし | false | CRLF | CRLF |
| なし | true | LF | CRLF |
| なし | input | LF | LF |
| `*.sh text eol=lf` | false、true、input | LF | LF |

`core.autocrlf=true` はテキストの自動判定とCRLFへの展開を有効にし、`input` は展開時の改行変換を行いません。`false` はこの設定自体による自動変換を有効にしません。`text` などで明示した属性は別途作用します。

`core.eol` はテキストとして扱うファイルのチェックアウト形式を `lf`、`crlf`、`native` から指定します。既定の `native` はOSの改行形式です。`core.autocrlf=true` または `input` の場合、`core.eol` は無視されます。`eol` を属性で明示したパスでは、その属性が変換形式を決めます。

### 設定値を確認する

```sh
git config --show-origin --get core.autocrlf
git config --show-origin --get core.eol
git config --show-origin --get core.safecrlf
```

`config` はGitの設定を参照・変更するコマンドです。`--get` は指定した変数を取得し、`--show-origin` は読み込み元を表示します。未設定なら出力なしで終了コード1となります。これらのコマンドは設定を変更しません。属性で必要な変換形式を指定している場合は、個人の `core.autocrlf` や `core.eol` を変更して揃える必要はありません。

### core.safecrlfによる警告と登録拒否 {#safecrlf}

`core.safecrlf` は、現在の改行変換規則で登録してから展開した際に元の改行形式を再現できるか確認します。

`text eol=lf` が適用されたCRLFの `sample.txt` を新規登録する場合のGit 2.47.3での検証結果です。

| core.safecrlf | 登録結果 |
| --- | --- |
| false | 登録成功。この設定による警告なし |
| warn | 警告して登録成功 |
| true | 登録拒否 |

`true` の場合の実際のエラー出力です。

```text
fatal: CRLF would be replaced by LF in sample.txt
```

対象がLFで管理するテキストなら、エディターでLFに揃えて保存してから `git add` を再実行し、`git ls-files --eol` で確認します。バイナリなど変換してはいけないファイルなら、属性を `-text` などにして変換対象から除外します。エラー回避だけを目的に `core.safecrlf` を変更する必要はありません。

## .editorconfig・.gitignoreとの違い

`.gitattributes` はGitのファイル処理、`.editorconfig` は対応エディターやIDEの編集・保存規則、`.gitignore` は未追跡ファイルの通常の追加対象からの除外を制御します。同じパスを指定する設定でも処理主体や処理時点が異なるため、相互に代替しません。

| 設定ファイル | 処理主体 | 制御対象 |
| --- | --- | --- |
| `.gitattributes` | Git | 登録・展開、差分、マージ、アーカイブ |
| `.editorconfig` | 対応エディター・IDE | 保存時の改行、文字コード、インデント |
| `.gitignore` | Git | 未追跡ファイルの除外 |

### EditorConfigと組み合わせる

`run.sh` を編集・保存する時点とGitから展開する時点の両方でLFにするには、対応エディターの保存規則とGitの属性を組み合わせます。

`.editorconfig` の該当部分：

```ini
[*.sh]
end_of_line = lf
```

`.gitattributes` の該当部分：

```text
*.sh text eol=lf
```

エディターの既定保存形式をCRLF、`core.autocrlf=true`、`core.safecrlf=false` とし、EditorConfig対応機能が保存規則を適用する新規ファイルについて比較します。

| 設定 | 保存時 | Gitへの登録 | 新規チェックアウト |
| --- | --- | --- | --- |
| なし | CRLF | LF | CRLF |
| .editorconfigのみ | LF | LF | CRLF |
| .gitattributesのみ | CRLF | LF | LF |
| 両方 | LF | LF | LF |

保存時の結果はEditorConfig対応機能が動作するという条件に基づく説明であり、特定のエディターで測定した結果ではありません。Gitへの登録と展開は、保存結果に対応するバイト列で検証しています。

`.gitattributes` だけでは、登録前にローカルで実行するシェルスクリプトの保存形式を制御しません。`.editorconfig` だけでは、別のGit設定によるチェックアウト時の変換を制御しません。EditorConfigの詳細は[EditorConfigの仕組みと設定方法]({% post_url 2026-12-12-editorconfig-guide %})を参照してください。

`.gitignore` に `run.sh` と記述するのは未追跡ファイルを通常の追加対象から外す指定であり、改行変換の指定ではありません。既に追跡されているファイルを追跡対象から外す効果もありません。

## 改行以外の主要属性と利用方法

以下はそれぞれ別の要件に対応する属性です。改行管理だけが目的なら追加する必要はありません。

### diff：差分表示を指定する

ファイルの内容自体を変更せず、Gitで差分をどのように表示するかを制御します。テキスト形式として行単位の差分を確認するなら `diff`、行単位の差分が意味を持たない形式なら `-diff`、形式に応じたドライバーを使用するなら `diff=名前` を選びます。

```text
*.dat -diff
```

```sh
git diff -- sample.dat
```

`diff` は、追跡済みファイルの作業ツリーとインデックスの未ステージ変更を比較します。`--` 以降が対象パスです。実際に内容を変更した非圧縮のテキストデータで検証した場合も、`-diff` によって行単位の差分の代わりにバイナリファイルが異なることを示す表示になりました。`diff` 属性は改行変換やマージの規則を変更しません。

### merge：ファイル単位のマージ方法を指定する

行単位で統合できるテキストには `merge`、内容を自動統合すべきでないファイルには `-merge` を使用します。`merge=名前` では組み込みまたは設定済みのマージドライバーを指定します。

```text
*.dat -merge
```

同じファイルを両ブランチで異なる内容に変更し、ファイル単位のマージが必要になった場合、`-merge` は現在のブランチの内容を作業ツリーに残し、未解決の競合として扱います。

```sh
git ls-files -u -- sample.dat
```

`ls-files` の `-u`（`--unmerged`）は未解決のインデックス項目を表示します。競合を解決した内容を利用者が選んで登録する必要があります。`merge` 属性は差分表示や改行変換を変更しません。両方のブランチに変更がある場合でも、ファイル単位のマージを必要としないケースは別です。

### export-ignore：アーカイブに含めないパスを指定する

配布用のアーカイブには不要でもリポジトリでは管理したいファイルに使用します。例えば `docs` ディレクトリを配布物から除外する場合です。

```text
/docs export-ignore
```

先頭の `/` は、ルートにある属性ファイルから見た `docs` パスに一致させる指定です。`git archive` は除外属性が設定されたディレクトリ自体を収録しないため、配下のファイルに同じ属性を別途指定する必要はありません。属性ファイルをコミットした後、次のコマンドで現在のコミットからZIPを生成します。

```sh
git archive --format=zip --output=release.zip HEAD
```

`archive` は指定したツリーの内容からアーカイブを作成するコマンドです。`--format=zip` はZIP形式、`--output=release.zip` は出力ファイル、`HEAD` は現在のコミットを指定します。生成したZIPを開き、`docs` が含まれず、配布対象の他のファイルが含まれることを確認します。既定ではアーカイブ対象のツリーにある属性が使われます。`export-ignore` はGitの追跡を解除せず、通常のチェックアウトからも除外しません。

### filter：登録・展開時に外部の変換処理を適用する

`filter=名前` は、Git設定で定義したフィルタードライバーをファイルに関連付けます。`clean` は登録時、`smudge` は展開時の変換です。属性だけでは外部コマンドは定義されません。

例えばASCIIの大文字を小文字へ変換して登録し、展開時はそのまま渡す動作を、Linuxの `tr` と `cat` が使用できる環境で説明します。これは変換経路の説明用の例であり、通常の設定ファイルを小文字化することを推奨するものではありません。

```text
*.cfg filter=normalize
```

```sh
git config --local filter.normalize.clean "tr A-Z a-z"
git config --local filter.normalize.smudge cat
git config --local filter.normalize.required true
```

`--local` はリポジトリ固有のGit設定への書き込みを指定します。`filter.normalize.clean` と `filter.normalize.smudge` に外部コマンドを指定し、`required` は変換が成功しない場合にGit操作を失敗させる指定です。`tr A-Z a-z` はASCII大文字を小文字へ変換し、`cat` は入力をそのまま出力します。リポジトリの属性ファイルを共有しても、このローカル設定は共有されません。変換を必須とする運用では各利用環境でドライバーの設定が必要です。

`sample.cfg` に `A` とLFを保存して新規登録し、次のコマンドでインデックスの内容を確認します。

```sh
git add -- sample.cfg
git show :sample.cfg
```

`show` は指定したGitオブジェクトの内容などを表示します。`:sample.cfg` はインデックス上の通常のステージ0のファイルを指します。出力は `a` とLFになり、元の作業ファイルは `A` のままです。新規展開時は `a` になります。他の変換が不要な条件の検証例です。

### working-tree-encoding：作業ファイルの文字コードを指定する

作業ツリーではUTF-8以外の文字コードが必要で、Git内部ではUTF-8のテキストとして扱いたいファイルに使用します。UTF-8のまま保存・使用できる場合には指定する必要がありません。

例えばBOMなしのUTF-16LEとCRLFが必要なPowerShellスクリプトの場合です。

```text
*.ps1 text working-tree-encoding=UTF-16LE eol=crlf
```

| 処理 | 文字コード | 改行 |
| --- | --- | --- |
| 新規登録前の作業ファイル | UTF-16LE（BOMなし） | CRLF |
| Git内部のblob | UTF-8 | LF |
| 新規チェックアウト | UTF-16LE（BOMなし） | CRLF |

この例は、実際のファイルがBOMなしのUTF-16LEで、各Gitクライアントが属性とエンコーディングに対応している場合に使用します。BOM付きのUTF-16LEには別の指定が必要です。ファイルの実際のエンコーディングと属性が一致しない場合や、Gitクライアントが対応していない場合、変換エラーや意図しない内容が生じ得ます。`text` や `eol` だけでは文字コードを変換しません。

## まとめ

Gitへの登録形式とチェックアウト形式を共有するには `.gitattributes` を使用します。テキストの自動判定を使う場合は `text=auto`、テキストであることを明示する場合は `text`、展開時の改行を固定する場合は `eol`、変換を禁止する場合は `-text` を選びます。

`git check-attr` で規則、`git ls-files --eol` で登録内容と作業ファイルを確認します。既存の追跡済みデータに登録時の変換を再適用する必要がある場合は、通常の新規登録と区別します。

編集・保存の規則はEditorConfig、未追跡ファイルの除外はGit ignore、差分・マージ・フィルター・文字コード・アーカイブの制御はそれぞれの属性を、必要な処理に合わせて選択します。

## 参考資料

2026年12月14日にGit公式ドキュメントを確認しました。Git 2.47.3の実装では、`convert.c` の `convert_to_git`、`convert_to_working_tree_ca_internal` が登録・展開時の変換処理を、`attr.c` の `prepare_attr_stack` と `fill` が属性の優先順位と解決を処理しています。動作比較はLinux上のGit 2.47.3の隔離された検証用リポジトリで実施しました。改行の比較ではインデックスの内容と新規展開したバイト列を確認し、非テキストのテストにはNULとCRLFを含むデータを使用しました。差分・マージ・アーカイブ除外・フィルター・UTF-16LE変換も個別に検証しています。EditorConfigの保存動作は仕様に基づく条件付き説明で、特定エディターやWindows上での実測ではありません。

- [Git — gitattributes](https://git-scm.com/docs/gitattributes)
- [Git — git-check-attr](https://git-scm.com/docs/git-check-attr)
- [Git — git-ls-files](https://git-scm.com/docs/git-ls-files)
- [Git — git-config](https://git-scm.com/docs/git-config)
- [Git — git-add](https://git-scm.com/docs/git-add)
- [Git — git-status](https://git-scm.com/docs/git-status)
- [Git — gitignore](https://git-scm.com/docs/gitignore)
- [Git — git-rev-parse](https://git-scm.com/docs/git-rev-parse)
- [Git — git-diff](https://git-scm.com/docs/git-diff)
- [Git — git-commit](https://git-scm.com/docs/git-commit)
- [Git — git-show](https://git-scm.com/docs/git-show)
- [Git — git-archive](https://git-scm.com/docs/git-archive)
- [EditorConfig Specification](https://spec.editorconfig.org/)
- [Git 2.47.3 — convert.c（内容変換）](https://github.com/git/git/blob/v2.47.3/convert.c)
- [Git 2.47.3 — attr.c（属性の解決）](https://github.com/git/git/blob/v2.47.3/attr.c)
