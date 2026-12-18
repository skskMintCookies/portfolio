---
layout: post
title: Windows に ImageMagick を導入する
date: 2026-12-19 00:00:00 +0900
description: WinGet、公式インストーラー、ポータブル版の選び方と、magick コマンドによる動作確認を解説します。
categories: ["開発環境・開発ツール"]
tags: [ImageMagick, Windows, WinGet]
---

Windows で画像の形式変換やサイズ変更をコマンドから行うには、ImageMagick 7 を導入し、`magick` コマンドを実行できるようにします。

Windows 10 バージョン 1809 以降または Windows 11 の x64 環境で、WinGet を使ってアプリケーションを管理する場合は、次のコマンドを使います。これを本記事の基本手順とし、条件に当てはまらない場合の導入方法も説明します。

```powershell
winget install --id ImageMagick.Q16-HDRI --exact
```

`install` はインストール操作、`--id` はパッケージ ID の指定、`--exact` はその ID との完全一致を意味します。部分一致で別のパッケージを選ばないために、この組み合わせを使います。[Microsoft Learn の install コマンド](https://learn.microsoft.com/ja-jp/windows/package-manager/winget/install) に各指定の意味が記載されています。

`ImageMagick.Q16-HDRI` は ImageMagick の配布物を区別する ID です。Q16 は画像の色成分を処理する際の精度、HDRI は計算途中で負の値や通常の上限を超える値を保持できる機能を表します。画像の変換や編集を始める際の選択例として Q16-HDRI を使用しますが、出力ファイルが必ず 16 ビットになるという意味ではありません。[ImageMagick の HDRI 仕様](https://imagemagick.org/high-dynamic-range/) と [配布物の種類と選択基準](#build-selection) に違いが記載されています。

実行前に「どこから取得してインストールするか」と「どの形式の配布物を使うか」を分けて選びます。WinGet はパッケージの検索・導入・更新に使用する Windows のツールで、MSIX だけでなく EXE インストーラーにも対応しています。MSIX は Windows がアプリを管理する形式、EXE はセットアッププログラム、ポータブル版は圧縮ファイルを展開して直接実行する形式です。[Microsoft Learn の WinGet 対応形式](https://learn.microsoft.com/ja-jp/windows/package-manager/winget/) に、それぞれが別の選択肢として掲載されています。

| 取得・導入方法 | 配布形式 | 選択する条件 | 導入後の利用方法 |
| --- | --- | --- | --- |
| WinGet：`ImageMagick.Q16-HDRI`（基本手順） | MSIX | 対応する Windows と WinGet があり、MSIX 版をコマンドで導入・更新したい | `magick` |
| WinGet：`ImageMagick.ImageMagick` | EXE インストーラー | WinGet で EXE 形式のパッケージを導入したい。登録バージョンは MSIX 版と異なる場合がある | インストール後に `magick`。名前で起動できない場合は PATH を確認 |
| 公式サイトから直接ダウンロード | EXE インストーラー | 公開済みの版を直接選ぶ、またはセットアップ画面で導入したい | PATH が登録されていれば `magick` |
| 公式サイトから直接ダウンロード | ポータブル版（7z） | インストーラーを使わず、指定したフォルダーの実行ファイルを使用したい | 実行ファイルのパスを指定するか、PATH に登録して `magick` |

WinGet で選ぶパッケージ ID によって配布形式が決まり、登録バージョンも異なる場合があります。確認した [MSIX 版のパッケージ定義](https://github.com/microsoft/winget-pkgs/blob/master/manifests/i/ImageMagick/Q16-HDRI/7.1.2.37/ImageMagick.Q16-HDRI.installer.yaml) と [EXE 版のパッケージ定義](https://github.com/microsoft/winget-pkgs/blob/master/manifests/i/ImageMagick/ImageMagick/7.1.2.29/ImageMagick.ImageMagick.installer.yaml) では、配布形式もバージョンも一致していません。したがって、「WinGet か EXE か」は二者択一ではありません。

PATH はコマンド名から実行ファイルを探すフォルダーの一覧です。各方式で使う画像処理コマンドは共通ですが、インストール先やコマンドの登録方法は方式によって異なる場合があります。複数の方式を同時に導入する必要はありません。

WinGet の MSIX 版を使う場合は [基本手順](#winget-installation)、WinGet の EXE 版を使う場合は [WinGet で EXE 版を導入する手順](#winget-exe-installation) に進みます。直接ダウンロードする場合は [公式 EXE インストーラー](#exe-installation) または [ポータブル版](#portable-installation) を使用します。ARM64・x86 環境では、WinGet の EXE 版または公式配布ページから、対応するアーキテクチャの配布物を選びます。

## 基本手順：WinGet で導入する
{: #winget-installation}

### 1. Windows と WinGet を確認する

Windows の「設定」→「システム」→「バージョン情報」で Windows のバージョンと「システムの種類」を確認します。この基本手順は Windows 10 バージョン 1809 以降または Windows 11 の x64 環境を対象とします。[Microsoft Learn の WinGet の対応条件](https://learn.microsoft.com/ja-jp/windows/package-manager/winget/) に、Windows 10 ではバージョン 1809 以降が必要と記載されています。対応しない環境や ARM64・x86 環境では、[公式 EXE インストーラー](#exe-installation) または [ポータブル版](#portable-installation) の該当する配布物を選びます。

スタートメニューから Windows PowerShell を開き、次のコマンドを実行します。

```powershell
winget --version
```

`--version` は WinGet 自体のバージョンを表示します。アプリや設定は変更しません。バージョン番号が表示されれば、次の操作に進めます。コマンドが見つからない場合は、[Microsoft の WinGet 導入資料](https://learn.microsoft.com/ja-jp/windows/package-manager/winget) に従って App Installer を利用可能にするか、公式配布物を直接使用します。

### 2. 配布されるパッケージを確認する

```powershell
winget show --id ImageMagick.Q16-HDRI --exact
```

`show` は指定したパッケージの情報を取得します。インストールは行いません。表示されるバージョンとインストーラーの情報を確認します。初回利用時などに配布元の使用条件への同意が求められた場合は、その内容を確認して同意することで操作を継続できます。[show コマンドの仕様](https://learn.microsoft.com/ja-jp/windows/package-manager/winget/show) に表示対象が記載されています。

2026年12月19日時点では、[ImageMagick の最新安定版](https://github.com/ImageMagick/ImageMagick/releases/tag/7.1.2-38) は 7.1.2-38 です。同日時点で確認した WinGet の定義では、[MSIX 版の `ImageMagick.Q16-HDRI`](https://github.com/microsoft/winget-pkgs/blob/master/manifests/i/ImageMagick/Q16-HDRI/7.1.2.37/ImageMagick.Q16-HDRI.installer.yaml) は 7.1.2.37、[EXE 版の `ImageMagick.ImageMagick`](https://github.com/microsoft/winget-pkgs/blob/master/manifests/i/ImageMagick/ImageMagick/7.1.2.29/ImageMagick.ImageMagick.installer.yaml) は 7.1.2.29 でした。MSIX 版と EXE 版は別のパッケージ ID で管理されるため、インストール前に `winget show` の結果から選択したパッケージとバージョンを確認します。

WinGet の表示が更新されていない場合でも、ImageMagick 側に新しい版が存在することがあります。最新安定版を指定して導入する必要がある場合は、公式配布ページから直接取得します。

### 3. ImageMagick をインストールする

```powershell
winget install --id ImageMagick.Q16-HDRI --exact
```

WinGet が対象パッケージを取得し、インストール処理を実行します。`--version` を指定していないため、選択した配布元で利用可能な適用対象の最新版が選ばれます。成功を示す結果が表示されたことを確認してください。権限や利用条件に関する確認が表示された場合は、内容を確認して操作します。

確認した MSIX の通常の保存先は `C:\Program Files\WindowsApps` 配下です。Windows が管理するインストール領域であり、展開先を任意のフォルダーに指定するポータブル版とは異なります。[Microsoft の MSIX パッケージ保存場所の仕様](https://learn.microsoft.com/ja-jp/windows/msix/package/package-volumes) に、Windows が管理する領域について記載されています。

インストール処理が終了したら、PowerShell とそれを起動したターミナルを閉じ、スタートメニューから新しく Windows PowerShell を開きます。

### 4. magick コマンドの起動を確認する
{: #verify-command}

```powershell
magick -version
```

`-version` は ImageMagick のバージョンとビルド情報を表示して終了します。画像の作成や設定の変更は行いません。[ImageMagick のオプション仕様](https://imagemagick.org/command-line-options/) に表示内容が記載されています。

バージョン行に ImageMagick 7 が表示され、選んだ配布物に対応する情報が含まれることを確認します。Q16-HDRI 版では `Q16-HDRI` が含まれます。Q16 は色成分の精度、HDRI は通常の範囲外の値も扱える計算方式を表します。各版の選択理由は [配布物の種類と選択基準](#build-selection) で解説しています。

コマンドが見つからない場合は、[コマンドを実行できない場合](#command-not-found) の条件に応じた対処が必要です。

### 5. 画像の読み書きを確認する
{: #verify-image}

バージョン情報の表示だけでは、画像を処理できることまでは確認できません。ImageMagick に組み込まれているサンプル画像を利用して、ファイルの書き込みと読み取りを確認します。外部の画像ファイルを用意する必要はありません。

エクスプローラーで `C:\` を開き、`MyWork`、その中の `Software`、さらにその中の `ImageMagick-test` を順に作成します。既に存在する親フォルダーは作り直しません。検証用フォルダーも既に存在する場合は、`logo.gif` を上書きしないよう、その配下とは別の新規フォルダーを作成し、以降のパスを実際の作成先に置き換えてください。PowerShell で作業場所を切り替えます。

```powershell
Set-Location 'C:\MyWork\Software\ImageMagick-test'
```

`Set-Location` は PowerShell の現在の作業フォルダーを変更します。指定先が存在し、プロンプトのパスがそのフォルダーに変わったことを確認します。以降、ファイル名だけで指定した入出力はこのフォルダーを基準とします。

```powershell
magick logo: logo.gif
```

`logo:` は ImageMagick に組み込まれたサンプル画像を指定します。`logo.gif` は保存するファイル名です。拡張子から GIF 形式が選択され、作業フォルダーにファイルが作成されます。既に同名のファイルが存在すると上書きされるため、ここでは存在しない状態から実行します。

次に、作成したファイルの内容を確認します。

```powershell
magick identify -format '%m %wx%h\n' logo.gif
```

`identify` は画像ファイルの情報を取得する操作です。`-format` は表示形式を指定し、`%m` は画像形式、`%w` は幅、`%h` は高さ、`\n` は改行を表します。幅と高さの間の `x` は区切り文字です。ファイルの内容は変更しません。[ImageMagick の画像情報表示仕様](https://imagemagick.org/escape/) に各指定の意味が記載されています。

出力例：

```text
GIF 640x480
```

この例では GIF 形式の幅 640 ピクセル、高さ 480 ピクセルの画像が読み取れたことを示します。画像が GIF として保存され、エラーなく情報を取得できれば、導入作業は完了です。[公式ダウンロードページ](https://imagemagick.org/download/) の Windows Binary Release でも、同じサンプル画像の作成と読み取りを使って動作を確認しています。

以降は導入方法の選択や、実際の開発作業で必要となる場合に読む補足です。基本手順を完了した場合、別の配布物を導入する必要はありません。

---

## WinGet で EXE 版を導入する場合
{: #winget-exe-installation}

MSIX ではなく EXE インストーラーを WinGet から取得する場合は、`ImageMagick.ImageMagick` を指定します。基本手順の `ImageMagick.Q16-HDRI` とは別のパッケージで、どちらも ImageMagick 7 の画像処理コマンドを導入するためのものです。確認時点の登録版が異なるため、公開済みの最新版を直接取得したい場合は [公式 EXE インストーラーによる導入](#exe-installation) を選びます。

スタートメニューから Windows PowerShell を開き、先に登録情報を確認します。

```powershell
winget show --id ImageMagick.ImageMagick --exact
```

`show` はパッケージの情報を表示する操作で、インストールは行いません。パッケージ ID、バージョン、インストーラー形式が意図したものか確認します。項目の意味は [WinGet の `show` コマンド](https://learn.microsoft.com/ja-jp/windows/package-manager/winget/show) に記載されています。

EXE 版を選択した場合は、次のコマンドでインストールします。

```powershell
winget install --id ImageMagick.ImageMagick --exact
```

`install` は選択したパッケージを導入します。`--id` でパッケージ ID を指定し、`--exact` で完全一致に限定します。インストーラーの実行と登録処理によって Windows の状態が変わります。成功を示す結果を確認したら PowerShell を開き直し、[起動確認](#verify-command) と [画像の読み書きの確認](#verify-image) を行います。コマンド名で起動できない場合に限り、[PATH の登録手順](#register-path) に従って実行ファイルの配置先を登録します。

---

## 公式配布物を直接使用する場合

### 公式 EXE インストーラーによる導入
{: #exe-installation}

EXE インストーラーは、ブラウザーで配布物を選択してセットアップを実行する方式です。WinGet と異なり、ImageMagick のリリースから直接入手するため、WinGet への登録を待たずに公開済みの版を選べます。

1. [公式ダウンロードページ](https://imagemagick.org/download/) の Windows Binary Release を開きます。
2. x64 環境では、公式ページの推奨欄に掲載されている Win64 Dynamic Q16-HDRI を選びます。2026年12月19日時点のファイル名は `ImageMagick-7.1.2-38-Q16-HDRI-x64-dll.exe` です。ARM64 または x86 の環境では Alternate Windows Installers の Q16-HDRI Dynamic 行から対応する列を選びます。
3. ダウンロードした EXE を開き、セットアップを進めます。インストール先を指定できる場合は、例として `C:\MyWork\Software\ImageMagick` を指定します。インストール先を指定する要件があり、セットアップ側で指定できない場合は、[ポータブル版](#portable-installation) を使用します。導入に必要な権限を持つアカウントで実行してください。
4. コマンドを名前だけで実行するため、セットアップに PATH への追加項目が表示される場合は有効にします。ImageMagick 7 の `magick` コマンドを利用するだけなら、旧コマンド用の追加実行ファイルや C/C++ 開発用ヘッダーは不要です。旧コマンド用の項目を選んでも、画像変換に必要な `magick` 自体の機能が増えるわけではありません。
5. セットアップが終了したら PowerShell を開き直し、[magick コマンドの起動確認](#verify-command) と [画像の読み書きの確認](#verify-image) を行います。PATH が設定されていない場合の追加方法は [PATH に実行ファイルの場所を登録する](#register-path) に記載しています。

### ポータブル版による導入
{: #portable-installation}

ポータブル版は、アプリとしてのインストール処理を行わず、展開したファイルを直接実行する方式です。プロジェクトや作業環境で本体の配置先を固定したい場合に使用します。Windows のアプリ登録や WinGet による更新管理が必要な場合は、WinGet 方式を選択します。

1. [公式ダウンロードページ](https://imagemagick.org/download/) の Portable Windows Archives にある Q16-HDRI Static 行から、Windows のアーキテクチャに対応するファイルを取得します。x64 の例は `ImageMagick-7.1.2-38-portable-Q16-HDRI-x64.7z` です。
2. エクスプローラーで `C:\` を開き、`MyWork`、その中の `Software`、さらにその中の `ImageMagick` を順に作成します。既に存在する親フォルダーはそのまま使用します。`ImageMagick` フォルダーに既存ファイルがある場合は、別の新規フォルダーを用意し、後続の実行ファイルのパスをその配置先に合わせます。
3. ダウンロードした 7z ファイルを開き、内容を `C:\MyWork\Software\ImageMagick` に展開します。Windows 11 24H2 は 7z ファイルの展開に対応しています。対応していない Windows では、別途 7z 対応の展開ツールが必要です。[Microsoft の圧縮・展開手順](https://support.microsoft.com/ja-jp/windows/experience/storage-filemanagement/zip-and-unzip-files) に対応形式が記載されています。
4. エクスプローラーで展開先を開き、`magick.exe` が存在するフォルダーを確認します。展開によって下位フォルダーが作られた場合は、そのフォルダーが実際の実行ファイルの配置先です。

例えば `C:\MyWork\Software\ImageMagick\magick.exe` に配置された場合は、PowerShell から次のように実行します。

```powershell
& 'C:\MyWork\Software\ImageMagick\magick.exe' -version
```

`&` は指定した実行ファイルを呼び出す PowerShell の演算子です。引用符で囲んだ部分は実行ファイルのパスであり、`-version` は ImageMagick の情報を表示します。配置先が異なる場合は、確認した実際のパスに置き換えます。バージョン情報が表示されれば、本体を直接起動できています。

PATH を変更せずに画像の読み書きを確認する場合は、エクスプローラーで `C:\` を開き、`MyWork`、`Software`、`ImageMagick-test` の順にフォルダーを作成します。既に存在する親フォルダーはそのまま使用し、検証用フォルダーも存在する場合は、既存ファイルと重ならない別の新規フォルダーを選んでください。

次の例は `magick.exe` が `C:\MyWork\Software\ImageMagick` に配置されている場合です。実際の配置先と検証用フォルダーが異なる場合は、対応するパスに置き換えます。

```powershell
& 'C:\MyWork\Software\ImageMagick\magick.exe' logo: 'C:\MyWork\Software\ImageMagick-test\logo.gif'
```

`logo:` は組み込みのサンプル画像で、最後のパスは新しく作成する GIF ファイルです。正常に終了したら、次のコマンドで内容を読み取ります。

```powershell
& 'C:\MyWork\Software\ImageMagick\magick.exe' identify -format '%m %wx%h\n' 'C:\MyWork\Software\ImageMagick-test\logo.gif'
```

`identify` は画像情報の取得、`-format` は表示形式の指定です。`%m` は画像形式、`%w` と `%h` は幅と高さ、`\n` は改行を表します。[ImageMagick の表示形式](https://imagemagick.org/escape/) に各項目が記載されています。出力が `GIF 640x480` となれば、ファイルの作成と読み取りを確認でき、ポータブル版の導入作業は完了です。

別の作業フォルダーから `magick` とだけ入力して起動する必要がある場合に限り、次の PATH 登録を行います。登録後は [起動確認](#verify-command) で結果を確認します。

### PATH に実行ファイルの場所を登録する
{: #register-path}

EXE インストーラーが PATH を登録していない場合や、ポータブル版を任意の作業フォルダーから起動したい場合だけ、この操作を行います。WinGet の MSIX の管理領域を直接登録する操作ではありません。

1. Windows の検索で「環境変数を編集」を検索し、アカウントの環境変数を編集する画面を開きます。
2. ユーザー環境変数の `Path` を選択し、「編集」を開きます。
3. 「新規」で `magick.exe` のあるフォルダー（例：`C:\MyWork\Software\ImageMagick`）を追加します。ファイル名の `magick.exe` 自体は追加しません。
4. 「OK」で編集画面と環境変数の画面を確定します。既に登録されている他のフォルダーは変更しません。
5. PowerShell とターミナルを開き直して、[起動確認](#verify-command) を行います。

ユーザー環境変数の変更はそのアカウントに適用されます。システム環境変数を変更すると他のアカウントにも影響するため、全ユーザーで共有する要件がなければユーザー側に登録します。既に起動しているプログラムは変更前の環境変数を保持していることがあるため、起動し直す必要があります。[Microsoft Learn の環境変数の説明](https://learn.microsoft.com/ja-jp/powershell/module/microsoft.powershell.core/about/about_environment_variables) に適用範囲と継承の仕組みが記載されています。

## 配布物の種類と選択基準
{: #build-selection}

同じアーキテクチャの配布物でも、画像処理時の数値の扱いと、本体を構成するファイルの形式が異なります。本記事の WinGet の基本手順では Q16-HDRI を使用します。必要な処理精度や中間値の扱いが異なる場合は、下表に従って別の版を選びます。公式 EXE インストーラーを使用する場合は Dynamic、ポータブル版の場合は配布されている Static を選択します。

| 表記 | 違い | 選択条件 |
| --- | --- | --- |
| x64 / arm64 / x86 | 対応する CPU と Windows のアーキテクチャ | Windows のシステムの種類に合わせる |
| Q8 / Q16 | 色成分を扱う精度 | 8 ビットで足りる処理なら Q8、16 ビットの入力や中間計算の精度を維持したいなら Q16 |
| HDRI あり / なし | 通常の値の範囲外を表現できるか | 中間計算で値を保持したい場合は HDRI あり、整数範囲内の処理でメモリ使用量を抑えたい場合は HDRI なしも候補 |
| Dynamic / Static | ImageMagick のライブラリを別ファイルとして読み込むか、実行ファイルに組み込むか | 通常の公式インストーラーでは Dynamic、展開して配置する場合は公式の Static ポータブル版 |

Q16-HDRI を選んでも、すべての出力画像が 16 ビットになるわけではありません。例えば 8 ビットの JPEG を読み込んで PNG に保存する場合、実際の出力形式やビット深度は画像データと保存時の設定によって決まります。Q16 は処理時の精度を指定する配布物の区別です。

HDRI は計算途中の負の値や通常の最大値を超える値を保持できるため、複数の画像処理を連続して行う際に途中の値を失いにくくなります。その代わり、HDRI なしの同等の構成よりメモリ消費や処理時間が増える場合があります。[ImageMagick 7 の HDRI の説明](https://imagemagick.org/porting/) と [公式配布物の説明](https://imagemagick.org/download/) に各形式の違いが記載されています。

Dynamic と Static の違いはライブラリの配置方式であり、Static があらゆる外部依存を持たないことや、出力画質が高いことを意味するものではありません。

## コマンドを実行できない場合
{: #command-not-found}

インストール後に `magick -version` が実行できない場合は、PowerShell を開き直したうえで次のコマンドを実行します。

```powershell
Get-Command magick
```

`Get-Command` は PowerShell が `magick` という名前をどのコマンドに対応付けるか確認する操作で、インストールや設定の変更は行いません。コマンドが見つかれば `Source` 欄などに解決先が表示されます。見つからなければエラーとなり、`Source` 欄は表示されません。この結果だけでインストールの失敗や原因を断定することはできません。[Microsoft Learn の Get-Command](https://learn.microsoft.com/ja-jp/powershell/module/microsoft.powershell.core/get-command) に取得対象が記載されています。

名前が見つからず、公式 EXE またはポータブル版の `magick.exe` が配置先に存在する場合は、[PATH の登録手順](#register-path) を使用します。WinGet の MSIX 版では、Windows の「設定」で「アプリ実行エイリアス」を検索し、ImageMagick の項目が一覧に存在して無効になっている場合に有効にします。項目が存在しなければ、パッケージの登録状態を確認する必要があります。MSIX の管理領域を直接書き換える手順ではありません。

名前が見つかるのに `magick -version` を起動できない場合は、名前の解決とは別の問題です。表示されたエラー内容を確認します。

コマンドは見つかるものの DLL 不足などで起動できない場合、[公式ダウンロードページ](https://imagemagick.org/download/) に案内されている Visual C++ 再頒布可能パッケージが必要な場合があります。エラー内容を確認し、必要な構成を導入してから再度 `magick -version` を実行します。

なお、Windows にも `convert.exe` という別のコマンドがあります。ImageMagick 7 の画像形式変換では `convert` ではなく `magick` を使用します。ImageMagick 7 の主要なコマンドは [公式 Command-line Tools](https://imagemagick.org/command-line-tools/) に掲載されています。

## プロジェクトで画像を変換する例

画像素材を管理するプロジェクトでは、元の画像と変換後の画像を異なるファイル名で管理すると、変換処理によって元のファイルを上書きせずに済みます。

次の例では、[画像の読み書きの確認](#verify-image) または [ポータブル版の直接実行手順](#portable-installation) で作成した `logo.gif` を、別ファイルの `logo.png` に変換します。PowerShell の作業フォルダーを検証用フォルダーにします。既にそのフォルダーにいる場合、この切り替えは不要です。

```powershell
Set-Location 'C:\MyWork\Software\ImageMagick-test'
```

`Set-Location` は作業フォルダーを変更するだけで、画像ファイルは変更しません。別の検証用フォルダーを作成した場合は、実際のパスを指定します。入力の `logo.gif` が存在し、出力先の `logo.png` がまだ存在しないことを確認してから、採用した導入方式に対応するコマンドを一方だけ実行します。

WinGet、または PATH に実行ファイルを登録した EXE・ポータブル版の場合：

```powershell
magick logo.gif logo.png
```

ポータブル版を PATH に登録していない場合（実行ファイルが例示した配置先にあるとき）：

```powershell
& 'C:\MyWork\Software\ImageMagick\magick.exe' logo.gif logo.png
```

いずれも最初のファイル名は読み取り元、最後のファイル名は書き込み先です。GIF を読み取り、PNG 形式の新しいファイルを書き込みます。元の `logo.gif` は残ります。[ImageMagick のコマンド処理順序](https://imagemagick.org/command-line-processing/) に入力と出力の指定方法が記載されています。

変換結果の確認も、実行ファイルの呼び出し方に合わせて次のどちらか一方を使用します。WinGet または PATH 登録済みの場合：

```powershell
magick identify -format '%m %wx%h\n' logo.png
```

PATH 未登録のポータブル版の場合：

```powershell
& 'C:\MyWork\Software\ImageMagick\magick.exe' identify -format '%m %wx%h\n' logo.png
```

`identify -format` は画像の形式と寸法を表示し、ファイルを変更しません。各記号の意味は [画像情報の確認方法](#verify-image) で説明しています。実行結果の例は次のとおりです。

```text
PNG 640x480
```

`PNG` は画像形式、`640x480` は幅と高さをピクセル数で示します。画像形式が PNG に変わり、寸法が元の画像と同じであることを確認します。これは画像の全画素や付随情報の一致を検証するものではありません。

## まとめ

Windows で ImageMagick を利用するには、対応する配布物を一つ導入し、`magick -version` で起動、サンプル画像の書き込みと読み取りで動作を確認します。

WinGet を使う場合は、パッケージ ID によって MSIX 版と EXE 版を選びます。本記事の基本手順は MSIX 版です。公開済みの最新版を直接選ぶ場合は公式サイトの EXE インストーラー、アプリを登録せず配置先を指定する場合はポータブル版を使用します。いずれの方式でも、ImageMagick 7 の `magick` コマンドで画像を処理する点は共通です。
