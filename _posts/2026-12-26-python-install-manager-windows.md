---
title: WindowsでPython Install Managerを使ってPythonをインストールする
date: 2026-12-26 00:00:00 +0900
description: WinGetでPython Install Managerを導入し、Python本体のインストール、バージョンの選択、プロジェクトごとの利用、更新を行う方法を解説します。
categories:
  - 開発環境・開発ツール
tags:
  - Windows
  - Python
  - Python Install Manager
  - WinGet
toc:
  beginning: true
---

WindowsでPythonを新規に導入するには、WinGetでPython Install Managerをインストールし、その管理ツールでPython本体をインストールします。

Python Install Managerは、Python本体の取得、追加、更新、起動時のバージョン選択を担当します。WinGetで導入するのは管理ツールであり、Python本体のバージョンを指定するのは管理ツールのコマンドです。

この記事では、WinGetを利用できるWindows環境で、Pythonがまだ導入されていない状態から始めます。コマンドはPowerShellで実行します。2026年12月26日時点の安定版であるPython 3.15系を導入する例を使用します。開発対象が別のバージョンを要求する場合は、そのバージョンを選びます。複数のバージョンを導入する場合の操作は、[Pythonのバージョンを使い分ける](#multiple-versions)で解説しています。

## 基本手順：Pythonの導入
{: #installation }

### 手順1：Python Install Managerをインストールする

PowerShellで次のコマンドを実行します。

```powershell
winget install --exact --id 9NQ7512CXL7T --source msstore
```

WinGetはMicrosoft Storeの配布元からPython Install Managerを取得し、インストールします。

| 指定 | 意味・指定する理由 |
| --- | --- |
| `install` | 指定したアプリをインストールします。 |
| `--exact` | 指定した識別子に完全一致するアプリを選択します。 |
| `--id 9NQ7512CXL7T` | Python Install ManagerのMicrosoft Store上の製品IDを指定します。 |
| `--source msstore` | 検索対象をMicrosoft Storeの配布元に限定します。 |

製品IDで対象を特定するため、名前にPythonを含む別の製品を選ぶ必要がありません。Microsoft StoreのIDは一意なので、`--exact` は必須ではありませんが、部分一致で検索しない意図を明示するために指定しています。

利用規約への同意を求められた場合は、表示された内容を確認し、同意してインストールを続けます。同意しなければ、同意を必要とするインストールは進みません。

製品IDはPython公式ドキュメントの[高度なインストール](https://docs.python.org/3.15/using/windows.html#pymanager-advancedinstall)に掲載されています。各オプションの動作はMicrosoft Learnの[WinGetのinstallコマンド](https://learn.microsoft.com/ja-jp/windows/package-manager/winget/install)で確認できます。

WinGetがインストールの成功を報告したら、PowerShellを開き直します。管理ツールの初回起動やPython本体の初回導入時に設定確認が表示された場合は、その内容に応じて選択します。

バージョン付きのコマンドや追加コマンドを利用するためのディレクトリを、ユーザーの環境変数PATH（コマンドを検索する場所の一覧）に追加するか尋ねられた場合、この記事の操作では追加は任意です。管理ツールの `py` でバージョンを選択し、プロジェクト内ではPythonの実行ファイルを直接指定するためです。追加すると、既定では `%LocalAppData%\Python\bin` にある `python3.15.exe` などのコマンドも検索対象になります。設定を変更した場合は、PowerShellを開き直してから後続のコマンドを実行します。

初回設定でPython本体の導入を提案された場合も、次の手順で明示的に指定したバージョンを導入します。

```powershell
pymanager help
```

`help` は管理ツールの利用可能なコマンドを表示します。`pymanager` が実行され、`install` や `list` などのコマンドの説明が表示されれば、管理ツールを起動できています。この確認はPython本体をインストールする操作ではありません。

### 手順2：Python本体をインストールする

Python 3.15系をインストールします。

```powershell
py install 3.15
```

`py` はPython Install Managerのコマンドです。`install` はPython本体を追加する操作で、`3.15` はインストール対象を選ぶためのバージョン指定です。

この指定では3.15系の利用可能なリリースから管理ツールが対象を選びます。例えば、3.15.3が選ばれれば、Python 3.15.3が現在のWindowsユーザー向けにインストールされます。3.15系を指定しただけで、将来の修正版まで自動的にインストールされるわけではありません。

管理ツールの導入後、Python本体がまだ存在しない状態で `python` を起動すると、既定の設定では最新の安定版が自動的にインストールされます。この記事では、導入するバージョンを操作時に指定し、後から確認した結果と対応付けるため、`py install 3.15` を使用します。最新版であればよく、バージョンを選択する必要がない場合は、`python` による初回導入でも目的を達成できます。

Python本体のインストールが初回設定中に既に行われた場合でも、指定した3.15系を確実に導入するために上記のコマンドを使用します。対象が既にインストール済みであれば、通常の `install` で同じものを強制的に入れ直す必要はありません。

対象の指定方法とPATHの扱いは、Python公式ドキュメントの[Installing runtimes](https://docs.python.org/3.15/using/windows.html#installing-runtimes)および[Installation](https://docs.python.org/3.15/using/windows.html#installation)に記載されています。

### 手順3：インストール結果とPythonの実行を確認する
{: #verify-python }

Python本体が管理ツールに登録されていることを確認します。

```powershell
py list --only-managed
```

`list` はインストール済みのPython本体を一覧表示します。`--only-managed` はPython Install Managerが管理しているものに絞るオプションです。3.15系のPythonが表示されていれば、管理対象として登録されています。何も表示されない場合や目的のバージョンが表示されない場合は、目的のPython本体の導入が成立していません。

次に、バージョンを指定せず起動した場合のPythonを確認します。

```powershell
python --version
```

`--version` は起動したPythonのバージョンを表示して終了するオプションです。新規環境で3.15.3が導入された場合の出力例は次のとおりです。実際の修正版番号はインストール時点によって異なります。

```text
Python 3.15.3
```

この出力はPython Install Managerのバージョンではなく、Python本体のバージョンを表します。

最後に、Pythonで実際に処理を実行します。

```powershell
python -c "print('Hello, Python!')"
```

`-c` は後続の文字列をPythonのコードとして実行するオプションです。`print` は指定した文字列を画面に表示します。このコマンドはPythonファイルを作成しません。

期待する出力は次のとおりです。

```text
Hello, Python!
```

一覧に目的のPythonが存在し、バージョン表示が意図したものと一致し、コードの実行結果が得られれば、Pythonの導入は完了です。以降は、導入方法の選択理由や、複数バージョンを使う場合の運用について知りたい場合に読む情報です。

Pythonのコマンドラインオプションは[Command line and environment](https://docs.python.org/3.15/using/cmdline.html)に記載されています。

---

## インストール方法の違い

WinGet、Microsoft Storeアプリ、python.orgからのダウンロードは、いずれもPython Install Managerを導入するために利用できます。違いは管理ツールの取得方法です。従来のPython専用インストーラーは、管理ツールではなく特定のPython本体を導入する点が異なります。

| 方法 | インストール対象 | 選択する場面 |
| --- | --- | --- |
| WinGet（Microsoft Store配布元） | Python Install Manager | コマンドで導入したい場合 |
| Microsoft Storeアプリ | Python Install Manager | 画面から同じ製品を導入したい場合 |
| python.orgの管理ツール用インストールパッケージ（MSIX） | Python Install Manager | Microsoft Store経由で導入できない場合 |
| 従来のPython専用インストーラー | 特定バージョンのPython本体 | 管理ツールを使わず、そのバージョンを直接導入する必要がある場合 |

例えばPython 3.15と3.14を使うPCを構築する場合、従来のインストーラーではそれぞれのPython本体を個別に導入します。Python Install Managerを使う場合は、管理ツールを一度導入した後、同じ管理ツールから必要なPython本体を追加します。どちらも複数バージョンを導入する目的は満たせますが、後者では追加、一覧表示、更新、起動時の選択を共通のコマンドで扱えます。

Microsoft Storeアプリで管理ツールを導入済みの場合、WinGetで再度導入する必要はありません。管理ツールの取得方法を選ぶ際に、Python本体のバージョンまで決める必要もありません。

2026年12月26日に確認したPython公式の[Windows向けダウンロード一覧](https://www.python.org/downloads/windows/)では、Python Install Managerが案内されており、従来の実行形式のインストーラーはPython 3.16から配布を終了する予定とされています。今後も複数のPythonバージョンを扱う開発環境では、管理ツールの利用を前提にすると、Python本体を追加する操作を共通化できます。

## Pythonのバージョンを使い分ける
{: #multiple-versions }

通常の実行には `python` を使い、特定バージョンが必要な場合には `py -V:` でバージョンを指定します。例えば3.15系と3.14系をインストールした場合、既定の選択に依存する実行と、明示的にバージョンを指定する実行を使い分けられます。

### インストール可能なバージョンと導入済みバージョンを確認する

| コマンド | 確認対象 | 実行する場面 |
| --- | --- | --- |
| `py list` | PCで検出されたインストール済みのPython | 現在利用できるバージョンを調べる |
| `py list --only-managed` | 管理ツールの管理対象となるPython | 管理ツールで更新する対象を調べる |
| `py list --online` | 配布元のインストール可能なPython | これから導入するバージョンを探す |

3.14系を追加したい場合は、必要に応じて次のコマンドで配布元の候補を調べます。

```powershell
py list --online 3.14
```

`--online` はローカルの一覧ではなく、既定のオンライン配布元から候補を取得します。`3.14` は候補を絞る指定です。これは確認操作であり、一覧に表示されたPythonがPCにインストールされるわけではありません。目的の通常版が見つかれば、次の追加操作へ進めます。既に導入するバージョンが決まっている場合、この検索は省略できます。

```powershell
py install 3.14
```

3.15系を維持したまま3.14系を追加します。インストール後、[手順3の一覧確認](#verify-python)で両方の系統が管理対象として表示されることを確認します。

### 実行するPythonを選択する

3.15.3と3.14.11を導入した状態を例に、同じバージョン確認を行う場合を比較します。既定の設定を変更しておらず、仮想環境（プロジェクト専用のPython実行環境）も有効にしていない状態とします。

| コマンド | 出力例 | 選択されるPython |
| --- | --- | --- |
| `python --version` | `Python 3.15.3` | 既定のPython |
| `py --version` | `Python 3.15.3` | 既定のPython |
| `py -V:3.15 --version` | `Python 3.15.3` | 3.15系 |
| `py -V:3.14 --version` | `Python 3.14.11` | 3.14系 |

`-V:3.14` は、後続の引数を渡すPython本体を3.14系から選択する指定です。`--version` は選択されたPythonに渡されます。上記の例では、既定のPythonと3.15系を指定した結果は同じですが、3.14系を指定した場合は異なるPythonが起動します。バージョンを明示しても、PC全体の既定のPythonが変更されるわけではありません。

既に別のPythonが導入されている状態で、未導入のバージョンを通常の `py -V:` で指定すると、管理ツールはエラーを表示します。目的のバージョンを `py install` で追加してから実行します。

管理ツールのコマンドが実行するPythonの選択規則は[Basic use](https://docs.python.org/3.15/using/windows.html#basic-use)に記載されています。

### 実際に起動されるPythonの保存先を調べる

バージョン名だけでなく実行ファイルの場所を確認したい場合は、次のコマンドを使用します。

```powershell
py list --format=exe --one 3.14
```

`--format=exe` はPythonの実行ファイルのパスだけを表示し、`--one` は指定条件に合う起動対象を一つに絞ります。`3.14` はバージョンの条件です。表示されたパスは `py -V:3.14` で起動するPython本体に対応します。管理ツールの実行ファイルの場所とは異なります。

インストール時に特定の保存先を指定する必要はありません。管理ツールはユーザー向けにPython本体を配置するため、通常は管理ツールの既定の配置を使用します。保存先を確認するだけなら、上記の一覧コマンドで足り、設定ファイルを作成する必要はありません。

一覧の出力形式と選択条件は[Listing runtimes](https://docs.python.org/3.15/using/windows.html#listing-runtimes)に記載されています。

## プロジェクトごとにPythonを利用する構成例
{: #project-environments }

Python Install Managerで複数のPython本体を管理し、各プロジェクトには必要なバージョンで作成した仮想環境を置きます。管理ツールはPython本体のバージョンを扱い、仮想環境はプロジェクトごとに利用する追加ライブラリを分離します。

例えば、新規開発のプロジェクトAはPython 3.15系を使用し、別のプロジェクトBはPython 3.14系を要求しているとします。両方のPythonが導入済みで、各プロジェクトのディレクトリが存在し、まだ `.venv` が作成されていない状態から始めます。

| プロジェクト | Python本体 | 仮想環境の保存先 |
| --- | --- | --- |
| プロジェクトA | 3.15系 | `C:\MyWork\Software\ProjectA\.venv` |
| プロジェクトB | 3.14系 | `C:\MyWork\Software\ProjectB\.venv` |

プロジェクトAのディレクトリをPowerShellで開き、次を実行します。

```powershell
py -V:3.15 -m venv .venv
```

`-m venv` は、選択したPythonに標準で含まれる仮想環境作成モジュールを実行します。`.venv` は現在のディレクトリ内に作成する仮想環境の名前です。

作成後は、仮想環境にあるPythonを直接実行して確認します。

```powershell
.\.venv\Scripts\python.exe --version
```

出力が3.15系であれば、プロジェクトAの仮想環境は目的のPythonで作成されています。

プロジェクトBのディレクトリをPowerShellで開き、次を実行します。

```powershell
py -V:3.14 -m venv .venv
```

次の確認コマンドをプロジェクトBで実行します。

```powershell
.\.venv\Scripts\python.exe --version
```

出力が3.14系であれば、プロジェクトBの仮想環境は目的のPythonで作成されています。仮想環境は各プロジェクトのディレクトリに作られるため、名前が同じでも別々の実行環境です。

Python本体を複数導入するだけでは、同じバージョンを使用するプロジェクト間の追加ライブラリは分離されません。仮想環境をプロジェクト単位で作成することで、同じPython本体を利用するプロジェクトであっても、それぞれのライブラリを個別に管理できます。

Python公式の[venvドキュメント](https://docs.python.org/3.15/library/venv.html)では、仮想環境のディレクトリ構成と、仮想環境を有効化せず実行ファイルを直接指定する方法も説明されています。

## Python本体を更新する
{: #update-python }

Python Install Managerの更新と、Python本体の更新は別の操作です。管理ツールは自動更新されますが、その更新によってインストール済みのPython本体が新しいバージョンへ置き換わるわけではありません。

3.15系の修正版に更新する場合は、次のコマンドを使用します。

```powershell
py install --update 3.15
```

`--update` は、指定したPython本体より新しい対象が利用可能な場合に更新します。新しいものがなければ既存のインストールが維持されます。3.14系から3.15系への切り替えを目的とする場合は、3.15系を追加して起動時に選択する操作とは区別します。

更新後は次のコマンドを実行します。

```powershell
py -V:3.15 --version
```

表示されたバージョンを確認します。例えば更新前が3.15.2で、配布元の対象が3.15.3なら、更新後は3.15.3になることが期待されます。これは仕様に基づく例であり、実際の更新ログではありません。

管理ツールによる更新は、導入済みの仮想環境を新しい系統のPythonへ作り替える操作ではありません。更新前後のPython本体の系統は3.15のままです。プロジェクトで使用するPythonの系統を変更する場合は、[プロジェクトごとの構成例](#project-environments)のように、目的の系統を選んで仮想環境を作成するという区別が必要です。

更新時の動作はPython公式ドキュメントの[Installing runtimes](https://docs.python.org/3.15/using/windows.html#installing-runtimes)に記載されています。

## まとめ

WindowsでPythonを新規に導入する場合は、WinGetでPython Install Managerを取得し、管理ツールで必要なPython本体を導入します。

管理ツールを一度インストールしておけば、Python本体の追加・更新を共通のコマンドで扱えます。バージョンを指定して起動する場合は `py -V:` を使用し、複数の開発プロジェクトでは目的のPythonから仮想環境を作成します。

Python本体の管理とプロジェクト内のライブラリ管理を分けることで、別のプロジェクトが異なるバージョンを要求していても、PC全体の既定のPythonをその都度切り替える必要がありません。
