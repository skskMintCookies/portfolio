---
title: WindowsにPython Install Managerを使用してPythonをインストールする方法
date: 2026-12-26 00:00:00 +0900
description: WinGetでPython Install Managerを導入し、Python本体のインストール、バージョンの選択、プロジェクトごとの利用、更新を行う方法を解説します。
categories:
  - 開発環境・開発ツール
tags:
  - Python
  - Python Install Manager
  - Windows
  - WinGet
---

WindowsでPythonを新規に導入するには、WinGetでPython Install Managerをインストールし、続いて管理ツールのコマンドでPython本体を導入します。管理ツールはPython本体の取得、追加、更新、起動時のバージョン選択を担当します。

この記事では、WinGetを利用でき、Pythonをまだ導入していないWindows環境で、PowerShellからPython 3.15系をインストールします。2026年12月26日時点のPython 3.15.3と[Python Install Manager 26.5](https://www.python.org/downloads/release/pymanager-265/)の仕様に基づく手順です。複数のバージョンを追加・選択する方法は、[Pythonのバージョンを使い分ける](#multiple-versions)で説明しています。

## WinGetでインストールする基本手順
{: #winget-install}

### 1. Python Install Managerをインストールする

PowerShellで次のコマンドを実行します。

```powershell
winget install --exact --id 9NQ7512CXL7T --source msstore
```

WinGetはMicrosoft StoreからPython Install Managerを取得してインストールします。ここではPython本体のバージョンは指定しません。

| 指定 | 意味 |
| --- | --- |
| `install` | アプリをインストールする |
| `--exact` | 部分一致ではなく完全一致で検索する |
| `--id 9NQ7512CXL7T` | 検索対象をPython Install Managerの製品IDに限定する |
| `--source msstore` | 検索先をMicrosoft Storeに限定する |

製品名による検索ではなく製品IDと配布元を指定することで、対象をStore版のPython Install Managerに限定します。

製品IDは[Python Install Manager 26.5の配布ページ](https://www.python.org/downloads/release/pymanager-265/)で案内されています。オプションの仕様はMicrosoft Learnの[WinGetのinstallコマンド](https://learn.microsoft.com/ja-jp/windows/package-manager/winget/install)に記載されています。

利用規約が表示された場合は内容を確認し、同意してインストールを続けます。WinGetがインストールの成功を報告したら、PowerShellを開き直します。

### 2. 初回設定を確認する
{: #initial-configuration}

Python Install Managerの初回起動時には、設定確認が行われます。Python本体をインストールする前に設定を選ぶため、初回設定がまだ済んでいなければ、次のコマンドを実行します。

```powershell
py install --configure
```

`py` は管理ツールを起動するコマンドです。`install --configure` は通常のインストール処理ではなく、設定確認を実行します。既に確認を終えている場合は再実行する必要はありません。

確認項目に問題がなければ、設定変更の質問は表示されません。Python Install Manager 26.5で表示される主な質問と、この記事での選択は次のとおりです。

| 表示される質問 | 入力 | 選択理由 |
| --- | --- | --- |
| `Update setting now?`（Windowsの長いパスに関する設定） | `y` | ディレクトリ階層が深いPythonパッケージなどで、従来の260文字のパス長制限による問題を回避する |
| `Add commands directory to your PATH now?` | `n` | `python` と `py` で起動するため、追加のコマンド検索先は不要 |
| `Install CPython now?` | `n` | 次の手順で導入するPythonのバージョンを明示する |

Windowsの長いパスに関する設定を有効にすると、対応するアプリケーションが従来の260文字の制限を超えるファイルパスを扱えるようになります。この記事では、長いパスを必要とするパッケージのインストールなどで制限に達することを避けるため、`y` を選びます。管理者による承認を求められた場合は承認します。既に有効になっている場合は、この質問は表示されません。設定変更の確認が取れた場合は、残りの初回設定を終えてからWindowsを再起動し、PowerShellを開き直して次の手順に進みます。設定の詳細は[Removing the MAX_PATH limitation](https://docs.python.org/3.15/using/windows.html#removing-the-max-path-limitation)に記載されています。

PATHは、Windowsがコマンドの実行ファイルを検索するディレクトリの一覧です。`Add commands directory to your PATH now?` で `y` を選択すると、ユーザーのPATHに既定で `%LocalAppData%\Python\bin` が追加され、`python3.15.exe` などのバージョン付きコマンドを使用できるようになります。この変更を選んだ場合はPowerShellを開き直します。`n` を選んでも `python` や `py -V:3.15` による起動には影響しません。

`Install CPython now?` で `y` を選ぶと、管理ツールが既定のPythonを導入します。この記事では次の手順でバージョンを明示するため、`n` を選びます。既に目的のバージョンが導入されている場合は、追加インストールは不要です。

質問の文言と処理内容は[Python Install Manager 26.5の初回設定処理](https://github.com/python/pymanager/blob/138fa18ed8b1251b02b52d35a2b0140c768d6099/src/manage/firstrun.py#L329-L480)で確認できます。`Configuration checks completed.` と表示されれば確認処理は終了です。コマンドの起動に必要な実行エイリアス（Windowsがコマンド名とアプリを対応付ける機能）に関する問題が表示された場合は、正常な新規導入というこの記事の前提を満たしていません。

### 3. Python本体をインストールする
{: #install-python}

使用する系統が決まっている場合は `3.15`、修正版まで指定する必要がある場合は `3.15.3`、特定のバージョンを必要としない場合は `default` を選びます。`install` はPython本体をインストールする操作で、後続の値は配布元に登録されたPythonを選択するための識別子（タグ）です。次のうち、目的に合うコマンドを一つ使用します。

| コマンド | 選択条件 | 選択されるPythonの例 |
| --- | --- | --- |
| `py install default` | 既定の設定に従って導入したい | 3.15.3 |
| `py install 3.15` | 開発対象が3.15系を要求する | 3.15.3 |
| `py install 3.15.3` | 3.15.3が必要で、配布元に存在する | 3.15.3 |

2026年12月26日時点の配布内容と変更していない既定設定を想定すると、上記の各指定で同じ3.15.3が選択されます。将来3.16.0と3.15.4が配布された場合は、`default` が3.16.0、`3.15` が3.15.4を選ぶ一方、`3.15.3` は3.15.3を指定し続けます（いずれも必要な配布ファイルが利用できる新規導入の場合）。

`default` は管理ツールの既定バージョン設定に従う指定であり、設定を変えていなければ最新の安定版を選択します。この記事では3.15系を使用する例として、次のコマンドを実行します。

```powershell
py install 3.15
```

インストール対象は3.15系の標準版です。タグを指定しても、将来の修正版が自動で導入されるわけではありません。

Python本体が一つも存在しない場合は、通常の `python` コマンドでも、既定の自動導入設定によりPythonがインストールされます。この記事では導入するバージョンを明示するため、`py install` を使用します。

これらの選択規則は[Installing runtimes](https://docs.python.org/3.15/using/windows.html#installing-runtimes)と[Configuration](https://docs.python.org/3.15/using/windows.html#configuration)に記載されています。

### 4. インストール結果とPythonの実行を確認する
{: #verify-python}

目的のPythonが管理ツールに登録されていることを確認します。

```powershell
py list --only-managed
```

`list` は導入済みのPythonを一覧表示し、`--only-managed` は管理ツールがインストールしたものに限定します。

次は、既定の64ビット環境で3.15.3だけを導入した場合の説明用の出力例です。`Alias` 列のコマンド名は省略しています。表示形式は[26.5の一覧表示処理](https://github.com/python/pymanager/blob/138fa18ed8b1251b02b52d35a2b0140c768d6099/src/manage/list_command.py#L22-L105)、値は[3.15.3の公式配布データ](https://www.python.org/ftp/python/3.15.3/windows-3.15.3.json)に基づいており、Windows実機のログではありません。

```text
Tag           Name           Managed By  Version  Alias
3.15[-64]  *  Python 3.15.3  PythonCore  3.15.3   ...
```

| 表示項目 | 読み方 |
| --- | --- |
| `Tag` | 起動・管理対象を指定するためのタグ。`[-64]` は64ビット版を表し、既定の対象では指定を省略できる |
| `*` | バージョンを指定しない場合の既定の起動対象 |
| `Name` | Pythonの表示名 |
| `Managed By` | 配布元を識別する名称。`PythonCore` は標準版のPython |
| `Version` | 実際に導入されたバージョン |
| `Alias` | バージョン付きのコマンド名など。[初回設定](#initial-configuration)でPATHに登録済みであることを示す列ではない |

`--only-managed` を指定した一覧に3.15系の標準版があれば、管理対象として導入されています。`*` がその行に表示されていれば、バージョンを指定せず仮想環境も使用していない通常の起動では、そのPythonが選ばれます。[手順3](#install-python)で別のバージョンを選んだ場合は、その系統または修正版が表示されることを確認します。対象が表示されなければ導入は完了していません。

続いて、Pythonを起動してバージョンを確認します。

```powershell
python --version
```

`--version` は起動したPythonのバージョンを表示して終了します。例えば、3.15.3を導入して既定のPythonに選ばれている場合は、次のように表示されます。

```text
Python 3.15.3
```

次に、Pythonでコードを実行します。

```powershell
python -c "print('Hello, Python!')"
```

`-c` は後続の文字列をPythonコードとして実行するオプションです。`print` は指定した文字列を画面に表示します。Pythonファイルを作成する操作ではありません。

```text
Hello, Python!
```

最後に、Pythonのパッケージ管理ツールであるpipが利用できることを確認します。

```powershell
python -m pip --version
```

`-m pip` は起動したPythonでpipモジュールを実行し、`--version` はpipのバージョンと保存先、対応するPythonのバージョンを表示します。`pip` を直接実行する場合と異なり、pip用の実行ファイルがPATHに登録されていなくても、起動対象のPythonにインストールされているpipを実行できます。[Python公式ドキュメントのTroubleshooting](https://docs.python.org/3.15/using/windows.html#troubleshooting)でも、この実行方法が案内されています。

pipのバージョンと保存先が表示され、末尾のPythonのバージョンが手順3で導入した系統と一致することを確認します。例えば3.15系であれば `(python 3.15)` と表示されます。この操作ではパッケージの追加や更新は行いません。

一覧に目的のPythonが表示され、バージョンが意図したものと一致し、コードの実行結果とpipのバージョン表示が得られれば導入は完了です。以降の章の操作は、複数バージョンを利用する場合や導入後の運用で必要になるものです。

Pythonの実行オプションは[Command line and environment](https://docs.python.org/3.15/using/cmdline.html)に記載されています。

---

## 導入方法の違いと選び方

WinGetとMicrosoft Storeアプリは、同じStore配布のPython Install Managerを導入する方法です。コマンドで導入するならWinGet、画面から導入するならMicrosoft Storeアプリを使用します。python.orgからのMSIX（Windowsアプリのインストールパッケージ）でも同じ管理機能を利用できますが、公式資料はStore経由の導入を優先しています。

従来のPython専用インストーラーは、特定バージョンのPython本体を直接導入する方式です。

| 方法 | 導入するもの | 選択する場面 |
| --- | --- | --- |
| WinGet（`msstore`） | Store版の管理ツール | コマンドで導入する |
| Microsoft Storeアプリ | Store版の管理ツール | Storeの製品ページから導入する |
| python.orgのMSIX | python.org版の管理ツール | Store経由での導入が利用できない |
| 従来のPython専用インストーラー | 特定バージョンのPython本体（管理ツールは選択項目に従う） | 管理ツールで管理する方式ではなく、Python本体を直接導入する必要がある |

Store版とpython.org版は配布パッケージの識別情報が異なりますが、管理機能は同等で、どちらも自動更新されます。いずれか一方の導入でPython本体を管理できるため、両方を導入する必要はありません。[Advanced installation](https://docs.python.org/3.15/using/windows.html#pymanager-advancedinstall)では、Store経由を優先することで配布パッケージの競合を避けるよう案内しています。

例えば3.15系と3.14系のPythonを導入する場合、従来の方式ではPython本体ごとのインストーラーを利用します。Python Install Managerでは管理ツールを一度導入すれば、どちらのPythonも同じ `py install` で追加し、`py list` で確認し、`py` でバージョンを選んで起動できます。

[従来のインストーラーの説明](https://docs.python.org/3.15/using/windows.html#the-full-installer-deprecated)には、Python 3.15のインストーラーに管理ツールの導入を選択する項目も記載されています。従来のインストーラーで直接導入したPythonと、管理ツールが後から導入したPythonは管理対象として同一ではありません。従来のインストーラーはPython 3.16から提供されなくなる予定です。

この記事でWinGetを採用するのは、公式のStore配布パッケージをコマンドで取得し、以降のPython本体の管理をPython Install Managerに統一するためです。

## Pythonのバージョンを使い分ける
{: #multiple-versions}

管理ツールのコマンドやオプションを調べたい場合は、次のコマンドを使用します。Pythonの導入自体には必要ありません。

```powershell
pymanager help
```

`pymanager` はPython Install Managerのコマンドであり、`help` は利用可能な管理コマンドを表示します。インストール済みのPythonや設定を変更する操作ではありません。ヘルプの利用方法は[Command help](https://docs.python.org/3.15/using/windows.html#command-help)に記載されています。

### インストール可能なバージョンと導入済みバージョンを確認する

導入済みのPython全体を確認する場合は `py list`、管理ツールで追加・更新する対象を確認する場合は `py list --only-managed`、未導入のPythonを探す場合は `py list --online` を使用します。前者の二つはローカルのインストール状態を、最後の一つは配布元の情報を表示します。

| コマンド | 確認対象 |
| --- | --- |
| `py list` | 検出されたインストール済みのPython |
| `py list --only-managed` | 管理ツールでインストールしたPython |
| `py list --online` | インストール可能なPython |

3.15.3だけが管理ツールによって導入されており、3.14系は未導入の場合を考えます。`py list` と `py list --only-managed` の結果には3.15.3が表示されます。管理ツール以外で導入したPythonがあれば、前者には表示される場合がありますが、後者には表示されません。両方を毎回実行する必要はなく、管理対象を確認するだけなら `--only-managed` を使用します。列の見方は[手順4の一覧確認](#verify-python)で説明しています。

3.14系を追加する前に、実際に選ばれる配布候補を調べる場合は次のコマンドを使用します。

```powershell
py list --one --online 3.14
```

`--online` は配布元の候補を取得し、`3.14` は候補の条件を指定します。`--one` は、その条件でインストールする際に選ばれる候補一つを表示します。例えば3.14.11が表示されても、その時点でPCにインストールされていることを意味しません。候補の確認は任意であり、インストールするバージョンが決まっていれば省略できます。

この違いは[Listing runtimes](https://docs.python.org/3.15/using/windows.html#listing-runtimes)に記載されています。

3.14系を追加するには次のコマンドを実行します。

```powershell
py install 3.14
```

3.15系を維持したまま3.14系が追加されます。実行後は `py list --only-managed` で3.15系と3.14系の両方が表示されることを確認します。列の意味は[手順4の一覧確認](#verify-python)で説明しています。

### 実行するPythonを選択する

バージョンを指定しない通常の実行では、`python` と `py` は同じPythonを起動します。`py` は特定のバージョンを選択する機能も持つため、異なるバージョンを必要とする作業には `py -V:3.14` のように指定します。

3.15.3と3.14.11を導入済みで、既定の設定を変更せず、仮想環境（プロジェクト専用のPython実行環境）を有効にしていない場合の比較例です。

| コマンド | 出力例 | 選択されるPython |
| --- | --- | --- |
| `python --version` | `Python 3.15.3` | 既定のPython |
| `py --version` | `Python 3.15.3` | 既定のPython |
| `py -V:3.15 --version` | `Python 3.15.3` | 3.15系 |
| `py -V:3.14 --version` | `Python 3.14.11` | 3.14系 |

`-V:3.14` は起動対象を3.14系に限定する指定です。後続の `--version` はそのPythonに渡されます。3.15系を既定のまま使用しつつ、3.14系を必要とする作業だけバージョンを指定して実行できます。この指定によって既定のPythonが変更されるわけではありません。

仮想環境が有効な場合、バージョンを指定しない起動はその環境を使用し、`py -V:3.14` は指定したバージョンを選択します。既にPythonが導入されている状態で存在しないバージョンを指定すると、通常の `py -V:` ではエラーになります。`py install` で目的のバージョンを追加してから実行します。

これらの起動時の選択規則は[Basic use](https://docs.python.org/3.15/using/windows.html#basic-use)に記載されています。

### Python本体の保存先と起動コマンドの関係
{: #runtime-location}

Python Install Manager自体と、管理ツールが配置するPython本体は別の場所に保存されます。既定の設定では、次のように役割が分かれています。

| 対象 | 保存先・管理場所 |
| --- | --- |
| Store版の管理ツール | Windowsが管理するアプリパッケージの領域 |
| `python` や `py` の実行エイリアス | `%LocalAppData%\Microsoft\WindowsApps` |
| Python本体 | `%LocalAppData%\Python` 配下の各バージョンのディレクトリ |
| バージョン付きのコマンド | `%LocalAppData%\Python\bin` |
| プロジェクトの仮想環境 | 各プロジェクトの `.venv` ディレクトリ |

`%LocalAppData%` は現在のWindowsユーザーのローカルアプリケーションデータの保存先を表す環境変数です。管理ツールの[26.5の既定設定](https://github.com/python/pymanager/blob/138fa18ed8b1251b02b52d35a2b0140c768d6099/src/pymanager.json#L26-L35)では、Python本体の保存先を `install_dir`、バージョン付きコマンドの保存先を `global_dir` として区別しています。管理ツールの実行エイリアスの配置は[Advanced installation](https://docs.python.org/3.15/using/windows.html#pymanager-advancedinstall)に記載されています。

起動対象のPython本体の実際の場所を調べる場合は、次のコマンドを実行します。

```powershell
py list --format=exe --one 3.14
```

`--format=exe` は一覧の代わりに実行ファイルのパスを表示し、`--one` は `3.14` の条件で起動する対象一つに絞ります。例えば64ビット版の3.14系を既定の保存先に導入したユーザー名 `User` の環境では、次のようなパスが表示されます。

```text
C:\Users\User\AppData\Local\Python\pythoncore-3.14-64\python.exe
```

このパスは[3.14.11の公式配布データ](https://www.python.org/ftp/python/3.14.11/windows-3.14.11.json)に基づく説明用の例です。Python本体は管理ツールの[インストール処理](https://github.com/python/pymanager/blob/138fa18ed8b1251b02b52d35a2b0140c768d6099/src/manage/install_command.py#L579)によって保存先の配下に配布データの識別子を使って配置されます。`py -V:3.14` はこのPythonを起動するための指定であり、ユーザーが実行ファイルのパスを管理する必要はありません。

## 開発プロジェクトでの利用例
{: #project-environments}

Python Install Managerで必要なバージョンを導入し、各プロジェクトにはそのバージョンで作成した仮想環境を置きます。これにより、Python本体のバージョン選択と、プロジェクトごとの追加ライブラリの管理を分けられます。

以下は3.15系と3.14系が導入済みで、それぞれのプロジェクトのディレクトリが存在し、仮想環境は未作成の場合の構成例です。

| プロジェクト | 使用するPython | プロジェクトのディレクトリ |
| --- | --- | --- |
| プロジェクトA | 3.15系 | `C:\MyWork\Software\ProjectA` |
| プロジェクトB | 3.14系 | `C:\MyWork\Software\ProjectB` |

プロジェクトAのディレクトリをPowerShellで開き、次を実行します。

```powershell
py -V:3.15 -m venv .venv
```

`-m venv` は指定したPythonで標準の仮想環境作成モジュールを実行します。`.venv` は現在のディレクトリ内に作成する仮想環境の名前です。

作成後、仮想環境のPythonを直接実行します。

```powershell
.\.venv\Scripts\python.exe --version
```

3.15系が表示されれば目的のバージョンで作成されています。プロジェクトBでも同じ方法を使用します。プロジェクトBのディレクトリを開いて次のコマンドを実行します。

```powershell
py -V:3.14 -m venv .venv
```

プロジェクトBで `.\.venv\Scripts\python.exe --version` を実行し、3.14系が表示されることを確認します。同じ名前の `.venv` でも保存先が異なるため、それぞれ別の実行環境です。

[venvの公式ドキュメント](https://docs.python.org/3.15/library/venv.html)にあるように、仮想環境では追加ライブラリの保存先も分離されます。両方のプロジェクトが同じPython本体を必要とする場合でも、仮想環境を別々に作成すればライブラリを個別に管理できます。

## Python本体を更新する
{: #update-python}

Python Install Managerの自動更新と、Python本体の更新は別の処理です。管理ツールが更新されても、導入済みのPython本体はそのまま維持されます。

3.15系の修正版へ更新する場合は次のコマンドを使用します。

```powershell
py install --update 3.15
```

`--update` は指定した系統の既存のPythonを、配布元にある新しいバージョンへ更新します。新しい対象がなければ既存のPythonは維持されます。例えば3.15.2を使用中に3.15.3が提供された場合、更新後は次の確認コマンドで3.15.3が表示されることが期待されます。

```powershell
py -V:3.15 --version
```

同一系統の更新では、Python本体が置き換えられますが、仮想環境自体やそこにインストールしたライブラリは再作成されません。[venvの公式ドキュメント](https://docs.python.org/3.15/library/venv.html#creating-virtual-environments)に示されているように、仮想環境は作成元のPython本体を参照します。Windowsの仮想環境では、作成元のPythonを同じ場所で修正版へ更新すると、その仮想環境からも更新されたPythonが使用されます。

3.14系から3.15系へ変更したい場合は修正版の更新とは異なります。目的の系統を導入したうえで、[開発プロジェクトでの利用例](#project-environments)のように対象のPythonから仮想環境を作成します。

更新時の処理は[Installing runtimes](https://docs.python.org/3.15/using/windows.html#installing-runtimes)に記載されています。

## まとめ

Python Install ManagerをWinGetで導入することで、個別のPythonインストーラーを取得する代わりに、必要なバージョンを管理ツールから追加・更新できます。

通常は `python` で既定のバージョンを起動し、特定の系統を必要とする作業には `py -V:3.14` のようにバージョンを指定します。プロジェクトごとに仮想環境を作成すれば、PC全体の既定バージョンを切り替えることなく、それぞれが要求するPythonと追加ライブラリを使用できます。
