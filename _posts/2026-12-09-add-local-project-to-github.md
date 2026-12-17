---
layout: post
title: "ローカルの既存プロジェクトをGitHubに登録する方法"
date: 2026-12-09
description: "既存のプロジェクトをGitHubに登録する手順を、Gitの初期化、管理対象ファイルの選定、認証、リポジトリの作成、初回Pushに分けて解説します。Gitで管理済みのプロジェクトやGitHub CLIを使用する場合も扱います。"
categories:
  - 開発環境・開発ツール
tags:
  - Git
  - GitHub
---

ローカルPCにある既存のプロジェクトは、そのディレクトリをGitで管理し、GitHubに作成した空のリポジトリへPush（ローカルのコミットをリモートへ送る操作）することで登録できます。GitHubからCloneしてプロジェクトを作り直す必要はありません。

この記事では、WindowsのPowerShell、Git for Windows、GitHubのブラウザ画面を使用します。GitHubのアカウントを作成済みで、登録先を作成する権限があることを前提とします。操作例のディレクトリ名・所有者名・リポジトリ名・ブランチ名は説明用です。

| ローカルプロジェクトの状態 | 使用する手順 |
| --- | --- |
| Gitで管理していない | [GitHubへの登録手順](#registration) |
| Gitで管理済み（既存のリモートがない場合も含む） | [既にGitで管理している場合](#existing-git) |
| 別のリモートが登録済み | [既にGitで管理している場合](#existing-git)で準備し、[既存のリモートがある場合](#existing-remote)で接続先を設定 |
| GitHub CLIで登録したい | [GitHub CLIを使用する場合](#github-cli) |

GitHubへのソースコードの登録と、Webアプリケーションなどのデプロイは別の操作です。本記事は、独立したローカルプロジェクトをGitHub上の空のリポジトリへ登録するところまでを対象とします。別のバージョン管理システムからの変換、親リポジトリからの分離、既存コミットのある別リポジトリとの統合、サブモジュールの構築は対象外です。

## GitHubへの登録手順 {#registration}

ここでは、Gitでまだ管理していないプロジェクトを、GitHubのブラウザ画面とGitコマンドを使って登録します。手順1から8まで順番に実行すれば登録結果の確認まで進みます。既にGitで管理している場合やGitHub CLIを使用する場合は、上の表で該当する手順を選択してください。

### 1. Gitとプロジェクトの準備 {#prepare}

1. Gitを導入していない場合は、[Gitの公式ダウンロードページ](https://git-scm.com/downloads)からGit for Windowsを導入します。HTTPS認証には、同梱されているGit Credential Manager（GCM）を使用します。認証方式を選ぶ理由は[手順7](#push)で説明します。
2. PowerShellを開き、次のコマンドでGitが起動することを確認します。

   ```powershell
   git --version
   ```

   `--version` はGitのバージョンを表示します。バージョン番号によって操作を選ぶためではなく、Gitが起動し、PowerShellから実行できることを確認するために使用します。

3. 既存のプロジェクトのルートディレクトリへ移動します。ここでは `C:\MyWork\Software\my-project` を例とします。実際の保存場所に置き換えてください。

   ```powershell
   cd "C:\MyWork\Software\my-project"
   ```

   `cd` はPowerShellの現在の作業ディレクトリを変更します。移動に成功してから、Gitで管理されているかを確認します。

   ```powershell
   git rev-parse --show-toplevel
   ```

   `--show-toplevel` は現在の作業ディレクトリを含むGit作業ツリーのルートの絶対パスを表示します。既存のGit管理領域を誤って初期化しないため、次の結果に応じて進む手順を選びます。

   | 実行結果 | 次に進む手順 |
   | --- | --- |
   | `not a git repository` | 独立したプロジェクトのルートであることを確認し、手順2へ進む |
   | 現在のプロジェクトのルート | 初期化済みなので[既にGitで管理している場合](#existing-git)へ進む |
   | 親ディレクトリのパス | 親のGitリポジトリの一部であるため、本記事の手順を実行しない |
   | その他のエラー | 未初期化とは判断せず、エラーを確認する |

   プロジェクトの内部に別のGitリポジトリを含む場合も、その内容が通常のファイルとして登録されるとは限りません。そのような構成は本記事の対象外です。

### 2. ローカルリポジトリの初期化 {#initialize}

#### ローカルリポジトリを初期化する

手順1でGitの管理下にないことを確認したプロジェクトのルートで実行します。

```powershell
git init -b main --object-format=sha1
```

既存ファイルはそのままで、Gitの管理情報が作成されます。

| オプション | 意味と指定する理由 |
| --- | --- |
| `-b main` | 初期ブランチ名をmainに指定します。PCごとの初期ブランチ名の設定に左右されず、以降の手順で使用するブランチ名を統一するためです。 |
| `--object-format=sha1` | コミットやファイル内容などのGitオブジェクトを識別するためのハッシュアルゴリズムをSHA-1に指定します。SHA-1を選択する理由は次のとおりです。 |

##### なぜSHA-1を選択するのか

GitではSHA-1とSHA-256を選択できます。SHA-256はSHA-1よりも衝突耐性の高いハッシュアルゴリズムです。ただし、GitHubへの登録ではアルゴリズムの特性だけでなく、登録先や利用するツールが同じ形式に対応している必要があります。

| 比較項目 | SHA-1 | SHA-256 |
| --- | --- | --- |
| オブジェクトIDの長さ | 16進数40文字 | 16進数64文字 |
| Gitの標準の初期形式 | 既定値 | 明示的に指定して利用 |
| GitHubでのリポジトリ作成 | 既定の形式 | パブリックプレビュー |
| GitHub CLI・GitHub Desktopでの新規リポジトリ作成 | 対応 | SHA-256の選択オプションなし |

2026年12月9日時点のGitHubの仕様では、異なるハッシュ形式のリポジトリ間でPushやFetchはできず、作成済みのGitHubリポジトリのハッシュ形式もその場では変更できません。また、オブジェクトIDを取り扱う外部ツールやスクリプトは、選択した形式に対応している必要があります。

本記事では、SHA-256を利用する固有の要件がなく、GitHubの標準の作成手順と[GitHub CLIによる代替手順](#github-cli)のどちらでも登録できるSHA-1を採用します。Gitの既定値もSHA-1ですが、`init.defaultObjectFormat` や環境変数 `GIT_DEFAULT_HASH` による設定に左右されないよう、コマンドで明示しています。

SHA-256を選ぶ要件があり、使用するGitクライアントや外部ツールが対応している場合は、`git init -b main --object-format=sha256` を代わりに実行し、[手順5](#create-repository)でもSHA-256を選択します。GitHub CLIによる新規作成はこの選択の対象外です。

#### 初期化結果を確認する

初期化が正常に終了したら、次のコマンドを実行します。

```powershell
git status -sb
```

`git status` は、現在のブランチや作業ツリー、ステージング領域の状態を確認するコマンドです。`git status -sb` の `-sb` は、2つの短縮オプション `-s` と `-b` をまとめて指定したものです。`git status -s -b` や `git status --short --branch` と同じ意味になります。

| オプション | 正式なオプション名 | 意味 |
| --- | --- | --- |
| `-s` | `--short` | ファイルの状態とパスを簡潔な形式で表示します。 |
| `-b` | `--branch` | 簡潔な表示形式でも、現在のブランチ名と上流ブランチの情報（設定されている場合）を表示します。 |

`git status -s` だけでは通常、ブランチ情報が表示されません。今回のように現在のブランチ名とファイルの状態を同時に確認したい場合は、`-s` と `-b` を組み合わせます。なお、`git init -b main` の `-b` は初期ブランチ名を指定するオプションであり、`git status -b` の表示オプションとは役割が異なります。

例えば、README.mdが存在する未管理のプロジェクトを初期化した直後は、次のような形式で表示されます。

```text
## No commits yet on main
?? README.md
```

先頭の `##` の行はブランチの状態を示し、`No commits yet on main` はmainにまだコミットがないことを表します。`??` は未追跡のファイルを表します。実際のファイル名や表示言語は環境によって異なります。

初期化直後は、指定したmainブランチが表示され、まだコミットがないことを確認します。以降も `git status -sb` を使用し、コミット後は未コミットの変更が残っていないか、上流ブランチを設定した後はその名前やコミットの進み具合を確認します。上流ブランチとの比較はローカルに保持する情報に基づくため、GitHub上の現在の状態を直接取得する操作ではありません。

参照：[git init](https://git-scm.com/docs/git-init)、[git status](https://git-scm.com/docs/git-status)、[GitHubのSHA-256リポジトリの仕様](https://docs.github.com/en/repositories/creating-and-managing-repositories/about-repositories#about-sha-256-repositories)

### 3. 管理対象ファイルの設定 {#ignore}

GitHubへ登録するファイルを決めます。例えば、既存プロジェクトの構成が次のとおりであるとします。

```text
my-project/
├── src/
│   └── app.txt
├── README.md
├── .env
├── dist/
│   └── app.bin
└── logs/
    └── app.log
```

この例では `src/` とREADMEを管理し、環境固有の設定を含む `.env`、再生成できる成果物の `dist/`、実行時のログの `logs/` を除外します。実際のプロジェクトでは、ソースコード、テスト、構築に必要な依存関係定義、共有設定などを管理対象とし、秘密情報を含むファイルや再生成可能な成果物などを除外します。ディレクトリ名だけではなくファイルの役割によって判断します。選定に迷う場合は、補足の[管理対象ファイルの選定基準](#file-selection)を参照してください。

#### 現在のファイルの状態を確認する

まず、現在のファイルの状態を表示します。

```powershell
git status --short --untracked-files=all --ignored
```

| オプション | 意味 |
| --- | --- |
| `--short` | ファイルの状態とパスを簡潔な形式で表示します。追跡済みファイルでは、先頭の2列がステージング領域と作業ツリーの状態を表します。 |
| `--untracked-files=all` | 未追跡のディレクトリをディレクトリ名だけでまとめず、その中の個々のファイルまで表示します。 |
| `--ignored` | 通常は表示されない除外対象も表示します。`--untracked-files=all` と組み合わせると、除外されたディレクトリの中のファイルも表示します。 |

例えば、除外規則を設定した後に `git status --short` だけを実行すると、標準設定では未追跡の `src/` はディレクトリ単位で表示され、除外した `.env` は表示されません。今回のように登録対象を決める段階では、個々のファイルと除外対象を同時に確認したいため、3つのオプションを組み合わせます。どのオプションも表示方法を指定するものであり、ファイルをステージングしたり、GitHubへ送ったりするものではありません。

#### 除外規則を設定する

次にテキストエディタでプロジェクト直下に `.gitignore` を作成します。既にファイルが存在する場合は既存の規則を確認し、必要な規則を追加します。ファイル名を `.gitignore.txt` にはしません。

```gitignore
/.env
/dist/
/logs/
```

#### 除外結果を確認する {#ignore-result}

保存後、同じ状態確認コマンドを実行します。

```powershell
git status --short --untracked-files=all --ignored
```

他の除外規則がない場合、上記のファイル構成に対して期待される状態表示は次のとおりです。

```text
?? .gitignore
?? README.md
?? src/app.txt
!! .env
!! dist/app.bin
!! logs/app.log
```

`??` は未追跡のファイル、`!!` は除外されたファイルです。管理する予定のファイルと除外する予定のファイルが、それぞれ意図した状態になっていることを確認します。

.envに適用された除外規則の記述元も確認します。

```powershell
git check-ignore -v .env
```

`git check-ignore -v .env` は.envに適用される除外規則について、その記述元ファイル、行番号、規則、対象パスを表示します。`-v`（`--verbose`）を指定するのは、除外されることだけでなく、どの規則によって除外されたのかを確認するためです。

参照：[git status](https://git-scm.com/docs/git-status)、[git check-ignore](https://git-scm.com/docs/git-check-ignore)

### 4. コミットの作成 {#commit}

コミットとは、選択したファイルの状態をGitリポジトリに記録する操作です。

#### コミット作成者の設定

現在の作成者情報を確認します。

```powershell
git config --get user.name
git config --get user.email
```

`--get` は指定した設定項目の有効な値を読み取るオプションです。`user.name` は名前、`user.email` はメールアドレスを表します。表示された値を確認し、適切な情報が設定されていれば次の設定操作は省略します。

未設定の場合、またはこのプロジェクト専用の情報を使用する場合は、名前とメールアドレスを自身のものに置き換えて設定します。

```powershell
git config --local user.name "Your Name"
git config --local user.email "your-email@example.com"
```

`--local` は現在のリポジトリだけを設定対象にするオプションです。設定項目の後に値を指定して書き込みます。設定後は先ほどの `--get` を指定した2つのコマンドで値を確認します。保存先と設定範囲の詳細は次の小節で説明します。

GitHub上で自身のアカウントとコミットを関連付けるには、GitHubで確認済みのメールアドレス、またはGitHubが発行した自身のnoreplyメールアドレスを指定します。個人アカウントのプロフィール画像から `Settings` → `Emails` を開いて確認します。

#### Gitの設定はどこに保存されるのか

`git config` は設定の読み取り・書き込みを行うコマンドで、`--local` は操作対象を現在のリポジトリの設定に限定するオプションです。保存先は、読み取る場合と書き込む場合で区別します。

| 操作例 | 読み取り・書き込みの対象 |
| --- | --- |
| `git config --get user.name` | システム・ユーザー・リポジトリなどの設定を読み取り、有効な値を表示 |
| `git config --local --get user.name` | 現在のリポジトリの設定だけを読み取り |
| `git config user.name "Your Name"` | 現在のリポジトリの設定ファイルに書き込み（範囲を省略した場合の既定） |
| `git config --local user.name "Your Name"` | 同じリポジトリの設定ファイルに書き込み |
| `git config --global user.name "Your Name"` | 現在のユーザーの設定ファイルに書き込み |

この例で使用する通常のローカルリポジトリでは、`--local` の保存先は `C:\MyWork\Software\my-project\.git\config` です。プロジェクト内のGit管理領域に保存され、通常のPushで送られるコミットの内容には含まれません。

`--global` の保存先は通常、Gitが認識するホームディレクトリの `~/.gitconfig` です。Windowsでは例えば `C:\Users\ユーザー名\.gitconfig` に相当します。設定によっては `$XDG_CONFIG_HOME/git/config`（未設定時は `~/.config/git/config`）も使用されます。後者が存在し、前者が存在しない場合は、後者が書き込み先になります。

同じ設定項目がシステム、ユーザー、リポジトリの各設定に存在する場合、通常の単一値の設定では後から読み込まれるリポジトリの値が優先されます。実際に値がどこから読み込まれているかを確認する場合は、次のコマンドを使用します。

```powershell
git config --show-origin --get user.name
git config --show-origin --get user.email
```

`--show-origin` は値に加えて読み込み元を表示します。例えば、プロジェクト固有の名前を設定した場合には `file:.git/config` と設定した名前が表示されます。これらは確認用のコマンドであり、設定を書き換えるものではありません。

本記事で `--local` を指定するのは、他のプロジェクトの作成者情報を変更せず、設定の適用範囲を明示するためです。全ローカルリポジトリで共通の作成者情報を使う場合は `--global` で設定し、必要なプロジェクトだけ `--local` で上書きします。

なお、作成者の名前とメールアドレスはコミット自体にも記録されます。設定ファイルがPushされないことと、コミット作成者情報がGitHubで参照されることは区別します。作成者情報はGitHubへのログイン情報ではありません。

参照：[git config — FILES](https://git-scm.com/docs/git-config#FILES)

#### ファイルをステージングする

ステージングとは、次のコミットに含めるファイルの状態を準備する操作です。まず、手順3で管理対象を確認したファイルをステージングします。

```powershell
git add --all
```

`--all` は作業ツリー全体の追加・変更・削除をステージングします。未追跡の除外対象は通常追加されません。既存プロジェクトを初めて登録する場合は、管理対象を一括して登録するために使用します。一部だけを登録する場合は、例えば `git add -- README.md` のようにパスを指定します。

#### ステージングした内容を確認する {#staged-review}

コミット前には `git diff --cached` で、次のコミットに含めるファイルの変更内容を確認します。ファイル名と変更の種類だけを確認したい場合は `git diff --cached --name-status`、ステージングしたファイルに加えて、未ステージングの変更や除外対象も確認したい場合は `git status --short --ignored` を使用します。

後者の2つはどちらもステージングしたファイル名と変更の種類を確認できるため、一覧を確認するだけなら両方を実行する必要はありません。本記事では `git diff --cached` を基本手順とします。手順3で除外結果を確認済みで、ステージング後のファイルの状態を改めて確認する必要がなければ、2つの一覧表示はどちらも省略できます。

| コマンド | 確認できる内容 | 選択する条件 |
| --- | --- | --- |
| `git diff --cached` | ステージングした差分の内容 | コミット予定の内容を確認する（基本手順） |
| `git diff --cached --name-status` | ステージングした差分のファイル名と変更の種類 | コミット対象の一覧だけを把握したい場合（任意） |
| `git status --short --ignored` | ステージングした変更、未ステージングの変更、未追跡ファイル、除外対象の一覧 | 登録するものと登録しないものを一緒に確認したい場合（任意） |

まず、コミットに含まれる差分の内容を確認します。

```powershell
git diff --cached
```

`--cached`（`--staged` と同じ意味）は、ステージング領域とHEADが指すコミットとの比較を指定します。初回コミット前にはHEADが指すコミットが存在しないため、ステージングした内容が追加として表示されます。単に `git diff` とすると、ステージング領域と作業ツリーを比較するため、既にステージングした内容の確認には適しません。差分表示にページャーが起動した場合は、`q` キーで終了してPowerShellの入力に戻ります。

##### ファイル一覧を確認する2つのコマンドの違い

`git diff --cached --name-status` はコミットに含める変更だけを表示し、`git status --short --ignored` はコミットに含める変更と含めない変更・ファイルを区別して表示します。除外されたファイルの存在やステージング後の編集も確認するなら後者を選び、コミット予定のファイル一覧だけが必要なら前者を選びます。どちらもファイルの変更内容そのものは表示しません。

手順3の例で `.gitignore` を設定し、`git add --all` を実行した直後の状態を比較します。まだ初回コミットは作成しておらず、ステージング後の編集や新規ファイルの作成はないものとします。以下はGitの標準設定での説明用の出力例です。

```powershell
git diff --cached --name-status
```

`--name-status` は差分の内容を表示せず、変更の種類とファイル名を表示するオプションです。`A` は追加、`M` は変更、`D` は削除を表します。

```text
A	.gitignore
A	README.md
A	src/app.txt
```

初回コミットに含める3つのファイルがすべて `A` になっています。`.env`、`dist/`、`logs/` は一覧にありませんが、このコマンドだけでは、それらが除外されているのか、そもそも存在しないのかは分かりません。

同じ状態で、除外対象まで確認する場合は次のコマンドを使用します。

```powershell
git status --short --ignored
```

`--short` はファイルの状態とパスを簡潔な形式で表示します。`--ignored` は、通常は表示されない除外対象も表示します。両方を指定すると、ステージングしたファイルと除外対象を同じ一覧で確認できます。

```text
A  .gitignore
A  README.md
A  src/app.txt
!! .env
!! dist/
!! logs/
```

競合がない通常の作業状態では、ファイル名の前の2文字は、左が直前のコミットに対するステージング領域の状態、右がステージング領域に対する作業ツリーの状態を表します。初回コミット前は、ステージング済みの新規ファイルが左側の `A` で表示されます。空白は変更がないことを示します。`A`、`M`、`D` はそれぞれ追加、変更、削除です。`??` と `!!` は2文字を一組として読み、未追跡と除外を区別します。

| 表示例 | 意味 |
| --- | --- |
| `A`（左側のみ） | 新規ファイルがステージング済みで、その後の変更はない |
| `M`（左側のみ） | 変更がステージング済みで、その後の変更はない |
| `M`（右側のみ） | ファイルに未ステージングの変更がある |
| `AM` | 新規ファイルをステージングした後、さらに編集している |
| `??` | 未追跡で除外されていない（まだステージングしていない） |
| `!!` | 除外されている未追跡ファイルまたはディレクトリ |

この例では、左側が `A` の3ファイルがコミット予定である点は、`git diff --cached --name-status` の結果と一致します。さらに `.env`、`dist/`、`logs/` が `!!` で表示されるため、ローカルに存在するものの、除外されていることも確認できます。

手順3では `--untracked-files=all` も指定していました。標準設定では、このオプションを省略すると未追跡や除外対象のディレクトリがまとめて表示されます。`dist/app.bin` や `logs/app.log` まで個別に確認したい場合は、[手順3の除外結果を確認する操作](#ignore-result)と同じように `git status --short --untracked-files=all --ignored` を使用します。

次に、同じプロジェクトでステージング後に `src/app.txt` を再編集し、新しく `local.txt` を作成した場合を考えます。追加のステージングは行わず、2つのコマンドを実行すると、次のようになります。

`git diff --cached --name-status` の出力：

```text
A	.gitignore
A	README.md
A	src/app.txt
```

`git status --short --ignored` の出力：

```text
A  .gitignore
A  README.md
AM src/app.txt
?? local.txt
!! .env
!! dist/
!! logs/
```

`git diff --cached --name-status` の結果が変わらないのは、ステージング領域には再編集前の `src/app.txt` が記録されており、`local.txt` もまだ追加されていないためです。一方、`git status --short --ignored` の `AM` と `??` は、コミット予定の内容と現在の作業ファイルが異なることを示します。このままコミットすると、再編集前の `src/app.txt` が登録され、`local.txt` は登録されません。

再編集した内容と新規ファイルの両方を登録する予定なら、次のコマンドで2つのファイルをステージングします。

```powershell
git add -- src/app.txt local.txt
```

`--` はオプションとファイルパスの区切りです。指定したファイルの現在の状態がステージングされます。一方だけを登録する場合は、そのファイルのパスだけを指定します。追加のステージング後は `git diff --cached` で内容を再確認します。登録予定のない変更は追加する必要はありません。

このように、ステージング済みの一覧は2つのコマンドで重複して確認できますが、未ステージングや除外の状態を確認できるのは `git status --short --ignored` です。両方を実行してもコミット対象が追加されるわけではなく、確認する情報が増えるだけです。一覧表示だけを行った場合は `git diff --cached` で変更内容も確認してからコミットします。既に内容を確認し、その後ステージング領域を変更していなければ、再実行する必要はありません。比較対象と出力形式は、[git diffの公式ドキュメント](https://git-scm.com/docs/git-diff)と[git statusの公式ドキュメント](https://git-scm.com/docs/git-status)に記載されています。

バイナリはテキスト差分だけでは内容を確認できないため、対象ファイル自体も確認します。意図しない未追跡ファイルを追加した場合は、そのパスを指定してステージングから外し、必要に応じて除外規則を見直します。先ほどの例とは別に、初回コミット前に `local.txt` を誤ってステージングした場合は、次のコマンドで外します。

```powershell
git rm --cached -- local.txt
```

`--cached` はインデックスだけを操作する指定で、`--` はオプションとパスの区切りです。この操作はインデックスから指定ファイルを外すもので、通常の作業ファイルは残ります。変更後は `git diff --cached` でコミット対象を再確認します。

#### コミットを作成する

登録する内容が確定したら最初のコミットを作成します。

```powershell
git commit -m "Initial commit"
```

`-m`（`--message`）はコミットメッセージをコマンドの引数として指定するオプションです。この例では初回コミットのため `Initial commit` とします。エディタを起動してメッセージを入力する代わりに、コマンドで指定しています。

#### コミットの結果を確認する

コミットが成功したら、次のコマンドを実行します。

```powershell
git status -sb
```

手順2で説明した状態確認コマンドです。mainにコミットが作成され、登録予定の変更が残っていないことを確認します。

#### コミットIDを記録する（任意）

初回コミット直後のコミットIDを記録しておきたい場合は、次のコマンドを実行します。

```powershell
git rev-parse HEAD
```

`git rev-parse HEAD` は、現在のHEADが指すコミットの完全なIDを表示するコマンドです。HEADは、通常は現在選択しているブランチを指す参照で、この例では初回コミットを作成したmainを指します。

実行する理由は、GitHubへ送信するコミットを識別し、[手順8の登録結果の確認](#verify)でGitHub上のコミットと照合するためです。ファイル名の一覧が一致していても、ファイルの内容やコミットが一致しているとは限りません。コミットIDが一致することで、送信したコミットとGitHubのブランチが指すコミットが同一であることを確認できます。

このコマンドはコミットの作成やPushに必要な処理ではありません。手順8では対象ブランチを明示してローカルのIDを改めて取得するため、ここでの実行を省略しても登録手順は成立します。

参照：[git add](https://git-scm.com/docs/git-add)、[git diff](https://git-scm.com/docs/git-diff)、[git rev-parse](https://git-scm.com/docs/git-rev-parse)

### 5. GitHubリポジトリの作成 {#create-repository}

1. GitHubへログインし、[新規リポジトリ作成画面](https://github.com/new)を開きます。画面右上のプラスメニューから `New repository` を選択しても同じ画面に進みます。
2. 以下の表に従って設定します。手順2で初期化したハッシュ形式、または[既にGitで管理している場合](#existing-git)で確認した既存のハッシュ形式を選択してください。

   | 設定項目 | 設定値 |
   | --- | --- |
   | Repository template | 使用しない |
   | Owner | 自分のアカウント、または作成権限のあるOrganization |
   | Repository name | `my-project`（例） |
   | Description | 任意 |
   | Visibility | PublicまたはPrivate |
   | Add README | 無効 |
   | Add .gitignore | なし |
   | Add license | なし |
   | Hash algorithm（ハッシュアルゴリズム） | ローカルと同じ形式（手順2の標準手順ではSHA-1） |

   | 公開範囲 | 選択する条件 |
   | --- | --- |
   | Public | ソースコードを一般に公開する場合 |
   | Private | アクセスを許可した主体だけで管理する場合 |

   公開範囲とライセンスによる利用許諾は別の設定です。READMEなどの初期ファイルは追加しません。GitHub側に独立した初期コミットを作らず、ローカルのコミットをそのまま登録するためです。詳しい仕組みは補足の[空のリポジトリを作成する理由](#empty-repository)で説明します。Copilotによる初期ファイルの生成も使用しません。

3. `Create repository` をクリックし、空のリポジトリの `Quick setup` が表示されることを確認します。

### 6. リモートの登録 {#remote}

1. GitHubの `Quick setup` で `HTTPS` を選択し、URLの横のコピーアイコンをクリックします。
2. PowerShellでプロジェクトのルートにいることを確認し、コピーしたURLに置き換えて実行します。

   ```powershell
   git remote add origin https://github.com/your-account/my-project.git
   ```

   リモートとは接続先の定義です。`add` は新しい接続先を登録する操作で、`origin` はその名前、続くURLは接続先です。ここではGitHubの所有者を `your-account` としています。既存のリモートがある場合は、同じ名前を重複登録せず、[既存のリモートがある場合](#existing-remote)の手順を使用します。

3. 登録した接続先を確認します。

   ```powershell
   git remote -v
   ```

   `git remote` は登録済みのリモート名を表示するコマンドです。`-v` は `--verbose`（詳細表示）の短縮形で、リモート名に加えて接続先URLも表示します。名前だけでは目的のGitHubリポジトリを指しているか判断できないため、ここでは `-v` を指定します。

   この例の設定が反映されていれば、次のように表示されます。

   ```text
   origin  https://github.com/your-account/my-project.git (fetch)
   origin  https://github.com/your-account/my-project.git (push)
   ```

   `fetch` は取得用、`push` は送信用の接続先を表します。両方のURLが作成したリポジトリを指していることを確認します。`git remote -v` はローカルの設定を表示する操作であり、GitHubへの接続や書き込み権限を検証する操作ではありません。

   参照：[git remote](https://git-scm.com/docs/git-remote)

### 7. GitHubへのPushと認証 {#push}

#### なぜ認証が必要なのか

ローカルのGitリポジトリへのコミットにはGitHubの認証は必要ありません。しかし、GitHub上のリポジトリにPushする場合は、GitHubが送信者を認証し、対象リポジトリへの書き込みを許可されているかを判定します。Publicリポジトリでも書き込みには認証が必要です。

ブラウザでGitHubにログインしてリポジトリを作成しても、PowerShellから起動したGitがそのブラウザのログイン状態をそのまま使用するわけではありません。HTTPS接続に必要な資格情報（アクセストークンなど）をGitへ渡す仕組みが別途必要になります。GitHubアカウントの通常のパスワードはGitのHTTPS認証に使用できません。

#### Git Credential Managerは必須なのか

GCMはGitの資格情報ヘルパーであり、GitHubへのPushに必須のソフトウェアではありません。GitHubが要求する認証を別の方法で成立させられるなら、GCMを使用する必要はありません。

| 方式 | 認証・資格情報の扱い | GCM |
| --- | --- | --- |
| HTTPS + GCM | ブラウザで認証し、GCMが取得した資格情報を保存・再利用する | 使用する |
| HTTPS + Personal access token | GitHubで作成したアクセストークンを、Gitの認証時にパスワードの代わりに入力する | 不要 |
| HTTPS + GitHub CLI | GitHub CLIで認証し、Gitの資格情報ヘルパーとして設定する | 不要 |
| SSH | ローカルのSSH秘密鍵に対応する公開鍵をGitHubに登録して認証する | 不要 |

例えばGCMも別の資格情報ヘルパーも使用していない場合でも、必要なリポジトリの書き込み権限を持つPersonal access tokenを用意し、Gitが認証情報を要求したときに入力すればHTTPSでPushできます。資格情報を保存・再利用する仕組みがなければ、認証が必要になるたびに入力します。SSHを選ぶ場合は、HTTPS URLではなくSSH URLをリモートに設定します。

#### 本記事でGCMを使用する理由

Windowsの主手順では、Git for Windowsに同梱されているGCMを使用します。既存のHTTPS URLをそのまま使用でき、アクセストークンを手動で作成して入力したり、SSH鍵を新たに登録したりする必要がないためです。GitHubの公式資料でも、HTTPSの資格情報管理にはGCMまたはGitHub CLIを推奨しています。本記事ではGitHubリポジトリの作成にブラウザを使用するため、認証だけのために別途GitHub CLIを導入する必要はありません。

GCMを使用した場合の処理は次のとおりです。

- GitがHTTPSでGitHubへ接続し、必要な資格情報をGCMに要求します。
- GCMに有効な資格情報がなければ、ブラウザでの認証などを通じて資格情報を取得します。
- Gitが資格情報を使用してGitHubと通信し、GitHubが書き込み権限を確認します。
- 認証が成功すると、GCMはWindowsの既定の資格情報ストアであるWindows資格情報マネージャーに資格情報を保存し、後続の認証で再利用します。

手順4の `.git/config` などに記録するGitの設定は、GCMを利用する設定やリモートURLなどです。GCMが既定の保存方式で管理するアクセストークン自体をその設定ファイルに保存するわけではありません。保存先はGCMの設定によって変更できます。

GitHub CLIによる認証やSSHを既に利用している場合は、その方式を変更する必要はありません。GitHub CLIを使用する場合は[GitHub CLIを使用する場合](#github-cli)を参照してください。SSHやアクセストークンの新規設定手順は本記事の対象外です。

参照：[GitHubの認証方式](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/about-authentication-to-github#authenticating-with-the-command-line)、[Gitの資格情報管理](https://git-scm.com/docs/gitcredentials)、[GCMの資格情報ストア](https://github.com/git-ecosystem/git-credential-manager/blob/main/docs/credstores.md)

#### GCMの導入・設定状態を確認する

PowerShellでGCMが導入されていることを確認します。

```powershell
git credential-manager --version
```

GCMのバージョン表示は、GCMのコマンドが起動するかどうかを確認するためのものです。コマンドが存在しない場合は、[GCMの公式導入手順](https://github.com/git-ecosystem/git-credential-manager/blob/main/docs/install.md)に従って導入します。

次にGitが使用する資格情報ヘルパーの設定を確認します。

```powershell
git config --show-origin --get-all credential.helper
```

`--show-origin` は設定の読み込み元を表示し、`--get-all` は指定した設定項目の値をすべて取得します。`--get-all` を使用するのは、複数の資格情報ヘルパーを設定できるためです。資格情報ヘルパーとして `manager` またはGCMの実行ファイルを指す設定が存在することを確認します。GCMが導入済みで、ほかのヘルパーを使用する設定がなく、まだ構成していない場合は次のコマンドで構成します。

```powershell
git credential-manager configure
```

`configure` はGitからGCMを資格情報ヘルパーとして利用するための設定を行う操作です。設定後、先ほどと同じコマンドで反映を確認します。

```powershell
git config --show-origin --get-all credential.helper
```

既存の資格情報ヘルパーやURL別の認証設定がある場合は、[Gitの資格情報ヘルパー仕様](https://git-scm.com/docs/gitcredentials)と照合し、使用する認証方式を確定してから進みます。

#### 初回Push

```powershell
git push -u origin main
```

`-u`（`--set-upstream`）は上流ブランチ（ローカルブランチが追跡するリモートブランチ）を設定するオプションです。この例では `origin/main` が設定されます。`origin` は送信先のリモート名、`main` は送信するローカルブランチ名です。既存の上流設定を維持したい場合は[既存のリモートがある場合](#existing-remote)に従います。

1. 認証済みでない場合、GCMから求められるブラウザ認証を選択します。
2. ブラウザに表示されるGitHubのログイン画面で、作成したリポジトリへの書き込み権限を持つアカウントでログインします。OAuthアプリの認可や二要素認証が求められた場合は、その画面の指示に従います。
3. 認証後はPowerShellに戻り、Pushが成功して `main` がリモートに作成されたことを確認します。既に有効な資格情報がある場合は、認証画面が表示されないことがあります。

   参照：[GitHubの資格情報管理（Windows）](https://docs.github.com/en/get-started/git-basics/caching-your-github-credentials-in-git?platform=windows)、[git push](https://git-scm.com/docs/git-push)

### 8. 登録結果の確認 {#verify}

PowerShellで、接続先、上流ブランチ、ローカルとGitHubのコミットIDを順に確認します。

この例では、手順6で登録したリモート名 `origin` と手順2で作成したブランチ名 `main` を直接指定しています。別の名前を使用した場合は、該当する引数を実際のリモート名・ブランチ名に置き換えてください。

#### 接続先と上流ブランチを確認する

```powershell
git remote -v
```

`git remote -v` は、手順6で説明したとおり、接続先URLを含めてリモートの設定を表示します。取得用・送信用URLが意図したリポジトリを指していることを確認します。

続いて上流ブランチを確認します。

```powershell
git branch -vv
```

`git branch` はローカルブランチの一覧を表示するコマンドです。詳細表示のオプションによって、次のように表示内容が変わります。

| コマンド | 表示内容 |
| --- | --- |
| `git branch` | ローカルブランチ名。現在のブランチには `*` が付く |
| `git branch -v` | ブランチ名に加え、先端コミットの短縮ID、コミットメッセージの件名、上流ブランチとの関係（設定されている場合） |
| `git branch -vv` | `-v` の表示に加え、上流ブランチ名と、別の作業ツリーでチェックアウトされている場合はそのパス |

`-v` は `--verbose` の短縮形です。`-vv` は `-v` を2回指定した形式で、`git branch -v -v` と同じ意味になります。手順7の `git push -u origin main` で設定した上流ブランチが `origin/main` であることを名前まで確認するため、ここでは `-vv` を使用します。

例えば、初回コミットをPushした後は次のような形式で表示されます（`a1b2c3d` は説明用の短縮コミットIDです）。

```text
* main a1b2c3d [origin/main] Initial commit
```

`[origin/main]` が設定された上流ブランチです。上流ブランチとの関係はローカルが保持するリモート追跡ブランチの情報に基づくため、`git branch -vv` だけでGitHub上の現在のコミットを確認したことにはなりません。

#### ローカルとGitHubのコミットIDを比較する

まず、ローカルのコミットIDを取得します。

```powershell
git rev-parse main
```

`git rev-parse main` は、ローカルのmainブランチが指すコミットの完全なIDを表示します。手順4で `git rev-parse HEAD` を実行して記録しており、その後mainのコミットが変わっていなければ、同じIDが表示されます。

次に、GitHub上のコミットIDを取得します。

```powershell
git ls-remote --exit-code origin refs/heads/main
```

`git ls-remote --exit-code origin refs/heads/main` は、originの接続先へ問い合わせ、mainブランチのコミットIDを取得します。各引数の意味は次のとおりです。

| 引数・オプション | 意味 |
| --- | --- |
| `--exit-code` | 一致する参照がなかった場合に終了コード2を返す。通信できても対象ブランチが存在しない場合を区別するために使用 |
| `origin` | 問い合わせるリモート名 |
| `refs/heads/main` | リモートのmainブランチを表す参照名。ブランチを指定して照会する |

2つのコマンドが正常に終了し、表示されたローカルのコミットIDと、`git ls-remote` の出力の先頭にあるコミットIDが一致することを確認します。これにより、GitHub上のmainがローカルのmainと同じコミットを指していることを確認します。取得用URLと送信用URLが異なる設定では、実際の送信先URLを `git ls-remote` に直接指定して比較します。

参照：[git branch](https://git-scm.com/docs/git-branch)、[git rev-parse](https://git-scm.com/docs/git-rev-parse)、[git ls-remote](https://git-scm.com/docs/git-ls-remote)

#### GitHubの画面で確認する

続いてGitHubで作成したリポジトリの `Code` タブを開き、次の項目を確認します。

- ブランチ選択欄で登録したブランチを選択できること。
- 手順3の例では `.gitignore`、README.md、src/app.txtが存在し、.env、dist/、logs/が存在しないこと。
- 最新コミットがローカルの対象コミットと一致すること。
- リポジトリの公開範囲が意図したPublicまたはPrivateであること。

未コミットの変更と除外対象は、登録したコミットの内容には含まれません。

### 登録完了 {#registration-complete}

上記の確認結果がすべて一致していれば、ローカルの既存プロジェクトのGitHubへの登録は完了です。Gitで未管理のプロジェクトをブラウザとGitコマンドで登録する基本手順はここまでです。追加の登録操作は必要ありません。

GitHubへの登録後、`main` ブランチへの更新や削除を禁止したい場合は、[GitHubでmainブランチを読み取り専用にする方法]({% post_url 2026-12-07-github-main-read-only %})で設定方法を解説しています。

以降は、異なる条件で登録する場合や、登録後の操作、技術的な背景を知りたい場合の情報です。基本手順で登録を終えた場合は、必要になった項目だけを参照してください。

| 知りたいこと | 参照先 |
| --- | --- |
| Gitで管理済みのプロジェクトやGitHub CLIを使う場合の登録方法 | [条件別の登録手順](#alternative-registration) |
| Gitの動作や設定の背景 | [補足：各操作の仕組みと設定理由](#additional-explanation) |
| 登録後に変更をGitHubへ反映する方法 | [登録後の更新方法](#update) |
| 登録操作でエラーが発生した場合の対応 | [エラーが発生した場合の対応](#errors) |
| 仕様や公式資料 | [参考資料](#references) |

---

## 条件別の登録手順 {#alternative-registration}

基本手順と異なる条件で登録する場合に、該当する手順を選択してください。基本手順に続けてすべて実行する操作ではありません。

### 既にGitで管理している場合 {#existing-git}

既存のGitリポジトリを再初期化したり、ブランチ名を一律にmainへ変更したりする必要はありません。

1. プロジェクトのルートで次のコマンドを実行します。

   ```powershell
   git branch --show-current
   git status -sb
   git rev-parse --show-object-format
   git remote -v
   git branch -vv
   ```

   これらは既存のリポジトリの状態を調べるための一連の確認コマンドです。各コマンドで次の項目を確認します。

   | コマンド | 確認する内容 |
   | --- | --- |
   | `git branch --show-current` | `--show-current` は現在のブランチ名だけを表示します。 |
   | `git status -sb` | 現在のブランチと未コミットの変更（[手順2](#initialize)） |
   | `git rev-parse --show-object-format` | `--show-object-format` はリポジトリのオブジェクト形式を表示します。sha1またはsha256を確認します。 |
   | `git remote -v` | 接続先URL（[手順6](#remote)） |
   | `git branch -vv` | 上流ブランチ（[手順8](#verify)） |

   例では既存ブランチを `main` とします。別の名前なら以降のコマンドもその名前に置き換えます。

   `git branch --show-current` の出力が空の場合はDetached HEAD（ブランチ名ではなく特定のコミットを直接選択した状態）です。そのコミットを登録する目的なら、未使用のブランチ名を指定して作成します。

   ```powershell
   git switch -c import-project
   ```

   `-c`（`--create`）は指定した名前のブランチを作成して切り替えるオプションです。切り替え後は `git branch --show-current` でブランチ名を確認します。

   既存ブランチを登録する目的なら `git switch main` など、対象ブランチへ切り替えます。切り替えで現在の未コミット変更と競合する場合は先にその変更の扱いを確定します。

2. [手順3](#ignore)と[管理対象ファイルの選定基準](#file-selection)に従って除外規則と管理対象を確認します。追跡済みのファイル一覧は次のコマンドで表示します。

   ```powershell
   git ls-files
   git ls-tree -r --name-only HEAD
   ```

   `git ls-files` はインデックスに登録されたファイルを表示します。`git ls-tree -r --name-only HEAD` は現在のコミットに含まれるファイル名を表示します。`-r` はサブディレクトリも再帰的に調べる指定、`--name-only` は名前だけを表示する指定です。インデックスとコミットは異なる状態なので、両方を確認します。まだコミットがない場合はHEADを指定するコマンドを省略します。既存コミットを送る場合は、そのコミットから参照される過去の内容も登録対象になることに注意してください。秘密情報や登録対象外のデータが既存コミットに含まれている場合は、本記事の適用範囲外です。そのままPushしません。

3. 未コミットの変更を登録する必要がある場合は[手順4](#commit)の作成者情報とステージング手順を使用し、実際の変更に対応するメッセージでコミットします。登録対象が既にコミットされていれば追加コミットは不要です。
4. `git remote -v` の結果から、目的のGitHubリポジトリへ接続済みかを確認します。接続済みなら新規作成・追加登録は不要です。空の接続先なら第5手順へ進み、既に運用中なら[登録後の更新方法](#update)を使用します。未接続で新規登録する場合は[手順5](#create-repository)で空のリポジトリを作成し、確認したハッシュ形式と同じ形式を選択します。
5. リモートが未登録なら[手順6](#remote)でoriginを追加します。別のリモートが登録済みなら[既存のリモートがある場合](#existing-remote)へ進みます。目的の空のGitHubリポジトリへ接続済みの場合も含め、[手順7](#push)で実際のリモート名とブランチ名を指定してPushします。既存の上流を維持する場合は `-u` を付けません。
6. [手順8](#verify)で実際のリモート名とブランチ名を指定し、登録結果を確認します。

#### ハッシュ形式による違い

[手順2](#initialize)で説明したとおり、GitHubの登録先はローカルと同じハッシュ形式にする必要があります。既存のSHA-256リポジトリを登録する場合は、ブラウザでSHA-256を選択して作成し、対応するGitクライアントで登録します。GitHub CLIによる代替手順はSHA-1を対象とします。

#### 追加で登録するブランチやタグ

mainへのPushだけでは他のローカルブランチやタグがすべて登録されるわけではありません。別のブランチやタグも登録する場合は対象を確認して指定します。例えば既存のdevelopブランチとv1.0.0タグをoriginへ登録する場合は次のとおりです。

```powershell
git push origin develop
git push origin refs/tags/v1.0.0
```

既存の上流設定を変更しないよう、ここでは `-u` を付けていません。

GitHub側で既定ブランチを変更する必要があり、複数のブランチが存在する場合は、管理権限を持つアカウントで対象リポジトリの `Settings` を開きます。`Default branch` の現在のブランチ名の横にある変更アイコンを選び、ブランチのドロップダウンから目的の名前を選択します。`Update` → `I understand, update the default branch` の順に確定し、設定値とCodeタブの初期表示を確認します。ブランチが一つしかない場合は切り替え操作は不要です。

参照：[GitHubの既定ブランチの変更](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-branches-in-your-repository/changing-the-default-branch)

### 既存のリモートがある場合 {#existing-remote}

[既にGitで管理している場合](#existing-git)でローカルの対象コミットが確定し、手順5で新しい空のGitHubリポジトリを作成済みであることを前提とします。既存の接続先が目的のGitHubリポジトリを指す場合は追加・変更は不要です。未認証の場合は[手順7の認証手順](#push)に従います。

#### 既存の接続先を維持してGitHubを追加する

1. `git remote -v` と `git branch -vv` で接続先と上流を確認します。
2. 未使用のリモート名を指定してGitHubを追加します。

   ```powershell
   git remote add github https://github.com/your-account/my-project.git
   ```

   ここでは既存のoriginを維持するため、未使用の名前githubを指定しています。登録したURLを確認します。

   ```powershell
   git remote -v
   ```

   既存のリモートと、新しく追加したgithubの両方が意図したURLを示していることを確認します。

3. 既存の上流を維持する場合は `-u` を付けずにPushします。GitHubを新しい上流として扱う場合は `-u` を付けます。次の二つは選択肢であり、両方を順番に実行するものではありません。

   ```powershell
   git push github main
   ```

   または

   ```powershell
   git push -u github main
   ```

4. `git branch -vv` で上流の状態を確認し、[手順8](#verify)でリモート名に `github`、ブランチ名に `main`（実際のブランチ名）を使用して登録結果を確認します。例えば `git rev-parse main` と `git ls-remote --exit-code github refs/heads/main` の出力を比較します。

#### 既存の接続先をGitHubへ変更する

既存の接続先そのものを変更することが目的の場合のみ、リモート名を維持してURLを変更します。

```powershell
git remote set-url origin https://github.com/your-account/my-project.git
```

`set-url` は既存のリモートのURLを変更する操作です。変更後の接続先を確認します。

```powershell
git remote -v
```

送信用URLが別に設定されており、送信先もGitHubへ変更する意図がある場合は、該当する送信用URLを指定して変更します。送信用URLが一つだけの場合の例です。

```powershell
git remote set-url --push origin https://github.com/your-account/my-project.git
```

`--push` は送信用URLを変更対象にするオプションです。変更後、再度接続先を確認します。

```powershell
git remote -v
```

取得用・送信用の両方が意図した接続先を示していることを確認します。複数URLの構成を使用している場合は、本例の対象外です。

`git push -u origin main` でGitHubのmainを上流とするよう登録し、[手順8](#verify)でoriginと実際のブランチ名を指定して確認します。既存の上流が別のリモートで、その設定を維持するなら `-u` は付けません。以前の接続先を引き続き利用する場合はURLを変更するのではなく、前項の追加登録方式を使用します。

参照：[GitHubのリモートリポジトリ管理](https://docs.github.com/en/get-started/git-basics/managing-remote-repositories)

### GitHub CLIを使用する場合 {#github-cli}

GitHub CLI（`gh`）を使う場合は、GitHubのブラウザ画面でリポジトリを作成する代わりに、コマンドで作成・リモート登録を行います。ローカルのSHA-1リポジトリに登録対象のコミットが存在することが前提です。先に基本手順の手順1～4、または[既にGitで管理している場合](#existing-git)のコミット準備までを実施してください。SHA-256の場合は[既にGitで管理している場合](#existing-git)のブラウザ方式を使います。

1. [GitHub CLI公式サイト](https://cli.github.com/)から導入し、PowerShellでログインします。

   ```powershell
   gh auth login --hostname github.com --git-protocol https --web
   ```

   `--hostname` は認証先、`--git-protocol` はGit操作で使用するプロトコル、`--web` はブラウザによる認証を指定します。ブラウザで認証します。Gitの認証にもGitHub CLIを使用する場合はログイン時にその選択を行います。

   認証後にログイン状態を確認します。

   ```powershell
   gh auth status --hostname github.com
   ```

   `auth status` は認証状態とアカウントを表示します。対象リポジトリを作成する権限を持つアカウントであることを確認します。既にログインしていてGitの認証にCLIを使用する設定が未構成の場合は、次のコマンドで資格情報ヘルパーを構成します。

   ```powershell
   gh auth setup-git --hostname github.com
   ```

   `auth setup-git` はGitHub CLIをGitの資格情報ヘルパーとして設定します。

2. プロジェクトのルートで、GitHubにまだ同名のリポジトリがなく、originが未使用で、現在のローカルブランチの上流を新しいoriginのブランチに設定する場合に実行します。既存の上流設定を維持する場合は、後述する自動Pushを使わない手順を選びます。

   ```powershell
   gh repo create your-account/my-project --private --source=. --remote=origin --push
   ```

   Publicにする場合は `--private` を `--public` に置き換えます。

   | オプション | 意味 |
   | --- | --- |
   | `--private` | Privateリポジトリを作成 |
   | `--source=.` | 現在のローカルリポジトリを指定 |
   | `--remote=origin` | 新規に登録するリモートの名前 |
   | `--push` | ローカルのコミットを新規リポジトリへPush |

   既存の上流設定を維持したい場合や複数リモートの運用をしている場合は、自動Pushを使わず、例えば次のようにリポジトリを作成してから明示的にPushします。githubは未使用の名前とします。

   ```powershell
   gh repo create your-account/my-project --private --source=. --remote=github
   ```

   `--push` を指定せず、接続先名をgithubとすることで、作成とリモート登録だけを行います。`git remote -v` で登録先を確認してから、次のコマンドで送信します。

   ```powershell
   git push github main
   ```

   `-u` を指定していないため、既存の上流設定を維持する手順です。

3. [手順8](#verify)の確認操作を実行します。リモート名とブランチ名は実際の値を指定します。

   ブラウザ方式では作成画面で設定を確認しながらリポジトリを作成でき、GitHub CLI方式ではリポジトリ作成とリモート登録をコマンドで実行できます。既にGitHub CLIを使用している場合や、作成操作をコマンドラインに統一したい場合に後者を選択します。

   GitHub CLIでGitの資格情報ヘルパーを構成した場合、GCMを追加で使用する必要はありません。[手順7の認証方式の比較](#push)を参照してください。

   参照：[gh auth login](https://cli.github.com/manual/gh_auth_login)、[gh auth setup-git](https://cli.github.com/manual/gh_auth_setup-git)、[gh repo create](https://cli.github.com/manual/gh_repo_create)

## 補足：各操作の仕組みと設定理由 {#additional-explanation}

基本手順で登録した内容について、Gitの動作や設定の背景を詳しく理解したい場合に参照してください。登録を完了するための追加手順ではありません。

### ローカルからGitHubへ反映される仕組み {#mechanism}

```text
作業ツリー（編集するファイル）
    ↓ git add
ステージング領域（次のコミットの内容）
    ↓ git commit
ローカルリポジトリ（コミットとブランチ）
    ↓ git push
GitHubリポジトリ
```

`git add` はファイルの状態をインデックス（ステージング領域）に記録します。`git commit` はインデックスの内容からコミットを作成し、選択中のブランチを更新します。`git push` は指定した参照の更新に必要なGitオブジェクトをリモートに送り、リモート側の参照を更新します。

例えば、ファイルを編集しても `git add` と `git commit` を実行しなければ、その変更はPush対象のコミットに含まれません。コミットを作成してもPushしなければGitHubには反映されません。

ステージングした内容の確認方法は[ステージングした内容を確認する](#staged-review)で、一括して追加するかパスを指定して追加するかの使い分けは[手順4](#commit)で解説しています。

### 管理対象ファイルの選定基準 {#file-selection}

| ファイルの種類 | 管理方針 |
| --- | --- |
| ソースコード、テストコード | 管理する |
| README、設計資料、ライセンス | プロジェクトに必要なものを管理する |
| 依存関係定義、必要なロックファイル | 使用する開発環境の規約に従って管理する |
| ビルド・CIの設定、共有する設定 | 管理する |
| 再生成可能な成果物、キャッシュ、導入済みの外部依存パッケージ | 原則として管理しない |
| APIキー、パスワード、秘密鍵を含むファイル | 管理しない |
| PC固有の設定 | 共有が不要なら管理しない |
| 画像、バイナリ、データファイル | ソフトウェアに必要か、配布・保存用かで判断する |

例えば `build/` が構築用スクリプトを格納するディレクトリなら管理対象です。名前ではなく役割によって判断します。言語や開発ツールに応じた除外規則は[GitHubの.gitignoreテンプレート集](https://github.com/github/gitignore)を参照します。

手順3の `/.env` はルート直下の.envに一致します。`/dist/` はルート直下のdistディレクトリに一致します。先頭のスラッシュがルート基準、末尾のスラッシュがディレクトリを表します。

.gitignoreは未追跡ファイルの除外規則です。既に追跡しているファイルや過去のコミットから内容を消すものではありません。例えば.envを過去にコミットした後で除外規則を追加しても、Pushするコミットから自動的には消えません。Gitで管理済みの場合は[既にGitで管理している場合](#existing-git)の確認が必要です。

#### ファイルサイズの制限

| 操作・サイズ | GitHubでの扱い |
| --- | --- |
| Gitで50 MiBを超えるファイルを登録 | 警告（サイズに関する警告だけでは拒否されない） |
| Gitで100 MiBを超えるファイルを登録 | 拒否 |
| ブラウザでファイルを登録 | 1ファイルにつき25 MiBまで |

通常のGitで登録できないサイズのファイルを追跡する場合はGit LFS（Large File Storage）、配布用の大容量成果物にはGitHub Releasesという別の方式があります。これらの構成手順は本記事では扱いません。

参照：[gitignore](https://git-scm.com/docs/gitignore)、[GitHubの大容量ファイルの制限](https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-large-files-on-github)

### 空のリポジトリを作成する理由 {#empty-repository}

| GitHub側の初期設定 | 初回Push時の状態 |
| --- | --- |
| 初期ファイルなし | リモートにコミットがないので、ローカルのコミットを起点にできる |
| README・.gitignore・ライセンスなどを追加 | リモートにも独立した初期コミットが作られる |

例えばローカルとGitHubの両方でそれぞれ初期コミットを作成すると、同じ名前のブランチへPushしても、リモート側の初期コミットがローカル側の祖先に含まれません。通常のPushでは、そのリモートコミットを失う更新が拒否されます。同名ファイルが存在するかどうかだけで決まるのではありません。

READMEなどを使用しないという意味ではなく、必要なファイルはローカルでコミットし、そのコミットをGitHubへ登録します。

### リモートと上流ブランチの違い {#upstream}

| 設定 | 対象 | 例 |
| --- | --- | --- |
| リモート | 接続先URL | origin、github |
| 上流ブランチ | ローカルブランチが追跡するブランチ | origin/main |

`origin` はGitHub専用の予約語ではなく、接続先の慣例的な名前です。複数のリモートを登録できますが、ローカルブランチの上流は一つです。

例えば `main` が既に `origin/main` を追跡しているとき、新たに `github` を追加した場合を考えます。

| Pushの方法 | Push先 | 実行後の上流 |
| --- | --- | --- |
| `git push github main` | github/main | origin/main（維持） |
| `git push -u github main` | github/main | github/main（変更） |

この二つの例はPushが成功する場合の独立した例です。上流の設定は `git pull` などで使用されます。引数なしのPush先は `push.default`、`remote.pushDefault`、`branch.<name>.pushRemote` などの設定にも依存するため、複数の接続先がある場合はリモート名とブランチ名を明示します。

参照：[git remote](https://git-scm.com/docs/git-remote)、[git push — Upstream branches](https://git-scm.com/docs/git-push#_upstream_branches)

## 登録後の更新方法 {#update}

GitHubへ登録したプロジェクトを引き続き開発し、変更を反映する場合の手順です。

初回Push以降はGitの再初期化もリモートの再登録も不要です。現在のブランチがmainで、originへの直接Pushが許可され、リモートの変更を取り込む必要がない場合は次のように更新します。

1. 現在のブランチと変更内容を確認します。

   ```powershell
   git status -sb
   ```

   mainを選択していることと、登録予定の未コミット変更を確認します。変更対象が既にコミット済みなら、手順2・3は省略します。

2. 変更をステージングします。

   ```powershell
   git add --all
   ```

   次のコマンドでコミット予定の内容を確認します。

   ```powershell
   git diff --cached
   ```

   意図した変更だけが含まれていることを確認してから進みます。ファイル名だけを確認したい場合や、除外対象・未ステージングの変更も確認したい場合のコマンドの使い分けは、[ステージングした内容を確認する](#staged-review)で解説しています。部分的にステージングする方法は、基本手順の[コミットの作成](#commit)で解説しています。

3. コミットを作成します。

   ```powershell
   git commit -m "Update project files"
   ```

   コミットメッセージは実際の変更内容に置き換えます。コミットが成功したことを確認します。

4. GitHubへ送信します。

   ```powershell
   git push origin main
   ```

   複数リモートを使う場合も送信先を明示します。既に上流設定があるため、ここでは `-u` を指定しません。Pushの成功後は基本手順の[登録結果の確認](#verify)と同じ方法で、対象ブランチのコミットIDを確認します。

他のPCや開発者による変更がある場合は、その変更を取り込んでから更新します。Pull Requestを使用する運用や読み取り専用ブランチの設定については、[GitHubでmainブランチを読み取り専用にする方法]({% post_url 2026-12-07-github-main-read-only %})を参照してください。

## エラーが発生した場合の対応 {#errors}

以下は初回登録時に関係するエラーと、該当する操作手順です。実際の構築で発生したエラーの記録ではありません。

| エラー・現象 | 対応 |
| --- | --- |
| `not a git repository` | [作業ディレクトリと初期化状態の確認](#prepare) |
| `Author identity unknown` | [コミット作成者の設定](#commit) |
| `nothing to commit` | [既存コミットと未コミット変更の確認](#existing-git)。対象が既にコミット済みならコミットを繰り返さない |
| `remote origin already exists` | [既存リモートの扱い](#existing-remote)。同名のリモートが存在することを示し、URLの誤りとは限らない |
| `src refspec main does not match any` | [対象ブランチの確認](#existing-git)と[コミットの作成](#commit) |
| `Repository not found` | [接続URL](#remote)と[認証アカウント・権限](#push)の確認 |
| `Authentication failed` | [認証方式と資格情報の確認](#push) |
| ハッシュ形式の不一致 | [ハッシュ形式の選択](#existing-git) |
| `non-fast-forward` または `fetch first` | [空のリポジトリを使用する条件](#empty-repository)の確認 |
| ファイルサイズによる拒否 | [管理対象とファイルサイズ制限](#file-selection)の確認 |
| ブランチ保護・Rulesetによる拒否 | [登録後の運用と関連記事](#update)を参照 |

GitHub側に既存のコミットがある場合、その内容を保持したうえで統合する手順が別途必要です。Force Pushによる上書きは、既存ローカルプロジェクトを空のリポジトリへ登録する本記事の手順とは異なります。

## 参考資料 {#references}

2026年12月9日時点の公式資料に基づく説明です。ステージング後の状態確認については2026年12月17日にGitの公式資料を再確認しています。記事中のプロジェクト構成、コマンドの期待出力、エラー一覧は説明用の例です。GitHubの実際の新規リポジトリ作成・ブラウザ認証を記録した操作ログではありません。

- [GitHub Docs — Adding locally hosted code to GitHub](https://docs.github.com/en/migrations/importing-source-code/using-the-command-line-to-import-source-code/adding-locally-hosted-code-to-github)
- [GitHub Docs — Creating a new repository](https://docs.github.com/en/repositories/creating-and-managing-repositories/creating-a-new-repository)
- [GitHub Docs — About SHA-256 repositories](https://docs.github.com/en/repositories/creating-and-managing-repositories/about-repositories#about-sha-256-repositories)
- [GitHub Docs — Caching your GitHub credentials in Git](https://docs.github.com/en/get-started/git-basics/caching-your-github-credentials-in-git)
- [GitHub Docs — Managing remote repositories](https://docs.github.com/en/get-started/git-basics/managing-remote-repositories)
- [GitHub Docs — Setting your commit email address](https://docs.github.com/en/account-and-profile/setting-up-and-managing-your-personal-account-on-github/managing-email-preferences/setting-your-commit-email-address)
- [GitHub Docs — About large files on GitHub](https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-large-files-on-github)
- [Git — git-init](https://git-scm.com/docs/git-init)
- [Git — git-rev-parse](https://git-scm.com/docs/git-rev-parse)
- [Git — git-config](https://git-scm.com/docs/git-config)
- [Git — git-add](https://git-scm.com/docs/git-add)
- [Git — git-diff](https://git-scm.com/docs/git-diff)
- [Git — gitcredentials](https://git-scm.com/docs/gitcredentials)
- [Git — git-status](https://git-scm.com/docs/git-status)
- [Git — git-commit](https://git-scm.com/docs/git-commit)
- [Git — git-check-ignore](https://git-scm.com/docs/git-check-ignore)
- [Git — gitignore](https://git-scm.com/docs/gitignore)
- [Git — git-remote](https://git-scm.com/docs/git-remote)
- [Git — git-branch](https://git-scm.com/docs/git-branch)
- [Git — git-switch](https://git-scm.com/docs/git-switch)
- [Git — git-ls-files](https://git-scm.com/docs/git-ls-files)
- [Git — git-ls-tree](https://git-scm.com/docs/git-ls-tree)
- [Git — git-push](https://git-scm.com/docs/git-push)
- [Git — git-ls-remote](https://git-scm.com/docs/git-ls-remote)
- [GitHub CLI — gh auth status](https://cli.github.com/manual/gh_auth_status)
- [GitHub CLI — gh repo create](https://cli.github.com/manual/gh_repo_create)
- [Git Credential Manager — Installation](https://github.com/git-ecosystem/git-credential-manager/blob/main/docs/install.md)
