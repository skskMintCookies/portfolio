---
layout: post
title: Windows に ImageMagick をインストールする
date: 2026-12-19 00:00:00 +0900
description: 公式インストーラーの選び方から、Windows でのインストールと画像の動作確認までを解説します。
categories: ["開発環境・開発ツール"]
tags: [ImageMagick, Windows]
---

Windows 10・11 の x64 パソコンに ImageMagick を入れる場合は、[ImageMagick 公式ダウンロードページ](https://imagemagick.org/download/) の「Windows Binary Release」から「Win64 Dynamic Q16-HDRI」の EXE インストーラーを取得します。セットアップを終えたら、PowerShell で `magick -version` を実行して起動を確認します。

この方式は ImageMagick が 64 ビット Windows 向けに案内している配布物を使用し、別のパッケージ管理ツールを準備する必要がないため、本記事の基本手順とします。Windows のアーキテクチャが異なる場合は、[対応する配布物の選択](#architecture)に従ってください。

インストールする方法は次のように選びます。いずれか一つを選べばよく、全部試す必要はありません。

| 方法 | 選ぶ条件 | 操作 |
| --- | --- | --- |
| [公式 EXE インストーラー](#installer) | 画面を操作して導入し、`magick` コマンドを使いたい | 公式サイトからダウンロードしてセットアップする |
| [WinGet](#winget) | WinGet が利用でき、PowerShell からインストールしたい | パッケージ情報を確認してからインストールする |
| [ポータブル版](#portable) | インストーラーを使わず、指定したフォルダーに展開して使いたい | 7z ファイルを展開し、実行ファイルを直接起動する |

WinGet はアプリケーションをインストールするツールで、EXE はインストーラーの形式です。両者は比較する種類が異なり、WinGet から EXE 形式のパッケージを導入する場合もあります。ここでは「どの操作で導入するか」によって方法を選びます。[Microsoft の WinGet の説明](https://learn.microsoft.com/ja-jp/windows/package-manager/winget/)にも、その役割が記載されています。

## 公式 EXE インストーラーでインストールする
{: #installer}

### 1. Windows の種類を確認する

`Windows` キーを押しながら `R` キーを押し、「ファイル名を指定して実行」に `msinfo32` と入力して Enter キーを押します。

「システム情報」が開いたら、左側の「システムの要約」を選び、右側の「OS 名称」と「システムの種類」を確認します。`msinfo32` はパソコンの情報を表示する機能で、設定は変更しません。[Microsoft の msinfo32 公式資料](https://learn.microsoft.com/ja-jp/windows-server/administration/windows-commands/msinfo32)に Windows 10・11 での利用方法が記載されています。

「OS 名称」が Windows 10 または Windows 11 で、「システムの種類」が「x64-ベース PC」の場合は、次の手順で「Win64」の配布物を選びます。x64 以外の場合は、[対応する配布物の選択](#architecture)で確認してください。

Windows の「設定」では、Windows 10 の画面に「詳細情報」、別の表示では「バージョン情報」と表示されることがあります。本手順では画面名の違いで迷わないよう、共通して利用できる「システム情報」を使用します。

### 2. インストーラーをダウンロードする

ブラウザーで [ImageMagick 公式ダウンロードページ](https://imagemagick.org/download/) を開き、以下を順番に選択します。

1. 「Windows Binary Release」まで移動します。
2. エクスプローラーで `C:\MyWork\Software` を開けることを確認します。存在しなければ、`C:\` から `MyWork`、`Software` の順にフォルダーを作ります。ブラウザーが保存先を尋ねない設定の場合は、ダウンロード前に保存先を確認する設定へ切り替えます。
3. 「Recommended for 64-Bit Windows」の「Win64 Dynamic Q16-HDRI」にある EXE ファイルのリンクを選び、`C:\MyWork\Software` に保存します。

「Win64」は x64 パソコン向けです。「Q16-HDRI」は画像の色を高い精度で扱う構成で、ImageMagick の公式ページが 64 ビット Windows 向けに案内しているものです。ダウンロードするファイル名に含まれるリリース番号は更新されるため、特定の番号を探す必要はありません。[公式ページの配布物説明](https://imagemagick.org/download/)に各種類の違いが記載されています。

### 3. インストーラーを実行する

エクスプローラーで `C:\MyWork\Software` を開き、ダウンロードした ImageMagick の EXE ファイルをダブルクリックします。Windows から実行の確認を求められた場合は、実行するファイルを確認して操作を続けます。

セットアップ画面では、次の項目を確認します。

- 使用許諾の確認が表示された場合は内容を読み、同意する場合に次へ進みます。
- インストール先を指定する画面がある場合は、`C:\MyWork\Software\ImageMagick` を指定します。
- `Add application directory to your system path` など、ImageMagick の実行ファイルがあるフォルダーを PATH に追加する項目が表示された場合は、有効にします。

PATH は、Windows が実行ファイルを探す場所を指定する環境変数です。ImageMagick のフォルダーが登録されると、PowerShell で実行ファイルの場所を入力せずに `magick` と実行できます。PATH の設定項目が表示されない場合はそのまま進み、次の起動確認で判断します。[ImageMagick の Windows 向け導入資料](https://usage.imagemagick.org/windows/)には、この PATH の追加項目が説明されています。

残りの画面は表示内容を確認して進め、インストールの終了が表示されたらセットアップを閉じます。管理者の許可を求められる場合は、その許可が得られないと導入が完了しません。

### 4. ImageMagick を起動して確認する
{: #verify-command}

スタートメニューから「Windows PowerShell」を新しく開き、次のコマンドを実行します。

```powershell
magick -version
```

`magick` は ImageMagick の実行コマンド、`-version` はバージョンと構成情報を表示する指定です。画像ファイルの作成や設定変更は行いません。[ImageMagick のコマンドオプション](https://imagemagick.org/command-line-options/)に仕様が記載されています。

出力の先頭に `Version: ImageMagick 7` と表示され、選んだ Q16-HDRI に対応する情報が含まれていれば、起動を確認できています。表示される細かなバージョン番号は、インストールした時点の配布物によって変わります。

「`magick` が見つからない」というエラーの場合は、[コマンドを実行できない場合](#command-not-found)の操作を行います。

### 5. 画像を作成して読み取る
{: #verify-image}

起動できることと、画像を保存できることは別の確認項目です。エクスプローラーで `C:\MyWork\Software\ImageMagick-test` という新しい空のフォルダーを作ります。`C:\MyWork\Software` がまだ存在しない場合は、その親フォルダーから順に作成します。既に同名フォルダーがある場合は、中のファイルを変更しないよう別の新規フォルダーを作り、以降のパスをそのフォルダーに置き換えます。

PowerShell で、作業するフォルダーへ移動します。

```powershell
Set-Location 'C:\MyWork\Software\ImageMagick-test'
```

`Set-Location` は作業するフォルダーを変更するコマンドです。ファイルは作成しません。次に、ImageMagick に組み込まれたサンプル画像を GIF 形式で保存します。

```powershell
magick logo: logo.gif
```

`logo:` は組み込み画像、`logo.gif` は保存するファイル名です。正常に終了すると、作業フォルダーに `logo.gif` が作成されます。続けてファイルの形式と寸法を読み取ります。

```powershell
magick identify logo.gif
```

`identify` は画像の情報を表示する操作で、ファイルは変更しません。出力にはファイル名に続いて `GIF 640x480` などの情報が表示されます。`GIF` は画像形式、`640x480` は幅 640 ピクセル、高さ 480 ピクセルという意味です。その他の表示項目は構成によって異なります。[公式ダウンロードページの動作確認例](https://imagemagick.org/download/)でも組み込み画像を利用しています。

`logo.gif` が保存され、`identify` で GIF 形式と寸法を読み取れたら、ImageMagick のインストールと基本動作の確認は完了です。以下の代替方法を追加で実行する必要はありません。

## WinGet からインストールする場合
{: #winget}

WinGet が使用できる場合は、公式サイトから EXE ファイルを手動で取得する代わりに、PowerShell からパッケージをインストールできます。実行前に対象のパッケージを確認できることが、この方式を選ぶ条件です。Windows のインストール先や登録方法は取得するパッケージの形式によって異なります。

Windows PowerShell を開き、最初に WinGet が利用できることを確認します。

```powershell
winget --version
```

これは WinGet のバージョンを表示するだけで、アプリは変更しません。コマンドが見つからなければ WinGet の手順は実行せず、[公式 EXE インストーラー](#installer)を使います。

次に、ImageMagick のパッケージ情報を確認します。

```powershell
winget show --id ImageMagick.Q16-HDRI --exact
```

`show` は登録情報の表示、`--id` はパッケージ ID による指定、`--exact` は完全一致の指定です。表示された ID、バージョン、インストーラー情報を確認します。この確認操作ではインストールされません。[Microsoft Learn の show コマンド](https://learn.microsoft.com/ja-jp/windows/package-manager/winget/show)に表示内容が記載されています。

パッケージが見つからなければ次のコマンドは実行せず、[公式サイトから導入する方法](#installer)を使います。表示されたパッケージを選んだ場合に限り、インストールします。

```powershell
winget install --id ImageMagick.Q16-HDRI --exact
```

`install` はパッケージを取得して導入し、Windows のアプリ登録などを変更します。`--id` と `--exact` は先ほど確認した対象だけを選ぶための指定です。権限や利用条件の確認が表示された場合は内容に従って操作し、成功の表示を確認します。[Microsoft Learn の install コマンド](https://learn.microsoft.com/ja-jp/windows/package-manager/winget/install)に動作が記載されています。

PowerShell を開き直して `magick -version` を実行し、ImageMagick 7 が表示されることを確認します。その後は [画像を作成して読み取る手順](#verify-image)と同じ方法で、実際に画像を扱えることを確認します。

## ポータブル版を使用する場合
{: #portable}

アプリのセットアップを行わず、必要なフォルダーから直接 ImageMagick を実行する場合は、公式サイトのポータブル版を使用します。EXE 版とは異なり、展開しただけでは通常 `magick` という名前でどこからでも起動できる状態にはなりません。実行ファイルの場所を指定して起動します。

1. エクスプローラーで `C:\MyWork\Software` を開きます。存在しなければ、`C:\` から `MyWork`、`Software` の順に作成します。[公式ダウンロードページ](https://imagemagick.org/download/) の「Portable Windows Archives」から、Windows の種類に合う「Q16-HDRI Static」の 7z ファイルを選び、このフォルダーに保存します。
2. `C:\MyWork\Software\ImageMagickPortable` を新しく作成し、7z ファイルの中身を展開します。Windows の展開機能が 7z に対応していない場合は、7z に対応する展開ツールが必要です。
3. 展開先のフォルダーで `magick.exe` の位置を確認します。以下は `C:\MyWork\Software\ImageMagickPortable\magick.exe` に配置された場合の例です。実際に別のフォルダーへ展開された場合は、コマンドのパスをその場所に合わせます。

PowerShell で直接起動します。

```powershell
& 'C:\MyWork\Software\ImageMagickPortable\magick.exe' -version
```

先頭の `&` は、引用符で指定した実行ファイルを起動する PowerShell の記号です。ImageMagick 7 のバージョン情報が表示されれば、展開した実行ファイルを起動できています。

次に、新しい空の `C:\MyWork\Software\ImageMagick-test` フォルダーを作り、画像の作成と確認を行います。既存の同名フォルダーがある場合は、別の新規フォルダーを作って出力先のパスを置き換えてください。

```powershell
& 'C:\MyWork\Software\ImageMagickPortable\magick.exe' logo: 'C:\MyWork\Software\ImageMagick-test\logo.gif'
```

`logo:` から GIF ファイルを新規作成する操作です。続くコマンドはそのファイルの情報を表示し、内容は変更しません。

```powershell
& 'C:\MyWork\Software\ImageMagickPortable\magick.exe' identify 'C:\MyWork\Software\ImageMagick-test\logo.gif'
```

結果に `GIF 640x480` が表示されたら、ポータブル版の動作確認は完了です。PATH の登録は不要です。

## その他の Windows アーキテクチャ
{: #architecture}

パソコンの「システムの種類」が x64 以外の場合は、[公式ダウンロードページ](https://imagemagick.org/download/) の「Alternate Windows Installers」から、表示されたアーキテクチャ（ARM64 または x86）に合うインストーラーを選びます。Q16-HDRI を使う場合は「Q16-HDRI Dynamic」に対応する欄が選択先です。導入後の起動と画像の動作確認は[基本手順](#verify-command)と同じです。

## magick コマンドを実行できない場合
{: #command-not-found}

インストールが終了しても `magick -version` を実行できない場合は、まず PowerShell を閉じ、新しく起動したウィンドウで再度実行します。依然としてコマンドが見つからない場合は、エクスプローラーでインストール先を開き、`magick.exe` が存在するか確認します。

実行ファイルが存在するのに名前で起動できない場合は、PATH の登録先を確認します。

1. `Windows` キーと `R` キーを押し、`sysdm.cpl` と入力して Enter キーを押します。
2. 「システムのプロパティ」で「詳細設定」→「環境変数」を開きます。
3. 「ユーザー環境変数」の `Path` を選択して「編集」を開きます。
4. 「新規」を選び、`magick.exe` が存在するフォルダーのパスを追加します。`C:\MyWork\Software\ImageMagick` にインストールした場合はそのフォルダーを指定し、ファイル名の `magick.exe` は付けません。
5. 「OK」で設定を確定し、PowerShell を開き直して `magick -version` を実行します。

PATH に登録するのはフォルダーの場所です。既存の項目を削除する必要はありません。ユーザー環境変数の変更は現在のユーザーに適用され、開いている PowerShell にはすぐに反映されない場合があります。[Microsoft Learn の環境変数](https://learn.microsoft.com/ja-jp/powershell/module/microsoft.powershell.core/about/about_environment_variables)に設定の仕組みが説明されています。

`magick.exe` 自体が配置されていない場合は、PATH を変更しても起動しません。[インストール手順](#installer)でセットアップが終了したか確認します。コマンドは見つかるものの DLL 不足のエラーが出る場合は、[ImageMagick 公式ダウンロードページ](https://imagemagick.org/download/)が案内する Visual C++ 再頒布可能パッケージの必要性を確認してください。

## 開発作業で画像形式を変換する例

[画像の動作確認](#verify-image)で作った `logo.gif` を、PNG に変換する例です。PowerShell で検証用フォルダーへ移動し、出力先に `logo.png` が存在しないことを確認して実行します。

```powershell
Set-Location 'C:\MyWork\Software\ImageMagick-test'
```

作業先を切り替えるだけで、画像は変更しません。別の検証用フォルダーを使用している場合は、実際の保存先を指定します。

```powershell
magick logo.gif logo.png
```

`logo.gif` を読み取り、同じフォルダーに新しい `logo.png` を保存します。元の GIF は残ります。形式を確認します。

```powershell
magick identify logo.png
```

`PNG 640x480` が表示されれば、PNG 形式への変換と寸法を確認できています。

ポータブル版を PATH に登録せず使用している場合は、上記の `magick` コマンドの代わりに、次の二つを順番に実行します。これは [ポータブル版の導入](#portable)で `magick.exe` を例示した場所に配置した場合のコマンドです。

```powershell
& 'C:\MyWork\Software\ImageMagickPortable\magick.exe' logo.gif logo.png
```

このコマンドは GIF を PNG に変換します。ファイルが作成されたら、次のコマンドで PNG の形式と寸法を確認します。

```powershell
& 'C:\MyWork\Software\ImageMagickPortable\magick.exe' identify logo.png
```

`PNG 640x480` が表示されれば、PATH を登録しない方式でも変換結果を確認できています。

## まとめ

Windows 10・11 の x64 パソコンでは、公式の「Win64 Dynamic Q16-HDRI」インストーラーから導入する手順を示しました。WinGet でアプリを導入したい場合や、インストールせずに実行ファイルを配置したい場合は、それぞれの代替方法を選びます。

インストール後に ImageMagick 7 の起動を確認し、GIF の作成と読み取りまで成功した時点で導入作業は完了です。PATH に登録しないポータブル版では、`magick.exe` のフルパスで同じ操作を行います。
