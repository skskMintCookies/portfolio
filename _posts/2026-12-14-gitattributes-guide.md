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

## .gitattributesとは

`.gitattributes` は、Gitがファイルをどのように扱うかを、ファイルのパスごとに指定する設定ファイルです。改行コードや文字コードの変換だけでなく、差分の表示方法、マージ時の内容の統合方法、空白文字の検査、アーカイブへの収録などを設定できます。

例えば、Windowsで編集してLinuxで実行するシェルスクリプトを、Gitへの登録時とチェックアウト時の両方でLFに揃えるには、リポジトリのルート（最上位のディレクトリ）に次の `.gitattributes` を配置します。

```gitattributes
*.sh text eol=lf
```

LFは改行を表す1バイトの `0A`、CRLFは `0D 0A` の2バイトです。Gitはこの指定に従って登録する内容の改行をLFに揃え、登録されたLFの内容を作業用ファイルへ展開します。ただし、エディターが保存したファイルをその場で書き換える機能ではありません。編集・保存する時点からLFに揃えるには、対応エディターのEditorConfigなどを併用します。

| 実現したいこと | 使用する仕組み |
| --- | --- |
| Gitで登録・展開するファイルの形式を揃える | `.gitattributes` |
| エディターで入力・保存する際の規則を揃える | `.editorconfig` |
| 自分のGit環境の既定動作を設定する | Gitの構成変数 |
| コードを構文に従って整形する | Prettierなどのフォーマッター |
| コードの問題や規則違反を検出する | ESLintなどのリンター、Gitの空白検査 |
| 未追跡ファイルを通常の登録対象から除外する | `.gitignore` |
| コミット前などに検査を実行し、結果によって処理を中止する | Gitフック |

Gitでの改行管理を導入したい場合は、[目的別の設定例](#gitattributes-options)から[基本の導入手順](#gitattributes-setup)へ進みます。類似する設定との違いを知りたい場合は次の比較を参照してください。設定前後の動作を実際に比較したい場合は、独立した[任意の動作検証](#gitattributes-verification)を利用します。

## 関連する設定ファイル・ツールとの違い
{: #gitattributes-comparison }

同じファイルの改行コードを指定する場合でも、EditorConfigは編集・保存の規則、`.gitattributes` はGitが登録・展開するデータの規則、Gitの構成変数はGitの既定動作、フォーマッターは実行した際の整形結果を制御します。それぞれの結果が一致する条件はありますが、同じ処理を実行する機能ではありません。

次の表は各仕組みの組み込み機能、または標準仕様で提供される設定を比較しています。EditorConfigは対象プロパティに対応するツールを使用する条件、Prettierは対応するファイルに対して整形を実行する条件です。Gitの外部フィルターなどに別のプログラムを組み込む場合は含めません。

| 機能 | .gitattributes | .editorconfig | Git構成変数 | Prettier |
| --- | --- | --- | --- | --- |
| 編集・保存時の改行指定 | — | 対応 | — | 整形時 |
| Git登録時の改行変換 | パス別 | — | 既定動作 | — |
| Git展開時の改行指定 | パス別 | — | 既定動作 | — |
| 文字コード | Git登録・展開時の変換 | 編集・保存時の指定 | — | — |
| インデントの設定 | — | 対応 | — | 対応 |
| 行末空白・最終改行の編集規則 | — | 対応 | — | 整形規則による |
| 構文に基づくコード整形 | — | 整形ツールへ一部設定を提供 | — | 対応 |
| Gitの空白規則違反の判定 | パス別 | — | 既定動作 | — |
| Gitの差分表示・マージ | パス別の処理選択 | — | 処理の定義・既定動作 | — |
| Gitアーカイブへのパス別収録制御 | 対応 | — | — | — |

### 各設定が作用する処理

同じ `hello.sh` を編集してGitに登録し、そのコミットを別のPCで取得する場合を考えます。作業ツリーはPC上の編集対象ファイル、インデックスは次のコミットに含める内容の準備領域です。コミットはそのインデックスから記録された状態です。

次の表は、編集から新しい作業ツリーへの展開までを操作順に並べたものです。フォーマッターや検査は設定・実行した場合のみ介入します。

| 処理 | 入力から出力への変化 | 参照する設定 |
| --- | --- | --- |
| 編集・保存 | エディター内の文書 → 作業ツリー | `.editorconfig`、エディター固有設定 |
| 整形（任意） | 編集中の文書または作業ツリー → 整形済み文書・ファイル | フォーマッター固有設定、対応するEditorConfig設定 |
| `git add` | 作業ツリー → インデックスに登録する内容 | `.gitignore`（未追跡パスの選定）、`.gitattributes`、Git構成変数（内容の変換） |
| `git commit` | インデックス → コミット | コミット用の設定、構成されているGitフック |
| チェックアウト | コミットやインデックスの内容 → 作業ツリー | `.gitattributes`、Git構成変数 |

差分表示は変更前後のデータを比較する処理、マージは異なる変更を統合する処理、アーカイブ生成は指定したコミットなどから配布用のファイルを生成する処理です。これらは編集からコミットまでの必須工程ではなく、必要な操作を実行したときに各属性が利用されます。

### .gitattributesと.editorconfigの違い

編集・保存時にLFを使用したいなら `.editorconfig`、Gitへの登録時と新しい作業ツリーへの展開時にLFを使用したいなら `.gitattributes` を選びます。両方の段階で同じ規則を適用したい場合は併用します。

共通の比較例として、UTF-8で保存する `hello.sh` に `echo hello` の1行があり、当初はCRLFで保存されているとします。エディターはEditorConfigの改行指定に対応し、ほかの整形処理は行わず、Gitの `core.autocrlf=false` とします。

| 使用する設定 | エディターで保存した後 | Gitへの登録後の内容 | 新規チェックアウト後 |
| --- | --- | --- | --- |
| どちらもなし（エディターはCRLFで保存） | CRLF | CRLF | CRLF |
| EditorConfigのみ（LF） | LF | LF | LF |
| .gitattributesのみ（LF） | CRLF | LF | LF |
| 両方（LF） | LF | LF | LF |

EditorConfigのみでもLFとして保存すれば、Gitへの登録結果は両方を使用した場合と同じです。しかし、EditorConfigに対応しないエディターやファイル生成プログラムがCRLFのファイルを作る場合、Git側に規則がなければそのCRLFが登録されます。

両方の段階でLFに揃えるには、プロジェクトのルートに次の `.editorconfig` と `.gitattributes` を配置します。既存の共通設定がある場合は、対象ファイルのセクションや属性を追加・調整します。

`.editorconfig`：

```ini
root = true

[*.sh]
end_of_line = lf
```

`.gitattributes`：

```gitattributes
*.sh text eol=lf
```

`root = true` はEditorConfigでプロジェクトより上位の設定を探索しない指定です。Gitには同じ意味の設定項目は必要ありません。

両者の指定が異なる場合も、設定ファイル同士に共通の優先順位はありません。それぞれの処理が自身の規則を適用します。

| EditorConfig / Gitの指定 | 保存直後 | 登録内容 | 新規展開直後 | 次に対応エディターで保存 |
| --- | --- | --- | --- | --- |
| LF / `text eol=crlf` | LF | LF | CRLF | LF |
| CRLF / `text eol=lf` | CRLF | LF | LF | CRLF |

現在の作業ツリーをそのまま実行環境へ渡すのであれば、Git内の登録形式だけでなく保存時の形式も目的に合わせる必要があります。

文字コードについても同じ関係があり、EditorConfigはエディターが文字を読み書きする形式、Gitの `working-tree-encoding` は登録形式と展開形式の間の変換を指定します。EditorConfigの標準プロパティ、対応ツール、導入方法は[EditorConfigの解説記事]({% post_url 2026-12-12-editorconfig-guide %})を参照してください。

### .gitattributesとGitの構成変数の違い

どちらもGit自身が参照する設定です。パス別に処理を選択し、プロジェクトの規則として共有する場合は `.gitattributes` を使用します。特定のGit環境で既定の処理を指定する場合や、独自ドライバーの処理を定義する場合はGitの構成変数を使用します。

新規の `hello.sh` をCRLFで保存し、他の変換属性がない状態で登録・展開する場合を比較します。表は新しいテキストファイルでの実測結果です。

| core.autocrlf | .gitattributes | 登録内容 | 新規展開 |
| --- | --- | --- | --- |
| `false` | なし | CRLF | CRLF |
| `true` | なし | LF | CRLF |
| `input` | なし | LF | LF |
| `true` | `*.sh text eol=lf` | LF | LF |
| `false` | `*.sh text eol=lf` | LF | LF |

`core.autocrlf=true` はテキストの自動判定を用いて登録時に改行をLFへ変換し、展開時にCRLFを使用します。`input` は登録時の変換のみを行い、`false` はこの構成変数による変換を行いません。ただし明示した属性による変換を停止する値ではありません。

`core.eol` は改行変換対象のファイルを展開する際の既定の改行形式を `lf`、`crlf`、`native`（OSに応じた形式）から指定する構成変数です。`core.autocrlf=true` または `input` では `core.eol` は使われません。対象ファイルに有効な `eol` 属性があれば、その指定が優先されます。

同じシェルスクリプトだけを対象とするなら `core.autocrlf=input` と `*.sh text eol=lf` で結果が一致する場合があります。しかし前者はパス単位で規則を分けられず、利用者の環境で異なる値が設定されることがあります。後者ならリポジトリの設定として共有でき、例えばシェルスクリプトはLF、CRLFを要求する別のファイルはCRLFという規則を定義できます。

構成変数はシステム、ユーザー、リポジトリなどの単位で保存されます。通常のローカルリポジトリの設定は `.git/config` にあり、`.gitattributes` をコミットしても同時には共有されません。現在の設定を調べたい場合に限り、リポジトリのルートで次を実行します。

```bash
git config --show-origin --show-scope --get core.autocrlf
git config --show-origin --show-scope --get core.eol
```

`config` は構成変数を読み書きするコマンドです。`--get` は値の取得、`--show-origin` は読み取り元、`--show-scope` は適用範囲の表示です。各コマンドで指定した変数名だけを確認します。値が未設定なら出力がなく終了コード1になります。どちらも設定を変更しません。

根拠：[Git — core.autocrlf](https://git-scm.com/docs/git-config#Documentation/git-config.txt-coreautocrlf)、[core.eol](https://git-scm.com/docs/git-config#Documentation/git-config.txt-coreeol)

### .gitattributesと.gitignoreの違い

`.gitignore` は未追跡ファイルを通常の登録対象から除外する条件、`.gitattributes` はGitが扱うファイルに適用する処理の規則です。どちらもファイルのパスをパターンで指定しますが、前者は対象の選定、後者は選定されたファイルの扱いを制御します。

例えばCRLFの未追跡ファイル `build/output.txt` に対して、次のいずれかを設定して通常の追加操作を行うとします。Gitの `core.autocrlf=false` とし、他の属性や無視規則はないものとします。

| 設定ファイルと記述 | 通常の追加操作の結果 |
| --- | --- |
| どちらもなし | CRLFのまま登録される |
| `.gitignore` に `build/` | 無視され、登録されない |
| `.gitattributes` に `build/** text eol=lf` | LFに変換されて登録される |
| 両方 | 無視され、登録されない |

強制的に追加する場合には、無視規則を越えて登録され、指定した属性による変換も適用されます。既に追跡しているファイルは `.gitignore` に記述しても追跡対象から外れません。

Gitアーカイブから除外する `export-ignore` 属性は、Gitへの登録対象を除外する機能ではありません。

根拠：[Git — gitignore](https://git-scm.com/docs/gitignore)

### .gitattributesとフォーマッター・リンター・Gitフックの違い

コードの構文に基づく書式を統一するにはフォーマッター、コードの規則違反や問題を検出するにはリンターを使用します。`.gitattributes` はGitの登録・展開・差分などの処理に関する属性を指定します。検査をコミット前などに実行し、結果に応じてコミットを中止するにはGitフックを使用します。

例えば `app.js` に以下の内容をCRLFで保存したとします。

```javascript
const item={name:'pen'};
```

`.gitattributes` の `*.js text eol=lf` によってGitに登録する内容の改行はLFになりますが、等号や波括弧の周囲の空白、引用符は変わりません。Prettierで `endOfLine: "lf"` を設定し、ほかのオプションは既定値とすると、整形結果は次のようになります。

```javascript
const item = { name: "pen" };
```

Prettierを実行しLFで保存すれば、Gitの改行変換と併用しても改行形式は一致します。フォーマッターを実行せずに追加する場合にもGit内の形式を揃えるためには、Git側に規則を指定します。

また、Gitには空白文字の検査条件を指定する `whitespace` 属性があります。行末空白などの違反を検出する条件は設定できますが、未使用変数などJavaScriptの構文を理解して検査する機能ではありません。検査条件を定義することと、検査を実行してコミットを拒否することも別です。[空白文字の検査](#gitattributes-whitespace)で具体的な出力を比較します。

根拠：[Prettier — Configuration File](https://prettier.io/docs/configuration)、[Prettier vs. Linters](https://prettier.io/docs/comparison.html)、[Git — githooks](https://git-scm.com/docs/githooks)

## 目的別の設定例
{: #gitattributes-options }

改行コードを指定する場合は、Gitがテキストかバイナリかを判定するのか、対象がテキストだと明示するのか、展開時にも特定の改行形式を必要とするのかによって設定を選びます。

| 目的 | 記述例 |
| --- | --- |
| 新規ファイルのテキスト・バイナリ判定をGitに任せる | `* text=auto` |
| テキストであることを明示してLFで登録する | `*.txt text` |
| シェルスクリプトをLFで登録・展開する | `*.sh text eol=lf` |
| CRLFを要求するバッチファイルをLFで登録しCRLFで展開する | `*.bat text eol=crlf` |
| 指定した形式を改行変換から除外する | `*.png -text` |
| 改行変換・テキスト差分・通常のテキストマージを無効にする | `*.png binary` |

例えば、新しいプロジェクトでテキストの自動判定を利用し、シェルスクリプトはLF、CRLFを要求するバッチファイルはCRLFで展開する場合の設定例です。

```gitattributes
* text=auto
*.sh text eol=lf
*.bat text eol=crlf
*.png -text
```

最初の行で全パスに共通の規則を指定し、後の行で必要なファイル形式だけ上書きしています。`*.png -text` は自動判定の結果に依存せずPNG画像のバイト列を改行変換の対象外とする指定です。

この例はすべてのプロジェクトに必要な既定設定ではありません。シェルスクリプトのLFだけを保証したいなら、冒頭の1行だけで目的を達成します。差分、マージ、文字コード、フィルターなどの設定も、必要となる処理の条件に応じて指定します。

## 基本の導入手順
{: #gitattributes-setup }

Gitで管理しているプロジェクトがあり、設定ファイルを編集・コミットできることを前提とします。ここではプロジェクトに既に存在する `scripts/build.sh` を対象とし、今後の登録・展開をLFにする規則を共有します。`scripts/build.sh` は説明用のパスです。実際にはプロジェクト内のシェルスクリプトのパスを指定してください。検証用ファイルを実プロジェクトに追加する必要はありません。

### 1. 設定ファイルを配置する

プロジェクトのルートに `.gitattributes` を作成し、UTF-8のテキストとして次の内容を保存します。

```gitattributes
*.sh text eol=lf
```

- `*.sh`：下位ディレクトリを含め、拡張子が `.sh` のパスに一致します。
- `text`：テキストとみなし、登録時にCRLFをLFへ変換します。
- `eol=lf`：LFに正規化された内容を展開する際にCRLFへ変換しない指定です。

既に設定ファイルがある場合は、既存の規則を確認し、該当するパターンや属性を編集します。別の属性を不用意に解除しないように、[属性の書き方と優先順位](#gitattributes-syntax)で適用範囲を確認します。

`eol` は `text` が未指定なら自動的に有効にするため、この条件では `*.sh eol=lf` でも同じ結果になります。ここでは登録と展開の規則を明示するため両方を記述します。

### 2. 属性の適用を確認する

ターミナルを開き、リポジトリのルートで実行します。

```bash
git check-attr text eol -- scripts/build.sh
```

`check-attr` は指定パスに適用される属性を表示します。`text eol` は確認する属性名、`--` は属性名と対象パスの区切りです。ファイルの内容やGitへの登録状態を変更しません。期待する結果は次のとおりです。

```text
scripts/build.sh: text: set
scripts/build.sh: eol: lf
```

`set` は属性が有効、`lf` は属性に指定された文字列値です。結果が異なる場合は、下位ディレクトリやローカルの属性ファイルの優先順位を確認して、意図した規則になるよう設定を調整します。

既に追跡されている対象ファイルの実際の状態も確認するには、次を実行します。

```bash
git ls-files --eol -- scripts/build.sh
```

`ls-files` はGitが管理するファイルなどを表示します。`--eol` を指定すると、インデックスの改行形式、作業ツリーの改行形式、改行属性を表示します。対象が未登録の場合は表示されません。

```text
i/lf    w/lf    attr/text eol=lf    scripts/build.sh
```

`i/lf` はインデックスの内容がLF、`w/lf` は作業ツリーのファイルがLFであることを示します。列の間隔は説明用に調整しています。`i/crlf` なら既に登録された内容はCRLF、`w/crlf` なら作業ツリーのファイルはCRLFです。

属性の導入と、既存の登録内容を正規化することは別の作業です。属性を置いただけで既存コミットや作業ツリーは変わりません。この記事では規則の導入を扱い、既に登録されたファイルの一括変換は実行しません。現在のファイルをLFで実行する必要がある場合は、エディターでLFとして保存した結果を確認してください。

### 3. 設定をコミットして共有する

設定ファイルを次回のコミットに含めるため、次を実行します。

```bash
git add .gitattributes
git status
```

`add` は引数で指定したファイルをインデックスへ登録します。`status` は現在の変更・登録状態を表示するだけの確認操作です。`.gitattributes` がコミット予定であり、意図しない変更が既にインデックスへ登録されていないことを確認してから、次を実行します。コミット用の氏名・メールアドレスが設定されていることが前提です。

```bash
git commit -m "Configure Git attributes"
```

`commit` はインデックスの内容をコミットとして記録し、`-m`（`--message`）はメッセージを指定します。コミット成功後、`git status` で設定ファイルに未コミットの変更がないことを確認します。

ほかの開発者との共有は、通常のPushと取得によって行います。リモートへの登録方法は[ローカルの既存プロジェクトをGitHubに登録する方法]({% post_url 2026-12-09-add-local-project-to-github %})を参照してください。

意図したパスに属性が適用され、設定ファイルをコミットできればローカルでの規則の導入は終了です。リモートで共有する場合はPushまで完了してください。既存の内容の正規化や動作確認用ファイルの追加は、設定ファイルの導入そのものの必須操作ではありません。

---

## 属性の書き方と優先順位
{: #gitattributes-syntax }

1行に対象パスのパターンと属性を空白で区切って記述します。行頭の `#` はコメントです。属性には次の4つの状態があります。

| 記述 | 状態 | 意味 |
| --- | --- | --- |
| `text` | set | 有効 |
| `-text` | unset | 無効 |
| `text=auto` | 文字列値 | 自動判定を指定 |
| `!text` | unspecified | その属性を未指定に戻す |

`-text` は改行変換を行わない指定ですが、`!text` は未指定に戻す指定です。後者では、別に `eol` が指定されていれば `text` が有効になり、それもなければGitの構成変数によって変換されることがあります。

| パターン | 一致するパスの例 |
| --- | --- |
| `*.sh` | `hello.sh`、`tools/hello.sh` |
| `/hello.sh` | 設定ファイルのあるディレクトリ直下の `hello.sh` |
| `tools/*.sh` | `tools/hello.sh`（`tools/sub/hello.sh` には一致しない） |
| `tools/**` | `tools` 以下のパス |

`.gitignore` に似たパターンですが、パターンの否定は使用できません。また、ディレクトリ内の全ファイルに適用する場合は `tools/` ではなく `tools/**` を使用します。

同じ属性を一つの設定ファイル内で複数指定した場合は、対象に一致する後の行が優先されます。異なる属性は合成されます。

例えば、ルートの設定が次の内容であるとします。

```gitattributes
* text=auto
*.sh text eol=lf
```

さらに `tools/.gitattributes` に次を配置します。

```gitattributes
*.sh eol=crlf
```

`tools/hello.sh` の属性は `text eol=crlf` になります。ルートの `text` は維持され、`eol` だけが下位の設定によって上書きされます。ルートの `hello.sh` には下位の指定は適用されません。

属性ファイルの優先順位は、上から次の順です。

| 設定ファイル | 適用範囲・保存先 |
| --- | --- |
| `$GIT_DIR/info/attributes` | リポジトリ内のローカル属性。通常は `.git/info/attributes` |
| 対象に近い `.gitattributes` | そのディレクトリ以下 |
| 上位の `.gitattributes` | リポジトリのルートまで |
| ユーザーの属性ファイル | `core.attributesFile` で指定、既定はXDG設定ディレクトリの `git/attributes` |
| システムの属性ファイル | Gitのシステム設定ディレクトリ内 |

作業ツリーの `.gitattributes` が存在しない場合はインデックス内のものが使われます。チェックアウトではインデックス内のものが優先され、なければ作業ツリーのものが使われます。チームで共有する属性はコミットする `.gitattributes` に置きます。ローカル属性は共有されず、プロジェクトの規則を上書きすることがあります。

根拠：[Git — gitattributes: DESCRIPTION](https://git-scm.com/docs/gitattributes#_description)、[Git — attr.c（v2.47.3）](https://github.com/git/git/blob/v2.47.3/attr.c)

## 改行コードの管理

### text・text=auto・-text・eolの違い

対象がテキストであることが分かっており、登録する改行をLFに正規化したいなら `text` を使用します。テキストとバイナリの判定をGitに任せたい場合は `text=auto`、変換を禁止する場合は `-text` を使用します。`eol` は改行変換が有効なパスについて展開形式を指定します。

次の表では、Gitの構成変数など他の指定がない場合を示します。

| 属性 | 登録時 | 展開時 |
| --- | --- | --- |
| `text` | CRLFをLFに正規化 | Git構成変数・OSに応じた形式 |
| `text=auto` | Gitの判定で対象となるテキストを正規化 | 判定と設定に従う |
| `-text` | 改行変換なし | 改行変換なし |
| `text eol=lf` | CRLFをLFに正規化 | 登録内容の改行を維持 |
| `text eol=crlf` | CRLFをLFに正規化 | LFをCRLFへ変換 |
| `text`・`eol` 未指定 | `core.autocrlf` に従う | Git構成変数に従う |

新規の `sample.txt` に `hello` とCRLFを保存し、`core.autocrlf=false` で登録した場合、`text` と `text=auto` はともにLFになり、`-text` ではCRLFのままでした。一方、Gitがバイナリと判定する入力では `text` と `text=auto` の結果が異なります。

例えば `sample.dat` に、NUL（`00`）とCRLFを含む次の5バイトが保存されているとします。以下は実測したインデックスのバイト列です。

| 指定 | 入力（16進数） | 登録後（16進数） |
| --- | --- | --- |
| `*.dat text` | `41 00 42 0D 0A` | `41 00 42 0A` |
| `*.dat text=auto` | `41 00 42 0D 0A` | `41 00 42 0D 0A` |
| `*.dat -text` | `41 00 42 0D 0A` | `41 00 42 0D 0A` |

`text` はバイナリと判定される入力でも改行を変換します。ファイルのバイト列自体に意味がある形式には、テキストとして扱う指定をしないようにします。

既にCRLFのまま登録されているテキストについても差があります。同じCRLFの `sample.txt` を登録済みの状態から属性を追加し、ファイルを改めて `git add` した結果を比較すると、`text=auto` ではインデックスがCRLFのまま、`text` ではLFになりました。既存コミットの内容はどちらも変化しません。属性の追加と既存登録内容の正規化は別の操作です。`eol=lf` は展開時にCRLFをLFへ正規化し直す指定ではなく、登録内容をLFへ正規化しておくことが前提です。

これらの属性が扱うのはLF・CRLFの変換です。CR単独をLFに変更したり、最終改行の有無を整えたりする機能ではありません。

根拠：[Git — End-of-line conversion](https://git-scm.com/docs/gitattributes#_end_of_line_conversion)、[Git — convert.c（v2.47.3）](https://github.com/git/git/blob/v2.47.3/convert.c)

### 登録と展開は別の処理

CRLFの `hello.sh` を `*.sh text eol=lf` の設定で扱ったときの状態です。

| 時点 | 作業ツリー | インデックス | コミット |
| --- | --- | --- | --- |
| CRLFで保存した直後 | CRLF | 未登録 | 未登録 |
| git add直後 | CRLF | LF | 未登録 |
| git commit直後 | CRLF | LF | LF |
| 新規クローン後（コピー先） | LF | LF | LF |

Gitは登録する内容を変換しても元の作業ツリーを直ちに書き換えません。コミット後の新しいクローンでLFが展開されることと、元のファイルがCRLFのままであることは両立します。

Linuxではシェルスクリプトのインタープリター指定（例えば `#!/bin/sh`）にCRが残ると、そのCRを含む名前が解釈されて実行に失敗する場合があります。Dockerへ作業ツリーのファイルを直接コピーする場合も、DockerがGitの属性に基づいて改行を変換するわけではありません。そのため、実行するファイル自体がLFである必要がある場合は保存時の規則も揃えます。

## 文字コードの管理

EditorConfigの `charset` は対応する編集ツールの読み書き形式を指定し、Gitの `working-tree-encoding` は作業ツリーとGit内の登録形式の間の変換を指定します。UTF-8以外のファイルを作業ツリーで必要とし、Git内ではテキストとして扱いたい場合に後者を使用します。UTF-8で扱えるファイルに変換を追加する必要はありません。

例えば外部仕様によりBOM（文字コードを識別する先頭のバイト列）なしUTF-16LE・CRLFを要求されるPowerShellスクリプトに対して、次の属性を指定します。

```gitattributes
*.ps1 text working-tree-encoding=UTF-16LE eol=crlf
```

検証用の `hello.ps1` には `echo A` と改行をUTF-16LE・CRLFで保存した入力を使用します。ほかの変換指定はなく、`core.autocrlf=false` とした比較結果です。

| 属性 | Git内の登録形式 | 新規展開形式 |
| --- | --- | --- |
| 指定なし | UTF-16LE・CRLF | UTF-16LE・CRLF |
| 上の属性を指定 | UTF-8・LF | UTF-16LE・CRLF |

実測したバイト列は次のとおりです。

```text
元のファイルと展開後:
65 00 63 00 68 00 6F 00 20 00 41 00 0D 00 0A 00

属性を指定した場合の登録内容:
65 63 68 6F 20 41 0A
```

GitはUTF-16LEの入力をUTF-8へ変換してから登録時の改行変換を行い、展開時には改行と文字コードを作業ツリー側の形式へ戻します。Gitのすべてのクライアントや他の実装がこの属性に対応するとは限らないため、利用するクライアントが対応していることも成立条件です。

根拠：[Git — working-tree-encoding](https://git-scm.com/docs/gitattributes#_working_tree_encoding)

## 差分・マージ・空白文字の検査

### diff属性とbinaryの違い

テキストの変更箇所や関数名などの見出しを表示する場合は通常の差分や言語別ドライバーを利用します。テキストとして表示したくない形式は `-diff` で通常のテキスト差分を無効にできます。`binary` はさらに改行変換と通常のテキストマージも無効にする指定です。

次のJavaファイルを登録し、`return 100;` だけを `return 200;` に変更した例で比較します。

```java
class Item {
    int price() {
        return 100;
    }
}
```

`.gitattributes` に指定する内容を変え、それ以外は同じ条件で、検証用リポジトリのルートから次を実行した結果を比較します。

```bash
git diff --unified=0 -- Item.java
```

`diff` は変更前後の差分を表示します。`--unified=0` は変更箇所の周囲の文脈行を0行とし、ヘッダーの違いを比較しやすくするための指定です。`--` の後に比較対象のパスを指定します。ファイルは変更されません。

次は各条件の出力から比較に必要な行を抜粋したものです。

指定なし：

```diff
@@ -3 +3 @@ class Item {
-        return 100;
+        return 200;
```

`*.java diff=java`：

```diff
@@ -3 +3 @@ int price() {
-        return 100;
+        return 200;
```

`*.java binary`：

```text
Binary files a/Item.java and b/Item.java differ
```

Java用ドライバーは関数の宣言などを認識するパターンを持つため、この例では差分の見出しがメソッド名に変わります。変更された行自体は同じです。バイナリとして扱う設定では通常のテキスト差分は表示されません。

Javaをバイナリとして指定するのは比較のためであり、通常のJavaソースをこのように扱うことを推奨する例ではありません。

`binary` はGitの組み込みマクロで、`-diff -merge -text` に相当します。改行変換だけを止めたい場合は `-text` を使用し、差分・マージの扱いまで変更する必要はありません。

根拠：[Git — Generating diff text](https://git-scm.com/docs/gitattributes#_generating_diff_text)、[Git — userdiff.c（v2.47.3）](https://github.com/git/git/blob/v2.47.3/userdiff.c)、[Git — Defining macro attributes](https://git-scm.com/docs/gitattributes#_defining_macro_attributes)

### merge属性によるマージ処理の違い

通常のテキストマージでは異なる変更を行単位で統合し、同じ箇所の変更を統合できない場合は競合を表示します。`-merge` はファイルレベルのマージが必要な場合に、通常のテキスト統合を行わず、現在のブランチの内容を暫定結果とし、競合として扱います。

例えば共通のコミットで `sample.txt` の内容が `price=100` だったとします。現在のブランチ `main` で `price=150`、別のブランチ `other` で `price=200` に変更してそれぞれコミットします。どちらの条件でも `main` から `other` をマージした検証結果を比較します。

通常のテキストマージでの作業ツリー：

```text
<<<<<<< HEAD
price=150
=======
price=200
>>>>>>> other
```

`*.txt -merge` を指定した場合の作業ツリー：

```text
price=150
```

どちらの場合もマージの終了コードは1で、`git status --short`（状態を短い形式で表示する確認操作）の結果は次のとおりでした。

```text
UU sample.txt
```

`UU` は双方で変更された未解決の競合です。`-merge` は現在の内容を採用して自動的にマージを成功させる設定ではありません。バイナリ形式など、行単位の統合に意味がないファイルで使用する理由は、通常のテキスト競合マーカーを内容へ挿入せず、解決を利用者に委ねることにあります。ファイルレベルのマージを必要としない変更まで拒否する属性でもありません。

根拠：[Git — Performing a three-way merge](https://git-scm.com/docs/gitattributes#_performing_a_three_way_merge)

### 空白文字の検査
{: #gitattributes-whitespace }

EditorConfigの `trim_trailing_whitespace` は対応する編集ツールが保存時に行末空白を削除する規則です。Gitの `whitespace` 属性は差分やパッチ適用時の空白規則違反をパス別に定義します。全パスの既定の判定条件を指定する場合はGitの `core.whitespace` を使用します。

`whitespace` に指定する値の例です。

| 値 | 意味 |
| --- | --- |
| `blank-at-eol` | 行末の空白を規則違反とする |
| `space-before-tab` | 行頭のインデント内で、タブ直前のスペースを規則違反とする |
| `tab-in-indent` | 行頭のインデント内のタブを規則違反とする |
| `blank-at-eof` | ファイル末尾に追加された空行を規則違反とする |
| `tabwidth=4` | Gitの空白検査・修正で使用するタブ幅を4にする |

例えば `sample.txt` に `hello`、半角スペース1個、LFを保存してインデックスへ登録したとします。行末空白の検査を行うため、リポジトリのルートで次を実行します。

```bash
git diff --cached --check -- sample.txt
```

`--cached` はインデックスと直前のコミット（初回コミット前は空の状態）を比較する指定です。`--check` は変更で導入された空白規則違反や競合マーカーを検出します。通常の差分を表示するための指定ではなく、問題があればメッセージを出力し、終了コードを非0にします。

| .gitattributesの指定 | 検査結果 |
| --- | --- |
| `*.txt -whitespace` | 空白規則違反を検出しない。終了コード0 |
| `*.txt whitespace=blank-at-eol` | 行末空白を検出。終了コード2（今回の実測） |

後者では次の出力が得られました。`+hello` の直後には入力に含まれていたスペースがあります。

```text
sample.txt:1: trailing whitespace.
+hello 
```

どちらもインデックスの内容を削除・整形しません。EditorConfigで行末空白を削除してから登録すれば違反は検出されませんが、未対応ツールなどが空白を残して登録した場合、Git側の検査によって検出できます。

コミット操作で検査結果を利用する場合は、コミット前に実行するフックなどで検査を起動する必要があります。`whitespace` 属性を指定しただけでは、規則違反のあるコミットを自動的に拒否するわけではありません。

根拠：[Git — Checking whitespace errors](https://git-scm.com/docs/gitattributes#_checking_whitespace_errors)、[Git — core.whitespace](https://git-scm.com/docs/git-config#Documentation/git-config.txt-corewhitespace)、[Git — git diff](https://git-scm.com/docs/git-diff)

## 外部フィルターとアーカイブ生成

### 外部フィルターによるデータ変換

Gitの組み込み属性で必要な変換が提供されない場合、`filter` 属性で外部処理を選択できます。エディターのファイル保存時の整形ではなく、Gitが登録・展開する内容を変換するための仕組みです。

例えば、対象ファイルを外部処理に渡す場合、`.gitattributes` に次のように記述します。

```gitattributes
*.txt filter=example
```

`example` はフィルターの識別名です。この行だけでは変換処理は提供されません。Gitの構成変数で登録時の `filter.example.clean`、展開時の `filter.example.smudge` などを定義します。Gitは対象データを標準入力として外部コマンドに渡し、標準出力を変換結果として受け取ります。片方の処理だけを定義することもできます。

例えばLinuxなどの `tr` コマンドが利用できる環境で、説明用の独立したリポジトリの `.git/config` に次の設定を置くと、小文字を大文字にして登録し、大文字を小文字にして展開できます。実際のプロジェクトの設定には追加しない検証用の例です。

```ini
[filter "example"]
    clean = tr a-z A-Z
    smudge = tr A-Z a-z
```

`tr` は入力文字を指定した文字の集合から別の文字の集合へ変換する外部プログラムです。新規の `sample.txt` の入力を `hello` とLFとした場合、実測した結果は次のとおりです。クローン先にも同じフィルター定義を用意する条件です。

| フィルターの定義 | 登録内容 | 新規展開 |
| --- | --- | --- |
| 定義なし | `hello` | `hello` |
| 上記の定義あり | `HELLO` | `hello` |

この例は変換方向を示すためのもので、元の大文字・小文字を完全に復元する汎用変換ではありません。

次に同じ入力を新規登録する独立した比較例で、`clean = false` として非0で終了する外部コマンドを指定しました。実測結果は次のとおりです。

| 条件 | git addの結果 | 登録内容 |
| --- | --- | --- |
| コマンドが失敗、`filter.example.required=false` | 終了コード0（エラー出力あり） | 元の内容 |
| コマンドが失敗、`filter.example.required=true` | 終了コード128 | ファイルは未登録 |

既定のフィルターは定義が存在しない場合や処理に失敗した場合に、変換せずに通過させます。変換なしでは内容を利用できない場合は、フィルターの成功を必要とする `required` の設定を用います。実行プログラムや構成変数の設定を各Git環境で用意する必要があり、属性ファイルだけを共有しても外部処理は共有されません。

根拠：[Git — filter](https://git-scm.com/docs/gitattributes#_filter)

### export-ignoreと.gitignoreの違い

Gitで管理したまま配布用のアーカイブからだけ除外したい場合は `export-ignore` を使用し、未追跡ファイルを登録候補から除外したい場合は `.gitignore` を使用します。両者の目的は異なります。

例えば、公開する `public.txt` と内部向け資料 `docs/internal/note.txt` がGitに登録されているとします。内部向け資料を配布用アーカイブだけから除外する場合、ルートの `.gitattributes` に次の指定を追加してコミットします。

```gitattributes
/docs/internal export-ignore
```

同じ2つの資料を登録したコミットからアーカイブを生成した場合の実測結果です。

| 設定 | Gitに登録 | アーカイブに収録 |
| --- | --- | --- |
| 指定なし | 両方 | 両方 |
| export-ignoreあり | 両方 | public.txtのみ |

通常の `git archive` は対象のコミットなどに保存された属性を参照します。実際にファイルへ出力する場合は、設定を含めてコミットしたリポジトリのルートで次を実行します。

```bash
git archive --format=zip --output=release.zip HEAD
```

`archive` は指定したツリーの内容からアーカイブを作成します。`--format=zip` はZIP形式、`--output=release.zip` は出力先、`HEAD` は現在のコミットを指定します。この操作によりルートに `release.zip` が生成されますが、コミットの内容は変更されません。ZIPを開いて `public.txt` が含まれ、`docs/internal/note.txt` が含まれないことを確認します。設定ファイルなど他の収録対象は別途存在します。

根拠：[Git — Creating an archive](https://git-scm.com/docs/gitattributes#_creating_an_archive)、[Git — git-archive](https://git-scm.com/docs/git-archive)

## 任意：改行変換の動作検証
{: #gitattributes-verification }

設定の効果を調べたい場合だけ実施します。既存のプロジェクトを使用せず、新しい検証用リポジトリを作成し、同じCRLFの入力を属性の有無で比較します。

Gitがインストール済みで、コミットに必要な氏名・メールアドレスを設定済みとします。エディターでCRLFを指定して保存できること、上位のGit環境に対象の属性を上書きするローカル・グローバル・システムの属性やフィルターがないことが比較条件です。比較用のディレクトリ名は説明用です。

### 1. 比較用のリポジトリを準備する

作業ディレクトリで、まだ存在しない `gitattributes-demo` フォルダーを作成します。ターミナルでそのフォルダーに移動して実行します。

```bash
git init
git config --local core.autocrlf false
git config --local core.safecrlf false
```

`init` は空のリポジトリを初期化します。`config --local` はそのリポジトリの `.git/config` に設定を保存します。`core.autocrlf=false` は構成変数による改行変換を停止し、`core.safecrlf=false` は不可逆な改行変換の拒否を停止する指定です。CRLFを入力したときの属性による変換を比較するため、検証用リポジトリに限定して設定します。通常の導入時にこれらの設定変更は必要ありません。

エディターでこのフォルダーに `hello.sh` を作成し、UTF-8で、次の1行と末尾のCRLFを保存します。

```bash
echo hello
```

次のコマンドで、まだ対象に属性がないことを確認します。

```bash
git check-attr text eol -- hello.sh
```

期待する出力は `hello.sh: text: unspecified` と `hello.sh: eol: unspecified` です。異なる場合は比較条件が成立していないため、その環境では以降の比較結果を使用しません。

### 2. 属性がない場合の結果を確認する

```bash
git add hello.sh
git ls-files --eol -- hello.sh
```

`hello.sh` を登録し、インデックスと作業ツリーの両方がCRLFであることを確認します。属性ファイルはまだ作りません。

```text
i/crlf  w/crlf  attr/    hello.sh
```

次の操作で属性なしの内容をコミットします。

```bash
git commit -m "Record CRLF example"
```

コミットが成功したら、`gitattributes-demo` の親フォルダーに移動し、まだ存在しない別のフォルダーへクローンします。

```bash
git clone -c core.autocrlf=false gitattributes-demo gitattributes-before
```

`clone` は既存リポジトリを新しいフォルダーへ複製し、作業ツリーを展開します。`-c`（`--config`）はクローン先の構成変数を指定します。最初のパスは取得元、2番目のパスは新しい取得先です。

```bash
git -C gitattributes-before ls-files --eol -- hello.sh
```

`-C` はGitがコマンドを実行するディレクトリを指定するGit本体のオプションです。コピー先でも `i/crlf w/crlf` が表示されれば、属性なしでは登録・展開ともCRLFであることを確認できました。

### 3. 属性を指定した場合の結果を確認する

同じ親フォルダーに、まだ存在しない `gitattributes-with-attributes` フォルダーを作成し、ターミナルで移動します。手順1の初期化・2つのローカル設定と、同じCRLFの `hello.sh` の作成を行います。今回は新規登録の条件を揃えるため、手順2のコミットは行わず、次の `.gitattributes` を作成します。

```gitattributes
*.sh text eol=lf
```

```bash
git check-attr text eol -- hello.sh
```

`text: set` と `eol: lf` が表示されることを確認してから登録します。

```bash
git add .gitattributes hello.sh
git ls-files --eol -- hello.sh
```

```text
i/lf    w/crlf    attr/text eol=lf    hello.sh
```

`i/lf` は登録内容だけがLFへ変化したことを示します。元の作業ツリーがCRLFのままであることも確認できます。

```bash
git commit -m "Record LF with attributes"
```

コミット成功後、親フォルダーへ移動し、別の新しいフォルダーへクローンします。

```bash
git clone -c core.autocrlf=false gitattributes-with-attributes gitattributes-after
git -C gitattributes-after ls-files --eol -- hello.sh
```

```text
i/lf    w/lf    attr/text eol=lf    hello.sh
```

取得元とは異なり、新しく展開した作業ツリーもLFになります。

### 比較結果の判定

| 確認対象 | 属性なし | 属性あり |
| --- | --- | --- |
| 新規登録前の入力 | CRLF | CRLF |
| git add後のインデックス | CRLF | LF |
| git add後の元の作業ツリー | CRLF | CRLF |
| 新しいクローンの作業ツリー | CRLF | LF |

この差が確認できれば、検証は終了です。設定変更は検証用リポジトリに限定しているため、検証を中断した場合も既存のプロジェクトやユーザー設定の復元は不要です。

## まとめ

`.gitattributes` はGitがパスごとにファイルを処理する際の属性を定義します。登録・展開時の変換、差分・マージ・空白検査、アーカイブなど、設定した属性に対応する処理をGitが実行するときに効果が生じます。

シェルスクリプトをLFで登録・展開するなら `*.sh text eol=lf` を使用します。編集・保存するファイル自体もLFにする場合は、対応エディターで `.editorconfig` の `end_of_line = lf` を併用します。Gitの既定動作は構成変数、未追跡ファイルの除外は `.gitignore`、構文に基づく整形や検査は対応する専用ツールで管理します。

同じ規則を指定できることと、同じデータに同じ時点で作用することは別です。必要な処理とその処理が変えるデータを基準に、設定を選択します。

## 参考資料

2026年12月14日に確認した公式仕様を根拠としています。Git 2.47.3のLinux環境で、独立したリポジトリを使用して改行・文字コード変換、差分表示、マージ競合、空白検査、外部フィルターの変換・失敗時動作、アーカイブの収録内容を比較した実測結果を掲載しています。EditorConfig・Prettierの保存・整形結果は仕様に基づく説明例であり、エディターやDockerの実環境での動作を実測したものではありません。

- [Git — gitattributes](https://git-scm.com/docs/gitattributes)
- [Git — git-config](https://git-scm.com/docs/git-config)
- [Git — git-check-attr](https://git-scm.com/docs/git-check-attr)
- [Git — git-ls-files](https://git-scm.com/docs/git-ls-files)
- [Git — git-add](https://git-scm.com/docs/git-add)
- [Git — git-clone](https://git-scm.com/docs/git-clone)
- [Git — git-diff](https://git-scm.com/docs/git-diff)
- [Git — git-archive](https://git-scm.com/docs/git-archive)
- [Git — gitignore](https://git-scm.com/docs/gitignore)
- [Git — githooks](https://git-scm.com/docs/githooks)
- [EditorConfig Specification](https://spec.editorconfig.org/)
- [Prettier — Configuration File](https://prettier.io/docs/configuration)
