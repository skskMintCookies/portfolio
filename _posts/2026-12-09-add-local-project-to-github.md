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

既にローカルPCで開発しているソフトウェアをGitHubで管理する場合、GitHubからプロジェクトをCloneして作り直す必要はありません。現在のプロジェクトディレクトリをGitの管理対象とし、その内容をGitHubに作成したリポジトリへPushします。

GitHubへの登録とソフトウェアの公開・デプロイは別の操作です。GitHubのPrivateリポジトリでもソースコードを管理でき、Publicリポジトリに登録するだけでWebアプリケーションが起動するわけではありません。

この記事では、GitHubのブラウザ画面とGitコマンドを組み合わせる方法を中心に説明します。コマンド例ではWindowsのPowerShellを使用しますが、Gitコマンド自体はGit Bash、macOS、Linuxでも共通です。GitHubのアカウントを作成済みであることを前提とします。

## 1. GitHubへ登録する処理の構成

| 構成要素 | 役割 |
| --- | --- |
| 作業ツリー（Working tree） | ローカルPCで編集するファイルやディレクトリ |
| ステージング領域（Index） | 次のコミットに含める内容を準備する領域 |
| ローカルリポジトリ | コミットやブランチなどを管理するGitの保存領域 |
| リモート（Remote） | Gitの接続先を名前とURLで定義したもの |
| GitHubリポジトリ | Pushしたコミットやブランチを保存する接続先 |

ファイルを編集してからGitHubへ反映されるまでには、次の処理があります。

```text
作業ツリー
    ↓ git add
ステージング領域
    ↓ git commit
ローカルリポジトリ
    ↓ git push
GitHubリポジトリ
```

`git add` や `git commit` だけではGitHubにファイルは送られません。Pushは、指定したブランチの更新に必要なGitオブジェクトをリモートへ転送し、リモート側のブランチを更新する操作です。

### ローカルプロジェクトの状態による手順の違い

| 現在の状態 | 実施する手順 |
| --- | --- |
| Gitで管理していない | Gitの初期化、管理対象の選定、コミット、リモートの登録、Push |
| Gitで管理済みでリモートがない | 管理対象とコミットの確認、リモートの登録、Push |
| Gitで管理済みで別のリモートがある | 既存の設定を確認し、GitHubを追加のリモートとして登録、Push |
| 既に目的のGitHubリポジトリと接続済み | 通常の更新手順を使用。新しいリポジトリの作成は不要 |

Subversionなど、Git以外のバージョン管理システムで管理するプロジェクトの変換や、既にコミットの存在する別のリポジトリとの統合は本記事の対象外です。

## 2. Gitの実行環境とプロジェクトの位置を確認する

Gitを導入していない場合は、[Gitの公式ダウンロードページ](https://git-scm.com/downloads)から使用するOSに対応したものを導入します。Windowsの場合はGit for Windowsを使用し、HTTPS認証にGit Credential Managerを利用する場合は、その導入も確認します。

PowerShellを開き、Gitコマンドが実行されることを確認します。

```powershell
git --version
```

プロジェクトの例として、次のディレクトリを使用します。

```powershell
cd "C:\MyWork\Software\my-project"
```

`my-project` は既存プロジェクトのディレクトリ名の例です。実際の保存場所に置き換えます。既存のREADMEやソースコードを格納しているプロジェクトのルートへ移動してください。

続いて、Gitリポジトリのルートを調べます。

```powershell
git rev-parse --show-toplevel
```

| 実行結果 | 次の操作 |
| --- | --- |
| 現在のプロジェクトのルートが表示される | 初期化済みなので第3節の初期化操作を省略する |
| 親ディレクトリのパスが表示される | 親リポジトリの一部として管理されている。独立したプロジェクトにするかを判断してから進める |
| `not a git repository` と表示される | 現在のディレクトリが管理対象のプロジェクトのルートであることを確認し、初期化する |
| その他のエラー | エラーの内容を確認する。未初期化とは判断しない |

プロジェクトの内部に別のGitリポジトリが存在する場合も、そのディレクトリを通常のソースディレクトリと同じ扱いで登録しないようにします。別リポジトリとして管理するのか、Gitのサブモジュールとして参照するのかを区別する必要があります。

参照：[git rev-parse](https://git-scm.com/docs/git-rev-parse)、[git submodule](https://git-scm.com/docs/git-submodule)

## 3. ローカルリポジトリを初期化する

Gitで管理していない場合だけ、プロジェクトのルートで次のコマンドを実行します。

```powershell
git init -b main
```

`git init` は既存のファイルを別のディレクトリへコピーする操作ではありません。通常はプロジェクト直下に `.git` を作成し、そのディレクトリをGitで管理するための情報を初期化します。`-b main` は初期ブランチの名前を指定するオプションです。この時点では、まだ最初のコミットは作成されていません。

既にGitで管理しているプロジェクトの場合は、現在のブランチ名と状態を確認します。

```powershell
git branch --show-current
git status
```

既存のブランチが `master` や `develop` であっても、GitHubへ登録するために `main` へ改名する必要はありません。この記事では、新規に初期化する場合のブランチ名を `main` とします。既存プロジェクトではPushの際に登録するブランチ名を指定します。

`git branch --show-current` が何も出力しない場合は、Detached HEADなど、名前付きのブランチを選択していない状態が考えられます。登録対象のコミットを指す既存ブランチを選択するか、そのコミットを指す新しいブランチを作成してから進めます。

参照：[git init](https://git-scm.com/docs/git-init)、[git branch](https://git-scm.com/docs/git-branch)

## 4. Gitで管理するファイルを決める

### 管理対象と管理対象外の区別

プロジェクトディレクトリの内容をすべてGitHubへ送るのではなく、ソフトウェアの開発・構築・利用に必要なファイルと、実行環境に依存するファイルや生成物を区別します。

| ファイルの種類 | 管理方針 |
| --- | --- |
| ソースコード、テストコード | 管理する |
| README、設計資料、ライセンス | プロジェクトに必要なものを管理する |
| 依存関係定義、必要なロックファイル | 使用する開発環境の規約に従い管理する |
| ビルド・CIの設定、共有する設定 | 管理する |
| 再生成可能なビルド成果物、キャッシュ、導入済みの外部依存パッケージ | 原則として管理しない |
| APIキーやパスワードなどを含む設定、秘密鍵 | 管理しない |
| 個人のPCに固有の設定 | 共有する必要がなければ管理しない |
| 画像やバイナリ、データファイル | ソフトウェアが必要とするものか、配布・保存用のものかで判断する |

例えば `build/` という名前であっても、実際にソースや構築用スクリプトを格納するディレクトリなら管理対象です。名前だけで除外するのではなく、各ファイルの役割に基づいて判断します。

### .gitignoreを設定する

プロジェクトのルートに `.gitignore` を作成します。既に存在する場合は、使用している言語やツールに対応する既存の設定を確認します。

以下は、プロジェクト直下の `.env` が環境固有の設定ファイル、`dist/` が再生成する成果物のディレクトリ、`logs/` が実行時のログのディレクトリである場合の例です。

```gitignore
/.env
/dist/
/logs/
```

先頭のスラッシュは、この.gitignoreが存在するディレクトリを基準とする指定です。末尾のスラッシュはディレクトリを対象にします。実際のプロジェクトに存在するディレクトリ構造とファイルの役割に合わせて記述します。

使用する言語や開発ツールに対応する規則は、[GitHubの.gitignoreテンプレート集](https://github.com/github/gitignore)を参照してください。異なる言語のテンプレートを一律に追加する必要はありません。

次のコマンドで、管理対象外となるファイルも含めて状態を確認します。

```powershell
git status --short --untracked-files=all --ignored
```

`??` は追跡されていないファイル、`!!` は無視されているファイルを表します。特定のファイルがどの規則で除外されているかを確認するときは、例えば次のように指定します。

```powershell
git check-ignore -v .env
```

.gitignoreはまだ追跡していないファイルを除外するための仕組みです。既に追跡しているファイルや過去のコミットの内容を消す機能ではありません。Gitで管理済みのプロジェクトを登録する場合は、今回の変更内容だけでなく、Push対象のコミットに秘密情報や登録対象外のデータが含まれていないことも確認します。該当するデータがある場合は、そのままPushしないでください。

### ファイルサイズの制限

通常のGitリポジトリに対するGitHubのファイルサイズ制限は次のとおりです。

| 操作・サイズ | GitHubでの扱い |
| --- | --- |
| Gitによる50 MiBを超えるファイルの追加 | 警告 |
| Gitによる100 MiBを超えるファイルの追加 | 拒否 |
| ブラウザによるファイル追加 | 1ファイルにつき25 MiBまで |

Gitで管理する必要がある100 MiBを超えるファイルには、Git LFS（Large File Storage）を利用する方法があります。配布用の成果物であればGitHub Releasesなど、ソース管理とは別の仕組みを検討します。Git LFSでは契約プランに応じた容量制限も適用されます。

参照：[gitignore](https://git-scm.com/docs/gitignore)、[git status](https://git-scm.com/docs/git-status)、[git check-ignore](https://git-scm.com/docs/git-check-ignore)、[GitHubの大容量ファイルの制限](https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-large-files-on-github)

## 5. ローカルでコミットを作成する

### コミット作成者の設定

Gitがコミットに記録する名前とメールアドレスを確認します。

```powershell
git config --get user.name
git config --get user.email
```

未設定の場合や、このプロジェクトで別の作成者情報を使用したい場合は、次のように設定します。

```powershell
git config --local user.name "Your Name"
git config --local user.email "your-email@example.com"
```

例の名前・メールアドレスは自身のものに置き換えます。すべてのローカルリポジトリの既定値として設定したい場合は `--local` の代わりに `--global` を使用します。

GitHub上でコミットを自身のアカウントと関連付けるには、アカウントで確認済みのメールアドレス、またはGitHubが発行する自身のnoreplyメールアドレスを使用します。GitHubの個人アカウントの `Settings` → `Emails` で確認します。

この名前・メールアドレスはコミットの作成者情報であり、Pushを許可するためのGitHub認証情報ではありません。

### ステージングとコミット

プロジェクトのルートで、管理対象の変更をステージングします。

```powershell
git add --all
git diff --cached --name-status
git diff --cached
```

`git add --all` は追加だけでなく、追跡済みファイルの変更・削除もインデックスに反映します。Gitで管理済みの場合や変更を一部だけ含めたい場合は、対象のパスを指定して `git add` を実行します。

`git diff --cached --name-status` は次のコミットに含めるファイルの状態を一覧表示し、`git diff --cached` はその差分を表示します。不要なファイルが含まれていないか、意図した変更が含まれているかを確認します。バイナリの内容は通常のテキスト差分では確認できないため、別途そのファイルを確認します。

新規のローカルリポジトリでは、最初のコミットを作成します。

```powershell
git commit -m "Initial commit"
git status -sb
git rev-parse HEAD
```

Gitで管理済みのプロジェクトでは、今回の変更があればその内容を表すコミットメッセージを使用します。登録したい状態が既にコミットされている場合、新しいコミットを作成する必要はありません。

`git rev-parse HEAD` が返すコミットIDは、第9節でGitHubへの登録結果を確認する際に使用します。未コミットの変更や無視されたファイルは、このコミットIDで表される内容には含まれません。

参照：[git config](https://git-scm.com/docs/git-config)、[git add](https://git-scm.com/docs/git-add)、[git diff](https://git-scm.com/docs/git-diff)、[git commit](https://git-scm.com/docs/git-commit)、[GitHubでのコミット用メールアドレスの設定](https://docs.github.com/en/account-and-profile/setting-up-and-managing-your-personal-account-on-github/managing-email-preferences/setting-your-commit-email-address)

## 6. GitHubに空のリポジトリを作成する

ローカルリポジトリのハッシュアルゴリズムを確認します。

```powershell
git rev-parse --show-object-format
```

通常のSHA-1形式の例では `sha1` と表示されます。GitHub側でハッシュアルゴリズムを選択する項目がある場合は、この結果と同じ形式を指定します。

GitHubにログインし、[新規リポジトリ作成画面](https://github.com/new)を開きます。GitHubのページ右上のプラスメニューから `New repository` を選択しても同じ画面を開けます。

次の内容を設定します。

| 項目 | 設定値 |
| --- | --- |
| Owner | 自身のアカウント、または作成権限を持つOrganization |
| Repository name | `my-project`（例） |
| Description | プロジェクトの説明（任意） |
| Visibility | PublicまたはPrivate |
| Template | 使用しない |
| Add README | 無効 |
| Add .gitignore | 選択しない |
| Add license | 選択しない |
| ハッシュアルゴリズム | ローカルリポジトリと同じ形式 |

Copilotなどでリポジトリに初期ファイルを作成する機能が表示される場合も、ここでは使用しません。

`Public` はリポジトリを一般に公開する設定です。`Private` はアクセスを許可された主体だけが閲覧できる設定です。公開範囲はプロジェクトの目的と権利関係に応じて選択します。ソースコードを公開することと、そのソースコードの利用をライセンスで許諾することは別です。

入力内容を確認し、`Create repository` をクリックします。ファイルの一覧ではなく、空のリポジトリに対する `Quick setup` が表示される状態を確認します。

### なぜ空のリポジトリを作成するのか

| 作成方法 | ローカル側との関係 |
| --- | --- |
| 初期ファイルなし | GitHub側に初期コミットを作らず、ローカルのコミットを起点にできる |
| README・.gitignore・ライセンスなどを追加して作成 | GitHub側にも独立した初期コミットが作られる |

ローカルとGitHubで独立した初期コミットを作成すると、同じ名前のブランチへPushする際に、GitHub側のコミットを祖先に含まないため拒否される場合があります。READMEなどの同名ファイルの有無だけが原因ではありません。

README、.gitignore、ライセンス自体が不要という意味ではなく、必要なファイルをローカル側で用意してコミットし、その内容をGitHubへ登録するための設定です。

参照：[GitHubのリポジトリ作成手順](https://docs.github.com/en/repositories/creating-and-managing-repositories/creating-a-new-repository)、[ローカルコードの登録手順](https://docs.github.com/en/migrations/importing-source-code/using-the-command-line-to-import-source-code/adding-locally-hosted-code-to-github)、[GitHubのリポジトリの公開範囲](https://docs.github.com/en/repositories/creating-and-managing-repositories/about-repositories)

## 7. ローカルリポジトリにGitHubの接続先を登録する

GitHubで作成したリポジトリの `Quick setup` で `HTTPS` を選択し、リモートURLをコピーします。以下では所有者を `your-account`、リポジトリ名を `my-project` とします。

まず、ローカルで既に登録されているリモートを確認します。

```powershell
git remote -v
```

何も表示されず、登録されているリモートがない場合は次のコマンドを実行します。URLはGitHubでコピーしたものに置き換えます。

```powershell
git remote add origin https://github.com/your-account/my-project.git
git remote -v
```

`origin` はGitの接続先を表す慣例的な名前で、GitHub専用の予約語ではありません。登録後に表示される `fetch` と `push` のURLが、今回作成したリポジトリを指していることを確認します。

### 既にリモートが登録されている場合

| 現在の設定 | 選択する操作 |
| --- | --- |
| `origin` が目的のGitHubリポジトリを指す | 追加登録は不要 |
| 他のリモートに接続しており、その接続を維持する | 別の名前でGitHubを追加する |
| 既存の接続先そのものをGitHubに変更することが目的 | `git remote set-url` で意図したリモートのURLを変更する |

例えば既存の `origin` を維持する場合は、未使用の名前として `github` を指定します。

```powershell
git remote add github https://github.com/your-account/my-project.git
git remote -v
```

以後、そのGitHubリポジトリへPushするコマンドでは `origin` の代わりに `github` を指定します。`remote origin already exists` というエラーは、既に同名のリモートが存在することを示しており、現在のURLが誤っていることまでは示していません。

既存リモートのPush専用URLが別に設定されていることもあるため、接続先の変更を選ぶ場合は取得用・送信用URLを確認し、変更後も `git remote -v` で両者を照合します。

参照：[git remote](https://git-scm.com/docs/git-remote)、[GitHubのリモートリポジトリの管理](https://docs.github.com/en/get-started/git-basics/managing-remote-repositories)

## 8. GitHubへ初回Pushする

### 認証方式

| 方式 | 認証方法 |
| --- | --- |
| HTTPS + Git Credential Manager（GCM） | ブラウザを利用したGitHubへの認証 |
| HTTPS + GitHub CLI | GitHub CLIを利用した認証とGitの資格情報設定 |
| HTTPS + Personal access token | Gitの認証入力にアクセストークンを使用 |
| SSH | GitHubアカウントに登録したSSH公開鍵に対応する秘密鍵を使用 |

本記事の主手順はHTTPSとGit Credential Managerを使用する例です。GitHub CLIやSSHによる認証を既に設定している場合は、使用する接続URLと認証方式を一致させてその設定を利用します。GitHubアカウントの通常のパスワードをGitのHTTPS認証に使用する方式は廃止されています。

Git Credential Managerが構成されており、有効な資格情報がまだ存在しない場合は、認証時にブラウザでのサインインが求められます。リポジトリへの書き込み権限を持つアカウントで認証します。

### Pushの実行

ローカルの `main` ブランチをリモートの `main` ブランチへ登録します。

```powershell
git push -u origin main
```

`-u` は `--set-upstream` の短縮形です。Pushに成功したブランチの上流ブランチを設定します。

| 指定 | 意味 |
| --- | --- |
| `origin` | 接続先リモートの名前 |
| `main` | ローカルのmainブランチをリモートの同名ブランチへ送る指定 |
| `-u` | リモートのブランチをローカルブランチの上流として設定する |

既存プロジェクトの対象ブランチ名が異なる場合は `main` をその名前に置き換えます。第7節で `github` という名前を登録した場合もリモート名を置き換えます。

`main` 以外のブランチやタグが存在していても、上記のコマンドだけですべてが登録されるわけではありません。別ブランチやタグもGitHubで管理する必要がある場合は、対象を確認したうえで明示的にPushします。例えば、既存の `develop` ブランチと `v1.0.0` タグを登録する場合は次のように指定します。

```powershell
git push -u origin develop
git push origin refs/tags/v1.0.0
```

これらのブランチやタグが存在しないプロジェクトで実行する必要はありません。

参照：[git push](https://git-scm.com/docs/git-push)、[GitHubの資格情報管理](https://docs.github.com/en/get-started/git-basics/caching-your-github-credentials-in-git)、[GitHubへの認証方式](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/about-authentication-to-github)

## 9. GitHubへの登録結果を確認する

Pushが成功したことと、意図したプロジェクトが登録されたことを区別して確認します。

まずローカルで次のコマンドを実行します。

```powershell
git status -sb
git branch -vv
git rev-parse main
git ls-remote origin refs/heads/main
```

`git rev-parse main` で得られたコミットIDと、`git ls-remote` の出力の先頭にあるコミットIDが一致することを確認します。後者はローカルに保存されたリモート追跡ブランチの値ではなく、接続先から取得した参照情報です。

次に、GitHubのリポジトリの `Code` タブを開きます。

- ブランチ選択欄で登録したブランチを選びます。
- ソースコード、READMEなど、意図したファイルが存在することを確認します。
- 無視する設定としたファイルが掲載されていないことを確認します。
- 最新コミットがローカルの対象コミットと一致することを確認します。
- 公開範囲が意図したPublicまたはPrivateであることを確認します。

リポジトリ全体で管理する予定のブランチやタグが別にある場合は、それらについても確認します。新規リポジトリの既定ブランチが想定と異なる場合は、GitHubのリポジトリの設定で選択します。

これで対象ブランチのコミットがGitHubへ登録されたことを確認できます。ローカルの未コミット変更や管理対象外のファイルまで同期されたことを意味するものではありません。

参照：[git ls-remote](https://git-scm.com/docs/git-ls-remote)、[GitHubの既定ブランチの変更](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-branches-in-your-repository/changing-the-default-branch)

## 10. 以後の更新手順

初回Push以降は、GitHubへ登録するたびにリポジトリを初期化したり、接続先を追加したりする必要はありません。

例えば、現在のブランチが `main` で、上流ブランチが `origin/main` に設定され、直接Pushが許可されている場合は次の手順で更新します。

```powershell
git status -sb
git add --all
git diff --cached
git commit -m "Update project files"
git push
```

コミット前にステージングした内容を確認し、コミットメッセージには実際の変更内容を記述します。

他のPCや開発者による変更を取り込む必要がある場合は、編集開始前に上流ブランチの状態を確認します。Pull Requestを必須とする運用では、対象のブランチから作業ブランチを作成し、その作業ブランチへPushして、GitHub上でPull Requestを作成します。

読み取り専用のブランチには直接PushもPull Requestによる更新も認められません。ブランチ保護の設定とその動作については、[GitHubでmainブランチを読み取り専用にする方法]({% post_url 2026-12-07-github-main-read-only %})を参照してください。

## 11. GitHub CLIを使用する方法

GitHub CLI（`gh`）を使用すると、GitHubのリポジトリ作成とリモートの登録をコマンドラインで実行できます。Gitの初期化、管理対象の選定、コミット作成は第2〜5節と同じです。

この方法は第6〜8節の代替であり、既にブラウザから同名のGitHubリポジトリを作成した場合に続けて実行するものではありません。

[GitHub CLIの公式サイト](https://cli.github.com/)から導入し、次のコマンドで認証します。

```powershell
gh auth login
gh auth status
```

対話画面では、GitHub.comへのログイン、HTTPSの使用、Gitの認証にもGitHubの資格情報を使用する設定を選択します。ブラウザでの認証を終えたら、プロジェクトのルートで実行します。

```powershell
gh repo create your-account/my-project --private --source=. --remote=origin --push
```

上記はPrivateリポジトリを作成する例です。Publicにする場合は `--private` を `--public` に変更します。所有者名とリポジトリ名を置き換え、`origin` が未使用であることを確認してから実行します。既存のリモートを維持する場合は `--remote=github` など未使用の名前を選択します。

| オプション | 意味 |
| --- | --- |
| `--private` | Privateリポジトリとして作成 |
| `--source=.` | 現在のディレクトリをソースのローカルリポジトリとして指定 |
| `--remote=origin` | 登録するリモート名を指定 |
| `--push` | ローカルのコミットを作成先へPush |

実行後は `git remote -v` と `git branch -vv` で接続先と上流設定を確認し、第9節と同様に対象ブランチの登録結果を確認します。

GitHub CLIを使わない場合は、Gitとブラウザだけでリポジトリの作成、接続先の設定、Pushを個別に実行できます。GitHub CLIを既に開発ツールとして使用している場合や、リポジトリ作成操作をコマンドラインに統一する場合は、この方式を選択する理由があります。

参照：[gh auth login](https://cli.github.com/manual/gh_auth_login)、[gh repo create](https://cli.github.com/manual/gh_repo_create)

## 12. エラーが発生した場合

エラーは、どの処理が成立していないかによって対応が異なります。

| エラー・現象 | 発生する処理と対応 |
| --- | --- |
| `not a git repository` | ローカルのGitリポジトリを参照できていない。第2節に従って作業ディレクトリと初期化状態を確認する |
| `Author identity unknown` | コミット作成者の情報を取得できない。第5節の設定を行う |
| `nothing to commit` | コミット対象の差分がない。既に対象のコミットが存在するなら作成操作を繰り返す必要はない |
| `remote origin already exists` | 同じ名前のリモートが登録済み。第7節に従って接続先の用途を区別する |
| `src refspec main does not match any` | 指定したローカル参照を解決できない。対象ブランチの名前とコミットの存在を確認する |
| `Repository not found` | 指定したリポジトリにアクセスできない。URL、リポジトリの存在、認証したアカウントのアクセス権限を確認する |
| `Authentication failed` | 認証が成立していない。URLの認証方式に対応する資格情報を使用する |
| `non-fast-forward` または `fetch first` | リモート側にローカルの対象ブランチに含まれない変更などが存在し、通常のPushでは更新できない。初回登録の場合は空のリポジトリを選択しているか確認する |
| ファイルサイズ制限による拒否 | GitHubが受け入れられるサイズを超えるファイルがPush対象に含まれる。管理対象の選定と保存方式を見直す |
| ブランチ保護・Rulesetによる拒否 | GitHub側の更新条件を満たしていない。対象ブランチの保護規則に従う |

GitHub側に別のコミットがある場合は、それが維持すべき変更なのか、誤って作成した初期ファイルなのかによって扱いが異なります。既存のリポジトリ内容を維持する必要がある場合は、その内容との統合が別途必要です。エラーを回避するだけの目的でForce Pushを行うのは、ローカルの既存プロジェクトを空のGitHubリポジトリへ登録する本記事の手順とは異なります。

## まとめ

ローカルの既存プロジェクトをGitHubで管理するには、管理対象のファイルを選定してローカルでコミットを作成し、GitHubに用意した空のリポジトリへ対象ブランチをPushします。既にGitで管理している場合は初期化を省略し、既存のコミット・ブランチと接続先の用途に応じて登録手順を選択します。

GitHub側でREADMEなどの初期ファイルを作成しないのは、ローカルのコミットをそのまま登録するためです。以後は同じローカルリポジトリを使用し、編集した内容をコミットして、設定されたブランチ運用に従ってPushします。

## 参考資料

2026年12月9日に参照した公式資料に基づく説明です。Gitの初期化、除外規則、コミット、リモートの登録、Push、コミットIDの一致確認については、検証用のローカルプロジェクトと空のBareリポジトリを使用して動作を確認しました。GitHub上での新規リポジトリ作成、HTTPS認証およびGitHub CLIによる一連の登録操作を実施した記録ではありません。

- [GitHub Docs — Adding locally hosted code to GitHub](https://docs.github.com/en/migrations/importing-source-code/using-the-command-line-to-import-source-code/adding-locally-hosted-code-to-github)
- [GitHub Docs — Creating a new repository](https://docs.github.com/en/repositories/creating-and-managing-repositories/creating-a-new-repository)
- [GitHub Docs — Managing remote repositories](https://docs.github.com/en/get-started/git-basics/managing-remote-repositories)
- [GitHub Docs — Caching your GitHub credentials in Git](https://docs.github.com/en/get-started/git-basics/caching-your-github-credentials-in-git)
- [GitHub Docs — About large files on GitHub](https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-large-files-on-github)
- [GitHub CLI — gh repo create](https://cli.github.com/manual/gh_repo_create)
- [Git — Reference](https://git-scm.com/docs)
- [Git — 公式ソースコード](https://github.com/git/git)
- [GitHub CLI — 公式ソースコード](https://github.com/cli/cli)
- [Git Credential Manager — 公式ソースコード](https://github.com/git-ecosystem/git-credential-manager)
