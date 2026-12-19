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

WindowsでImageMagickをコマンドとして使い始めるには、PowerShellで次のコマンドを実行します。ImageMagickを新規導入し、画像形式の変換やリサイズを行うことを想定しています。

```powershell
winget install --id ImageMagick.Q16-HDRI --exact --source winget
```

このコマンドは、[ImageMagick公式ダウンロードページ](https://imagemagick.org/download/)で案内されているQ16-HDRI版を、Windowsのパッケージ管理ツールであるWinGetからインストールするものです。Q16-HDRIは画像の色を扱う際の精度と計算方法を表す名称で、通常の画像加工にも利用できます。

導入後は、新しく開いたPowerShellで `magick -version` を実行し、ImageMagickが起動することを確認します。

基本手順はWinGetの取得元で使用中のPCに対応するパッケージが提供されている場合を対象とします。配布ファイルを直接選ぶ場合は[EXE版の手順](#exe-install)、インストーラーを使わずに配置する場合は[ポータブル版の手順](#portable-install)を使用します。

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

2026年12月19日に確認した[WinGetのパッケージ定義（7.1.2.37）](https://github.com/microsoft/winget-pkgs/blob/master/manifests/i/ImageMagick/Q16-HDRI/7.1.2.37/ImageMagick.Q16-HDRI.installer.yaml)では、x64向けとして登録されているインストーラーの種類はMSIX（Windowsのアプリパッケージ形式）、取得先はImageMagick公式GitHubリリースのMSIXバンドルです。公式サイトからダウンロードするEXE版と同一のインストーラーではありません。また、公式サイトとWinGetの掲載バージョンは、公開・登録の時点によって一致しない場合があります。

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

コマンドで導入を管理する場合はWinGet、配布ファイルを直接選んでインストールする場合はEXE版、インストールせず特定のディレクトリに配置する場合はポータブル版を選びます。いずれもImageMagickの画像処理機能を利用するための配布方法であり、同じ種類のImageMagickを使うために複数の方法を実行する必要はありません。

| 導入方法 | 実行する操作 | 配置・管理の違い |
| --- | --- | --- |
| WinGet | パッケージを指定してインストール | パッケージ管理ツールから導入する |
| EXE版 | 公式サイトからインストーラーを取得して実行 | インストーラーで導入する |
| ポータブル版 | 公式サイトからアーカイブを取得して展開 | 展開先から直接実行する |

WinGetを基本手順に採用した理由は、パッケージの識別子を指定するだけで、配布ファイルの選択からインストールまでを一つの操作で行えるためです。開発環境の構築手順として同じコマンドを再利用する場合にも、バージョンを固定しない限り、その時点で取得可能な版が選ばれます。

一方、公式サイトの掲載版を直接取得したい場合や、配布形式を自分で選びたい場合は、以下の手順を使用します。

### EXE版でインストールする場合
{: #exe-install}

[公式ダウンロードページ](https://imagemagick.org/download/)のWindows向け配布欄を開きます。一般的な64ビットIntel・AMD搭載PCでは、公式サイトの推奨項目である `Win64 Dynamic Q16-HDRI` のEXEファイルが選択肢になります。ARM搭載PCなどでは、下の配布形式の一覧から該当する種類を選びます。

ダウンロードしたEXEファイルを開き、インストーラーに表示される利用条件とインストール先を確認し、インストールを完了させます。コマンド検索用のPATHへImageMagickの配置先を追加する選択肢が表示される場合は、任意の作業ディレクトリから `magick` を起動する目的で有効にします。

PATHは、Windowsが名前だけで指定された実行ファイルを探す際に使用するディレクトリ一覧です。PATHに登録しなくてもImageMagickは実行ファイルのパスを直接指定して起動できますが、毎回その場所を指定する必要があります。

インストール後の確認操作は、[コマンドが起動することを確認する](#verify-installation)と同じです。新しいPowerShellから `magick -version` を実行します。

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

DynamicとStaticの違いは、ImageMagickのライブラリを別ファイルから読み込むか、実行ファイルへ組み込むかです。同じ精度構成であれば、この区別だけで画像の処理精度が決まるわけではありません。

公式サイトで提供するEXE版の推奨構成はDynamicです。インストールを行わず、特定のディレクトリへ配置して利用する場合は、公式サイトでStaticとして配布されるポータブル版を選びます。Staticという表記は、すべての外部プログラムや補助ファイルが不要であることを意味するものではありません。

## 開発プロジェクトでの利用例

Webサイトで使用する画像をPNGからWebPへ変換する場合、プロジェクト内の画像を置いたディレクトリから基本手順と同じコマンドを実行します。例えば `input.png` を原本、`output.webp` をWebサイトで配信する画像として分けて管理します。

WinGetまたはPATHを設定したEXE版では `magick` で呼び出せるため、プロジェクトごとにImageMagickを配置する必要はありません。特定の配置先の実行ファイルを指定したい場合は、[ポータブル版の手順](#portable-install)のようにパスを直接指定します。

ImageMagick 7では、画像変換には `magick`、画像情報の取得には `magick identify` を使用します。[公式コマンド一覧](https://imagemagick.org/command-line-tools/)で説明されているように、旧版の個別コマンドを追加しなくても、現在のコマンド形式で基本的な画像処理を行えます。

## まとめ

WindowsでImageMagickをコマンドとして利用する新規環境では、公式サイトが案内するWinGetのQ16-HDRIパッケージを導入し、バージョン表示と画像変換によって利用開始を確認します。配布形式を直接選択する場合はEXE版、インストールを伴わず配置先から直接実行する場合はポータブル版を選択します。
