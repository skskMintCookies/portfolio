---
layout: post
title: ".gitattributes の使い方：Git で改行コードとファイルの扱いを統一する"
date: 2026-12-15 00:00:00 +0900
description: ".gitattributes による改行コードの統一、属性の優先順位、バイナリファイルの扱い、設定の確認方法を具体例で解説します。"
categories: [開発環境・開発ツール]
tags: [Git, 改行コード]
---

`.gitattributes` は、Git がファイルを登録、書き出し、比較、結合する際の扱いを、ファイルのパスごとに指定する設定ファイルです。リポジトリに保存して共有することで、プロジェクト共通の規則を定められます。

テキストをリポジトリ内でも作業用ファイルでも原則 LF に統一する場合は、ルートディレクトリの `.gitattributes` に次のように記述します。例外として、CRLF を必要とするバッチファイルと、テキストとして扱わない PNG 画像を含むプロジェクトの例です。

```gitattributes
* text=auto eol=lf
*.sh text eol=lf
*.bat text eol=crlf
*.png binary
```

`*` や `*.sh` などの対象ファイルの指定方法と、`text=auto` や `eol=lf` などの属性の記述規則については、[パターンと属性の書き方](#pattern-and-attributes)で説明します。

LF は改行を1個の制御文字で表す方式、CRLF は2個の制御文字で表す方式です。画面上で同じ文章に見えても、保存されるデータは異なります。

| 設定 | 採用する条件 | 登録時 / 書き出し時の改行 |
| --- | --- | --- |
| `* text=auto eol=lf` | テキストの保存形式と作業用ファイルの改行を LF に揃える（共通ルール） | LF / LF |
| `*.sh text eol=lf` | シェルスクリプトを明示的にテキストとして扱う場合に追加 | LF / LF |
| `*.bat text eol=crlf` | バッチファイルの実行環境が CRLF を要求する場合に追加 | LF / CRLF |
| `*.png binary` | PNG の改行変換、テキスト形式の差分・結合を無効にする場合に追加 | 改行変換なし / 改行変換なし |

1行目がこの例の共通ルールで、残りの行は条件付きの個別ルールです。シェルスクリプトが既にテキストとして判定されるなら、その個別行を省略しても改行形式は同じです。バッチファイルに CRLF が必須であるとは限りません。画像の改行変換だけを禁止したい場合は `binary` ではなく `-text` を選びます。

表の結果は、新しく登録するテキストまたは LF に統一済みのテキストが対象です。登録に成功し、別の属性による上書きや他の内容変換がないことを前提としています。設定ファイルを保存しただけで、登録済みのデータや現在の作業用ファイルが書き換わるわけではありません。

- ファイルをまだ登録していない場合は、直後の基本手順を使用します。
- 追跡済みのファイルがある場合は、[既存リポジトリへの導入手順](#existing-repository)を使用します。
- プロジェクトごとの設定の選択例は、[プロジェクトに合わせた設定例](#project-examples)に掲載しています。

## 新規リポジトリでの基本手順
{: #basic-setup}

Git がインストールされ、リポジトリが初期化されていることを前提とします。コマンドは、対象リポジトリのルートディレクトリで実行します。

説明用のプロジェクトには、`README.md`、`start.sh`、`start.bat`、`logo.png` が存在し、まだ Git に登録されていないものとします。実際に導入する場合は、コマンド中のファイル名を自分のプロジェクトに存在する対象ファイルに置き換えます。別のファイルを次のコミットの対象として登録していない状態から開始します。コミットには Git のユーザー名とメールアドレスの設定が必要です。

### 1. .gitattributes を作成する
{: #create-attributes}

リポジトリのルートに `.gitattributes` という名前のファイルを作成し、次の内容を LF で保存します。拡張子は付けません。この例では、冒頭の表に示した個別ルールをすべて採用するものとします。

```gitattributes
* text=auto eol=lf
*.sh text eol=lf
*.bat text eol=crlf
*.png binary
```

このファイルはソースコードと同様に Git で管理します。個別ルールを適用した結果は、次の手順で確認します。

### 2. ファイルに適用される設定を確認する
{: #check-attributes}

ファイルに指定した属性が、想定どおりに適用されることを確認します。この段階では設定を読むだけで、まだファイルは登録しません。

```bash
git check-attr text eol diff merge -- README.md start.sh start.bat logo.png
```

`check-attr` はファイル名に適用される属性の値を表示するコマンドです。ここでは `text`（改行変換の対象）、`eol`（書き出し時の改行）、`diff`（差分の表示）、`merge`（変更内容の結合）を確認します。`--` は、それ以降の引数をファイルのパスとして扱うための区切りです。

Git 2.47.3 の独立した検証用リポジトリで取得した出力は次のとおりです。

```text
README.md: text: auto
README.md: eol: lf
README.md: diff: unspecified
README.md: merge: unspecified
start.sh: text: set
start.sh: eol: lf
start.sh: diff: unspecified
start.sh: merge: unspecified
start.bat: text: set
start.bat: eol: crlf
start.bat: diff: unspecified
start.bat: merge: unspecified
logo.png: text: unset
logo.png: eol: lf
logo.png: diff: unset
logo.png: merge: unset
```

`set` は有効、`unset` は無効、`unspecified` は未指定を表します。`auto` や `lf` は属性に設定された文字列の値です。

`logo.png` にも共通ルールから `eol: lf` が残っていますが、`text: unset` により改行変換そのものが無効なので、LF には変換されません。属性は個別に上書きされるためです。

このコマンドは設定の確認だけを行い、ファイルを書き換えたり Git に登録したりしません。出力が異なる場合は、[属性の優先順位](#attribute-precedence)に従って、別の属性ファイルによる上書きがないか確認します。

### 3. ファイルを登録し、保存される改行コードを確認する
{: #check-eol}

登録する前に、改行変換によって元の改行を復元できない場合の Git の動作を確認します。

```bash
git config --get core.safecrlf
```

`config` は Git の設定を扱うコマンドです。`--get` は指定した設定項目の有効な値を読み取る指定で、設定は変更しません。

| 結果 | 登録時の動作 |
| --- | --- |
| `true` | 元の改行形式を復元できない変換を拒否する |
| `warn` | 警告を表示して変換を続ける |
| `false` | この設定による拒否・警告は行わない |
| 未設定（出力なし・終了コード1） | Git の既定の動作に従う。Git 2.47.3 では `warn` と同じ |

例えば README.md が CRLF で、属性で LF の書き出しを指定している場合、`true` では登録時に拒否されます。反対に、LF の start.bat に CRLF の書き出しを指定した場合も、元の改行形式を復元できないため拒否されます。

Git 2.47.3 で最初の条件を試した際の出力は次のとおりです。

```text
fatal: CRLF would be replaced by LF in README.md
```

この例では設定を変更せず、README.md と start.sh を LF、start.bat を CRLF で保存してから登録します。例えば、改行形式を選べるエディタで対象ファイルを開き、指定の改行形式で保存します。既に指定どおりであれば保存し直す必要はありません。画像は編集しません。

`warn`、`false`、または Git 2.47.3 で未設定の場合も同じ方法で保存できます。現在の改行と指定の改行が違うことを承知して登録だけを行う場合には、保存し直す必要はありません。ただし、テキストの内容と改行の扱いが意図どおりであることを確認します。`core.safecrlf` の仕様は [git-config](https://git-scm.com/docs/git-config) に記載されています。Git 2.47.3 の既定動作は [environment.c の初期値](https://github.com/git/git/blob/v2.47.3/environment.c#L61) でも確認できます。

次のコマンドで、設定ファイルと対象ファイルを登録します。

```bash
git add .gitattributes README.md start.sh start.bat logo.png
```

`add` は、指定したファイルの現在の内容を次のコミットの候補として登録するコマンドです。その登録先をインデックス（ステージングエリア）と呼びます。Git はこの時点で改行規則を適用します。

ファイル名を個別に指定しているのは、設定と対象ファイルだけを登録するためです。登録に失敗した場合はコミットへ進まず、エラーに示されたファイルがテキストか確認します。改行形式が原因なら指定の形式で保存し直して、同じ登録コマンドを再実行します。画像などをテキストとして扱っていた場合は属性を修正します。成功したら、登録された内容を確認します。

```bash
git ls-files --eol
```

`ls-files` は Git の管理対象となるファイルを表示します。`--eol`（End of Line）を指定すると、ファイルごとに改行形式と改行属性が表示されます。

#### i/、w/、attr/ の意味
{: #eol-output-fields}

| 表示 | 名称 | 意味 |
| --- | --- | --- |
| `i/` | Index（インデックス） | 次のコミットの対象として登録されているファイル内容の改行形式 |
| `w/` | Working Tree（作業ツリー） | 現在、作業ディレクトリに存在するファイルの改行形式 |
| `attr/` | Attribute（属性） | Git がファイルを登録・書き出しする際に適用する改行属性 |
| ファイル名 | File Path（ファイルパス） | 確認対象のファイルのパス |

`i/` と `w/` は実際のファイル内容に関する情報であり、`attr/` は Git が適用する処理規則に関する情報です。

`i/` と `w/` の後ろには、次の値が表示されます。

| 値 | 意味 |
| --- | --- |
| `lf` | LF 形式の改行 |
| `crlf` | CRLF 形式の改行 |
| `mixed` | LF と CRLF が混在 |
| `none` | 改行がない |
| `-text` | Git が内容を非テキストと判定している |
| 空欄 | 通常のファイルではない、インデックスに存在しない、または作業ツリーからアクセスできないなど、改行情報を取得できない状態 |

`attr/` の後ろには、`text=auto`、`text eol=lf`、`text eol=crlf` などの改行属性が表示されます。`attr/-text` は改行変換が無効であることを表し、`attr/` の後ろが空欄の場合は改行属性が未指定であることを表します。属性が未指定の場合の改行変換は `core.autocrlf` の値によって決まります。詳しくは [core.autocrlf と .gitattributes の違い](#core-autocrlf-and-gitattributes)で説明します。

Git 2.47.3 で `core.safecrlf=true` のまま、README.md と start.sh を LF、start.bat を CRLF で保存して登録した直後の実測結果です（列間の空白を整えています）。

```text
i/lf    w/lf    attr/text=auto eol=lf  .gitattributes
i/lf    w/lf    attr/text=auto eol=lf  README.md
i/-text w/-text attr/-text             logo.png
i/lf    w/crlf  attr/text eol=crlf     start.bat
i/lf    w/lf    attr/text eol=lf       start.sh
```

例えば、`start.bat` の行は次のように読み取ります。

- `i/lf`：次のコミットに含まれるファイル内容は LF です。
- `w/crlf`：現在の作業用ファイルは CRLF です。
- `attr/text eol=crlf`：Git はテキストファイルとして扱い、登録時には LF に変換し、作業用ファイルを書き出す際には CRLF に変換します。

この結果から、リポジトリへの保存形式を LF に統一しながら、バッチファイルを CRLF で使用するという設定が適用されていることを確認できます。

今回の設定では、改行を含むテキストファイルが `i/lf`、PNG 画像が `attr/-text` になっていることが確認基準です。改行を含まないテキストファイルは `i/none` でも異常ではありません。

`git add` は登録する内容を変換する操作であり、作業用ファイルを書き直す操作ではありません。例えば、改行の違いによる登録の拒否がない条件で CRLF の README.md をそのまま登録すると、`i/lf w/crlf` になります。同様に LF の start.bat をそのまま登録すると `i/lf w/lf` になります。いずれも次のコミットに入る改行は LF です。Git がその内容から新たに作業用ファイルを書き出すと、README.md は LF、start.bat は CRLF になります。

`git check-attr` は設定を確認し、`git ls-files --eol` は実際の内容と改行属性を確認します。設定を確認するだけなら前者で成立しますが、登録された内容まで確認する場合は後者が必要です。詳細は [git-check-attr](https://git-scm.com/docs/git-check-attr) と [git-ls-files](https://git-scm.com/docs/git-ls-files) に記載されています。

### 4. 設定と対象ファイルをコミットする

テキストがインデックス内で LF に統一され、画像の改行変換が無効であることを確認したら、コミットします。

```bash
git commit -m "Add Git attributes"
```

`commit` はインデックスに登録した内容をリポジトリに記録します。`-m`（`--message`）はコミットメッセージを指定するオプションです。この操作はローカルリポジトリに記録するもので、リモートへの送信は行いません。

コミット前から別の変更を登録している場合は、それもコミットに含まれます。本手順は、[手順3](#check-eol)で登録したファイルだけがインデックスにあることを前提としています。

```bash
git status --short
```

`status` はコミット済みの内容、インデックス、作業用ファイルの違いを確認するコマンドです。`--short` は簡潔な形式で表示する指定です。対象ファイル以外に変更がなく、Git が変更を検出していなければ何も表示されません。

コミットが成功し、[手順2](#check-attributes)と[手順3](#check-eol)で期待する属性・保存内容を確認できていれば、新規リポジトリへの設定は完了です。作業用ファイルの改行が直ちに変化していることは完了条件ではありません。設定を共同開発者と共有するには、通常の運用でこのコミットをリモートへ送信し、相手が取得する必要があります。

---

## 改行コードの設定の使い分け
{: #line-ending-options}

`text` は登録時に改行を LF に揃えるかどうかを指定し、`eol` は変換対象を作業用ファイルに書き出す際の改行形式を指定します。リポジトリへの登録時の改行だけを揃えたい場合は `text` または `text=auto`、作業用ファイルも特定の改行形式に揃えたい場合は `eol` を組み合わせます。`eol` を省略したときの書き出し形式は、[core.autocrlf と .gitattributes の違い](#core-autocrlf-and-gitattributes)で説明します。

| 記述例 | 登録時 | 書き出し時 | 選択する条件 |
| --- | --- | --- | --- |
| `* text=auto` | テキストを自動判定して LF に統一 | Git の設定に従う | 保存形式のみを統一したい |
| `*.txt text` | LF に統一 | Git の設定に従う | 対象がテキストだと分かっている |
| `*.txt text eol=lf` | LF に統一 | LF | 作業用ファイルも LF とする |
| `*.txt text eol=crlf` | LF に統一 | CRLF | 実行・利用環境が CRLF を必要とする |
| `*.txt -text` | 改行変換なし | 改行変換なし | 元の改行を維持する |

表は、新規登録または LF に統一済みの内容を扱う場合を対象としています。`eol=lf` または `eol=crlf` だけを指定した場合、`text` が未指定なら Git は `text` を有効にします。冒頭の例では、自動判定と明示的なテキスト指定の違いも分かるように、両方を記述しています。

`eol=crlf` はリポジトリにも CRLF を保存する指定ではありません。リポジトリ内を LF に統一しながら、作業用ファイルだけを CRLF にする指定です。

### Git はいつ改行コードを変換するのか

例えば、CRLF で保存された `README.md` を `text eol=lf` で扱い、登録時の改行変換が拒否されない場合、Git は次の順序で処理します。

| 操作 | 作業用ファイル | インデックスまたはコミット内容 |
| --- | --- | --- |
| エディタで保存 | CRLF | 未登録 |
| `git add` | CRLF のまま | LF |
| `git commit` | CRLF のまま | LF |
| コミットから別の作業ディレクトリへ書き出す | LF | LF |

これにより、同じ文章が Windows では CRLF、Linux では LF で保存されていても、Git に登録されるテキストの改行が一致します。改行形式の差だけで全行が変更されたように扱われることを防げます。

Git はエディタがファイルを保存するたびに処理を実行するわけではありません。また、末尾の改行の追加やインデントの統一は `text` と `eol` の機能ではありません。[gitattributes の公式仕様](https://git-scm.com/docs/gitattributes#_checking_out_and_checking_in)では、Git に登録する際と作業用ファイルに書き出す際の変換が区別されています。

### text=auto と text

どちらもテキストの改行を LF に揃えるために使用します。`text=auto` は Git の内容判定に任せる共通ルールに適し、既に CRLF で登録されたファイルは通常の登録では変換しません。`text` は対象がテキストだと分かっている場合に指定し、既に CRLF で登録されていても登録時の変換対象にします。

`* text=auto` は、ソースコードや画像などが混在するプロジェクトの共通ルールに適しています。Git がテキストと判定したファイルだけを変換するためです。

反対に、すべてのファイルを `* text` とすると、画像などにも改行変換を試みるため、ファイルのデータを変えてしまう場合があります。

同じ CRLF の README.md を既に CRLF のまま登録した状態から、属性だけを変えて通常の `git add` を行った検証結果は次のとおりです（Git 2.47.3、`core.autocrlf=false`、`core.safecrlf=false`）。新規登録する CRLF の README.md では、どちらも `i/lf w/crlf` になります。

| 追加した属性 | 登録後の改行 | 作業用ファイルの改行 |
| --- | --- | --- |
| `text=auto eol=lf` | CRLF | CRLF |
| `text eol=lf` | LF | CRLF |

Git 2.47.3 の [crlf_to_git の実装](https://github.com/git/git/blob/v2.47.3/convert.c#L502-L538)でも、自動判定時には既に CRLF がインデックスに存在するかを調べ、通常の登録では変換しない分岐が確認できます。

## core.autocrlf と .gitattributes の違い
{: #core-autocrlf-and-gitattributes}

`core.autocrlf` は、ファイルごとの指定がない場合に使用する改行変換や書き出し形式の設定です。`.gitattributes` では、ファイルの種類ごとに改行変換の有無や書き出し形式を指定できます。プロジェクトで改行形式を統一する場合は `.gitattributes` を使用します。`text` と `eol` で登録時と書き出し時の両方の規則を指定すれば、開発者ごとの `core.autocrlf` の値を揃える必要はありません。

| 比較項目 | core.autocrlf | .gitattributes |
| --- | --- | --- |
| 設定単位 | Git の設定範囲 | ファイルまたはパターン |
| 設定の共有 | 通常は各利用者が設定 | コミットに含めれば共有される |
| ファイルごとの例外 | 指定できない | 指定できる |
| 改行以外の扱い | 指定できない | 差分・結合などを指定できる |

ファイルに `text` と `eol` のどちらも指定していない場合、新規登録するテキストファイルに対する `core.autocrlf` の動作は次のとおりです。`true` と `input` は Git がテキストと判定したファイルを変換対象とします。

| 値 | Git に登録する際 | LF に統一された内容を書き出す際 |
| --- | --- | --- |
| `false` | 改行を変換しない | 改行を変換しない |
| `true` | CRLF を LF に変換する | LF を CRLF に変換する |
| `input` | CRLF を LF に変換する | 改行を変換しない |

共通例として、同じ CRLF の `README.md` と LF の `start.bat` をそれぞれ新規登録し、コミットした内容を別のディレクトリに複製した場合を比較します。Git 2.47.3 の Linux 環境で、個人・システムの属性設定を除いた実測結果です。複製元と複製先には同じ `core.autocrlf` を指定しました。

表の「属性なし」は `text` と `eol` のどちらも指定していない場合、「属性あり」は[基本手順の設定](#create-attributes)を使用した場合です。各セルはリポジトリに保存された改行 / 複製後の作業用ファイルの改行を表します。比較では `core.safecrlf=false` とし、改行変換の拒否が起きない条件に揃えています。

| core.autocrlf | 属性なし：README.md | 属性なし：start.bat | 属性あり：README.md | 属性あり：start.bat |
| --- | --- | --- | --- | --- |
| `false` | CRLF / CRLF | LF / LF | LF / LF | LF / CRLF |
| `true` | LF / CRLF | LF / CRLF | LF / LF | LF / CRLF |
| `input` | LF / LF | LF / LF | LF / LF | LF / CRLF |

例えば、`core.autocrlf=false` の環境で CRLF の `README.md` を登録すると、属性なしの場合は CRLF のままリポジトリに保存されます。一方、`* text=auto eol=lf` が適用される場合は、Git がテキストと判定し、`git add` で登録する内容を LF に変換します。元の作業用ファイルは CRLF のままですが、コミットした内容から新たに作業用ファイルを書き出すと LF になります。CRLF の `start.sh` に `*.sh text eol=lf` が適用される場合も、登録時と書き出し時の結果は同じです。

同じ環境で LF の `start.bat` に `*.bat text eol=crlf` が適用される場合は、登録時には LF のまま保存され、書き出し時には CRLF に変換されます。`core.autocrlf=false` は、ファイルごとに指定した改行変換まで無効にする設定ではないためです。

Git は、まずファイルに適用される `text` と `eol` の値から改行規則を決めます。`text` または `text=auto` が指定されていれば、変換対象のテキストは登録時に LF へ揃えられます。`eol=lf` または `eol=crlf` が指定されていれば、書き出し形式も決まります。どちらの属性も指定されていない場合は、`core.autocrlf` の値で改行変換の有無と書き出し形式を決めます。元の改行を維持したいファイルには `-text` を指定します。この場合は `core.autocrlf=true` でも改行変換は行われません。

`text` または `text=auto` だけを指定して `eol` を省略した場合は、登録時の変換規則は属性によって決まりますが、書き出し形式は Git の設定に委ねられます。`core.autocrlf=true` なら CRLF、`input` なら LF のまま書き出します。`false` なら `core.eol` の値に従います。`core.eol` の既定値は `native`（Windows では CRLF、それ以外では LF）です。

したがって、プロジェクトで登録時と書き出し時の改行を統一する場合は、`core.autocrlf` を変更せずに[基本手順の設定](#create-attributes)を使用します。適用された属性は `git check-attr`、登録された内容と作業用ファイルの改行は `git ls-files --eol` で確認します。表示の意味と確認方法は[保存される改行コードの確認](#check-eol)で説明しています。

この使い分けは [gitattributes の text・eol 属性の仕様](https://git-scm.com/docs/gitattributes#_checking_out_and_checking_in)と [git-config の core.autocrlf・core.eol の仕様](https://git-scm.com/docs/git-config)に基づきます。Git 2.47.3 の [convert_attrs の実装](https://github.com/git/git/blob/v2.47.3/convert.c#L1318-L1361)でも、ファイルの属性から改行規則を決め、規則が未指定の場合に `core.autocrlf` を使用する処理を確認できます。

## .gitignore と .editorconfig との違い

`.gitignore`、`.editorconfig`、`.gitattributes` は、同じリポジトリに配置できますが、代替関係にはありません。未登録ファイルを Git の管理対象から除外する目的には `.gitignore`、エディタで編集する際の書式を統一する目的には `.editorconfig`、Git がファイルを登録・書き出し・比較する際の扱いには `.gitattributes` を選びます。

| ファイル | 読み取る主体 | 適用される操作 |
| --- | --- | --- |
| `.gitignore` | Git | 未登録ファイルの除外 |
| `.editorconfig` | 対応するエディタ | 編集・保存時の書式 |
| `.gitattributes` | Git | 登録、書き出し、差分、結合など |

例えば `start.sh` に LF を使用する場合、`.editorconfig` の `end_of_line = lf` はエディタが保存する改行を指定し、`.gitattributes` の `*.sh text eol=lf` は Git が登録・書き出しする改行を指定します。

両方を使用すれば、対応するエディタでの保存と Git によるファイルの書き出しの双方に同じ改行方針を適用できます。一方だけでも、そのツールが担う処理は成立します。例えばエディタ側の設定が存在しなくても、Git に登録される内容の統一は可能です。

既に追跡されているファイルは `.gitignore` に追加しただけでは管理対象から外れません。画像に `binary` を指定しても管理対象から外れません。各仕様は [gitignore](https://git-scm.com/docs/gitignore) と [EditorConfig Specification](https://spec.editorconfig.org/) に記載されています。

## パターンと属性の書き方
{: #pattern-and-attributes}

`.gitattributes` は、1行にファイルのパターンと、そのパターンに一致するファイルへ設定する属性を記述します。属性は空白で区切ります。行頭の `#` はコメントです。

| パターン | 一致する対象（ルートの設定ファイルの場合） |
| --- | --- |
| `*` | 階層を問わずファイル名 |
| `*.sh` | 階層を問わず拡張子が .sh のファイル |
| `/README.md` | ルート直下の README.md |
| `scripts/*.sh` | scripts 直下の .sh ファイル |
| `scripts/**` | scripts 配下の全階層 |

`scripts/` と記述しても配下のファイルには再帰的に適用されません。また、`.gitignore` のようにパターンを `!` で始めて除外対象を指定することはできません。特定のファイルだけ異なる扱いにする場合は、そのファイルに一致する行で属性を変更します。

| 属性の記述 | 属性の状態 |
| --- | --- |
| `text` | 有効 |
| `-text` | 無効 |
| `text=auto` | 文字列 auto を設定 |
| `!text` | 未指定に戻す |

`-text` と `!text` は異なります。前者は明示的に改行変換を無効にします。後者は属性が指定されていない状態へ戻すため、他の属性や Git の設定によって変換される場合があります。

## 属性の優先順位
{: #attribute-precedence}

同じファイルに複数のルールが一致する場合、同じ属性について後に記述されたルールが優先されます。異なる属性はそのまま残ります。

例えば、[基本手順の設定](#create-attributes)では `start.bat` が `*` と `*.bat` の両方に一致します。後者の `text` と `eol=crlf` が、それぞれ前者の `text=auto` と `eol=lf` を上書きします。

複数の属性ファイルが存在する場合は、次の順で優先されます。上にあるものほど優先されます。

| 優先順位 | 設定ファイル | 利用範囲 |
| --- | --- | --- |
| 1 | `$GIT_DIR/info/attributes` | 現在のローカルリポジトリ固有 |
| 2 | 対象ファイルに近いディレクトリの `.gitattributes` | そのディレクトリと配下 |
| 3 | リポジトリのルートの `.gitattributes` | リポジトリ全体 |
| 4 | `core.attributesFile` が示すファイル | ユーザー共通 |
| 5 | Git のシステム共通属性ファイル | システム共通 |

`$GIT_DIR` は Git が管理用データを保存しているディレクトリで、通常のリポジトリではルート直下の `.git` です。ユーザー共通属性ファイルの既定は `$XDG_CONFIG_HOME/git/attributes` で、この環境変数が未設定または空なら `$HOME/.config/git/attributes` です。

例えば次のように設定されている場合、`scripts/start.sh` の最終的な改行属性は LF です。

| 設定ファイル | 記述 |
| --- | --- |
| ルートの .gitattributes | `*.sh text eol=lf` |
| scripts/.gitattributes | `*.sh eol=crlf` |
| .git/info/attributes | `scripts/start.sh eol=lf` |

`.git/info/attributes` の指定がない場合は `eol=crlf` になります。どちらの場合も、ルートの設定で有効にした `text` は維持されます。

プロジェクトとして共有する規則はルートまたは対象ディレクトリの `.gitattributes` へ記述します。`.git/info/attributes` はローカル固有の例外を指定する場合に使用し、コミットによって他の開発者に共有される設定ではありません。

優先順位とパターンの例外は [gitattributes の公式仕様](https://git-scm.com/docs/gitattributes#_description) に記載されています。

## バイナリファイルと差分・結合の扱い

改行だけを変換しない場合は `-text`、テキスト形式の差分も表示せず、テキストとして自動結合もしない場合は `binary` を選択します。

| 属性 | 改行変換 | テキスト形式の差分 | テキストとしての結合 |
| --- | --- | --- | --- |
| `-text` | 無効 | 別の diff 属性や Git の判定に従う | 別の merge 属性や Git の処理に従う |
| `-diff` | 別の text 属性に従う | 無効 | 別の merge 属性や Git の処理に従う |
| `-merge` | 別の text 属性に従う | 別の diff 属性や Git の判定に従う | 無効 |
| `binary` | 無効 | 無効 | 無効 |

`binary` は Git に組み込まれた属性の組み合わせで、別の属性で上書きされなければ `-text -diff -merge` と同じ効果を持ちます。例えば PNG 画像を両方のブランチで変更した場合、Git がファイル内容を結合する必要がある場面では、画像を行単位で組み合わせるのではなく競合として扱います。画像の内容を理解して自動編集する機能ではありません。

逆に、改行をそのまま保存したいテキストファイルで、引き続き行単位の差分を見たい場合は `-text` を指定します。`binary` にすると、改行変換とは独立した差分表示と結合にも影響します。

Git の [binary 属性の定義](https://git-scm.com/docs/gitattributes#_defining_macro_attributes)と、[差分の仕様](https://git-scm.com/docs/gitattributes#_generating_diff_text)と[結合の仕様](https://git-scm.com/docs/gitattributes#_performing_a_three_way_merge)で各属性の処理を確認できます。

## 補足：改行・差分・結合以外に指定できる属性

改行、差分、結合以外にも、必要に応じて `working-tree-encoding`（文字エンコーディングの変換）、`filter`（別途定義した内容変換）、`export-ignore`（配布用アーカイブからの除外）などを指定できます。改行の統一だけが目的なら追加する必要はありません。

例えば `tests/** export-ignore` と設定したコミットを `git archive` でアーカイブにすると、tests 配下のファイルは含まれません。Git の管理対象からは外れず、通常の複製では取得されます。

各属性の詳細と利用条件は [gitattributes](https://git-scm.com/docs/gitattributes) と [git-archive](https://git-scm.com/docs/git-archive) に記載されています。

## 既存リポジトリに追加する場合
{: #existing-repository}

既に追跡済みのファイルがある場合は、この手順を使用します。設定ファイルの追加・更新だけで目的を達成する場合と、既に登録されている CRLF のテキストも LF に揃える場合を区別します。

説明用のリポジトリには、基本手順と同じ `README.md`、`start.sh`、`start.bat`、`logo.png` が既にコミットされ、`.gitattributes` はまだ存在しないものとします。既存の `.gitattributes` がある場合は置き換えず、必要な属性を確認して編集します。操作はルートディレクトリで実行します。

### 1. 現在の状態を確認する
{: #existing-check-state}

```bash
git status --short
```

現在の変更や未登録ファイルがない状態から開始します。何か表示される場合は、別の作業をコミットするなどして導入作業と分離し、何も表示されなくなってから次へ進みます。

```bash
git ls-files --eol
```

実行結果には、インデックス内の改行形式（`i/`）、現在の作業用ファイルの改行形式（`w/`）、適用される改行属性（`attr/`）が表示されます。各項目の名称、意味、表示される値については、[i/、w/、attr/ の意味](#eol-output-fields)を参照してください。

既に登録されている内容の改行形式を統一する必要があるか判断するため、インデックス内の改行形式を示す `i/` を確認します。

例えば Git 2.47.3 で、README.md が CRLF、両スクリプトが LF のまま登録された状態では次のように表示されます（列間の空白を整えています）。

```text
i/crlf  w/crlf  attr/  README.md
i/-text w/-text attr/  logo.png
i/lf    w/lf    attr/  start.bat
i/lf    w/lf    attr/  start.sh
```

この例では、既存の内容も LF に統一するなら README.md の再登録が必要です。既に LF または改行なしのテキストは、改行を揃えるためだけに再登録する必要はありません。設定だけを導入して既存の CRLF を維持する方針なら、README.md も再登録しません。その場合、既存の CRLF は残ります。

### 2. .gitattributes を設定して登録する
{: #existing-add-attributes}

[設定ファイルの作成](#create-attributes)と同じ内容を LF で保存します。既存のファイルを編集する場合は、他の属性を維持し、優先順位を確認してから変更します。

```bash
git check-attr text eol diff merge -- README.md start.sh start.bat logo.png
```

README.md、start.sh、start.bat、logo.png の属性が [属性の確認](#check-attributes)の出力と一致することを確認します。画像が改行変換の対象でないことも確認してから、設定ファイルを登録します。

```bash
git add .gitattributes
```

この操作で設定ファイルの内容がインデックスに登録されます。既に追跡されている他のファイルを登録し直す操作ではありません。

### 3. 保存形式を変更する必要がある場合だけ再登録する

[手順1](#existing-check-state)で確認した README.md の CRLF を LF へ変換する場合は、次のコマンドを実行します。

```bash
git add --renormalize -- README.md
```

`--renormalize` は追跡済みファイルに登録時の内容変換を改めて適用します。通常の `git add` では `text=auto` が既に CRLF で登録されたファイルをそのまま扱うため、この指定を使用します。`--` の後に対象ファイルを指定します。対象が複数なら、そのパスを追加します。

この操作は既存の変更も登録し、設定している場合には改行以外の内容変換も適用するため、対象を限定しています。新規作成した `.gitattributes` は、このオプションだけでは登録されません。本手順では[手順2](#existing-add-attributes)で別途登録しています。保存形式の変更が不要なら、この再登録は省略します。

[git-add の仕様](https://git-scm.com/docs/git-add)では、この指定が追跡済みファイルの再登録を行うことが説明されています。

### 4. 登録内容を確認する
{: #existing-check-staged}

```bash
git ls-files --eol
```

導入後に確認する `i/` の値は、[手順1](#existing-check-state)で選んだ方針によって異なります。Git 2.47.3 で同じファイルを使用して確認した結果は次のとおりです。

| 開始時の README.md の `i/` | 採用した操作 | 登録後の `i/` | 登録後の `w/` |
| --- | --- | --- | --- |
| `crlf` | 再登録する | `lf` | `crlf` |
| `crlf` | 設定だけを登録する | `crlf` | `crlf` |
| `lf` | 設定だけを登録する | `lf` | `lf` |

既存の内容も LF に揃える場合は、対象テキストが `i/lf` または `i/none` であることを確認します。設定だけを導入する場合は、既存の `i/` の値が変化していないことを確認します。

```bash
git diff --cached
```

`diff` は変更内容を比較するコマンドです。`--cached` は直前のコミットとインデックスを比較します。仕様は [git-diff](https://git-scm.com/docs/git-diff) に記載されています。設定ファイルと、意図した場合だけ改行の変更が含まれていることを確認します。改行の変換によって全行が変更されたように表示される場合があります。内容や対象ファイルに意図しない変更があればコミットへ進みません。

### 5. コミットして終了する

```bash
git commit -m "Add Git attributes"
```

確認した登録内容をコミットします。続けて作業状態を確認します。

```bash
git status --short
```

他の作業を行っていない状態で何も表示されず、[手順4](#existing-check-staged)で確認した内容がコミットされていれば、既存リポジトリへの設定は完了です。

この手順は過去のコミットを書き換えず、Git の個人設定も変更しません。設定だけを導入した場合、既存の CRLF が残っていれば保存形式の統一は未実施です。LF に統一された内容から Git が新しく作業用ファイルを書き出す際には、設定した改行形式が適用されます。

## プロジェクトに合わせた設定例
{: #project-examples}

プロジェクト全体の規則を決める際は、リポジトリに保存する改行と、実行環境が要求する作業用ファイルの改行を分けて考えます。以下は新規プロジェクトに採用する独立した設定例です。すべてを連結する必要はありません。

### テキストの保存形式だけを統一する場合

```gitattributes
* text=auto
```

リポジトリに登録するテキストを LF に統一し、作業用ファイルの改行は開発者の Git の設定に任せます。作業用ファイルの改行をプロジェクトとして統一する必要がない場合に使用します。

### 作業用ファイルも統一する場合

```gitattributes
* text=auto eol=lf
*.sh text eol=lf
*.bat text eol=crlf
*.cmd text eol=crlf
*.png binary
*.jpg binary
*.pdf binary
```

テキストは原則として LF に揃え、CRLF を必要とするバッチファイルだけ書き出し形式を変更します。行単位の差分・結合を行わない画像や PDF は `binary` で扱います。該当するファイルがない場合や、共通ルールで目的を満たす場合は、個別行を省略します。

別の拡張子や特定のディレクトリに対するルールを追加する場合は、[パターンと属性の書き方](#pattern-and-attributes)を参照してください。

設定結果は、[保存される改行コードの確認](#check-eol)と同様に `git ls-files --eol` で確認します。コミットから新しく書き出されたファイルについて、次の条件を満たしていることを確認します。

| 確認対象 | 表示 | 判定基準 |
| --- | --- | --- |
| インデックス内のテキスト | `i/lf` | リポジトリへの保存形式が LF |
| LF を指定した作業用ファイル | `w/lf` | 現在の作業用ファイルの改行形式が LF |
| CRLF を指定した作業用ファイル | `w/crlf` | 現在の作業用ファイルの改行形式が CRLF |
| `binary` を指定したファイル | `attr/-text` | 改行変換が無効 |

改行を含まないテキストファイルは `i/none`、`w/none` と表示されます。

## まとめ

`.gitattributes` は、Git が対象ファイルをどのように取り扱うかを、リポジトリ内で共有するための設定ファイルです。

保存形式を LF に揃えるだけなら `text=auto` を指定し、作業用ファイルにも共通の改行形式が必要なら `eol` を追加します。改行変換だけを禁止する場合は `-text`、テキスト形式の差分と結合も無効にする場合は `binary` を使用します。

設定がファイルに適用されているかは `git check-attr`、実際に登録される内容と作業用ファイルの改行は `git ls-files --eol` で確認します。設定ファイルと対象ファイルをコミットすることで、プロジェクトの改行規則を共同開発者と共有できます。
