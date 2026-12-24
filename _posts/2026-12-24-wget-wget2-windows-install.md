---
title: WindowsにGNU WgetとGNU Wget2をインストールする方法
date: 2026-12-24 12:32:00 +0900
description: WindowsにGNU WgetとGNU Wget2を導入し、実際のファイル取得まで確認します。WinGetと実行ファイルの直接取得の違い、両ツールの選び方も解説します。
categories:
  - 開発環境・開発ツール
tags:
  - GNU Wget
  - GNU Wget2
  - Windows
  - WinGet
---

WindowsでGNU WgetやGNU Wget2を使うには、WinGet（Windowsのパッケージ管理ツール）で、必要な方をインストールします。以下はx64（64ビットIntel・AMD）環境での新規導入用コマンドです。どちらも必要な場合は両方を実行します。

GNU Wgetを導入する場合：

```powershell
winget install --id JernejSimoncic.Wget --exact --source winget
```

GNU Wget2を導入する場合：

```powershell
winget install --id GNU.Wget2 --exact --source winget
```

GNU WgetとGNU Wget2は、どちらもURLを指定してファイルやWebページを取得するツールです。既存の手順やスクリプトがWgetを指定している場合やFTPでファイルを取得する場合はGNU Wgetを選びます。HTTP・HTTPSによる複数ファイルの並行取得やHTTP/2を利用したい場合はGNU Wget2を選びます。通常のHTTPSによる単一ファイルの取得であれば、どちらでも目的を達成できます。両方をインストールしても、それぞれ独立したコマンドとして使用します。

この記事では、すでにWinGetを利用している読者向けの[基本手順](#winget-install)を最初に解説します。WinGetに管理させず、実行ファイルの配置先を自分で決める場合は、[配布元から直接取得する手順](#manual-install)を利用します。Wgetの使い方全般ではなく、Windows上での導入とファイル取得の確認を対象とします。

## WinGetでインストールする基本手順
{: #winget-install}

### 1. 必要なツールをインストールする

PowerShellを開き、導入するツールに対応するコマンドを実行します。

GNU Wget：

```powershell
winget install --id JernejSimoncic.Wget --exact --source winget
```

GNU Wget2：

```powershell
winget install --id GNU.Wget2 --exact --source winget
```

| 指定 | 意味 |
| --- | --- |
| `install` | 指定したパッケージをインストールする |
| `--id` | パッケージの識別子を指定する |
| `--exact` | 識別子を完全一致で照合する |
| `--source winget` | WinGetのコミュニティリポジトリを取得元に指定する |

[WinGetのinstallコマンド](https://learn.microsoft.com/ja-jp/windows/package-manager/winget/install)は、バージョンを指定しない場合に、取得元で利用できる最新バージョンを選択します。名称だけで検索すると別のパッケージが候補に含まれるため、ここでは識別子と取得元を指定しています。

2026年12月24日に確認したWinGetの登録情報は次のとおりです。表のバージョンは確認日時点の登録内容であり、コマンドで固定するバージョンではありません。

| 製品 | WinGetの識別子 | 登録バージョン | 対応する実行ファイル |
| --- | --- | --- | --- |
| GNU Wget | `JernejSimoncic.Wget` | [1.25.0](https://github.com/microsoft/winget-pkgs/blob/master/manifests/j/JernejSimoncic/Wget/1.25.0/JernejSimoncic.Wget.installer.yaml) | `wget.exe`（x86・x64） |
| GNU Wget2 | `GNU.Wget2` | [2.2.1](https://github.com/microsoft/winget-pkgs/blob/master/manifests/g/GNU/Wget2/2.2.1/GNU.Wget2.installer.yaml) | `wget2.exe`（x64） |

GNU Wgetのパッケージは、Jernej Simončičが公開しているWindows向けビルドを取得します。GNU Wget2のパッケージは、Wget2の開発者がGitHubで公開しているリリースの実行ファイルを取得します。両方とも、登録情報の `InstallerType` は `portable` です。これはインストーラーを起動する形式ではなく、実行ファイルを配置して使用する形式を表します。

WinGetは配布元から実行ファイルを取得し、登録情報に記載されたSHA-256（ファイルの内容を照合するための値）と比較します。その後、管理用のディレクトリにファイルを配置し、Windowsのコマンド検索に必要な登録を行います。利用者が実行ファイルを手動で探して配置する必要はありません。

同意や権限の確認が表示された場合は、内容を確認して承認する場合に処理を続行してください。インストールの成功が表示されたら、次の手順に進みます。パッケージが取得できない場合や、対応する実行ファイルが選択されない場合は、インストールは成立していません。

### 2. インストールしたツールの起動を確認する
{: #verify-command}

起動中のPowerShellを終了し、新しくPowerShellを開きます。導入したツールに対応するコマンドだけを実行してください。

```powershell
wget.exe --version
```

```powershell
wget2.exe --version
```

`--version` は起動したプログラムの製品名やバージョンを表示します。ファイルを取得する操作ではありません。GNU Wgetでは `GNU Wget`、GNU Wget2では `GNU Wget2` に続いてバージョン番号が表示されることを確認します。番号は実際に導入したバージョンによって変わります。

ここで新しいPowerShellを開くのは、インストール後のPATH（実行ファイルを名前で検索するディレクトリの一覧）を読み込むためです。インストール前から起動しているプロセスには、変更後のPATHが反映されていない場合があります。

Windows PowerShell 5.1では、`wget` がPowerShellの `Invoke-WebRequest` を呼び出す別名として定義されています。[MicrosoftのInvoke-WebRequestの説明](https://learn.microsoft.com/ja-jp/powershell/module/microsoft.powershell.utility/invoke-webrequest?view=powershell-5.1)と[コマンドの優先順位](https://learn.microsoft.com/ja-jp/powershell/module/microsoft.powershell.core/about/about_command_precedence)にあるように、同名の別名は実行ファイルより先に選ばれます。この記事では `wget.exe` と拡張子まで指定し、GNU Wgetの実行ファイルを起動します。PowerShellの別名を削除したり変更したりする必要はありません。

### 3. 実際にファイルを取得する
{: #verify-download}

バージョン表示だけではネットワークからファイルを取得できることまでは確認できません。ここでは[IANAが例示用に提供しているドメイン](https://www.iana.org/help/example-domains)のWebページを、HTMLファイルとして保存します。

PowerShellの作業ディレクトリには、書き込み可能な任意のフォルダーを使用します。以下の出力ファイルが存在しない状態で、導入した方のコマンドを実行します。両方を導入した場合は、比較のために両方を実行しても構いません。

GNU Wgetの場合：

```powershell
wget.exe --output-document=wget-example.html https://example.com/
```

GNU Wget2の場合：

```powershell
wget2.exe --output-document=wget2-example.html https://example.com/
```

`https://example.com/` は両方に共通する取得先です。`--output-document`（短縮形は `-O`）は保存するファイル名を指定します。これを指定するとURLからファイル名を決める必要がなく、指定した名前で結果を確認できます。既存のファイルを指定すると上書きされるため、ここでは新しい名前を使います。[GNU Wget 1.25.0のマニュアル](https://eternallybored.org/misc/wget/1.25.0/wget.man.html)と[GNU Wget2 2.2.1のコマンド資料](https://github.com/rockdaboot/wget2/blob/v2.2.1/docs/wget2.md)に、両方のオプションが記載されています。

実行後、エラーなく取得が終了し、作業ディレクトリに対応する `wget-example.html` または `wget2-example.html` が作成されていることを確認します。ファイルをブラウザで開き、Example Domainのページが表示されれば、取得と保存の両方を確認したことになります。

バージョン情報が表示され、Webページの取得と保存が成功すれば、そのツールの導入と基本動作の確認は完了です。以下の章は、別の導入経路を選ぶ場合や両製品の違いを確認する場合の説明です。

---

## WinGetと実行ファイルの直接取得の違い
{: #installation-methods}

WinGetと直接取得は、同じWindows向け実行ファイルを利用する導入経路です。WinGetにファイルの取得、配置、コマンドの登録を任せる場合は[基本手順](#winget-install)を選びます。保存先を自分で管理し、配置した特定の実行ファイルを直接起動する場合は[直接取得](#manual-install)を選びます。どちらか一方で導入すれば、もう一方を実行する必要はありません。

| 比較項目 | WinGet | 直接取得 |
| --- | --- | --- |
| 配布物の選択 | パッケージIDと登録情報で選ぶ | 配布元の一覧から自分で選ぶ |
| 配置先 | WinGetが管理するディレクトリ | 自分で指定するディレクトリ |
| コマンドの登録 | WinGetが行う | パスを直接指定する場合は不要 |
| 更新 | WinGetで対象パッケージを指定する | 新しい配布ファイルを自分で取得する |

[WinGetのポータブルアプリケーションの説明](https://github.com/microsoft/winget-pkgs/blob/master/doc/FAQ.md#how-do-portable-applications-get-installed)によると、WinGetは実行ファイルの配置とコマンド検索用の設定を担当します。例えばユーザー単位の標準的な配置先は `%LOCALAPPDATA%\Microsoft\WinGet\Packages` 配下です。`%LOCALAPPDATA%` は現在のWindowsユーザーのローカルアプリケーションデータ用ディレクトリを表します。登録方式によって、PATHにはコマンドへのリンクを置くディレクトリ、または実行ファイルの配置先が追加されます。

一方、直接取得した実行ファイルにはWinGetによる管理情報やコマンドの登録は作成されません。ファイルを置いただけでもパスを指定して起動できるため、PATHの変更は必須ではありません。

同じ製品・バージョンの同一実行ファイルであれば、導入経路そのものによってダウンロード機能が変わるわけではありません。パッケージ登録と配布元の更新時期が異なる場合は、取得されるバージョンが異なることがあります。

## 配布元から実行ファイルを直接取得する場合
{: #manual-install}

ここでは保存先を `C:\MyWork\Software` 配下に指定する例を使用します。WinGetの代わりにこの方法を選んだ製品だけを導入します。

### GNU Wgetを直接取得する
{: #manual-wget}

1. Jernej Simončičの[Windows binaries of GNU Wget](https://eternallybored.org/misc/wget/)を開きます。
2. 配布一覧で使用するPCに対応する列を選びます。確認日時点の1.25.0ではx86とx64の両方に `ZIP` と `EXE` があり、ARM64向けのファイルは掲載されていません。x64のPCでコマンド本体だけを利用する場合は、1.25.0のx64列の `EXE` を選びます。
3. 取得した `wget.exe` を `C:\MyWork\Software\Wget` に配置します。フォルダーがなければ作成します。

配布元は実行ファイルに必要なライブラリを組み込んでいるため、`wget.exe` 単体で利用できると説明しています。ZIPには説明資料なども含まれるため、それらも保存したい場合はZIPを選び、展開した中の `wget.exe` を使用します。EXEはセットアップ用のインストーラーではなく、GNU Wgetそのものです。

PowerShellで配置した実行ファイルを起動します。

```powershell
& 'C:\MyWork\Software\Wget\wget.exe' --version
```

`&` はPowerShellで後続のパスにあるプログラムを実行する演算子です。`--version` は製品名とバージョンの確認に使用します。`GNU Wget` が表示されれば、指定した実行ファイルが起動しています。

同じ実行ファイルで取得を確認します。作業ディレクトリに `wget-example.html` が存在しない状態で実行してください。

```powershell
& 'C:\MyWork\Software\Wget\wget.exe' --output-document=wget-example.html https://example.com/
```

この操作は実行ファイルの配置先ではなく、PowerShellの現在の作業ディレクトリに `wget-example.html` を保存します。取得が終了し、ファイルをブラウザで開いてExample Domainのページが表示されれば、直接取得による導入確認は完了です。

### GNU Wget2を直接取得する
{: #manual-wget2}

1. [GNU Wget2のリリース一覧](https://gitlab.com/gnuwget/wget2/-/releases)を開きます。確認日時点でWinGetに登録されている2.2.1のWindows向け実行ファイルは、[開発者のGitHubリリース](https://github.com/rockdaboot/wget2/releases/tag/v2.2.1)の `Assets` にも掲載されています。
2. 2.2.1のx64向け実行ファイル `wget2.exe` を取得します。`.tar.gz` はソースコードのアーカイブ、`.sig` は署名ファイルであり、Windowsで起動する実行ファイルではありません。
3. `C:\MyWork\Software\Wget2` に `wget2.exe` を配置します。フォルダーがなければ作成します。

PowerShellから配置したファイルを直接起動します。

```powershell
& 'C:\MyWork\Software\Wget2\wget2.exe' --version
```

`GNU Wget2` とバージョン番号が表示されることを確認します。続けて、作業ディレクトリに `wget2-example.html` が存在しない状態で実行します。

```powershell
& 'C:\MyWork\Software\Wget2\wget2.exe' --output-document=wget2-example.html https://example.com/
```

`--output-document` で指定したファイルは、PowerShellの現在の作業ディレクトリに保存されます。取得が終了し、ファイルをブラウザで開いてExample Domainのページが表示されれば、直接取得による導入確認は完了です。

どちらの製品も、実際の配置先が例と異なる場合は、引用符内のパスを置き換えます。パスを指定して起動する限り、手動でPATHを編集する必要はありません。

## GNU WgetとGNU Wget2の違いと選び方
{: #wget-comparison}

GNU Wgetは従来の `wget` を使用するスクリプトやFTPによる取得に向いています。GNU Wget2はHTTP・HTTPSによる取得において、複数のファイルを並行して取得したり、対応する構成でHTTP/2を利用したりする場合に選びます。両製品はWebページを保存する機能を共有しますが、Wget2はWgetの単なるバージョンアップではなく、別の実行ファイルとして導入します。

[GNU Wget2 2.2.1のREADME](https://github.com/rockdaboot/wget2/blob/v2.2.1/README.md)には、Wget2が新たに設計された後継製品であり、並行接続やHTTP/2などを利用することが記載されています。

| 比較項目 | GNU Wget | GNU Wget2 |
| --- | --- | --- |
| Windowsでの実行ファイル名 | `wget.exe` | `wget2.exe` |
| HTTP・HTTPSによる取得 | 対応 | 対応 |
| FTP・FTPSによる取得 | 対応 | 未対応 |
| HTTP/2 | 未対応 | 対応（ビルドの構成による） |
| 複数ファイルの並行取得 | 単一のWgetプロセスでは順次取得 | 複数の取得を並行して処理する |

HTTP/2は、1つの接続で複数の要求・応答を並行して扱えるHTTPの仕様です。Wget2は並行接続も利用するため、例えば複数の画像ファイルを取得する場面では、ある画像の受信完了を待たずに別の画像の取得を進められます。実際の時間差は、取得対象、サーバー側の対応、通信条件によって変わります。単一のHTMLファイルを取得するだけであれば、常にWget2の方が速いという意味ではありません。

FTP・FTPSはHTTPとは異なる通信方式です。GNU Wgetの対応機能は[GNU Wgetのマニュアル](https://eternallybored.org/misc/wget/1.25.0/wget.man.html)に記載されています。GNU Wget2では[FTP・FTPS対応が開発課題](https://gitlab.com/gnuwget/wget2/-/issues/3)となっており、WinGetのパッケージ情報に `ftp` が記載されていても、それだけで実行ファイルがFTPに対応するわけではありません。

例えば[基本動作の確認](#verify-download)で使用した `https://example.com/` の取得では、両方が同じURLへアクセスし、指定されたHTMLファイルを作成します。保存名の違いはコマンドで指定した名前の違いであって、製品の機能差ではありません。反対に取得先がFTPのURLであれば、Wget2ではその通信方式を扱えないため、GNU Wgetを選びます。

既存のWget用スクリプトでは、実行ファイル名だけでなくオプションや通信方式が一致することも必要です。Wget2を導入しただけでWget用のスクリプトがそのまま実行できるとは限りません。両方の製品が必要なら、`wget.exe` と `wget2.exe` を使い分けます。

## 開発プロジェクトでの利用例

例えば、開発プロジェクトの動作確認に使うHTMLファイルを外部から取得するとします。作業ディレクトリをプロジェクト内のテスト用フォルダーとし、出力先の `sample.html` が存在しない状態から実行します。

既存の作業手順がGNU Wgetを指定している場合は、次のコマンドを使います。

```powershell
wget.exe --output-document=sample.html https://example.com/
```

新規の手順でGNU Wget2を採用する場合は、代わりに次のコマンドを使います。

```powershell
wget2.exe --output-document=sample.html https://example.com/
```

これはどちらか一方を選ぶ例です。両方とも同じ場所に同じ名前のHTMLファイルを保存するため、続けて実行すると先に取得したファイルを上書きします。取得が終了して `sample.html` をブラウザで開ければ、ファイルを使用する次の作業へ進めます。

WinGetで導入しておけば、プロジェクトごとに実行ファイルをコピーする必要はありません。手動で配置した実行ファイルを使う場合は、[GNU Wgetの直接取得手順](#manual-wget)または[GNU Wget2の直接取得手順](#manual-wget2)と同じように、コマンド名の代わりに実行ファイルのパスを指定します。例示用のURLは動作確認のためのものであり、実際のプロジェクトでは必要な配布ファイルのURLと保存名を指定します。

## まとめ

WindowsでGNU WgetとGNU Wget2を導入する場合、WinGetを使用すれば取得先と実行ファイルの配置・登録を管理できます。特定の保存場所から直接起動したい場合は、配布元からWindows向けのEXEを取得します。

両製品で共通するHTTPSによるファイル取得は、どちらでも目的を達成できます。既存のWget用スクリプトやFTPが必要であればGNU Wgetを、HTTP/2や複数ファイルの並行取得が必要であればGNU Wget2を選びます。インストール後は、必要な方のバージョン表示と実際のファイル取得・保存を確認すれば導入完了です。
