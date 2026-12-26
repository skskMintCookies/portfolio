---
title: Windowsにyt-dlpをインストールする方法
date: 2026-12-26 16:01:00 +0900
description: WinGetを使用してWindowsにyt-dlp、FFmpeg、Denoを導入し、動画の取得と各ツールの認識を確認する方法を解説します。
categories:
  - 開発環境・開発ツール
tags:
  - yt-dlp
  - FFmpeg
  - Deno
  - Python
  - Windows
  - WinGet
---

yt-dlpは、YouTubeなどの対応する動画配信サイトから動画や音声を取得するコマンドラインツールです。x64またはARM64のWindowsでは、WinGetでyt-dlpをインストールすると、映像・音声の処理に使用するFFmpegと、YouTubeのJavaScript処理に使用するDenoも導入されます。

この記事では、WinGetとPythonが導入済みの環境を前提とします。[WinGetのパッケージ定義](https://github.com/microsoft/winget-pkgs/blob/master/manifests/y/yt-dlp/yt-dlp/2026.12.12/yt-dlp.yt-dlp.installer.yaml)では、x86（32ビット）版のyt-dlpと一緒に導入するJavaScript実行環境としてDenoではなくNode.js 22が指定されているため、x86版は対象外です。

Pythonの導入方法は、[WindowsにPython Install Managerを使用してPythonをインストールする方法]({% post_url 2026-12-26-python-install-manager-windows %})で解説しています。WinGet版のyt-dlpは、インストール済みのPythonとは独立して動作します。Pythonのプログラムからyt-dlpを利用したい場合は、Pythonのパッケージ管理ツールであるpipを使用します。[pipで導入する場合](#install-with-pip)に、その手順を掲載しています。

## インストールと導入確認

### 1. yt-dlpをインストールする

PowerShellを開き、次のコマンドを実行します。

```powershell
winget install --exact --id yt-dlp.yt-dlp --source winget
```

`install`は指定したパッケージをインストールするサブコマンドです。パッケージとは、WinGetがインストール対象として管理するソフトウェアの単位です。

| オプション | 意味 |
| --- | --- |
| `--exact` | 検索条件との完全一致を要求します。 |
| `--id yt-dlp.yt-dlp` | yt-dlpのパッケージIDを指定します。 |
| `--source winget` | WinGetのコミュニティリポジトリを取得元に指定します。 |

名称の部分一致や別の取得元からの候補選択を避けるため、これらを組み合わせています。各オプションの仕様は、Microsoft Learnの[installコマンド](https://learn.microsoft.com/ja-jp/windows/package-manager/winget/install)に記載されています。

インストール中に利用条件への同意を求められた場合は、表示された内容を確認して同意します。WinGetがインストールの成功を報告するまで、次の操作には進みません。

### 2. FFmpegとDenoの導入を確認する {#check-dependencies}

2026年12月26日に確認した[yt-dlp 2026.12.12のWinGetマニフェスト](https://github.com/microsoft/winget-pkgs/blob/master/manifests/y/yt-dlp/yt-dlp/2026.12.12/yt-dlp.yt-dlp.installer.yaml)（パッケージのインストール方法を定義するファイル）では、x64・ARM64向けのパッケージにFFmpegとDenoが依存関係として指定されています。依存関係とは、対象のソフトウェアを利用するために組み合わせて導入するソフトウェアの情報です。

| ソフトウェア | パッケージID | 役割 |
| --- | --- | --- |
| yt-dlp | `yt-dlp.yt-dlp` | 動画情報の取得とダウンロード |
| FFmpeg | `yt-dlp.FFmpeg` | 映像と音声の結合、形式の変換 |
| Deno | `DenoLand.Deno` | JavaScriptの実行 |

WinGetはこの定義を読み取り、未導入の依存パッケージをインストールします。FFmpegとDenoを個別にインストールする操作は不要です。3つのソフトウェアは独立したパッケージとして管理されます。

インストールが終わったらPowerShellを開き直し、次のコマンドを実行します。新しいPowerShellを使用するのは、インストール時に更新された実行ファイルの検索先（PATH）を反映するためです。

```powershell
yt-dlp --version
ffmpeg -version
ffprobe -version
deno --version
```

いずれもバージョン情報を表示するだけの確認用コマンドです。FFmpegと同時に導入されるffprobeは、動画や音声の形式などの情報を調べるツールです。`ffmpeg`と`ffprobe`ではハイフン1つの`-version`、yt-dlpとDenoではハイフン2つの`--version`を使用します。

4つのコマンドでそれぞれのバージョンが表示されれば、各ツールのインストールとPowerShellからの起動の確認は完了です。バージョンが表示されないツールがある場合は、導入確認が完了していません。

yt-dlpからの依存ツールの認識や実際の動画取得を確認したい場合は、次の利用例で確認します。これらはインストールとは別の確認です。

## 利用例：動画の取得と依存ツールの認識確認 {#check-download}

動画を保存したいフォルダーでPowerShellを開きます。自分で投稿したYouTube動画など、取得できる動画のURLを用意し、次の例の「取得する動画のURL」を実際の動画ページのURLに置き換えて実行します。引用符は残してください。

```powershell
yt-dlp --verbose "取得する動画のURL"
```

URLはyt-dlpが取得する動画を指定する引数です。`--verbose`は詳しい動作情報を表示するオプションであり、ダウンロードを無効にする指定ではありません。追加の保存先設定がない場合、取得した動画はPowerShellの現在のフォルダーに保存されます。

yt-dlpは動画を取得する前に、起動時の詳細情報として認識した依存ツールを表示します。次の項目でFFmpegとDenoの認識状態を確認します。表は表示項目と判定条件であり、実際の実行ログではありません。

| 表示項目 | 確認する内容 |
| --- | --- |
| `exe versions:` | `ffmpeg`と`ffprobe`のバージョンが表示されていること。 |
| `JS runtimes:` | `deno`とそのバージョンが表示され、`unsupported`（非対応）が付いていないこと。 |
| `Optional libraries:` | JavaScript処理に使用する`yt_dlp_ejs`が認識されていること。 |

これらの項目は、yt-dlpの[詳細情報を出力する処理](https://github.com/yt-dlp/yt-dlp/blob/2026.12.12/yt_dlp/YoutubeDL.py#L4157-L4185)で確認できます。

依存ツールの認識とは別に、動画ファイルが保存され、そのファイルを再生できることを確認します。映像と音声を別々のファイルとして取得し、FFmpegで結合する場合は、`[Merger]`で始まる結合処理の表示と、結合後の動画ファイルを確認します。結合時の表示は[FFmpegによる結合処理の実装](https://github.com/yt-dlp/yt-dlp/blob/2026.12.12/yt_dlp/postprocessor/ffmpeg.py#L820-L841)で確認できます。映像と音声が最初から一つのファイルで提供される場合は、結合処理は必要ありません。

動画の取得に失敗しても、各ツールのインストールが失敗したとは限りません。起動時の認識結果と動画取得の結果は別々に判定します。

## FFmpegとDenoの役割と必要になる条件

FFmpegは映像と音声の結合や形式変換を行う場合に必要です。DenoはYouTubeのJavaScript処理を実行するために採用しています。動画を取得するすべての場面で両方が必須というわけではありません。

| ソフトウェア | 必要になる条件 |
| --- | --- |
| yt-dlp | 動画や音声を取得する場合 |
| FFmpeg | 映像と音声を結合する場合や、取得したファイルの形式を変換する場合 |
| Deno | YouTubeで必要なJavaScript処理をDenoで実行する場合 |

FFmpegとDenoは異なる工程を担当するため、一方で他方を代替することはできません。

### FFmpeg：映像と音声の結合

動画配信サイトでは、映像と音声が別々のデータとして提供される場合があります。例えば、映像だけの1080pのデータと音声だけのデータがあり、両方を一つの動画ファイルとして保存したい場合です。

yt-dlpはそれぞれのデータを取得し、FFmpegに渡して一つのファイルに結合します。FFmpegがなければ、映像と音声が最初から一緒に提供される形式を取得できる場合でも、別々に取得したデータを結合する処理は行えません。

yt-dlpが必要とするのは、PythonのFFmpeg関連パッケージではなく、`ffmpeg.exe`と`ffprobe.exe`です。[yt-dlpの依存関係の説明](https://github.com/yt-dlp/yt-dlp/blob/2026.12.12/README.md#dependencies)では、結合や変換などにこれらの実行ファイルが必要になることが説明されています。

WinGetに登録されている`yt-dlp.FFmpeg`は、[yt-dlp/FFmpeg-Builds](https://github.com/yt-dlp/FFmpeg-Builds)で配布されているFFmpegを導入します。別の配布元のFFmpegも利用できますが、この記事ではyt-dlpのパッケージが指定しているものをそのまま使用します。

### Deno：YouTubeのJavaScript処理

YouTubeでは、動画を取得するための情報を得る際に、JavaScriptで提示される処理への対応が必要になる場合があります。yt-dlpはこの処理に対応するためのスクリプトを`yt-dlp-ejs`として提供しています。Denoはそのスクリプトを実行するソフトウェアです。

`yt-dlp-ejs`とDenoは別のものです。前者は処理内容を記述したスクリプト、後者はそれを実行する環境です。[yt-dlpのEJS設定ガイド](https://github.com/yt-dlp/yt-dlp/wiki/EJS)によると、公式のWindows用実行ファイルには`yt-dlp-ejs`が同梱されています。WinGet版はその実行ファイルを導入するため、スクリプトを別途インストールする必要はありません。

必要なのは対応するJavaScript実行環境であり、Denoという製品に限定されません。Node.jsやQuickJSなども利用できます。[yt-dlpのJavaScript実行環境の仕様](https://github.com/yt-dlp/yt-dlp/blob/2026.12.12/README.md#general-options)では、Denoだけが既定で有効です。Denoは公式に推奨されており、WinGetで自動導入されるため、この記事ではDenoを採用しています。別の実行環境を追加で導入したり、yt-dlpの設定を変更したりする必要はありません。

JavaScriptの実行環境が認識されない場合、YouTubeで必要な処理が実行できず、取得可能な形式が制限されることがあります。すべての対応サイトでDenoが必須という意味ではありません。

## WinGet・pip・実行ファイルの直接取得の違い {#installation-methods}

Windowsでyt-dlpをコマンドとして使用する場合は、FFmpegとDenoの導入・更新もまとめてWinGetで管理できるWinGet版を選択します。Pythonのプログラムからyt-dlpをライブラリとして利用する場合はpipを使用します。実行ファイルの配置を自分で管理したい場合は、公式の実行ファイルを直接取得する方法もあります。

| 比較項目 | WinGet | pip | 実行ファイルの直接取得 |
| --- | --- | --- | --- |
| yt-dlpの導入形態 | Pythonを同梱した実行ファイル | Pythonパッケージ | Pythonを同梱した実行ファイル |
| Pythonの別途導入 | 不要 | 必要 | 不要 |
| yt-dlp-ejs | 実行ファイルに同梱 | `default`追加依存関係で導入 | 実行ファイルに同梱 |
| FFmpeg・Deno | 依存関係として自動導入 | 別途導入 | 別途導入 |
| 配置の管理 | WinGet | Python環境 | 利用者 |
| Pythonからの`import yt_dlp` | 導入した実行ファイルだけでは不可 | インストール先のPythonで可 | 導入した実行ファイルだけでは不可 |
| 更新方法 | WinGet | pip | yt-dlp自身の更新機能または手動取得 |

WinGetが取得する実行ファイルは、[公式リリース](https://github.com/yt-dlp/yt-dlp/releases/latest)で配布されているWindows用実行ファイルと同じものです。同じバージョンと同じ依存ツールを使用する場合、WinGet版と直接取得した実行ファイルに動画取得機能の違いはありません。

直接取得する場合は、利用者が実行ファイルの保存場所を選び、FFmpegとDenoを別途導入します。WinGetでは、実行ファイルの配置と依存パッケージの導入をWinGetが担当します。3つのツールを同じ方法で導入・更新するため、この記事ではWinGetを選択しています。公式実行ファイルの直接取得と更新の方法は、[公式の実行ファイル導入手順](https://github.com/yt-dlp/yt-dlp/wiki/Installation#installing-the-release-binary)に記載されています。

### pipで導入する場合 {#install-with-pip}

Pythonから利用する場合は、使用するPython環境で次のコマンドを実行します。これはWinGet版の基本手順に追加する操作ではなく、yt-dlp本体をpipで導入する場合の代替手順です。

```powershell
python -m pip install --upgrade "yt-dlp[default]"
```

`-m`は指定したPythonモジュールを実行するオプションです。ここでは`pip`を実行するため、`python`コマンドが指すPython環境にパッケージが導入されます。`install`はパッケージの導入、`--upgrade`は導入済みの場合も更新する指定です。`[default]`はyt-dlpが定義した追加依存関係を含める指定で、`yt-dlp-ejs`も導入されます。詳細は[公式のpipインストール手順](https://github.com/yt-dlp/yt-dlp/wiki/Installation#with-pip)に記載されています。

導入後は次のコマンドで、そのPython環境のyt-dlpを起動します。

```powershell
python -m yt_dlp --version
```

バージョンが表示されればPythonからyt-dlpを起動できています。この方法ではFFmpegとDenoは導入されないため、未導入であれば、[FFmpegとDenoを個別にインストールする場合](#install-dependencies)の手順で導入します。

## FFmpegとDenoを個別にインストールする場合 {#install-dependencies}

pipでyt-dlpを導入した場合や、公式実行ファイルを直接取得した場合は、未導入のツールに対応するコマンドを実行します。WinGet版の基本手順を終えた場合は、次のコマンドを改めて実行する必要はありません。

```powershell
winget install --exact --id yt-dlp.FFmpeg --source winget
winget install --exact --id DenoLand.Deno --source winget
```

上からFFmpegとDenoを個別に導入するコマンドです。`--id`で指定するパッケージ以外の指定は、yt-dlp本体の導入時と同じです。FFmpegの配布元と含まれる実行ファイルは[FFmpegのWinGetマニフェスト](https://github.com/microsoft/winget-pkgs/blob/master/manifests/y/yt-dlp/FFmpeg/N-129398-gbfce5ca571-20261129/yt-dlp.FFmpeg.installer.yaml)に記載されています。DenoのパッケージIDは[Deno公式のインストール手順](https://docs.deno.com/runtime/getting_started/installation/#download-and-install)にも掲載されています。

インストール後にPowerShellを開き直し、`ffmpeg -version`、`ffprobe -version`、`deno --version`で、それぞれのバージョンが表示されることを確認してください。pip版のyt-dlpを導入した場合は、[利用例：動画の取得と依存ツールの認識確認](#check-download)の手順で、`yt-dlp`の代わりに`python -m yt_dlp`を使用して動画を取得します。

## 導入後の更新

WinGetで導入した3つのパッケージは、WinGetで個別に更新します。yt-dlpの更新は動画配信サイト側の変更への対応にも関係するため、更新が公開された際には導入済みのパッケージを更新します。

```powershell
winget upgrade --exact --id yt-dlp.yt-dlp --source winget
winget upgrade --exact --id yt-dlp.FFmpeg --source winget
winget upgrade --exact --id DenoLand.Deno --source winget
```

`upgrade`は導入済みのパッケージに対して利用可能な更新を適用するサブコマンドです。各コマンドの対象は`--id`で指定したパッケージに限られるため、他のソフトウェアを一括更新する必要はありません。各パッケージの更新結果を確認し、更新が適用された場合はPowerShellを開き直して、[FFmpegとDenoの導入を確認する](#check-dependencies)に掲載した4つのバージョン確認コマンドを実行し、更新対象のバージョンが変わったことを確認します。更新候補がない旨が表示された場合は、WinGet上で適用できる更新がない状態です。[Microsoft Learnのupgradeコマンド](https://learn.microsoft.com/ja-jp/windows/package-manager/winget/upgrade)に詳細が記載されています。

yt-dlpには自身を更新するオプションもありますが、この記事ではWinGetの管理情報と導入・更新の経路を統一するため、WinGetを使用します。pipでyt-dlpを導入した場合は、yt-dlp本体についてのみ、導入時と同じ`python -m pip install --upgrade "yt-dlp[default]"`を使用します。

## まとめ

Windowsでyt-dlpをコマンドとして利用する場合、WinGetを使用すればFFmpegとDenoも同じ方法で管理できます。各ツールのバージョン表示で導入を確認し、実際に動画を取得する際にはyt-dlpの詳細情報で依存ツールの認識状態も確認します。Pythonのプログラムから利用する場合は、対象のPython環境にpipで導入します。
