---
title: WindowsにImageMagickをインストールする方法
date: 2026-12-19 17:38:00 +0900
description: WindowsでImageMagickを導入し、コマンドによる画像形式の変換まで確認します。WinGet、インストーラー版、ポータブル版の違いと配布形式の選び方も解説します。
categories:
  - 開発環境・開発ツール
tags:
  - ImageMagick
  - Windows
  - WinGet
---

Windowsのx64（64ビットIntel・AMD）PCにImageMagickを新規導入する場合は、PowerShellで次のコマンドを実行します。この基本手順では、WinGetからQ16-HDRI版のMSIXパッケージをインストールし、画像形式の変換まで確認します。

```powershell
winget install --id ImageMagick.Q16-HDRI --exact --source winget
```

このコマンドは、[ImageMagick公式ダウンロードページ](https://imagemagick.org/download/)が案内するQ16-HDRI版を、Windowsのパッケージ管理ツールWinGetで導入します。Q16-HDRIは色の計算精度に関する構成名です。ここでは公式が案内する構成を採用し、特別な画質設定を追加せずに画像変換を始めます。

導入後は、新しく開いたPowerShellで `magick -version` を実行し、ImageMagickが起動することを確認します。

このWinGetパッケージとして登録されているMSIX版はx64用です。x86（32ビット）やarm64（64ビットARM）のPCで導入する場合、またはEXE形式を選ぶ場合は[EXE版の手順](#exe-install)で解説しています。インストーラーを使わずに配置する方法は[ポータブル版の手順](#portable-install)で解説しています。

## WinGetでインストールする基本手順
{: #winget-install}

### 1. ImageMagickをインストールする

PowerShellを開き、次のコマンドを実行します。

```powershell
winget install --id ImageMagick.Q16-HDRI --exact --source winget
```

| 指定 | 意味 |
| --- | --- |
| `install` | 指定したアプリケーションをインストールする |
| `--id ImageMagick.Q16-HDRI` | パッケージの識別子を指定する |
| `--exact` | 識別子が完全に一致するパッケージだけを選ぶ |
| `--source winget` | WinGetのコミュニティリポジトリを取得元に指定する |

ImageMagickには複数の配布形式があります。製品名だけで検索するのではなく、識別子と取得元を指定することで、公式ページが案内するパッケージを選択します。

[WinGetのinstallコマンドの仕様](https://learn.microsoft.com/ja-jp/windows/package-manager/winget/install)によると、バージョンを指定しない場合は取得元で利用できる最新バージョンが選択されます。WinGetがパッケージ情報から対応するインストーラーを選び、ダウンロードとインストールを行うため、ブラウザで配布ファイルを選ぶ操作は不要です。

利用条件への同意を求められた場合は表示内容を確認し、同意する場合にインストールを続行してください。インストールの成功が表示されたら次の手順に進みます。

2026年12月19日に確認した[このパッケージの公式登録情報（7.1.2.37）](https://github.com/microsoft/winget-pkgs/blob/master/manifests/i/ImageMagick/Q16-HDRI/7.1.2.37/ImageMagick.Q16-HDRI.installer.yaml)では、対象アーキテクチャはx64、配布形式はMSIX（Windowsのアプリパッケージ形式）です。公式GitHubリリースのMSIXバンドルがダウンロードされます。公式サイトの推奨EXEとはインストーラーが異なり、登録・公開の時期によって両者のバージョンも異なる場合があります。

### 2. コマンドが起動することを確認する
{: #verify-installation}

開いているPowerShellを閉じ、新しくPowerShellを起動して次のコマンドを実行します。

```powershell
magick -version
```

`magick` はImageMagick 7の画像処理コマンドです。`-version` は起動したImageMagickのバージョンや構成情報を表示する指定で、画像ファイルを作成・変更する操作ではありません。

出力の先頭に `Version: ImageMagick 7.` で始まる行が表示されることを確認します。続く数字は導入されたバージョンを表し、Q16やHDRIなどの表示から導入された種類も確認できます。具体的なバージョン番号はインストールした時点の配布内容によって異なります。

新しいPowerShellで実行するのは、インストール前から起動しているプロセスに、インストール後のコマンド検索環境が反映されていない場合があるためです。

### 3. 画像形式の変換を確認する
{: #verify-conversion}

実際に画像の読み込みと書き出しが行えることを確認します。説明用の入力として、既存の静止PNG画像を `input.png` という名前でPowerShellの現在の作業ディレクトリに用意してください。出力先となる `output.webp` は存在しない状態とします。

```powershell
magick input.png output.webp
```

最初の引数は入力ファイル、最後の引数は出力ファイルです。ImageMagickはPNG画像を読み込み、出力ファイル名の拡張子に対応するWebP形式で書き出します。元の `input.png` は変更されません。このような入力・出力ファイルの指定方法は、[Command-line Processing](https://imagemagick.org/command-line-processing/)に記載されています。

変換後は同じディレクトリに `output.webp` が作成されていることを確認し、次のコマンドを実行します。

```powershell
magick identify output.webp
```

`identify` は画像の形式や幅・高さなどを取得するサブコマンドです。画像を書き換えることはありません。

出力の先頭付近にファイル名 `output.webp`、画像形式 `WEBP`、画像の寸法が表示されます。例えば入力が幅800、高さ600ピクセルの画像であれば、寸法は `800x600` と表示されます。これは説明用の期待結果であり、実際の値は入力画像によって異なります。[Identifyの公式資料](https://imagemagick.org/identify/)に出力形式と各項目の説明があります。

バージョン情報が表示され、画像形式の変換と変換後の画像情報の取得が成功すれば、ImageMagickの導入と基本動作の確認は完了です。

---

## 導入方法の違いと選び方
{: #installation-methods}

x64のPCで公式が案内するQ16-HDRI版をコマンド一つで導入するなら[基本手順のWinGet版](#winget-install)を選びます。x86・arm64のPCやEXE形式を使いたい場合は[EXE版](#exe-install)、インストールせず任意の場所から起動する場合は[ポータブル版](#portable-install)を選びます。いずれも画像を変換するためのImageMagickであり、同じ目的に対して複数の方法を順に実行する必要はありません。

WinGetは配布物を取得してインストールする手段です。一方、MSIXとEXEはインストーラーの形式、7zは展開して使うアーカイブの形式です。WinGetでEXE形式も導入できるため、「WinGet」と「EXE」を別種のソフトウェアとして比較することはできません。

| 導入経路 | 配布形式 | 今回扱う構成・対象PC | 選択する条件 |
| --- | --- | --- | --- |
| WinGetの基本手順 | MSIX | Q16-HDRI・x64 | パッケージIDを指定して導入する |
| WinGetの別パッケージ | EXE | Q16-HDRI・x86 / x64 / arm64 | WinGetでEXE版を導入する |
| 公式サイトから直接取得 | EXE | 構成を選択・x86 / x64 / arm64 | 配布形式やファイルを自分で選ぶ |
| 公式サイトから直接取得 | 7z | Q16-HDRI Static・x86 / x64 / arm64 | インストーラーを実行せず配置する |

[MicrosoftのWinGetパッケージ定義](https://github.com/microsoft/winget-pkgs/blob/master/manifests/i/ImageMagick/ImageMagick/7.1.2.38/ImageMagick.ImageMagick.installer.yaml)では、`ImageMagick.ImageMagick` はx86・x64・arm64向けのQ16-HDRI EXEとして登録されています。基本手順で使う `ImageMagick.Q16-HDRI` は前述のとおりx64向けのMSIXです。識別子を指定すれば、WinGetで取得するインストーラーの種類を区別できます。

WinGetからEXE版を選び、インストーラー画面で設定を確認する場合は、次のコマンドをPowerShellで実行します。

```powershell
winget install --id ImageMagick.ImageMagick --exact --source winget --interactive
```

`install`、`--id`、`--exact`、`--source` の役割は[基本手順](#winget-install)と同じです。`--id` の値を変えることで取得対象をEXE版に切り替えます。`--interactive` はインストーラーを対話形式で実行する指定で、[Microsoftのinstallコマンドの仕様](https://learn.microsoft.com/ja-jp/windows/package-manager/winget/install)に記載されています。表示されたインストーラーでの設定と完了後の確認は、次の[EXE版の手順](#exe-install)と共通です。このコマンドは基本手順と併用するものではありません。

WinGetを基本手順に採用したのは、Q16-HDRI版のパッケージを識別子で指定し、ファイルの選択をWinGetに任せられるためです。配布ファイルを直接選ぶ場合との違いは導入操作にあり、PNGからWebPへの変換にはいずれも `magick` を使用します。

### EXE版でインストールする場合
{: #exe-install}

EXE版は、インストーラーの画面で保存先や追加項目を確認してインストールする方法です。公式サイトから取得する場合と、前述の[WinGetでEXE版を対話形式で起動する場合](#installation-methods)は、インストーラーの種類が共通です。

1. [ImageMagick公式ダウンロードページ](https://imagemagick.org/download/)の `Windows Binary Release` を開きます。x64のPCなら、推奨として掲載されている `Win64 Dynamic Q16-HDRI` のEXEを選びます。arm64やx86のPCでは、`Alternate Windows Installers` の `Q16-HDRI Dynamic` の行から、それぞれ `arm64` または `x86` を選びます。WinGetの対話形式でEXE版を起動した場合、このダウンロード操作は不要です。
2. 取得したEXEを実行します。`License Agreement`（利用条件）の画面では、内容を確認して同意する場合に `I accept the agreement` を選択し、`Next` を押します。
3. `Select Destination Location`（インストール先）の画面では、表示された配置先を確認します。別の場所に保存したい場合だけ変更し、`Next` を押します。`Select Start Menu Folder` などの画面が表示された場合も、表示内容を確認して `Next` で進みます。
4. `Select Additional Tasks`（追加の作業）の画面では、`Add application directory to your system path` をオンにします。`Install legacy utilities (e.g. identify)` と `Install development headers for C and C++` は、この記事の `magick` コマンドによる変換には不要なのでオフにします。選択したら `Next` を押します。
5. `Ready to Install` でインストール先と追加項目を確認し、`Install` を押します。処理が終了したら `Finish` を押してインストーラーを閉じます。

PATHは、Windowsが実行ファイルを名前で探すディレクトリの一覧です。手順4でImageMagickの配置先をPATHに追加すると、任意の作業ディレクトリから `magick` を起動できます。追加しない場合は、実行ファイルの場所を毎回指定する必要があります。旧形式コマンドを追加しなくても、ImageMagick 7では `magick identify` を使用できます。

追加項目の英語表記とPATH更新の仕組みは、ImageMagickが公開している[Inno Setup用の追加項目定義](https://github.com/ImageMagick/ImageMagick-Windows/blob/05e1c550d02b81b110d5ebec52189163b7aa2ca7/Installer/Inno/inc/tasks-update-path.isx)と[旧形式コマンドの定義](https://github.com/ImageMagick/ImageMagick-Windows/blob/05e1c550d02b81b110d5ebec52189163b7aa2ca7/Installer/Inno/inc/tasks-legacy.isx)で確認できます。ただし、これらは2025年の公開ソースであり、2026年12月の配布EXEの実画面との一致までは確認していません。表示が異なる場合は、実際の画面でPATH登録の項目を確認してください。

インストールが完了したら、新しいPowerShellで[バージョン情報の確認](#verify-installation)を行い、続けて[PNGからWebPへの変換](#verify-conversion)で起動と画像処理の両方を確認します。この2つが成功すればEXE版の導入確認は完了です。

### ポータブル版を利用する場合
{: #portable-install}

インストーラーを実行せず、ImageMagickを配置したディレクトリから利用したい場合は、[公式ダウンロードページ](https://imagemagick.org/download/)の `Portable Windows Archives` から、使用するPCの種類に対応したQ16-HDRI Staticのアーカイブ（拡張子 `.7z`）を取得します。

公式ページによれば、ポータブル版は展開して使用する形式で、インストーラーによるセットアップやWindowsレジストリへの登録を必要としません。例えば `C:\MyWork\Software\ImageMagick` に展開し、その直下に `magick.exe` がある状態とします。実際の展開先が異なる場合は、以下のコマンドのパスを実行ファイルのある場所に置き換えます。

```powershell
& 'C:\MyWork\Software\ImageMagick\magick.exe' -version
```

PowerShellの `&` は、後続のパスで指定したプログラムを実行する演算子です。ここではPATHからプログラムを検索せず、展開した実行ファイルを直接起動しています。バージョン情報が表示されれば、配置したImageMagickが起動することを確認できます。

例えば同じディレクトリに配置したプログラムを利用して画像を変換する場合は、次のように実行します。現在の作業ディレクトリに既存の静止PNG画像 `input.png` を用意し、出力先 `output.webp` が存在しない状態で実行します。

```powershell
& 'C:\MyWork\Software\ImageMagick\magick.exe' input.png output.webp
```

指定したImageMagickが現在の作業ディレクトリにある `input.png` を読み込み、そこへ `output.webp` を書き出します。入力画像は変更されません。続けて、同じ実行ファイルで出力画像の情報を確認します。

```powershell
& 'C:\MyWork\Software\ImageMagick\magick.exe' identify output.webp
```

`identify` は画像の情報を取得するだけで、ファイルを書き換えません。出力に `output.webp` と `WEBP` が含まれ、画像の寸法が入力と一致することを確認します。複数の配置先を使い分ける場合にも、実行ファイルのパスを指定すれば使用するImageMagickを選べます。

## 配布ファイルの名称と選択基準
{: #build-selection}

公式サイトから直接ダウンロードする場合は、まずPCに対応する種類を選び、次に色の処理精度と配布形式を選びます。

[公式ダウンロードページ](https://imagemagick.org/download/)では、各配布ファイルの名称に以下の区別を使用しています。

| 表記 | 違い・選択条件 |
| --- | --- |
| x64 | 64ビットIntel・AMD向け |
| arm64 | 64ビットARM向け |
| x86 | 32ビット向け |
| Q8 | 色の成分を8ビットの精度で扱う構成 |
| Q16 | 色の成分を16ビットの精度で扱う構成。Q8より細かい値を保持できる |
| HDRI | 通常の範囲外の値や小数を含む計算を扱える構成 |
| Dynamic（dll） | ImageMagickのライブラリを実行ファイルとは別の共有ライブラリとして利用する構成 |
| Static | ImageMagickのライブラリを実行ファイルに組み込んだ構成 |

### Q8・Q16・Q16-HDRIの違い

Q8、Q16、Q16-HDRIは画像の色の処理精度に関する選択肢です。この記事の基本手順では、公式のWindows向け推奨構成と同じQ16-HDRIを選びます。8ビットを超える精度を維持する必要がなく、メモリ使用量を抑えることを優先する場合はQ8が選択肢になります。16ビットの精度は必要でも、HDRIによる計算が不要な場合はHDRIを含まないQ16を選ぶ余地があります。

例えば8ビットの画像でも、明るさの調整や複数回の計算を行う際、途中の計算精度が最終結果に影響する場合があります。HDRIは途中の小数や通常の色の範囲を超える値を保持できる一方、メモリ使用量や処理時間に影響します。[ImageMagick 7の移行資料](https://imagemagick.org/porting/)にはHDRIの効果とその代償が説明されています。

Q16やHDRIを選んだからといって、元画像に記録されていない情報が復元されたり、すべての出力が16ビット画像になったりするわけではありません。出力形式や保存時の設定によって結果が決まります。

### DynamicとStaticの違い

DynamicはImageMagickの共有ライブラリを別ファイルとして利用する構成で、Staticはライブラリを実行ファイルへ組み込む構成です。どちらも `magick` による画像変換に使用でき、同じQ16-HDRIの構成ならこの違い自体は色の計算精度を変えません。公式サイトが推奨するEXE版をインストールする場合はDynamicを選び、インストーラーを使わずアーカイブを展開して利用する場合はStaticのポータブル版を選びます。

違いは主にファイルの構成と配布方法です。Dynamicでは実行時に別ファイルの共有ライブラリを読み込み、StaticではImageMagickのライブラリが実行ファイルに組み込まれています。ただしStaticでも、あらゆる外部プログラムや補助ファイルが不要になるわけではありません。[ImageMagick公式ダウンロードページ](https://imagemagick.org/download/)には、両方のEXEとStaticのポータブルアーカイブが分けて掲載されています。

## 開発プロジェクトでの利用例

Webサイトで使用する画像をPNGからWebPへ変換する場合、プロジェクト内の画像を置いたディレクトリから基本手順と同じコマンドを実行します。例えば `input.png` を原本、`output.webp` をWebサイトで配信する画像として分けて管理します。

WinGetまたはPATHを設定したEXE版では `magick` で呼び出せるため、プロジェクトごとにImageMagickを配置する必要はありません。特定の配置先の実行ファイルを指定したい場合は、[ポータブル版の手順](#portable-install)のようにパスを直接指定します。

ImageMagick 7では、画像変換には `magick`、画像情報の取得には `magick identify` を使用します。[公式コマンド一覧](https://imagemagick.org/command-line-tools/)で説明されているように、旧版の個別コマンドを追加しなくても、現在のコマンド形式で基本的な画像処理を行えます。

## まとめ

Windowsのx64環境では、ImageMagick公式サイトが案内するQ16-HDRI版をWinGetからMSIX形式で導入し、バージョン表示とPNGからWebPへの変換で動作を確認します。x86・arm64環境やインストーラーの設定を選ぶ場合はEXE版、インストールせず指定ディレクトリから起動する場合はポータブル版を選びます。WinGetでもEXE版を指定できるため、導入経路と配布形式を区別して選択します。
