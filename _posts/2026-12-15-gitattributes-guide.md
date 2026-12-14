---
layout: post
title: ".gitattributes の使い方：Git で改行コードとファイルの扱いを統一する"
date: 2026-12-15 00:00:00 +0900
description: ".gitattributes による改行コードの統一、属性の優先順位、バイナリファイルの扱い、設定の確認方法を具体例で解説します。"
categories: [開発環境・開発ツール]
tags: [Git, 改行コード]
---

Windows と Linux、macOS で同じ Git リポジトリを開発する場合、リポジトリのルートディレクトリに `.gitattributes` を作成し、ファイルの種類ごとに Git の扱いを指定します。

例えば、リポジトリに保存するテキストの改行コードを LF に統一し、作業中のファイルも原則 LF とするプロジェクトでは、次のように設定します。Windows のバッチファイルだけ CRLF を使用し、PNG 画像は文字列として変換・比較・結合しない例です。

```gitattributes
* text=auto eol=lf
*.sh text eol=lf
*.bat text eol=crlf
*.png binary
```

LF は改行を1個の制御文字で表現する方式、CRLF は2個の制御文字を組み合わせる方式です。画面上で同じ文章に見えても、ファイルに保存されるデータは異なります。

| ファイル | リポジトリに保存する改行 | Git が作業用ファイルを書き出す際の改行 |
| --- | --- | --- |
| `README.md` | LF | LF |
| `start.sh` | LF | LF |
| `start.bat` | LF | CRLF |
| `logo.png` | 改行変換なし | 改行変換なし |

この設定は、Git が新しく登録するファイルと、LF に統一済みのテキストを対象としています。既に登録されている CRLF のテキストが、設定ファイルを保存しただけで変換されるわけではありません。また、すべてのプロジェクトでバッチファイルに CRLF が必須という意味ではなく、実行環境が CRLF を必要とする場合の設定例です。

- 新規リポジトリへの導入方法は、直後の基本手順で説明します。
- 既にファイルを登録している場合の注意点は、[既存リポジトリに追加する場合](#existing-repository)に掲載しています。
- ファイルごとに設定を選ぶ基準は、[改行コードの設定の使い分け](#line-ending-options)と[プロジェクトに合わせた設定例](#project-examples)で説明します。

## 新規リポジトリでの基本手順
{: #basic-setup}

Git がインストールされ、リポジトリが初期化されていることを前提とします。コマンドは、対象リポジトリのルートディレクトリで実行します。

説明用のプロジェクトには、`README.md`、`start.sh`、`start.bat`、`logo.png` が存在し、まだ Git に登録されていないものとします。インデックスに別のファイルを登録していない状態から開始します。コミットするには Git のユーザー名とメールアドレスも設定されている必要があります。

### 1. .gitattributes を作成する
{: #create-attributes}

リポジトリのルートに、拡張子を付けずに `.gitattributes` という名前のファイルを作成します。冒頭の設定をそのまま保存します。

```gitattributes
* text=auto eol=lf
*.sh text eol=lf
*.bat text eol=crlf
*.png binary
```

1行目は、Git がテキストと判定したファイルを LF に統一する共通ルールです。後続の行は、ファイルの種類が分かっている場合の個別ルールです。

シェルスクリプトには `text` を明示し、バイナリかどうかの自動判定に任せません。バッチファイルには `eol=crlf` を指定し、共通ルールの LF を上書きします。PNG 画像には `binary` を指定します。

このファイルはソースコードと同様に Git で管理します。リポジトリを複製した開発者にも同じ設定ファイルが渡るため、個人ごとの Git の改行設定に依存せず、プロジェクトで定めた改行規則を適用できます。

### 2. ファイルに適用される設定を確認する
{: #check-attributes}

ファイルに指定した属性が、想定どおりに適用されることを確認します。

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

次のコマンドで、設定ファイルと対象ファイルを登録します。

```bash
git add .gitattributes README.md start.sh start.bat logo.png
```

`add` は、指定したファイルの現在の内容を次のコミットの候補として登録するコマンドです。その登録先をインデックス（ステージングエリア）と呼びます。Git はこの時点で改行規則を適用します。

ファイル名を個別に指定しているのは、今回の設定と対象ファイルだけを登録するためです。続けて、登録された内容を確認します。

```bash
git ls-files --eol
```

`ls-files` は Git の管理対象となるファイルを表示します。`--eol` を指定すると、インデックス内の改行、作業中のファイルの改行、適用される改行属性が表示されます。

検証時には README.md を CRLF、両スクリプトを LF で保存してから登録しました。次はその登録直後の実測結果です（列間の空白を整えています）。

```text
i/lf    w/lf    attr/text=auto eol=lf  .gitattributes
i/lf    w/crlf  attr/text=auto eol=lf  README.md
i/-text w/-text attr/-text             logo.png
i/lf    w/lf    attr/text eol=crlf     start.bat
i/lf    w/lf    attr/text eol=lf       start.sh
```

| 表示 | 確認できる内容 |
| --- | --- |
| `i/` | 次のコミットに登録される内容の改行 |
| `w/` | 現在の作業用ファイルの改行 |
| `attr/` | 適用される改行属性 |
| `lf` / `crlf` | LF / CRLF |
| `mixed` | LF と CRLF が混在 |
| `none` | 改行がない |
| `-text` | Git が改行情報の判定で非テキストと扱った内容、または改行変換を無効にする属性（表示される列によって意味が異なる） |

`README.md` が `i/lf w/crlf` であっても、次のコミットに入る内容は LF です。`git add` は登録する内容を変換する操作であり、作業用ファイルを書き直す操作ではありません。

同様に、`start.bat` は作業中には LF のままですが、Git が LF に統一された内容からファイルを書き出す際は CRLF になります。テキストに改行が存在しない場合は `i/none` でも異常ではありません。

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

`text` と `eol` は、どちらも改行変換に関係しますが、指定する内容が異なります。`text` は改行変換を行うかどうかを指定し、`eol` は変換対象を作業用ファイルに書き出す際の改行形式を指定します。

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

例えば、CRLF で保存された `README.md` を `text eol=lf` で扱う場合、Git は次の順序で処理します。

| 操作 | 作業用ファイル | インデックスまたはコミット内容 |
| --- | --- | --- |
| エディタで保存 | CRLF | 未登録 |
| `git add` | CRLF のまま | LF |
| `git commit` | CRLF のまま | LF |
| コミットから別の作業ディレクトリへ書き出す | LF | LF |

これにより、同じ文章が Windows では CRLF、Linux では LF で保存されていても、Git に登録されるテキストの改行が一致します。改行形式の差だけで全行が変更されたように扱われることを防げます。

Git はエディタがファイルを保存するたびに処理を実行するわけではありません。また、末尾の改行の追加やインデントの統一は `text` と `eol` の機能ではありません。[gitattributes の公式仕様](https://git-scm.com/docs/gitattributes#_checking_out_and_checking_in)では、Git に登録する際と作業用ファイルに書き出す際の変換が区別されています。

### text=auto と text

どちらもテキストの改行を LF に統一するために使用します。違いは、対象がテキストであるかを Git が判断するか、設定で明示するかです。

`* text=auto` は、ソースコードや画像などが混在するプロジェクトの共通ルールに適しています。Git がテキストと判定したファイルだけを変換するためです。

`*.sh text` は、シェルスクリプトがテキストであると既に分かっている場合の指定です。反対に、すべてのファイルを `* text` とすると、画像などにも改行変換を試みるため、ファイルのデータを変えてしまう場合があります。

さらに、`text=auto` には既に CRLF で登録済みのファイルをそのまま扱う場合があります。明示的な `text` はその制限を持ちません。新規登録時に結果が同じでも、既に登録済みの内容によって結果が異なるのはこのためです。

同じ CRLF の README.md を既に CRLF のまま登録した状態から、属性だけを変えて通常の git add を行った検証結果は次のとおりです（Git 2.47.3、core.autocrlf=false）。

| 追加した属性 | 登録後の改行 | 作業用ファイルの改行 |
| --- | --- | --- |
| `text=auto eol=lf` | CRLF | CRLF |
| `text eol=lf` | LF | CRLF |

Git 2.47.3 の [crlf_to_git の実装](https://github.com/git/git/blob/v2.47.3/convert.c#L502-L538)でも、自動判定時には既に CRLF がインデックスに存在するかを調べ、通常の登録では変換しない分岐が確認できます。

## core.autocrlf と .gitattributes の違い

`core.autocrlf` は Git の設定として改行変換の方針を指定する項目であり、`.gitattributes` はファイルのパスごとに方針を指定するファイルです。プロジェクト全体でファイルの種類に応じた改行規則を共有するなら `.gitattributes` を使用します。個人の作業環境に共通する改行方針を指定するなら `core.autocrlf` を使用します。

| 比較項目 | core.autocrlf | .gitattributes |
| --- | --- | --- |
| 設定単位 | Git の設定範囲 | ファイルまたはパターン |
| 設定の共有 | 通常は各利用者が設定 | コミットに含めれば共有される |
| ファイルごとの例外 | 指定できない | 指定できる |
| 改行以外の扱い | 指定できない | 差分・結合などを指定できる |

`core.autocrlf` には `true`、`input`、`false` の選択肢があります。

共通例として、同じ CRLF の `README.md` と LF の `start.bat` をそれぞれ新規登録し、コミットした内容を別のディレクトリに複製した場合を比較します。Git 2.47.3 の Linux 環境で、個人・システムの属性設定を除いた実測結果です。複製元と複製先には同じ `core.autocrlf` を指定しました。

| core.autocrlf | 設定ファイルなし：README（保存 / 書き出し） | 設定ファイルなし：BAT（保存 / 書き出し） | 冒頭の設定あり：README / BAT の書き出し |
| --- | --- | --- | --- |
| `false` | CRLF / CRLF | LF / LF | LF / CRLF |
| `true` | LF / CRLF | LF / CRLF | LF / CRLF |
| `input` | LF / LF | LF / LF | LF / CRLF |

[基本手順の設定](#create-attributes)ありの場合は、どの値でも両方のファイルがリポジトリに LF で保存されました。

`true` は改行変換対象のテキストを登録時に LF、書き出し時に CRLF とします。`input` は登録時に LF へ変換し、書き出し時の変換を行いません。`false` はこの設定による自動改行変換を無効にします。

ただし、`.gitattributes` で属性が明示されていれば、その属性が適用されます。例えば `core.autocrlf=false` であっても、`*.sh text eol=lf` は改行を変換します。`false` は Git のすべての改行変換を禁止する設定ではありません。

`core.eol` は、改行変換対象で `eol` 属性を指定していないファイルの書き出し形式を指定します。既定は `native`（プラットフォームの改行形式）で、`core.autocrlf` が `true` または `input` の場合には `core.eol` は無視されます。

個人の設定を変更しなくても、ファイルごとの規則を指定した `.gitattributes` を共有することで、上の比較表の右列の結果を得られます。各設定の仕様は [git-config](https://git-scm.com/docs/git-config) に記載されています。Git 2.47.3 の [convert_attrs の実装](https://github.com/git/git/blob/v2.47.3/convert.c#L1318-L1361)でも、属性による改行規則を決めた後、未指定の場合に core.autocrlf を参照しています。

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

`binary` は Git に組み込まれた属性の組み合わせで、`-text -diff -merge` と同じ効果を持ちます。例えば PNG 画像を両方のブランチで変更した場合、Git がファイル内容を結合する必要がある場面では、画像を行単位で組み合わせるのではなく競合として扱います。画像の内容を理解して自動編集する機能ではありません。

逆に、改行をそのまま保存したいテキストファイルで、引き続き行単位の差分を見たい場合は `-text` を指定します。`binary` にすると、改行変換とは独立した差分表示と結合にも影響します。

Git の [binary 属性の定義](https://git-scm.com/docs/gitattributes#_defining_macro_attributes)と、[差分・結合の仕様](https://git-scm.com/docs/gitattributes#_generating_diff_text)で各属性の処理を確認できます。

## 改行以外に指定できる属性

`.gitattributes` は改行専用のファイルではありません。次のような機能も、対象パスごとに指定します。改行の統一だけを目的とする場合は、これらの属性を追加する必要はありません。

| 属性 | 適用される処理 | 利用条件 |
| --- | --- | --- |
| `working-tree-encoding` | 登録・書き出し時の文字エンコーディング変換 | 作業用ファイルを UTF-8 以外にする必要がある |
| `filter` | 登録・書き出し時の内容変換 | 対応する変換処理を別途用意している |
| `diff` | 差分の生成 | 特定形式に適した差分処理を使用する |
| `merge` | ファイル単位の結合 | 特定形式に適した結合処理を使用する |
| `export-ignore` | Git のアーカイブ生成 | 追跡は維持しながら配布用アーカイブから除外する |

例えば `tests/** export-ignore` と設定すると、その設定を含むコミットから `git archive` で生成するアーカイブには tests 配下のファイルを含めません。ただし、リポジトリから削除されるわけではなく、通常の複製では取得されます。未登録ファイルの除外を目的とする `.gitignore` とは処理対象が異なります。

`filter` や独自の差分・結合処理は、属性を記述するだけで任意のプログラムが利用可能になるわけではありません。対応する処理の定義と利用環境への導入が必要です。

これらの属性は [gitattributes](https://git-scm.com/docs/gitattributes) と [git-archive](https://git-scm.com/docs/git-archive) に記載されています。

## 既存リポジトリに追加する場合
{: #existing-repository}

既に追跡しているテキストがある場合は、新規リポジトリへの導入とは区別して考えます。`.gitattributes` を追加しても、過去のコミットや、まだ登録し直していない内容は変更されません。

まずルートで `git ls-files --eol` を実行すると、既に追跡しているファイルのインデックスと作業用ファイルの改行を確認できます。対象テキストの `i/` が LF または改行なしであれば、保存形式を揃えるためだけに再登録する必要はありません。

既に CRLF で登録されているテキストを LF へ統一する必要がある場合、Git は `git add --renormalize` という再登録用のオプションを提供しています。これは指定した追跡済みファイルに登録時の変換を改めて適用する処理であり、設定ファイルを作成する操作とは別です。追跡済みの変更も登録されるため、他の変更と混在させないことが必要です。

既存のファイル内容を変更する必要がない場合は、この操作を行いません。再登録の詳細は [git-add の公式仕様](https://git-scm.com/docs/git-add) に記載されています。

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

テキストは原則として LF に揃え、CRLF を必要とするバッチファイルだけ書き出し形式を変更します。行単位の差分・結合を行わない画像や PDF は `binary` で扱います。該当する拡張子のファイルがない場合、その個別行を記述する必要はありません。

作業用ファイルの改行も、[保存される改行コードの確認](#check-eol)と同様に `git ls-files --eol` で確認します。コミットから新しく書き出されたファイルで、テキストが `i/lf`、LF を指定したファイルが `w/lf`、CRLF を指定したファイルが `w/crlf` になっていることが判定基準です。改行がないファイルは `none` となります。

## まとめ

`.gitattributes` は、Git が対象ファイルをどのように取り扱うかを、リポジトリ内で共有するための設定ファイルです。

保存形式を LF に揃えるだけなら `text=auto` を指定し、作業用ファイルにも共通の改行形式が必要なら `eol` を追加します。改行変換だけを禁止する場合は `-text`、テキスト形式の差分と結合も無効にする場合は `binary` を使用します。

設定がファイルに適用されているかは `git check-attr`、実際に登録される内容と作業用ファイルの改行は `git ls-files --eol` で確認します。設定ファイルと対象ファイルをコミットすることで、プロジェクトの改行規則を共同開発者と共有できます。
