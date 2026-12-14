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

`.gitattributes` は、Gitでファイルを登録したり取り出したりするときの改行コードや、差分の表示方法などをファイルごとに指定する設定ファイルです。Gitの標準機能なので、追加のツールは必要ありません。

例えば、WindowsとLinuxで同じプロジェクトを開発するとき、同じ文章でも改行コードだけが異なることがあります。`.gitattributes` をプロジェクトに追加してコミットすると、Gitが登録する改行コードの規則を開発者間で共有できます。

## 改行コードを統一する設定
{: #gitattributes-example }

Gitに新しく登録するテキストと、Gitから取り出すテキストの両方をLFに統一したい場合は、プロジェクトのルートディレクトリに `.gitattributes` を作成し、次の1行を記述します。

```text
* text=auto eol=lf
```

LFは改行を表す1バイト（16進数で `0A`）、CRLFは復帰と改行を表す2バイト（`0D 0A`）の組み合わせです。ここで指定している各項目の意味は次のとおりです。

| 記述 | 意味 |
| --- | --- |
| `*` | すべてのファイル名に一致するパターン |
| `text=auto` | Gitが内容からテキストかどうかを判定し、新規テキストをLFで登録する |
| `eol=lf` | 改行変換の対象となるファイルをLFで取り出す |

例えば、CRLFで保存した `note.txt` を初めてGitに登録すると、登録された内容はLFになります。そのコミットを別のディレクトリに取り出すと、そこにもLFの `note.txt` が作成されます。ただし、登録元のファイルはCRLFのままです。

### 取り出し時の改行コードも指定する必要があるのか

Gitに登録するテキストだけLFに統一できればよい場合は、`* text=auto` で足ります。取り出し時の改行コードもプロジェクトで統一する場合は、`eol=lf` を追加します。

他の属性や変換設定がない状態で、CRLFの新規テキストを登録した場合を比較します。

| 設定 | Gitに登録した内容 | Gitから取り出したファイル |
| --- | --- | --- |
| `* text=auto` | LF | 各環境のGit設定に従う |
| `* text=auto eol=lf` | LF | LF |

前者では、例えば `core.autocrlf=true` の環境ならCRLF、`core.autocrlf=input` の環境ならLFで取り出されます。後者では、どちらの環境でもLFです。Gitの個人設定との関係は[core.autocrlf・core.eolとの違い](#gitattributes-config)で扱います。

### ファイルの種類によって規則を変える場合

LFを基本としながら、シェルスクリプトは必ずテキストとして扱い、バッチファイルはCRLFで取り出し、バイナリファイルは改行変換や行単位の差分・マージの対象から外すプロジェクトを例にします。この場合の設定ファイル全体は次のとおりです。

```text
* text=auto eol=lf
*.sh text eol=lf
*.bat text eol=crlf
*.bin binary
```

1行目が共通規則です。後の行では拡張子ごとに必要な属性だけを変更します。Gitは同じファイルに一致する規則を属性ごとに合成し、同じ属性については後の行を優先します。

| ファイル | Gitへの新規登録 | 取り出し | 追加の規則を選ぶ条件 |
| --- | --- | --- | --- |
| `note.txt` | LF | LF | 共通規則だけでよい |
| `run.sh` | LF | LF | 自動判定に頼らずテキストとして扱いたい |
| `run.bat` | LF | CRLF | 実行環境がCRLFを必要とする |
| `data.bin` | 元のデータ | 元のデータ | 改行変換・テキスト差分・内容の自動マージを止めたい |

`.sh` が自動判定でもテキストになるなら2行目はなくても同じ結果になります。バッチファイルのすべてにCRLFが必須という意味ではありません。改行変換だけを無効にしたい場合は、`*.bin binary` の代わりに `*.bin -text` を指定します。

この記事では、この4行を使用して導入手順を説明します。実際のプロジェクトでは必要な規則だけを選んでください。

## .gitattributesの設定手順
{: #gitattributes-setup }

まだGitにファイルを登録していないプロジェクトが対象です。既に登録したファイルがある場合の手順は、[既存リポジトリへの導入](#gitattributes-existing)に掲載しています。

Gitがインストールされ、プロジェクトのルートでGitコマンドを実行できる状態から始めます。初期化とコミット作成者の設定については、[ローカルリポジトリの初期化](/blog/2026/add-local-project-to-github/#initialize)と[コミットの作成](/blog/2026/add-local-project-to-github/#commit)で解説しています。GitHubへの接続は必要ありません。

以下の操作例では、プロジェクトに `note.txt`、`run.sh`、`run.bat`、`data.bin` が存在するとします。名前は説明用です。実際のプロジェクトのファイルを使用し、コマンドのファイル名を実在する相対パスに置き換えてください。存在しないファイルを検証のために作成する必要はありません。

### 1. 設定ファイルを作成する

プロジェクトのルートディレクトリを開き、テキストエディターで `.gitattributes` という名前のファイルを作成します。拡張子は追加せず、UTF-8・LFで保存します。

[ファイル別の設定例](#gitattributes-example)を採用した場合、配置は次のようになります。

```text
my-project/
├── .gitattributes
├── note.txt
├── run.sh
├── run.bat
└── data.bin
```

設定ファイルを保存した時点でGitは規則を読み取れるようになります。まだ各ファイルの内容やコミットは変更されていません。

必要に応じて、登録前に次のコマンドで規則を確認します。

```bash
git check-attr text eol diff merge -- note.txt run.sh run.bat data.bin
```

[git check-attr](https://git-scm.com/docs/git-check-attr) は、指定したファイルに適用される属性を表示する確認用コマンドです。`text eol diff merge` は確認する属性の名前、`--` は属性名とファイル名の区切りです。

例えば `run.bat` と `data.bin` の出力は次のようになります。

```text
run.bat: text: set
run.bat: eol: crlf
run.bat: diff: unspecified
run.bat: merge: unspecified
data.bin: text: unset
data.bin: eol: lf
data.bin: diff: unset
data.bin: merge: unset
```

`set` は有効、`unset` は明示的な無効、`unspecified` は未指定を表します。`data.bin` に `eol: lf` が残っていても、`text: unset` によって改行変換は無効になります。`note.txt` は `text: auto`、`run.sh` は `text: set` となり、どちらも `eol: lf` です。

別の属性が表示された場合は、[属性の優先順位](#gitattributes-priority)に従って意図した規則になっているか確認します。

### 2. ファイルをGitに登録する

設定を共有するため、`.gitattributes` 自体も管理対象にします。例の4ファイルを一緒に初めて登録する場合は、次のコマンドを実行します。

```bash
git add -- .gitattributes note.txt run.sh run.bat data.bin
```

[git add](https://git-scm.com/docs/git-add) は、指定されたファイルを次のコミットに含める領域（インデックス）へ登録します。`--` より後は対象ファイルです。`.gitattributes` の規則に従って登録内容が変換されますが、エディターで編集する元のファイルは書き換わりません。

`core.safecrlf=true` を使用している環境では、CRLFからLFへ変換すると元の改行状態を再現できない場合、例えば `fatal: CRLF would be replaced by LF in note.txt` と表示され、登録が拒否されます。取り出し規則がLFのテキストはエディターでLFにして保存し直し、登録を再実行します。個人のGit設定を変更する必要はありません。CRLFで取り出すテキストに対してはCRLFで保存します。

### 3. 登録結果を確認する
{: #gitattributes-index-check }

```bash
git ls-files --eol -- .gitattributes note.txt run.sh run.bat data.bin
```

[git ls-files](https://git-scm.com/docs/git-ls-files) の `--eol` は、登録した内容と現在のファイルの改行コードを並べて表示します。`--` より後のファイルだけを対象にする確認操作です。

設定ファイルをLF、3つのテキストをCRLFで保存して登録した場合の出力例です。

```text
i/lf    w/lf    attr/text=auto eol=lf  .gitattributes
i/-text w/-text attr/-text             data.bin
i/lf    w/crlf  attr/text=auto eol=lf  note.txt
i/lf    w/crlf  attr/text eol=crlf     run.bat
i/lf    w/crlf  attr/text eol=lf       run.sh
```

| 表示 | 確認する内容 |
| --- | --- |
| `i/` | 次のコミットに登録する内容の改行コード |
| `w/` | 現在の作業ファイルの改行コード |
| `attr/` | 改行変換に適用される属性 |

`lf` と `crlf` は改行コード、`mixed` はLFとCRLFの混在、`none` はLF・CRLFによる改行がないことを表します。`i/-text` や `w/-text` はGitが内容をテキストでないと判定したことを表し、`attr/-text` は改行変換を無効にする属性を表します。空欄は、通常ファイルではない場合や内容を取得できない場合などに表示されます。

この例では、3つのテキストが `i/lf` なので登録時のLF統一が成立しています。`w/crlf` は元のファイルが変わっていないだけなので、登録失敗ではありません。改行がないテキストは `none` でも構いません。バイナリの `i/` と `w/` は実際の内容に依存し、バイト列の一致はこの表示だけでは判定できません。

先ほどの `git check-attr` は規則そのものを調べるためのコマンドであり、登録結果は表示しません。登録時の改行を確認する目的なら `git ls-files --eol` を使用し、規則の解決結果まで調べる場合に `git check-attr` を併用します。

### 4. 設定をコミットする

コミット前に次のコマンドで、設定とファイルの変更が意図した内容か確認します。

```bash
git diff --cached
```

[git diff](https://git-scm.com/docs/git-diff) の `--cached` は、次のコミットに含める変更を表示します。初回コミット前なら登録した内容が追加として表示されます。他の変更も登録されている場合は、それらもコミットに含まれるため、先に区別してください。変更の対象と量だけを確認したい場合は、代わりに `git diff --cached --stat` を使用できます。`--stat` は具体的な行の差分ではなくファイル別の変更量を表示します。どちらも読み取り操作です。

コミット予定の内容が正しければ、次を実行します。

```bash
git commit -m "Add Git attributes"
```

[git commit](https://git-scm.com/docs/git-commit) は登録済みの内容をローカルリポジトリに記録します。`-m`（`--message`）はコミットメッセージを指定するオプションです。GitHubには送信されません。

```bash
git status --short
```

[git status](https://git-scm.com/docs/git-status) の `--short` はファイルの変更状態を簡潔に表示します。コミットしたファイルに未コミットの変更が残っていないことを確認します。他に変更がなければ出力は空になります。

`.gitattributes` がコミットされ、手順3の登録結果が意図どおりなら、ローカルへの設定の導入は完了です。GitHubなどで共有する場合は、別途[Push](/blog/2026/add-local-project-to-github/#push)を行います。

取り出し時の改行や、設定の有無による差まで確認したい場合の操作は、[取り出し結果の確認](#gitattributes-checkout)と[任意の比較検証](#gitattributes-verification)に掲載しています。

---

## 既存リポジトリへの導入
{: #gitattributes-existing }

既にGitで管理しているプロジェクトでも、今後の登録・取り出しの規則は `.gitattributes` で指定します。ただし、設定ファイルを追加することと、既にCRLFで登録された内容をLFに変換することは別の操作です。

新規ファイルだけを対象にする場合は設定をコミットするだけでよく、既存の登録内容まで統一する場合だけ再正規化（現在の変換規則を登録済みファイルに適用し直す操作）が必要です。

### 1. 現在の状態を確認する

プロジェクトのルートで、`git status --short` を実行し、今回とは関係のない未コミットの変更がない状態から始めます。例としてCRLFで登録されている `note.txt` の状態を確認します。

```bash
git ls-files --eol -- note.txt
```

他の改行変換規則がない場合の出力例です。

```text
i/crlf  w/crlf  attr/                  note.txt
```

Gitに登録済みの内容も現在のファイルもCRLFであることを示しています。

### 2. 規則を設定する

`.gitattributes` に次の規則を記述します。既存の設定ファイルがある場合は、必要な規則を追加し、関係のない規則は維持します。

```text
* text=auto eol=lf
```

`git check-attr text eol -- note.txt` を実行し、`text: auto`、`eol: lf` が表示されることを確認します。この時点では既存の `i/crlf` は変化しません。

### 3. 既存ファイルも変換する場合だけ再正規化する

CRLFでコミット済みの `note.txt` を変更せずに、上の規則を適用した場合の比較です。

| 操作 | 登録内容 | 作業ファイル |
| --- | --- | --- |
| 設定の追加前 | CRLF | CRLF |
| 設定の追加後 | CRLF | CRLF |
| `git add note.txt` | CRLF | CRLF |
| `git add --renormalize -- note.txt` | LF | CRLF |

`text=auto` は通常の登録では、既にCRLFで登録された内容を維持する場合があります。既存の内容までLFにすることが目的なら次を実行します。今後の新規ファイルだけが対象なら、この操作は省略します。

```bash
git add --renormalize -- note.txt
```

[--renormalizeの仕様](https://git-scm.com/docs/git-add)では、追跡済みファイルに登録時の変換を再適用するオプションとして定義されています。指定したファイルの現在の内容を再登録するため、改行以外の編集もあれば登録されます。元の作業ファイルや過去のコミットは書き換わりません。

`git ls-files --eol -- note.txt` を再実行し、`i/lf` を確認します。

### 4. 設定をコミットする

```bash
git add -- .gitattributes
```

再正規化は未追跡の設定ファイルを追加しないため、別途 `.gitattributes` を登録します。

`git diff --cached` で設定と、再正規化した場合はその対象の変更も確認します。意図した内容であれば `git commit -m "Add Git attributes"` でコミットし、`git status --short` で対象に変更が残っていないことを確認します。

設定のみを追加する方針なら設定のコミットで完了です。既存のテキストも統一する方針なら、対象の登録内容がLFであることも完了条件です。取り出し結果の確認は次の節で説明します。

---

## Gitから取り出したファイルの改行を確認する（任意）
{: #gitattributes-checkout }

取り出し時の改行も指定した場合は、別のディレクトリにコミットを取り出すと、登録元のファイルを変更せずに結果を確認できます。

設定のコミット後、プロジェクトの親ディレクトリに `gitattributes-check` が存在しないことを確認してから、プロジェクトのルートで実行します。

```bash
git clone . ../gitattributes-check
```

[git clone](https://git-scm.com/docs/git-clone) はリポジトリを複製するコマンドです。`.` は現在のリポジトリ、`../gitattributes-check` は親ディレクトリに作成する複製先です。元の未コミットのファイルではなく、コミットした内容が取り出されます。新しいリポジトリ側でも個人・システム共通の属性などが適用される点に留意してください。

```bash
git -C ../gitattributes-check ls-files --eol -- note.txt run.sh run.bat data.bin
```

`git -C` は指定ディレクトリでGitコマンドを実行する指定です。端末の現在のディレクトリは変わりません。対象は、複製したリポジトリに存在するファイルに置き換えます。

冒頭の4行の設定を適用して登録した場合の出力例です。

```text
i/-text w/-text attr/-text             data.bin
i/lf    w/lf    attr/text=auto eol=lf  note.txt
i/lf    w/crlf  attr/text eol=crlf     run.bat
i/lf    w/lf    attr/text eol=lf       run.sh
```

登録直後と異なり、`note.txt` と `run.sh` が `w/lf`、`run.bat` が `w/crlf` となります。これで取り出し時の規則も確認できています。

## Gitはいつファイルを変換するのか

Gitへの登録時と取り出し時は別の処理です。`.gitattributes` の設定を保存しただけでは、既存ファイルの改行は変わりません。

| 操作 | 処理の流れ | 規則 |
| --- | --- | --- |
| エディターで保存 | 編集した内容 → 作業ファイル | エディターの設定 |
| `git add` | 作業ファイル → インデックス | `text`、`filter` など |
| `git commit` | インデックス → コミット | 登録済みの内容を記録 |
| ファイルの取り出し（チェックアウト） | インデックスやコミットなど → 作業ファイル | `eol`、`filter` など |
| 差分・マージ | 変更の比較・統合 | `diff`、`merge` |
| アーカイブ作成 | コミットなど → 配布用アーカイブ | `export-ignore` など |

例えば `text eol=crlf` を指定した `run.bat` では、CRLFの作業ファイルを登録するとLFに変換されます。コミットにはそのLFの内容が記録されます。取り出し時にはLFからCRLFへ変換します。

このようにGit内部ではLFで比較できるため、LFとCRLFだけが異なるテキストを同じ内容として登録できます。一方、編集時点からLFが必要な場合は、Gitの属性とは別にエディターの保存規則も必要です。

登録と取り出しの変換については[Gitの改行変換の公式仕様](https://git-scm.com/docs/gitattributes#_checking_out_and_checking_in)に記載されています。

## text・eol・binaryの使い分け
{: #gitattributes-text }

`text` は内容にかかわらず改行変換の対象にし、`text=auto` は内容から対象を判定します。`eol` は対象の取り出し時の改行を選びます。`-text` は改行変換を停止する指定で、`binary` はそれに加えてテキスト差分と内容の自動マージも停止します。

### textとtext=autoの違い

新規テキストをLFで登録する結果は両方とも同じです。違いが生じるのは、テキスト以外の内容を扱う場合と、既にCRLFで登録されているファイルを通常登録する場合です。すべてのファイルに共通規則を指定するなら `text=auto`、テキストと確定したファイルだけを必ず変換するなら `text` を選びます。

UTF-8で `hello` と `world` の2行（末尾にもCRLFあり）を保存した新規の `note.txt` と、`00 0D 0A 01` の4バイトを持つ新規の `data.bin` を比較します。他の属性はなく、登録元・取り出し先ともに `core.autocrlf=false`、取り出し時の既定の改行はLFとします。

| 属性 | note.txtの登録後・取り出し後 | data.binの登録後・取り出し後 |
| --- | --- | --- |
| `text` | LF・LF | `00 0A 01`・`00 0A 01` |
| `text=auto` | LF・LF | `00 0D 0A 01`・`00 0D 0A 01` |
| `-text` | CRLF・CRLF | `00 0D 0A 01`・`00 0D 0A 01` |
| `binary` | CRLF・CRLF | `00 0D 0A 01`・`00 0D 0A 01` |
| 指定なし | CRLF・CRLF | `00 0D 0A 01`・`00 0D 0A 01` |

バイナリに含まれる `0D 0A` は、必ずしも改行を意味しません。`text` を指定すると、そのバイト列もLFに変換され、元の4バイトが3バイトになりました。`text=auto` はこの入力をバイナリと判定したため変換しません。形式がバイナリだと分かっている場合は `-text` などを明示すれば、Gitの自動判定に依存せずに改行変換を停止できます。

既にCRLFで登録されたテキストについては、`text=auto` が通常の登録で内容を維持する場合があります。実際の操作の違いは[既存リポジトリへの導入](#gitattributes-existing)の比較表に掲載しています。

### eol=lfとeol=crlfの違い

どちらも変換対象の新規テキストをLFで登録します。取り出す際にLFが必要なら `eol=lf`、CRLFが必要なら `eol=crlf` を選びます。先ほどのCRLFの `note.txt` を新規登録する例で、`text` を共通条件にした結果は次のとおりです。

| 指定 | 登録後 | 取り出し後 |
| --- | --- | --- |
| `text` | LF | LF（この環境の既定） |
| `text eol=lf` | LF | LF |
| `text eol=crlf` | LF | CRLF |

`eol` だけを指定した場合、`text` が未指定なら暗黙に有効になります。`text=auto` が指定されていれば自動判定が維持され、`-text` なら変換されません。`eol` を省略すると、取り出し時の改行は個人設定などに従います。

### -textとbinaryの違い

バイナリのデータを改行変換から守るだけなら `-text` を選びます。行単位の差分表示と内容の自動マージも不要なら `binary` を選びます。両方を同時に記述する必要はありません。

| 指定 | 改行変換 | テキスト差分 | ファイル内容の自動マージ |
| --- | --- | --- | --- |
| `-text` | 無効 | 変更しない | 変更しない |
| `-diff` | 変更しない | 無効 | 変更しない |
| `-merge` | 変更しない | 変更しない | 内容のマージが必要なら競合 |
| `binary` | 無効 | 無効 | 内容のマージが必要なら競合 |

「変更しない」は、他の規則やGitの通常の判定がそのまま使われることを意味します。[binaryの公式定義](https://git-scm.com/docs/gitattributes#_defining_macro_attributes)は `-diff -merge -text` の組み合わせです。

例えば両方のブランチで `data.bin` が異なる内容に変更され、ファイル内容のマージが必要になった場合、`-merge` は現在のブランチの内容を作業ファイルに残して競合として扱います。片方でしか変更されていない場合など、内容のマージが不要なら通常どおり取り込まれることがあります。`binary` はファイルの登録を禁止する指定ではありません。

## 属性の記述方法と優先順位
{: #gitattributes-priority }

属性はファイル名のパターンと空白区切りで記述します。同じファイルに複数の規則が一致する場合、後の行が属性ごとに優先されます。より具体的なパターンが常に優先されるわけではありません。

### 属性の4つの状態

| 記述例 | git check-attrの表示 | 意味 |
| --- | --- | --- |
| `text` | `set` | 明示的に有効（Set） |
| `-text` | `unset` | 明示的に無効（Unset） |
| `text=auto` | `auto` | 文字列の値を設定（Set to a value） |
| `!text` | `unspecified` | 未指定に戻す（Unspecified） |

`-text` と `!text` は異なります。例えば共通規則が `* text` で、他に `eol` がない場合、後の行に `*.bin -text` を書けば改行変換は無効です。`*.bin !text` なら `text` は未指定となり、Gitの個人設定などで変換される可能性があります。

共通の `eol` が残っていると、未指定の `text` は暗黙に有効になります。したがって `!text` は改行変換を停止する指定として使用しません。`!eol` は共通の取り出し規則を取り消して個人設定などに委ねる場合に使用します。`binary` や `-text` に追加する必要はありません。

### ファイル名とパスの指定

| パターン | 一致する例 |
| --- | --- |
| `*.sh` | `run.sh`、`scripts/run.sh` |
| `/run.sh` | 属性ファイルと同じディレクトリの `run.sh` |
| `scripts/*.sh` | `scripts/run.sh`（直下のみ） |
| `scripts/**` | `scripts/run.sh`、`scripts/sub/run.sh` |

`#` で始まる行はコメントです。`.gitignore` に似たパターンを使用しますが、先頭に `!` を付けた除外パターンは使用できません。ディレクトリの配下すべてに適用するには `scripts/` ではなく `scripts/**` を指定します。これは[属性ファイルの公式構文](https://git-scm.com/docs/gitattributes#_description)による違いです。

例えば、次の設定では `run.bat` に対して `text=auto` が維持され、`eol` だけが上書きされます。

```text
* text=auto eol=lf
*.bat eol=crlf
```

### 設定ファイルの配置先と優先順位

チームの共通規則にはリポジトリ内の `.gitattributes`、特定のローカルリポジトリだけの規則には `.git/info/attributes`、複数のリポジトリに適用する個人規則には `core.attributesFile` が指すファイルを使用します。

Gitが同じ属性について複数の指定を見つけた場合の優先順位は、上から順に次のとおりです。

| 順位 | 配置先 | 適用・共有範囲 |
| --- | --- | --- |
| 最優先 | `$GIT_DIR/info/attributes`（通常は `.git/info/attributes`） | ローカルリポジトリ |
| 次 | 対象ファイルと同じディレクトリの `.gitattributes` | コミットで共有 |
| 次 | 上位ディレクトリの `.gitattributes`（ルートまで、近い順） | コミットで共有 |
| 次 | `core.attributesFile` が指すファイル | ユーザー共通 |
| 最後 | Gitのインストール先に対応するシステム共通の属性ファイル | システム共通 |

個人用属性ファイルの既定の場所は `$XDG_CONFIG_HOME/git/attributes` です。`XDG_CONFIG_HOME` が未設定または空なら、ホームディレクトリの `.config/git/attributes` が使用されます。共有規則を作るために個人用ファイルを作成する必要はありません。

例えばルートに `* text=auto eol=lf`、`scripts/.gitattributes` に `*.bat eol=crlf` を記述すると、`scripts/run.bat` は `text=auto eol=crlf`、ルートの `run.bat` は `text=auto eol=lf` になります。

通常は作業ファイル側の `.gitattributes` が優先され、存在しない場合はインデックスに登録された設定が利用されます。チェックアウト時は逆にインデックス側が優先されます。取り出す内容と対応する属性を適用するためです。[Gitの属性探索規則](https://git-scm.com/docs/gitattributes#_description)にこの動作が定義されています。

## core.autocrlf・core.eolとの違い
{: #gitattributes-config }

`.gitattributes` はファイルごとの規則をコミットで共有します。`core.autocrlf` と `core.eol` はGitの設定であり、属性で指定していない場合などに使われます。プロジェクト全体で改行を統一したい場合は `.gitattributes` を使用し、個人環境での取り出し方だけを指定する場合はGitの設定を選びます。

属性や他の変換がない状態で、同じCRLFの新規テキストを登録し、同じ設定で取り出す例です。

| core.autocrlf | 登録後 | 取り出し後 |
| --- | --- | --- |
| `false` | CRLF | CRLF |
| `true` | LF | CRLF |
| `input` | LF | LF |

`true` と `input` は登録時の結果が一致します。取り出し時にCRLFへ変換するかどうかが違いです。`core.eol` は、変換対象のテキストを取り出す際の改行を `lf`、`crlf`、`native`（OSの既定の改行、既定値）から指定します。ただし `core.autocrlf` が `true` または `input` のときは `core.eol` が使われません。[Gitの設定仕様](https://git-scm.com/docs/git-config#Documentation/git-config.txt-coreautocrlf)にこれらの関係が記載されています。

例えば、個人設定が `core.autocrlf=true` でも、`.gitattributes` で `*.sh text eol=lf` と指定すれば、シェルスクリプトはLFで取り出されます。属性を指定していない他のファイルは個人設定に従います。したがって `.gitattributes` の導入時に `core.autocrlf=false` へ変更する必要はありません。

Gitの設定は通常、リポジトリ単位なら `.git/config`、ユーザー単位ならホームディレクトリの `.gitconfig` などに保存されます。コミットされる `.gitattributes` とは保存先も共有範囲も異なります。

## .editorconfig・.gitignoreとの違い
{: #gitattributes-related }

編集・保存時に改行を揃えるなら `.editorconfig`、Gitの登録・取り出し時に揃えるなら `.gitattributes` を使用します。`.gitignore` は未追跡ファイルを登録対象から除外するもので、改行コードを指定する機能はありません。

| ファイル | 読み取る主体 | 設定例 |
| --- | --- | --- |
| `.editorconfig` | 対応エディターなど | `end_of_line = lf` |
| `.gitattributes` | Git | `*.sh text eol=lf` |
| `.gitignore` | Git | `build/` |

### EditorConfigと併用する必要があるのか

Git内の改行を統一するだけなら `.gitattributes` で成立します。登録する前から作業ファイルの改行を統一したい場合はEditorConfigを併用します。

既定でCRLFを使用するエディターで新規の `run.sh` を保存し、Gitに登録した後、コミットから取り出す例です。エディターはEditorConfigの改行指定に対応しており、他のGit変換設定はないものとします。

EditorConfigだけを使用する場合の `.editorconfig` は次のとおりです。

```ini
[*.sh]
end_of_line = lf
```

Gitだけを使用する場合の `.gitattributes` は次のとおりです。

```text
*.sh text eol=lf
```

| 利用する規則 | 保存直後 | Gitに登録した内容 | 取り出し後 |
| --- | --- | --- | --- |
| どちらもなし | CRLF | CRLF | CRLF |
| EditorConfigのみ | LF | LF | LF |
| Gitの属性のみ | CRLF | LF | LF |
| 両方 | LF | LF | LF |

この条件ではEditorConfigだけでもGitの登録結果はLFです。ただし、EditorConfigに対応していないツールがCRLFでファイルを保存すれば、Gitはその内容をそのまま登録します。反対に、Gitの属性だけでは登録前にスクリプトを実行するときの改行を統一できません。

EditorConfigは[公式仕様](https://spec.editorconfig.org/#supported-pairs)に従って対応ツールが編集規則を反映する仕組みです。具体的な導入方法は[EditorConfigの基本の導入手順](/blog/2026/editorconfig-guide/#editorconfig-basic-setup)で解説しています。

### .gitignoreで代用できるのか

`.gitignore` に `build/` と書くと、未追跡のビルド生成物が通常のGit登録対象から除外されます。しかし既に追跡されているファイルは除外されません。登録するファイルの改行変換を止めたい場合は `.gitattributes` で `-text` を指定します。[gitignoreの公式仕様](https://git-scm.com/docs/gitignore)は除外規則を定義しており、改行変換を制御する仕様ではありません。

## 改行以外に設定できる属性

`.gitattributes` では文字コード、差分、マージ、内容の変換、配布用アーカイブもファイルごとに指定できます。次の例はそれぞれ独立した規則で、すべてを追加する必要はありません。

| 設定例 | 用途 |
| --- | --- |
| `*.ps1 text working-tree-encoding=UTF-16LE eol=crlf` | 作業ファイルをBOMなしUTF-16LE・CRLFで保持し、GitにはUTF-8・LFで登録 |
| `*.java diff=java` | Javaの差分でメソッド名などを見出しに表示 |
| `*.bin -merge` | ファイル内容のマージが必要なら競合として扱う |
| `*.c filter=indent` | 定義済みのindentフィルターで登録・取り出し時に内容を変換 |
| `docs/** export-ignore` | 配布用アーカイブからdocs配下を除外 |
| `VERSION.txt export-subst` | アーカイブ作成時に指定の書式を展開 |
| `*.bin binary` | `-diff -merge -text` をまとめて指定 |

### 文字コードと改行コード

`working-tree-encoding` はファイルの文字コードを変換する属性で、`eol` は改行コードを指定する属性です。UTF-16LEのような文字コードを作業ファイルに維持する必要がある場合だけ、文字コード変換を追加します。

例えばBOM（文字コードを識別するための先頭バイト列）なしUTF-16LEでPowerShellスクリプトを保持する必要がある場合は、表の `working-tree-encoding=UTF-16LE` を使用します。実際のファイルがその文字コードであり、使用するすべてのGitクライアントがこの属性に対応していることが条件です。BOM付きの場合には異なる指定が必要です。[working-tree-encodingの公式仕様](https://git-scm.com/docs/gitattributes#_checking_out_and_checking_in)に対応する指定が掲載されています。

### 差分表示

`diff=java` を指定するとJava用の組み込み差分規則が選ばれ、変更箇所がどのメソッドにあるかを把握しやすくなります。変更行そのものを別の内容に変えたり、Javaの構文全体を解析して意味的な差分を生成したりする機能ではありません。

例えば `Example.java` のクラス `Example` にある `public void greet()` メソッドの7行目を、`System.out.println("hello");` から `System.out.println("world");` へ変更します。変更行だけを表示する同じ条件で比較した差分の抜粋です。

属性なし：

```diff
@@ -7 +7 @@ class Example {
-        System.out.println("hello");
+        System.out.println("world");
```

`*.java diff=java` を指定した場合：

```diff
@@ -7 +7 @@ public void greet() {
-        System.out.println("hello");
+        System.out.println("world");
```

違いは `@@` の後の見出しです。Gitの[差分ドライバーの仕様](https://git-scm.com/docs/gitattributes#_generating_diff_text)では言語ごとの見出しを選択できます。テキスト差分を止める `-diff` とは目的が異なります。

### 登録・取り出し時の内容変換

`filter` は、Gitに登録する際やファイルを取り出す際に独自の変換処理を実行するための属性です。例えば `filter=indent` はindentという名前のフィルターを選びますが、それだけで整形ツールが導入されたり、整形方法が定義されたりするわけではありません。Git設定で対応する変換処理の定義が必要です。改行統一だけが目的なら `text` と `eol` で足りるのでフィルターは不要です。[フィルターの公式仕様](https://git-scm.com/docs/gitattributes#_checking_out_and_checking_in)に設定方法が記載されています。

### 配布用アーカイブ

`export-ignore` は `git archive` の出力から対象を除外し、`export-subst` は対象を含めたまま所定の書式を置き換えます。配布物から文書を除くなら前者、コミット情報などを埋め込むなら後者を使用します。

例えば、コミットした `VERSION.txt` に `$Format:%H$` と記述して `export-subst` を設定すると、コミットから作成したアーカイブ内のその文字列がコミットIDに置き換わります。通常の作業ファイルやコミットされた内容は変わりません。[アーカイブ属性の仕様](https://git-scm.com/docs/gitattributes#_creating_an_archive)に適用条件が記載されています。

複数の属性を一つの名前にまとめる独自の属性マクロも定義できます。`binary` と同じ規則なら、既に組み込まれている `binary` を使用します。

## 設定の有無による動作の比較（任意）
{: #gitattributes-verification }

ここでは設定を導入する前にその効果を試したい場合を対象とします。実際のプロジェクトとは別の新規リポジトリを2つ用意して、同じファイルを同じ条件で登録・取り出しします。基本手順を完了した場合はこの検証は不要です。

### 1. 同じ入力を用意する

`gitattributes-before` と `gitattributes-demo` という新規ディレクトリを作成し、それぞれGitで初期化します。初期化とコミット作成者の設定は[ローカルリポジトリの初期化](/blog/2026/add-local-project-to-github/#initialize)と[コミットの作成](/blog/2026/add-local-project-to-github/#commit)で解説しています。

この比較ではLinuxで `core.autocrlf=false`、`core.safecrlf` が未設定または `false`、他の属性や変換処理がない環境を使用します。両方のディレクトリに次の同一のファイルを保存します。3つのテキストは末尾を含めCRLFとします。

| ファイル | 内容 |
| --- | --- |
| `note.txt` | 1行目に `hello`、2行目に `world` |
| `run.sh` | 1行目に `#!/bin/sh`、2行目に `echo hello` |
| `run.bat` | 1行目に `@echo off`、2行目に `echo hello` |
| `data.bin` | 16進数で `00 0D 0A 01` の4バイト |

バイナリは16進数エディターで実際の4バイトとして保存します。`00 0D 0A 01` を文字列として保存すると別のデータになります。バイナリを用意しない場合は以降のコマンドから `data.bin` を除けばテキストだけを比較できます。

### 2. 属性なしで登録する

`gitattributes-before` のルートで、次を実行します。

```bash
git add -- note.txt run.sh run.bat data.bin
```

属性もGitの改行変換もないため、各ファイルは元の内容で登録されます。

```bash
git ls-files --eol -- note.txt run.sh run.bat data.bin
```

結果は次のとおりです。

```text
i/-text w/-text attr/                  data.bin
i/crlf  w/crlf  attr/                  note.txt
i/crlf  w/crlf  attr/                  run.bat
i/crlf  w/crlf  attr/                  run.sh
```

`git commit -m "Add sample files"` でコミットします。

### 3. 属性ありで登録する

`gitattributes-demo` のルートに次の4行の `.gitattributes` を保存します。

```text
* text=auto eol=lf
*.sh text eol=lf
*.bat text eol=crlf
*.bin binary
```

[基本手順](#gitattributes-setup)と同じように、`git add -- .gitattributes note.txt run.sh run.bat data.bin` で登録し、`git ls-files --eol -- note.txt run.sh run.bat data.bin` で結果を確認します。`git commit -m "Add Git attributes"` でコミットします。

両方の登録直後の状態を比較します。

| ファイル | 属性なしの登録内容 | 属性ありの登録内容 | 作業ファイル（共通） |
| --- | --- | --- | --- |
| `note.txt` | CRLF | LF | CRLF |
| `run.sh` | CRLF | LF | CRLF |
| `run.bat` | CRLF | LF | CRLF |
| `data.bin` | 元の4バイト | 元の4バイト | 元の4バイト |

### 4. コミットから取り出した結果を比較する

[取り出し結果の確認](#gitattributes-checkout)と同じ操作で、それぞれのコミットを別のディレクトリに複製します。親ディレクトリに同名の複製先が存在しないことを確認します。

`gitattributes-before` のルートで実行します。

```bash
git clone . ../gitattributes-before-check
```

`gitattributes-demo` のルートで実行します。

```bash
git clone . ../gitattributes-demo-check
```

どちらかの元のリポジトリのルートから、取り出し先の改行を確認します。

```bash
git -C ../gitattributes-before-check ls-files --eol -- note.txt run.sh run.bat data.bin
git -C ../gitattributes-demo-check ls-files --eol -- note.txt run.sh run.bat data.bin
```

それぞれの出力の `w/` を比較します。

| ファイル | 属性なしで取り出した内容 | 属性ありで取り出した内容 |
| --- | --- | --- |
| `note.txt` | CRLF | LF |
| `run.sh` | CRLF | LF |
| `run.bat` | CRLF | CRLF |
| `data.bin` | 元の4バイト | 元の4バイト |

バイナリの内容は改行情報ではなく、16進数エディターで元の `00 0D 0A 01` と比較します。登録結果と取り出し結果が表と一致すれば、設定による動作の違いを確認できています。

## まとめ

Gitに新規登録するテキストをLFに統一するなら `* text=auto` を使用し、取り出し時もLFを指定するなら `eol=lf` を追加します。CRLFが必要なファイルだけ個別に指定します。改行変換だけを止めるなら `-text`、テキスト差分と内容の自動マージも止めるなら `binary` です。

`.gitattributes` をコミットすることで規則を共有できます。`git ls-files --eol` で登録内容と作業ファイルを区別して確認し、既存の登録内容も変換する場合だけ再正規化します。編集・保存時の改行も統一する場合はEditorConfigを併用します。

## 参考資料

2026年12月14日に確認した公式資料に基づきます。登録・取り出し、属性の解決、設定なしとの比較、バイナリのバイト列、通常登録と再正規化、core.autocrlfの3設定、Javaの差分見出し、core.safecrlfによる拒否は、LinuxのGit 2.47.3でユーザー・システム共通設定を除外したリポジトリを用いて検証した結果です。出力の列間隔は読みやすさのため調整しています。EditorConfigとの比較とその他の属性例は、記載した条件での仕様に基づく説明です。

- [Git — gitattributes](https://git-scm.com/docs/gitattributes)
- [Git — git-config](https://git-scm.com/docs/git-config)
- [Git — git-check-attr](https://git-scm.com/docs/git-check-attr)
- [Git — git-ls-files](https://git-scm.com/docs/git-ls-files)
- [Git — git-add](https://git-scm.com/docs/git-add)
- [EditorConfig Specification](https://spec.editorconfig.org/)
