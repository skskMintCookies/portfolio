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
| Gitで管理していない | [第1部の登録手順](#registration) |
| Gitで管理済み | [13. 既にGitで管理している場合](#existing-git) |
| 別のリモートが登録済み | [14. 既存のリモートがある場合](#existing-remote) |
| GitHub CLIで登録したい | [15. GitHub CLIを使用する場合](#github-cli) |

GitHubへのソースコードの登録と、Webアプリケーションなどのデプロイは別の操作です。本記事は、独立したローカルプロジェクトをGitHub上の空のリポジトリへ登録するところまでを対象とします。別のバージョン管理システムからの変換、親リポジトリからの分離、既存コミットのある別リポジトリとの統合、サブモジュールの構築は対象外です。

## 第1部　GitHubへの登録手順 {#registration}

### 1. Gitとプロジェクトの準備 {#prepare}

1. Gitを導入していない場合は、[Gitの公式ダウンロードページ](https://git-scm.com/downloads)からGit for Windowsを導入します。HTTPS認証には同梱のGit Credential Manager（GCM）を使用します。
2. PowerShellを開き、次のコマンドでGitが起動することを確認します。

   ```powershell
   git --version
   ```

3. 既存のプロジェクトのルートディレクトリへ移動します。ここでは `C:\MyWork\Software\my-project` を例とします。実際の保存場所に置き換えてください。

   ```powershell
   cd "C:\MyWork\Software\my-project"
   git rev-parse --show-toplevel
   ```

   | 実行結果 | 次に進む手順 |
   | --- | --- |
   | `not a git repository` | 独立したプロジェクトのルートであることを確認し、第2節へ進む |
   | 現在のプロジェクトのルート | 初期化済みなので[第13節](#existing-git)へ進む |
   | 親ディレクトリのパス | 親のGitリポジトリの一部であるため、本記事の手順を実行しない |
   | その他のエラー | 未初期化とは判断せず、エラーを確認する |

   プロジェクトの内部に別のGitリポジトリを含む場合も、その内容が通常のファイルとして登録されるとは限りません。そのような構成は本記事の対象外です。

### 2. ローカルリポジトリの初期化 {#initialize}

第1節でGitの管理下にないことを確認したプロジェクトのルートで実行します。

```powershell
git init -b main --object-format=sha1
git status -sb
```

既存ファイルはそのままで、Gitの管理情報が作成されます。初期ブランチ名は `main`、オブジェクトの識別に使用するハッシュアルゴリズムはSHA-1とします。GitHubの既定のハッシュ形式に合わせた設定です。

`git status -sb` で `No commits yet on main` に相当する表示があることを確認します。この時点ではまだコミットはありません。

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

この例では `src/` とREADMEを管理し、環境固有の設定を含む `.env`、再生成できる成果物の `dist/`、実行時のログの `logs/` を除外します。実際にはディレクトリ名だけでなく、[ファイルの役割](#file-selection)に基づいて選定します。

まず、現在のファイルの状態を表示します。

```powershell
git status --short --untracked-files=all --ignored
```

次にテキストエディタでプロジェクト直下に `.gitignore` を作成します。既にファイルが存在する場合は既存の規則を確認し、必要な規則を追加します。ファイル名を `.gitignore.txt` にはしません。

```gitignore
/.env
/dist/
/logs/
```

保存後、同じ状態確認コマンドを実行します。

```powershell
git status --short --untracked-files=all --ignored
git check-ignore -v .env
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

`??` は未追跡のファイル、`!!` は除外されたファイルです。`git check-ignore -v` は該当する除外規則と記述場所を表示します。

### 4. コミットの作成 {#commit}

コミットとは、選択したファイルの状態をGitリポジトリに記録する操作です。

#### コミット作成者の設定

現在の作成者情報を確認します。

```powershell
git config --get user.name
git config --get user.email
```

未設定の場合、またはこのプロジェクト専用の情報を使用する場合は、名前とメールアドレスを自身のものに置き換えて設定します。

```powershell
git config --local user.name "Your Name"
git config --local user.email "your-email@example.com"
```

GitHub上で自身のアカウントとコミットを関連付けるには、GitHubで確認済みのメールアドレス、またはGitHubが発行した自身のnoreplyメールアドレスを指定します。個人アカウントのプロフィール画像から `Settings` → `Emails` を開いて確認します。

`--local` は現在のリポジトリだけに適用する設定です。全ローカルリポジトリの既定値を設定する場合は `--global` を使用します。作成者情報はGitHubへのログイン情報とは異なります。

#### ファイルをステージングしてコミットする

ステージングとは、次のコミットに含めるファイルの状態を準備する操作です。

```powershell
git add --all
git diff --cached --name-status
git diff --cached
```

ファイル一覧と内容を確認します。第3節の例では次の一覧になることを確認します。

```text
A   .gitignore
A   README.md
A   src/app.txt
```

`A` は追加を意味します。バイナリはテキスト差分だけでは内容を確認できないため、対象ファイル自体も確認します。意図しない未追跡ファイルを追加した場合は、そのパスを指定してステージングから外し、必要に応じて除外規則を見直します。初回コミット前の未追跡ファイル `local.txt` を誤って追加した例は次のとおりです。

```powershell
git rm --cached -- local.txt
```

この操作はインデックスから指定ファイルを外すもので、通常の作業ファイルは残ります。

登録する内容が確定したら最初のコミットを作成します。

```powershell
git commit -m "Initial commit"
git status -sb
git rev-parse HEAD
```

コミットが成功し、コミットIDが表示されることを確認します。登録予定の変更が残っていないことも確認します。

### 5. GitHubリポジトリの作成 {#create-repository}

1. GitHubへログインし、[新規リポジトリ作成画面](https://github.com/new)を開きます。画面右上のプラスメニューから `New repository` を選択しても同じ画面に進みます。
2. 以下の表に従って設定します。既存Gitリポジトリの場合は、第13節で確認したハッシュ形式を選択してください。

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
   | Hash algorithm（ハッシュアルゴリズム） | SHA-1（既存Gitリポジトリの場合は同じ形式） |

   | 公開範囲 | 選択する条件 |
   | --- | --- |
   | Public | ソースコードを一般に公開する場合 |
   | Private | アクセスを許可した主体だけで管理する場合 |

   公開範囲とライセンスによる利用許諾は別の設定です。READMEなどの初期ファイルは追加しません。[空のリポジトリを作成する理由](#empty-repository)は第11節で説明します。Copilotによる初期ファイルの生成も使用しません。

3. `Create repository` をクリックし、空のリポジトリの `Quick setup` が表示されることを確認します。

### 6. リモートの登録 {#remote}

1. GitHubの `Quick setup` で `HTTPS` を選択し、URLの横のコピーアイコンをクリックします。
2. PowerShellでプロジェクトのルートにいることを確認し、コピーしたURLに置き換えて実行します。

   ```powershell
   git remote add origin https://github.com/your-account/my-project.git
   git remote -v
   ```

   リモートとは接続先の定義で、`origin` はその名前です。ここではGitHubの所有者を `your-account` としています。表示された `fetch` と `push` のURLが作成したリポジトリを指していることを確認します。

   既存のリモートがある場合は、同じ名前を重複登録せず、[第14節](#existing-remote)の手順を使用します。

### 7. GitHubへのPushと認証 {#push}

#### Git Credential Managerの準備

既にGitHub CLIやSSHで認証を設定している場合は、その方式と接続URLを一致させて使用します。ここではHTTPSとGCMを使用します。

PowerShellで次のコマンドを実行します。

```powershell
git credential-manager --version
git config --show-origin --get-all credential.helper
```

GCMのバージョンが表示され、資格情報ヘルパーとして `manager` またはGCMの実行ファイルを指す設定が存在することを確認します。コマンドが存在しない場合は、[GCMの公式導入手順](https://github.com/git-ecosystem/git-credential-manager/blob/main/docs/install.md)に従って導入します。GCMが導入済みで、ほかのヘルパーを使用する設定がなく、まだ構成していない場合は次のコマンドで構成します。

```powershell
git credential-manager configure
git config --show-origin --get-all credential.helper
```

既存の資格情報ヘルパーやURL別の認証設定がある場合は、[Gitの資格情報ヘルパー仕様](https://git-scm.com/docs/gitcredentials)と照合し、使用する認証方式を確定してから進みます。

#### 初回Push

```powershell
git push -u origin main
```

1. 認証済みでない場合、GCMから求められるブラウザ認証を選択します。
2. ブラウザに表示されるGitHubのログイン画面で、作成したリポジトリへの書き込み権限を持つアカウントでログインします。OAuthアプリの認可や二要素認証が求められた場合は、その画面の指示に従います。
3. 認証後はPowerShellに戻り、Pushが成功して `main` がリモートに作成されたことを確認します。既に有効な資格情報がある場合は、認証画面が表示されないことがあります。

   GCMはWindowsの資格情報マネージャーに資格情報を保存し、後続のGit操作で再利用します。GitHubアカウントの通常のパスワードはGitのHTTPS認証に使用できません。

   `-u` は上流ブランチ（ローカルブランチが追跡するリモートブランチ）を設定するオプションです。この例では `origin/main` が設定されます。既存の上流設定を維持したい場合は[第14節](#existing-remote)に従います。

   参照：[GitHubの資格情報管理（Windows）](https://docs.github.com/en/get-started/git-basics/caching-your-github-credentials-in-git?platform=windows)、[git push](https://git-scm.com/docs/git-push)

### 8. 登録結果の確認 {#verify}

PowerShellで対象ブランチのコミットIDを比較します。第1部の例では `origin` と `main` を使用します。第3部から進んだ場合は、実際に使用したリモート名とブランチ名を指定してください。

```powershell
$remote = "origin"
$branch = "main"
git remote -v
git branch -vv
git rev-parse $branch
git ls-remote --exit-code $remote "refs/heads/$branch"
```

`git rev-parse` が返したIDと、`git ls-remote` の出力の先頭のIDが一致していることを確認します。`git ls-remote` はリモートへ問い合わせるコマンドです。取得用URLと送信用URLが異なる設定では、実際の送信先URLを `git ls-remote` に指定して比較します。

続いてGitHubで作成したリポジトリの `Code` タブを開き、次の項目を確認します。

- ブランチ選択欄で登録したブランチを選択できること。
- 第3節の例では `.gitignore`、README.md、src/app.txtが存在し、.env、dist/、logs/が存在しないこと。
- 最新コミットがローカルの対象コミットと一致すること。
- リポジトリの公開範囲が意図したPublicまたはPrivateであること。

未コミットの変更と除外対象は、登録したコミットの内容には含まれません。

## 第2部　各操作の意味と設定理由

### 9. ローカルからGitHubへ反映される仕組み {#mechanism}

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

`git add --all` は未追跡ファイルの追加だけでなく、追跡済みファイルの変更・削除もステージングします。一部の変更だけを含める場合は `git add -- README.md` のようにパスを指定します。

### 10. 管理対象ファイルの選定基準 {#file-selection}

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

第3節の `/.env` はルート直下の.envに一致します。`/dist/` はルート直下のdistディレクトリに一致します。先頭のスラッシュがルート基準、末尾のスラッシュがディレクトリを表します。

.gitignoreは未追跡ファイルの除外規則です。既に追跡しているファイルや過去のコミットから内容を消すものではありません。例えば.envを過去にコミットした後で除外規則を追加しても、Pushするコミットから自動的には消えません。Gitで管理済みの場合は[第13節](#existing-git)の確認が必要です。

#### ファイルサイズの制限

| 操作・サイズ | GitHubでの扱い |
| --- | --- |
| Gitで50 MiBを超えるファイルを登録 | 警告（サイズに関する警告だけでは拒否されない） |
| Gitで100 MiBを超えるファイルを登録 | 拒否 |
| ブラウザでファイルを登録 | 1ファイルにつき25 MiBまで |

通常のGitで登録できないサイズのファイルを追跡する場合はGit LFS（Large File Storage）、配布用の大容量成果物にはGitHub Releasesという別の方式があります。これらの構成手順は本記事では扱いません。

参照：[gitignore](https://git-scm.com/docs/gitignore)、[GitHubの大容量ファイルの制限](https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-large-files-on-github)

### 11. 空のリポジトリを作成する理由 {#empty-repository}

| GitHub側の初期設定 | 初回Push時の状態 |
| --- | --- |
| 初期ファイルなし | リモートにコミットがないので、ローカルのコミットを起点にできる |
| README・.gitignore・ライセンスなどを追加 | リモートにも独立した初期コミットが作られる |

例えばローカルとGitHubの両方でそれぞれ初期コミットを作成すると、同じ名前のブランチへPushしても、リモート側の初期コミットがローカル側の祖先に含まれません。通常のPushでは、そのリモートコミットを失う更新が拒否されます。同名ファイルが存在するかどうかだけで決まるのではありません。

READMEなどを使用しないという意味ではなく、必要なファイルはローカルでコミットし、そのコミットをGitHubへ登録します。

### 12. リモートと上流ブランチの違い {#upstream}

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

## 第3部　条件によって異なる登録手順

### 13. 既にGitで管理している場合 {#existing-git}

既存のGitリポジトリを再初期化したり、ブランチ名を一律にmainへ変更したりする必要はありません。

1. プロジェクトのルートで次のコマンドを実行します。

   ```powershell
   git branch --show-current
   git status -sb
   git rev-parse --show-object-format
   git remote -v
   git branch -vv
   ```

   現在のブランチ、作業ツリーの状態、ハッシュ形式、リモート、上流設定を確認します。例では既存ブランチを `main` とします。別の名前なら以降のコマンドもその名前に置き換えます。

   `git branch --show-current` の出力が空の場合はDetached HEAD（ブランチ名ではなく特定のコミットを直接選択した状態）です。そのコミットを登録する目的なら、未使用のブランチ名を指定して作成します。

   ```powershell
   git switch -c import-project
   ```

   既存ブランチを登録する目的なら `git switch main` など、対象ブランチへ切り替えます。切り替えで現在の未コミット変更と競合する場合は先にその変更の扱いを確定します。

2. [第3節](#ignore)と[第10節](#file-selection)に従って除外規則と管理対象を確認します。追跡済みのファイル一覧は次のコマンドで表示します。

   ```powershell
   git ls-files
   git ls-tree -r --name-only HEAD
   ```

   まだコミットがない場合はHEADを指定するコマンドを省略します。既存コミットを送る場合は、そのコミットから参照される過去の内容も登録対象になることに注意してください。秘密情報や登録対象外のデータが既存コミットに含まれている場合は、本記事の適用範囲外です。そのままPushしません。

3. 未コミットの変更を登録する必要がある場合は[第4節](#commit)の作成者情報とステージング手順を使用し、実際の変更に対応するメッセージでコミットします。登録対象が既にコミットされていれば追加コミットは不要です。
4. `git remote -v` の結果から、目的のGitHubリポジトリへ接続済みかを確認します。接続済みなら新規作成・追加登録は不要です。空の接続先なら第5手順へ進み、既に運用中なら[第16節](#update)を使用します。未接続で新規登録する場合は[第5節](#create-repository)で空のリポジトリを作成し、確認したハッシュ形式と同じ形式を選択します。
5. リモートが未登録なら[第6節](#remote)でoriginを追加します。別のリモートが登録済みなら[第14節](#existing-remote)へ進みます。目的の空のGitHubリポジトリへ接続済みの場合も含め、[第7節](#push)で実際のリモート名とブランチ名を指定してPushします。既存の上流を維持する場合は `-u` を付けません。
6. [第8節](#verify)で実際のリモート名とブランチ名を指定し、登録結果を確認します。

#### ハッシュ形式による違い

| ローカルの形式 | GitHubのWeb画面での新規作成 | GitHub CLIのrepo create |
| --- | --- | --- |
| SHA-1 | 対応 | 対応 |
| SHA-256 | 対応（パブリックプレビュー） | SHA-256を指定するオプションなし |

2026年12月9日時点の[GitHub公式仕様](https://docs.github.com/en/repositories/creating-and-managing-repositories/about-repositories#about-sha-256-repositories)では、ハッシュ形式の異なるリポジトリ間でPush・Fetchはできません。作成後の形式変更もできません。そのため、既存のSHA-256リポジトリを登録する場合はブラウザでSHA-256を選択して作成し、対応するGitクライアントで登録します。GitHub CLIの代替手順はSHA-1を対象とします。

#### 追加で登録するブランチやタグ

mainへのPushだけでは他のローカルブランチやタグがすべて登録されるわけではありません。別のブランチやタグも登録する場合は対象を確認して指定します。例えば既存のdevelopブランチとv1.0.0タグをoriginへ登録する場合は次のとおりです。

```powershell
git push origin develop
git push origin refs/tags/v1.0.0
```

既存の上流設定を変更しないよう、ここでは `-u` を付けていません。

GitHub側で既定ブランチを変更する必要があり、複数のブランチが存在する場合は、管理権限を持つアカウントで対象リポジトリの `Settings` を開きます。`Default branch` の現在のブランチ名の横にある変更アイコンを選び、ブランチのドロップダウンから目的の名前を選択します。`Update` → `I understand, update the default branch` の順に確定し、設定値とCodeタブの初期表示を確認します。既定ブランチが一つしかない場合は切り替え操作は不要です。

参照：[GitHubの既定ブランチの変更](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-branches-in-your-repository/changing-the-default-branch)

### 14. 既存のリモートがある場合 {#existing-remote}

第13節でローカルの対象コミットが確定し、第5節で新しい空のGitHubリポジトリを作成済みであることを前提とします。既存の接続先が目的のGitHubリポジトリを指す場合は追加・変更は不要です。未認証の場合は[第7節の認証手順](#push)に従います。

#### 既存の接続先を維持してGitHubを追加する

1. `git remote -v` と `git branch -vv` で接続先と上流を確認します。
2. 未使用のリモート名を指定してGitHubを追加します。

   ```powershell
   git remote add github https://github.com/your-account/my-project.git
   git remote -v
   ```

3. 既存の上流を維持する場合は `-u` を付けずにPushします。GitHubを新しい上流として扱う場合は `-u` を付けます。次の二つは選択肢であり、両方を順番に実行するものではありません。

   ```powershell
   git push github main
   ```

   または

   ```powershell
   git push -u github main
   ```

4. `git branch -vv` で上流の状態を確認し、[第8節](#verify)で `$remote = "github"`、`$branch = "main"`（実際のブランチ名）を指定して登録結果を確認します。

#### 既存の接続先をGitHubへ変更する

既存の接続先そのものを変更することが目的の場合のみ、リモート名を維持してURLを変更します。

```powershell
git remote set-url origin https://github.com/your-account/my-project.git
git remote -v
```

送信用URLが別に設定されており、送信先もGitHubへ変更する意図がある場合は、該当する送信用URLを指定して変更します。送信用URLが一つだけの場合の例です。

```powershell
git remote set-url --push origin https://github.com/your-account/my-project.git
git remote -v
```

取得用・送信用の両方が意図した接続先を示していることを確認します。複数URLの構成を使用している場合は、本例の対象外です。

`git push -u origin main` でGitHubのmainを上流とするよう登録し、[第8節](#verify)でoriginと実際のブランチ名を指定して確認します。既存の上流が別のリモートで、その設定を維持するなら `-u` は付けません。以前の接続先を引き続き利用する場合はURLを変更するのではなく、前項の追加登録方式を使用します。

参照：[GitHubのリモートリポジトリ管理](https://docs.github.com/en/get-started/git-basics/managing-remote-repositories)

### 15. GitHub CLIを使用する場合 {#github-cli}

GitHub CLI（`gh`）を使う場合は、GitHubのブラウザ画面でリポジトリを作成する代わりに、コマンドで作成・リモート登録を行います。ローカルのSHA-1リポジトリに登録対象のコミットが存在することが前提です。先に第2～4節、または第13節のコミット準備までを実施してください。SHA-256の場合は[第13節](#existing-git)のブラウザ方式を使います。

1. [GitHub CLI公式サイト](https://cli.github.com/)から導入し、PowerShellでログインします。

   ```powershell
   gh auth login --hostname github.com --git-protocol https --web
   gh auth status --hostname github.com
   ```

   ブラウザで認証し、対象リポジトリを作成できるアカウントであることを確認します。Gitの認証にもGitHub CLIを使用する場合はログイン時にその選択を行います。既にログインしていてGitの認証にCLIを使用する設定が未構成の場合は、`gh auth setup-git --hostname github.com` で資格情報ヘルパーを構成します。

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
   git push github main
   ```

3. [第8節](#verify)の確認操作を実行します。リモート名とブランチ名は実際の値を指定します。

   ブラウザ方式では作成画面で設定を確認しながらリポジトリを作成でき、GitHub CLI方式ではリポジトリ作成とリモート登録をコマンドで実行できます。既にGitHub CLIを使用している場合や、作成操作をコマンドラインに統一したい場合に後者を選択します。

   認証方式については、GCMとGitHub CLIはいずれもHTTPSの資格情報を管理します。アクセストークンを手動入力するHTTPS認証やSSH鍵を使用する方式もありますが、その初期設定手順は本記事の対象外です。

   参照：[gh auth login](https://cli.github.com/manual/gh_auth_login)、[gh auth setup-git](https://cli.github.com/manual/gh_auth_setup-git)、[gh repo create](https://cli.github.com/manual/gh_repo_create)

## 第4部　登録後の操作

### 16. 登録後の更新手順 {#update}

初回Push以降はGitの再初期化もリモートの再登録も不要です。現在のブランチがmainで、originへの直接Pushが許可され、リモートの変更を取り込む必要がない場合は次のように更新します。

```powershell
git status -sb
git add --all
git diff --cached
git commit -m "Update project files"
git push origin main
```

コミットメッセージは実際の変更内容に置き換えます。複数リモートを使う場合も送信先を明示します。変更対象が既にコミット済みならコミットは不要です。

他のPCや開発者による変更がある場合は、その変更を取り込んでから更新します。Pull Requestを使用する運用や読み取り専用ブランチの設定については、[GitHubでmainブランチを読み取り専用にする方法]({% post_url 2026-12-07-github-main-read-only %})を参照してください。

### 17. エラーが発生した場合の対応 {#errors}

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

## まとめ

Gitで未管理のプロジェクトは、Gitを初期化し、管理対象を選定してコミットを作成し、同じハッシュ形式の空のGitHubリポジトリへPushします。既にGitで管理している場合は初期化を省略し、既存コミットとリモートの設定に応じて手順を選択します。

接続先を追加する場合は、上流ブランチも変更するかどうかを区別してPushします。最後に、ローカルとGitHubの対象コミットID、登録ファイル、公開範囲を照合することで登録結果を確認します。

## 参考資料

2026年12月9日時点の公式資料に基づく説明です。記事中のプロジェクト構成、コマンドの期待出力、エラー一覧は説明用の例です。GitHubの実際の新規リポジトリ作成・ブラウザ認証を記録した操作ログではありません。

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
- [Git — git-status](https://git-scm.com/docs/git-status)
- [Git — git-commit](https://git-scm.com/docs/git-commit)
- [Git — git-check-ignore](https://git-scm.com/docs/git-check-ignore)
- [Git — gitignore](https://git-scm.com/docs/gitignore)
- [Git — git-remote](https://git-scm.com/docs/git-remote)
- [Git — git-push](https://git-scm.com/docs/git-push)
- [Git — git-ls-remote](https://git-scm.com/docs/git-ls-remote)
- [GitHub CLI — gh repo create](https://cli.github.com/manual/gh_repo_create)
- [Git Credential Manager — Installation](https://github.com/git-ecosystem/git-credential-manager/blob/main/docs/install.md)
