---
layout: post
title: ".gitattributesとは？ Gitでの改行コード管理とEditorConfigなどの違いを解説"
date: 2026-12-14
description: "Gitの.gitattributesでファイル別の改行コード、差分、マージなどの扱いを指定する方法と、EditorConfigやGitの構成変数、フォーマッターとの使い分けを解説します。"
categories:
  - 開発環境・開発ツール
tags:
  - Git
  - EditorConfig
---

`.gitattributes` は、Gitがファイルを登録したり、作業用ディレクトリに展開したり、差分を表示したりするときの扱いを、ファイルのパスごとに指定する設定ファイルです。例えば、Windowsで開発してLinux上で実行するシェルスクリプトの改行コードをLFに揃えるには、リポジトリのルートに次のファイルを配置します。

```gitattributes
*.sh text eol=lf
```

`.editorconfig` も改行コードを指定できますが、設定を利用する処理が異なります。EditorConfigは対応エディターなどがファイルを編集・保存するときの規則を共有する仕組みです。一方、Gitは `.gitattributes` を参照して登録・チェックアウト時のデータ変換を行います。両方を利用すれば、編集時とGitによる展開時の双方で改行コードを揃えられます。

| 設定・機能 | 読み取る処理主体 | 設定する内容 |
| --- | --- | --- |
| `.gitattributes` | Git | パス別の登録・展開時の変換、差分、マージなど |
| `.editorconfig` | 対応エディター、IDE、フォーマッターなど | 改行コード、文字コード、インデントなど |
| Gitの構成変数（`core.autocrlf` など） | Git | ファイル別の指定がない場合の改行変換など |
| `.gitignore` | Git | 未追跡ファイルを無視する条件 |
| フォーマッターの設定（`.prettierrc` など） | 対応フォーマッター | コードの構文に基づく整形 |
| Gitフック | Gitとフックの実行プログラム | コミット前などに実行する検査・処理 |

例えば `hello.sh` に `echo hello` とCRLFの改行が保存された状態からGitへ登録する場合、`core.autocrlf=false` で他の属性・変換がない環境では次のようになります。

| 使用する設定 | 編集・保存直後 | Gitへの登録直後の内容 | 新たにチェックアウトしたファイル |
| --- | --- | --- | --- |
| どちらもなし | CRLF | CRLF | CRLF |
| EditorConfigのみ（対応エディターでLFとして保存） | LF | LF | LF |
| `.gitattributes` のみ（LFを指定） | CRLF | LF | LF |
| 両方（ともにLFを指定） | LF | LF | LF |

ここでLFは1バイトの `0A`、CRLFは2バイトの `0D 0A` で行を区切る改行コードです。チェックアウトとは、Gitに登録された内容から作業用ファイルを展開する処理です。EditorConfigのみの場合でも対応ツールでLFとして保存すればGitの登録結果は一致しますが、対応しないツールからCRLFのファイルを追加すると結果が異なります。

Gitによる改行管理を導入する場合は[基本の設定手順](#gitattributes-setup)、属性の選び方は[設定項目と選択基準](#gitattributes-options)、他の仕組みとの違いは[設定ファイル・ツールの使い分け](#gitattributes-comparison)を参照してください。

## 基本の設定手順
{: #gitattributes-setup }

Gitがインストール済みで、初期化済みのリポジトリを操作できることを前提とします。操作例ではルートに `.gitattributes` がなく、未登録の `hello.sh` を新規に追加するリポジトリを使用します。既存ファイルの一括変換は行いません。実際のプロジェクトで既に属性が定義されている場合は、必要な指定と既存の指定が矛盾しないか確認してから設定してください。

### 1. .gitattributesを作成する

リポジトリのルート（最上位のディレクトリ）に、拡張子を付けず `.gitattributes` という名前のテキストファイルを作成します。Linuxで実行するシェルスクリプトをLFで展開するため、以下の内容を保存します。

```gitattributes
*.sh text eol=lf
```

- `*.sh` は拡張子が `.sh` のファイル名に一致するパターンです。下位ディレクトリの同じ拡張子のファイルにも適用されます。
- `text` は対象をテキストとして扱い、Gitへの登録時にCRLFをLFへ変換する指定です。
- `eol=lf` はGitが作業用ファイルを展開するときにもLFを使用する指定です。現在の作業用ファイルを直ちに書き換える指定ではありません。

`eol` を指定すると、`text` が未指定の場合にはGitが `text` を有効にします。そのため、この例では `*.sh eol=lf` でも同じ変換になります。登録時と展開時の規則を明示するため、ここでは両方を記述しています。

### 2. ファイルに適用される属性を確認する

ルートに `hello.sh` を作成し、次の1行をCRLFの改行付きで保存します。既にLFで保存した場合はそのままでも導入できますが、登録時の変換を観察するための例ではCRLFを使用します。

```bash
echo hello
```

ターミナルでリポジトリのルートに移動し、次を実行します。

```bash
git check-attr text eol -- hello.sh
```

`check-attr` は指定パスに対して解決された属性を表示します。`text eol` は確認する属性名、`--` は属性名と対象パスを区切る記号、`hello.sh` は対象ファイルです。ファイルの内容やGitの登録状態は変更しません。

期待する出力は次のとおりです。

```text
hello.sh: text: set
hello.sh: eol: lf
```

`set` は属性が有効、`lf` は指定した文字列値を表します。この結果で、対象ファイルに意図した属性が適用されていることを確認します。改行コードそのものを検査した結果ではありません。

### 3. Gitへ登録して変換結果を確認する

次のコマンドで設定ファイルとシェルスクリプトをインデックス（次回のコミットに含める内容を準備する場所）へ登録します。

```bash
git add .gitattributes hello.sh
```

`add` は引数で指定したファイルの内容をインデックスへ登録します。Gitは `.gitattributes` の規則に従って `hello.sh` のCRLFをLFに変換してから登録します。作業用ファイル自体は書き換えません。

CRLFからLFへの変換を不可逆として拒否する `core.safecrlf=true` などが設定されている場合は登録が失敗することがあります。その場合はエディターで `hello.sh` をLFにして保存し、同じ登録操作を行います。検証のためにGitの構成変数を変更する必要はありません。

登録後、次を実行します。

```bash
git ls-files --eol -- hello.sh
```

`ls-files` はGitの管理対象などを表示し、`--eol` を指定するとインデックスと作業用ファイルの改行コード、および適用されている改行関連属性を表示します。`--` の後の `hello.sh` に対象を限定しています。この操作もファイルを変更しません。

CRLFのファイルを登録した直後の出力例です。表示の列間隔は省略しています。

```text
i/lf    w/crlf    attr/text eol=lf    hello.sh
```

| 表示 | 意味 |
| --- | --- |
| `i/lf` | インデックスに登録された内容はLF |
| `w/crlf` | 現在の作業用ファイルはCRLF |
| `attr/text eol=lf` | 適用される改行関連属性 |

作業用ファイルを最初からLFで保存していれば `w/lf` になります。いずれの場合も `i/lf` であれば登録内容はLFです。属性だけを確認する `git check-attr` と、実際に登録された内容を確認する `git ls-files --eol` は異なる情報を表示します。

### 4. 設定をコミットして共有する

コミット前に、次のコマンドで登録したファイルを確認します。

```bash
git status
```

`status` は作業用ファイルとインデックスの状態を表示します。説明例では `.gitattributes` と `hello.sh` がコミット予定であり、ほかの意図しない変更が登録されていないことを確認します。

Gitのコミット用の氏名・メールアドレスが設定済みであれば、次を実行します。

```bash
git commit -m "Configure LF for shell scripts"
```

`commit` はインデックスの内容をコミットとして記録し、`-m`（`--message`）はコミットメッセージを指定します。成功すれば2つのファイルがコミットに含まれます。ほかの開発者へ共有するには、通常のPushと取得の操作を行います。GitHubへの登録方法は[ローカルの既存プロジェクトをGitHubに登録する方法]({% post_url 2026-12-09-add-local-project-to-github %})を参照してください。

`git check-attr` で属性を、`git ls-files --eol` で登録内容のLFを確認でき、設定と対象ファイルをコミットできれば基本手順は終了です。以下は規則を追加したい場合や、他の設定との使い分けを知りたい場合の説明です。

---

## Gitはいつファイルを変換するのか

作業用ディレクトリ、インデックス、コミットに含まれるデータは同じものではありません。例えばCRLFの `hello.sh` を `*.sh text eol=lf` の条件で登録すると、次のように変化します。

| 操作の時点 | 作業用ファイル | インデックス | コミット |
| --- | --- | --- | --- |
| CRLFで保存した直後 | CRLF | 未登録 | 未登録 |
| `git add` の直後 | CRLF | LF | 未登録 |
| `git commit` の直後 | CRLF | LF | LF |
| 新しい作業用ディレクトリへのチェックアウト後 | LF | LF | LF |

新しい作業用ディレクトリへのチェックアウト後とは、同じコミットを別の作業用ディレクトリに展開した状態です。既に存在する作業用ファイルがコミットによって変換されるわけではありません。

LinuxのシェルはCRLFに含まれるCRをLFとは別の文字として扱うことがあります。特にシェルスクリプトの先頭のインタープリター指定（`#!/bin/sh` など）にCRが残ると、Linuxがその文字を含むインタープリター名を探して実行に失敗する場合があります。DockerのLinuxコンテナへスクリプトを渡す場合も、GitがLFで展開したファイルを利用することでこの改行コードの問題を避けられます。ただし、Dockerが `.gitattributes` を読んでファイルを変換するわけではありません。CRLFのままの作業用ファイルを直接コンテナへコピーする場合は、コピー前にLFで保存しておく必要があります。

## 設定項目と選択基準
{: #gitattributes-options }

### 改行コードを指定する属性

リポジトリ内のテキストをLFで保存したい場合と、作業用ファイルまでLFに統一したい場合では指定する属性が異なります。作業用ファイルの改行コードに要件がなければ `text=auto`、特定のファイルに改行コードの要件があれば `eol` を指定します。

| 属性 | Gitへの登録時 | チェックアウト時 |
| --- | --- | --- |
| `text` | CRLFをLFへ変換 | `eol`、Git構成変数、OSに従う |
| `text=auto` | Gitがテキストと判定したファイルを条件に応じてLFへ変換 | テキスト判定と設定に従う |
| `-text` | 改行変換なし | 改行変換なし |
| `text eol=lf` | CRLFをLFへ変換 | LF |
| `text eol=crlf` | CRLFをLFへ変換 | CRLF |
| `text`・`eol` ともに未指定 | Git構成変数に従う | Git構成変数に従う |

`text=auto` は新規ファイルを扱う場合の説明です。既にGitでCRLFとして管理されているファイルを必ずLFに変換する指定ではありません。また、表の改行変換はCRLFとLFを対象としており、CR単独の改行やファイル末尾の改行の有無を整える機能ではありません。

例えば、新規プロジェクトでテキストの登録形式をLFに統一し、シェルスクリプトはLFで展開し、CRLFを要求するバッチファイルはCRLFで展開する場合、次のように設定します。バッチファイルにCRLFが必要という条件を置いた説明用の例です。

```gitattributes
* text=auto
*.sh text eol=lf
*.bat text eol=crlf
*.png -text
```

`*.png -text` はPNG画像のバイト列に改行変換を行わない指定です。`text=auto` でバイナリと判定されるファイルでは結果は同じですが、変換対象から明示的に除外する場合に使用します。

### 改行以外の属性

`.gitattributes` は改行コード専用の設定ファイルではありません。Gitは各属性に対応する処理を実行します。

| 属性・指定例 | 処理内容 |
| --- | --- |
| `*.png binary` | 改行変換、テキスト差分、通常のテキストマージを無効にする |
| `*.java diff=java` | Java用の組み込み差分ドライバーを選択し、差分の見出しなどを調整する |
| `*.dat -merge` | 通常のテキストマージを行わず、競合時に解決を利用者へ委ねる |
| `*.ps1 text working-tree-encoding=UTF-16LE eol=crlf` | BOMなしUTF-16LEを必要とする作業用ファイルを、Git内部ではUTF-8として管理する |
| `*.dat filter=example` | 登録・展開時に使用する外部変換処理の名前を指定する |
| `/docs/internal export-ignore` | `git archive` で生成するアーカイブから指定パスを除外する |

各行は独立した利用例です。一括で設定する必要はありません。`binary` は `-diff -merge -text` をまとめた組み込みマクロであり、改行変換だけを停止する `-text` とは異なります。

`working-tree-encoding` はエディターの文字コード設定とは異なり、Gitがインデックスに登録する際にUTF-8へ変換し、展開時に指定の文字コードへ変換します。全クライアントがこの属性に対応している必要があります。UTF-8のまま扱えるファイルにこの変換を追加する必要はありません。

`filter` や独自の差分・マージドライバーは名前を指定するだけでは外部処理を提供しません。対応する構成変数や実行プログラムが別途必要です。例えば `filter=example` には `filter.example.clean` や `filter.example.smudge` による処理定義が必要です。これらは登録時・展開時にそれぞれ利用されます。Gitの構成変数は通常、プロジェクト内の `.git/config` や利用者の構成ファイルに保存されるため、`.gitattributes` の共有だけでは独自ドライバーの設定は共有されません。

根拠：[Git — gitattributes](https://git-scm.com/docs/gitattributes)

## 属性の書き方と優先順位

1行にパターンと属性を空白で区切って記述します。行頭が `#` の行はコメントです。複数のパターンに一致する場合は、属性ごとに後の行が優先されます。

| 記述 | 属性の状態 |
| --- | --- |
| `text` | 有効（set） |
| `-text` | 無効（unset） |
| `text=auto` | 文字列値（auto） |
| `!text` | 未指定（unspecified）に戻す |

`-text` は改行変換を無効にしますが、`!text` は属性の指定を解除します。`eol` などが別に指定されていない場合、後者ではGitの構成変数に従って改行が変換されることがあります。

パターンは `.gitignore` と類似していますが、`.gitattributes` では先頭に `!` を付けてパターンを否定することはできません。ディレクトリ内の全ファイルを指定する場合は、`docs/` ではなく `docs/**` とします。

例えば、ルートの設定を次のようにします。

```gitattributes
* text=auto
*.sh text eol=lf
```

`tools/hello.sh` に対し、ルートの指定では `text` が有効で `eol=lf` になります。さらに `tools/.gitattributes` に次の内容を置くと、同じパスに対する `eol` が上書きされます。

```gitattributes
*.sh eol=crlf
```

結果は `text eol=crlf` です。下位の設定ファイルで指定していない `text` は維持されます。

Gitが属性を決めるときの優先順位は次のとおりです。上ほど優先されます。

| 設定場所 | 適用範囲・共有方法 |
| --- | --- |
| `$GIT_DIR/info/attributes` | そのリポジトリのローカル設定（通常は `.git/info/attributes`）、共有されない |
| 対象に近いディレクトリの `.gitattributes` | そのディレクトリ以下、コミットして共有できる |
| 上位ディレクトリの `.gitattributes` | リポジトリのルートまで、コミットして共有できる |
| 利用者の属性ファイル（`core.attributesFile` など） | 利用者のGit環境 |
| システムの属性ファイル | システムのGit環境 |

チームの共通規則は `.gitattributes` に記述します。自分のリポジトリにだけ適用する属性は `.git/info/attributes` に指定できます。ただし、ローカル属性がチームの規則を上書きする点に注意してください。

## 設定ファイル・ツールの使い分け
{: #gitattributes-comparison }

### .gitattributesと.editorconfigの違い

エディターで保存する段階から改行コードを揃える場合はEditorConfigを使い、Gitで登録・展開する内容を揃える場合は `.gitattributes` を使います。両方ともパス別に改行コードを指定できますが、同じファイルに同じ時点で作用する設定ではありません。

シェルスクリプトを編集する場合、プロジェクトのルートに次の `.editorconfig` を置きます。対応エディターで設定を利用することが条件です。

```ini
root = true

[*.sh]
end_of_line = lf
```

Git側の設定は次のとおりです。

```gitattributes
*.sh text eol=lf
```

両方を配置した場合、エディターで保存したファイルはLFになり、Gitが登録・展開するときもLFになります。未対応エディターなどがCRLFで保存した場合、Gitは登録内容をLFへ変換しますが、現在の作業用ファイルはCRLFのままです。

一方、次のように設定の内容が矛盾していた場合、どちらかが常に優先されるという関係ではありません。

| 設定 | 保存直後 | 登録直後 | 新規チェックアウト直後 |
| --- | --- | --- | --- |
| EditorConfigがLF、Gitが `text eol=crlf` | LF | LF | CRLF |
| EditorConfigがCRLF、Gitが `text eol=lf` | CRLF | LF | LF |

次に対応エディターで保存すると、再びEditorConfigの指定に従います。編集から実行まで一貫した改行コードが必要なら、両方に同じ値を指定します。改行コードが異なる形式を受け渡す必要がある場合は、その変換を意図して設定します。

Gitの `.gitattributes` にはインデント幅、タブの表示幅、行末空白の削除、最終改行の追加に対応する組み込み属性はありません。EditorConfigにはGitの差分・マージ・アーカイブの扱いを変更する標準項目はありません。

EditorConfigの対応ツール、プロパティ、導入方法は[EditorConfigの解説記事]({% post_url 2026-12-12-editorconfig-guide %})を参照してください。

### .gitattributesとGitの構成変数の違い

`core.autocrlf` や `core.eol` もGitによる改行変換を制御します。ファイルの種類ごとに規則を分け、プロジェクトの全開発者に共有する場合は `.gitattributes` を使用します。利用者のGit環境の既定動作を決める場合は構成変数を使用します。

新規の `hello.sh` をCRLFで保存して登録し、他の属性や変換がない条件で比較すると次のようになります。

| `core.autocrlf` | `.gitattributes` の指定 | 登録内容 | 展開したファイル |
| --- | --- | --- | --- |
| `false` | なし | CRLF | CRLF |
| `true` | なし | LF | CRLF |
| `input` | なし | LF | LF |
| `true` | `*.sh text eol=lf` | LF | LF |
| `false` | `*.sh text eol=lf` | LF | LF |

`core.autocrlf=true` はテキストの自動判定とCRLFでの展開を指定し、`input` は登録時の変換だけを行います。`false` はこの構成変数による変換を行わない指定ですが、明示した属性による変換まで無効にするものではありません。

`core.eol` はテキストとして扱うファイルの展開時の改行形式を `lf`、`crlf`、`native`（OSに応じた形式）から指定します。`core.autocrlf=true` または `input` では `core.eol` は使用されません。ファイルに明示した `eol` は、これらの既定の形式に優先します。

現在の構成変数と保存先を確認するには、対象リポジトリのルートで次を実行します。

```bash
git config --show-origin --show-scope --get core.autocrlf
```

`config` はGitの構成変数を操作するコマンドです。`--get` は指定変数の値を取得するオプションで、`--show-origin` は設定の読み取り元、`--show-scope` は設定の適用範囲を表示します。設定が存在しない場合は値が表示されず、終了コード1になります。このコマンドは設定を変更しません。値が `true` であっても、`.gitattributes` の `eol=lf` が適用されるシェルスクリプトはLFで展開されます。

根拠：[Git — git-config](https://git-scm.com/docs/git-config)

### .gitattributesと.gitignoreの違い

`.gitignore` は未追跡ファイルをGitの登録候補から除外するための設定です。`.gitattributes` はファイルがGitによって処理される際の扱いを指定するため、登録対象そのものを除外することはできません。両方ともパスのパターンを使って指定します。

例えば生成された `build/output.txt` をGitへ登録しないなら、`.gitignore` に次を記述します。

```gitignore
build/
```

一方で、そのファイルを登録する必要があり、改行をLFにする場合は `.gitattributes` に次を記述します。

```gitattributes
build/** text eol=lf
```

両方を指定すると、未追跡の `build/output.txt` は通常の追加操作では無視されます。明示的な強制追加などで登録する場合には属性による変換も適用されます。既に追跡しているファイルは `.gitignore` に追加しても無視されません。

なお、`export-ignore` はGitがアーカイブを生成する際の除外であって、Gitへの登録を禁止する属性ではありません。

根拠：[Git — gitignore](https://git-scm.com/docs/gitignore)

### .gitattributesとフォーマッター・リンター・Gitフックの違い

コードそのものの書式を整えるにはフォーマッターを利用し、規則違反や問題を検出するにはリンターを利用します。コミット前に検査を実行して、結果に応じてコミットを中止する場合はGitフックを利用します。`.gitattributes` はGitに登録・展開する際のデータ変換などを指定しますが、これらの組み込みのコード整形・検査機能は持ちません。

例えば、次のJavaScriptファイルをCRLFで保存したとします。

```javascript
const item={name:'pen'};
```

`.gitattributes` の `*.js text eol=lf` だけでは、登録内容の改行はLFになりますが、等号や波括弧の周囲の空白は変更されません。一方、Prettierで `endOfLine: "lf"` を指定して整形すると、既定の引用符・空白の設定では次のようになります。

```javascript
const item = { name: "pen" };
```

フォーマッターでLFに揃えた後にGitへ登録すれば、`.gitattributes` を併用しても改行変換の結果は一致します。しかしフォーマッターを実行せずCRLFを登録する場合、Git側にもLFの規則があれば登録内容をLFにできます。

外部変換処理を `filter` 属性で指定することで、Gitの登録処理に整形プログラムを組み込むこともできます。ただしGitが独自にコードを解析するわけではなく、別途用意したプログラムに処理を委ねる仕組みです。編集したコードそのものを整形したい場合には、エディターやフォーマッターを直接利用する方が目的に合います。

根拠：[Prettier — Configuration File](https://prettier.io/docs/configuration)、[Git — githooks](https://git-scm.com/docs/githooks)

## まとめ

シェルスクリプトをGitで登録・展開する際にLFに揃えるには、リポジトリのルートに `.gitattributes` を作成し、`*.sh text eol=lf` を指定します。改行以外の属性や他のファイルの指定は、そのプロジェクトに必要な処理に応じて追加します。

作業用ファイルを保存する段階でもLFを必要とするなら、対応エディターで `.editorconfig` の `end_of_line = lf` を併用します。コードの整形はフォーマッター、未追跡ファイルの除外は `.gitignore` で管理します。各設定が作用する処理と、実際に変化するデータを区別することで、必要な規則を選択できます。

## 参考資料

2026年12月14日に確認した公式仕様に基づきます。改行変換の比較についてはGit 2.47.3のLinux環境で、CRLF・LFの入力を作成し、登録・コミット・チェックアウト時の改行を確認しています。EditorConfigによる保存結果は仕様に基づく説明であり、エディターやDockerの実行環境を使用した検証結果ではありません。

- [Git — gitattributes](https://git-scm.com/docs/gitattributes)
- [Git — git-check-attr](https://git-scm.com/docs/git-check-attr)
- [Git — git-ls-files](https://git-scm.com/docs/git-ls-files)
- [Git — git-add](https://git-scm.com/docs/git-add)
- [Git — git-config](https://git-scm.com/docs/git-config)
- [Git — gitignore](https://git-scm.com/docs/gitignore)
- [Git — githooks](https://git-scm.com/docs/githooks)
- [EditorConfig Specification](https://spec.editorconfig.org/)
- [Prettier — Configuration File](https://prettier.io/docs/configuration)
