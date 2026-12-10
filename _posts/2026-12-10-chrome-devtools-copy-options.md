---
layout: post
title: "Chrome DevToolsの7種類のコピー機能の違いと使い分け"
date: 2026-12-10
description: "開発者ツールの要素、outerHTML、selector、JSパス、スタイル、XPath、完全なXPathのコピー結果を同じHTMLで比較し、用途に応じた選択方法を解説します。"
categories:
  - 開発環境・開発ツール
tags:
  - Chrome
  - DevTools
  - HTML
  - CSS
  - JavaScript
  - XPath
---

Chromeの開発者ツール（DevTools）でHTML要素を右クリックすると、HTMLそのものをコピーする機能と、要素を探すための式をコピーする機能、CSSをコピーする機能を選べます。

| コピー機能 | コピーされる内容 | 主な用途 |
| --- | --- | --- |
| 要素をコピー（Copy element） | HTML（Shadow DOMも含めて取得する指定） | 要素の構造を再利用する |
| outerHTML をコピー（Copy outerHTML） | 選択した要素自身と配下の通常のHTML | HTMLの構造を調査・共有する |
| selector をコピー（Copy selector） | CSSセレクタ | CSSの対象指定や要素検索 |
| JS パスをコピー（Copy JS path） | 要素を取得するJavaScript式 | Consoleで要素を取得して操作する |
| スタイルをコピー（Copy styles） | 有効なCSS宣言 | 適用されているCSSを再利用する |
| XPath をコピー（Copy XPath） | IDなどを利用して生成したXPath式 | XPathによる要素検索 |
| 完全な XPath をコピー（Copy full XPath） | 文書のルートからたどるXPath式 | DOM上の階層と位置を調べる |

HTMLを取得したい場合にセレクタをコピーしても、HTMLは得られません。反対に、HTMLをコピーしても、現在のページから同じ要素を検索するための式にはなりません。取得した内容を何に使うかによって選択します。

この記事はデスクトップ版ChromeのElementsパネルを対象とします。メニュー名と生成規則は、2026年12月10日に参照したDevToolsの公式ソースコードに基づきます。掲載するクリップボードの文字列は、同じHTMLに対する実装から導いた例です。HTMLの取得と検索式の動作はChromium 144.0.7559.96で確認していますが、Chromeの現行安定版のGUIで7項目のコピー操作を実測した結果ではありません。

## 同じHTMLを使ってコピー結果を比較する

### 1. 比較用のHTMLを開く

以下は説明用のHTMLです。テキストエディタで `devtools-copy.html` としてUTF-8で保存し、Chromeで開きます。

```html
<!doctype html>
<html lang="ja">
  <head>
    <meta charset="UTF-8" />
    <title>Copy demo</title>
    <style>
      #product-name {
        color: #0645ad;
        font-weight: 700;
      }
    </style>
  </head>
  <body>
    <main>
      <p>商品名</p>
      <p id="product-name"><span>ノート</span></p>
    </main>
  </body>
</html>
```

画面には「商品名」と、青色の太字で「ノート」が表示されます。比較対象は後者を含む `<p id="product-name">` 要素です。その子要素である `<span>` ではありません。

### 2. コピーする要素を選択する

1. Chromeのページ上で「ノート」を右クリックし、`検証（Inspect）` を選択します。
2. 開いた `Elements（要素）` パネルのDOMツリーで、`<span>ノート</span>` を囲む `<p id="product-name">` の行を選択します。DOM（Document Object Model）とは、ブラウザがHTMLを読み取って構築する文書の構造です。
3. 選択した `<p>` の行を右クリックし、`Copy（コピー）` を開きます。
4. 比較したいコピー機能を選択し、テキストエディタに貼り付けます。次の機能を比較するときも同じ `<p>` を選び、DOMやCSSは変更しません。

コピー機能を1つ選ぶごとにクリップボードの内容が更新されます。7種類を順番に実行する必要はありません。必要な文字列が貼り付けられたことを確認すれば、コピー操作は完了です。

## 要素をコピーとouterHTMLをコピーの違い

上のHTMLに対して `Copy element` と `Copy outerHTML` を実行した場合、どちらも次の内容になります。

```html
<p id="product-name"><span>ノート</span></p>
```

outerHTMLは選択した要素自身の開始タグ、属性、内部の要素やテキスト、終了タグを含むHTML表現です。親の `<main>` や隣の `<p>商品名</p>` は含まれません。

いずれもコピー元のファイルを読み取るのではなく、現在のDOMからHTML文字列を取得します。JavaScriptやElementsパネルで要素が変更されていれば、変更後の構造がコピー対象になります。

### Shadow DOMを含む場合の違い

2つの機能が同じ出力になるのは、比較用のHTMLにShadow DOMが存在しないためです。Shadow DOMとは、要素の内部に独立したDOMツリーを設ける仕組みです。

公式実装では、どちらも同じHTML取得処理を使用します。ただし、Copy elementはShadow DOMを含める引数を有効にし、Copy outerHTMLは無効のまま取得します。

例えば、比較対象の `<p>` に次のShadow DOMが存在する場合を考えます。これは違いを示すための別の条件であり、7種類を比較する基本例には含めていません。

- Copy outerHTML：通常の子要素だけを含む文字列です。

```html
<p id="product-name"><span>ノート</span></p>
```

- Copy element：Shadow DOMを表す `template` 要素も含む文字列です。

```html
<p id="product-name"><template shadowrootmode="open"><span>Shadow</span></template><span>ノート</span></p>
```

この例の2つのHTML文字列は、ChromiumのDevTools Protocol（ブラウザと開発者ツールが通信するためのAPI）の `DOM.getOuterHTML` にShadow DOMの取得指定を切り替えて確認した結果です。

通常のHTML要素を調査用に共有する場合はCopy outerHTMLで目的を達成できます。Shadow DOMの構造も含めて取得したい場合はCopy elementを選びます。どちらもElements内のPaste用にコピー元ノードを保持する実装ですが、テキストエディタへの貼り付けではHTML文字列として扱われます。

また、外部のスタイルシートの宣言やJavaScriptで登録したイベントリスナーは、HTML文字列には含まれません。HTMLを別ページに貼り付けただけでは、元ページと同じ見た目や動作になるとは限りません。

根拠：[DOMTreeContextMenu.tsのコピー項目の実装](https://github.com/ChromeDevTools/devtools-frontend/blob/355a1a846712422d1b3e2ef3a8e1e7af15c00b48/front_end/panels/elements/DOMTreeContextMenu.ts#L153-L180)、[DOMModel.tsのHTML取得処理](https://github.com/ChromeDevTools/devtools-frontend/blob/355a1a846712422d1b3e2ef3a8e1e7af15c00b48/front_end/core/sdk/DOMModel.ts#L788-L791)。

## selectorをコピー

`Copy selector` のコピー結果は次のCSSセレクタです。CSSセレクタとは、要素を条件で指定する文字列です。

```css
#product-name
```

`#` はIDセレクタを表します。ここでは `id="product-name"` を持つ要素を指定しています。DevToolsの生成処理はIDを利用できる場合にIDセレクタで経路を打ち切ります。対象要素や祖先にIDがない場合には、タグ名、クラス名、`:nth-child()` などを使用して階層をたどるセレクタを生成することがあります。

例えば、取得したセレクタを自分のCSSに使用すると、指定した要素に下線を追加する規則を書けます。

```css
#product-name {
  text-decoration: underline;
}
```

この規則を比較用HTMLの `<style>` 内に追加してページを開き直すと、「ノート」に下線が付くことを確認できます。この追加はCSSの利用例であり、7種類の比較では元のHTMLを使用します。

JavaScriptで要素を検索する場合も、Consoleに次の式を入力してEnterを押すことで同じセレクタを使用できます。

```javascript
document.querySelector("#product-name")
```

`document.querySelector()` は文書からCSSセレクタに最初に一致する要素を取得するAPIです。対象の `<p id="product-name">` が表示されれば検索は成功です。一致する要素がなければ `null` を返します。

CSSの規則を書く場合やCSSセレクタを受け取る検索APIを使う場合は、JavaScript式全体ではなくCopy selectorを選びます。

## JSパスをコピー

`Copy JS path` のコピー結果は次のJavaScript式です。

```javascript
document.querySelector("#product-name")
```

Copy selectorで取得したCSSセレクタが、要素を取得するJavaScript式に組み込まれています。通常のDOMでは、前節のようにセレクタを手動で `document.querySelector()` に渡した場合と同じ要素を取得します。

DevToolsの `Console（コンソール）` タブにコピー結果を貼り付け、Enterを押すと、検索結果の `<p>` が表示されます。要素のテキストを読み取る場合は、例えば次のように `textContent` を参照します。

```javascript
document.querySelector("#product-name").textContent
```

結果は文字列 `"ノート"` です。`textContent` は選択した要素とその子孫のテキストを取得するプロパティです。JavaScriptで要素を取得して調査・操作する場合は、Copy JS pathなら検索式を組み立てる手間がありません。

また、開いた（open）Shadow DOM内の要素では、DevToolsは必要に応じて `.shadowRoot.querySelector(...)` をつないだ式を生成します。文書に対する単一のCSSセレクタではShadow DOMの境界を越えて検索できないためです。閉じた（closed）Shadow DOMについては、公式実装でJSパスのコピーが無効化されます。

Copy JS pathで取得した文字列をCSSのセレクタ欄に貼っても、JavaScript式であるためCSSセレクタとしては使用できません。

根拠：[Chrome公式のCopy JS Pathの説明](https://developer.chrome.com/docs/devtools/dom#copy-js-path)、[DOMPath.tsの生成処理](https://github.com/ChromeDevTools/devtools-frontend/blob/355a1a846712422d1b3e2ef3a8e1e7af15c00b48/front_end/panels/elements/DOMPath.ts)。

## スタイルをコピー

`Copy styles` は、選択した要素に適用されている有効なCSS宣言をコピーする機能です。CSS宣言とは、プロパティ名と値を組み合わせた記述です。比較用HTMLでは次の内容に対応します（行頭のインデントはDevToolsの設定に依存します）。

```css
color: #0645ad;
font-weight: 700;
```

HTMLのタグやCSSセレクタ、規則を囲む波括弧はコピーされません。そのため、別の要素に同じ宣言を適用したい場合は、コピーした内容を目的のCSS規則の内部へ貼り付けます。

例えば「商品名」にも同じ色と太さを適用するには、比較用HTMLの `<style>` 内に次の規則を追加します。

```css
main > p:first-child {
  color: #0645ad;
  font-weight: 700;
}
```

`main > p:first-child` はmainの直接の子であり、最初の子要素でもあるpを指定します。ページを開き直して「商品名」も青色の太字になれば、コピーしたCSS宣言を別の要素に適用できています。

Copy stylesは `style` 属性だけをコピーする機能ではありません。DevToolsは選択したノードに対応するCSSのカスケード（複数の宣言から適用される宣言を決める仕組み）を参照し、有効な宣言を抽出します。上書きされて無効になった宣言、ブラウザ標準のスタイルシートの宣言などは除外し、継承元のスタイルからは継承対象のプロパティを取り出します。

また、Computedパネルに表示されるすべての解決済みCSS値をコピーする機能でもありません。例えば、宣言の値が相対単位やCSS変数で書かれている場合、その宣言を別の要素に貼り付けても、親要素や変数の定義が異なれば見た目が変わることがあります。子要素個別の宣言や元のCSS規則全体もコピーの対象ではありません。

CSSの定義を再利用する目的ならCopy stylesを、HTML構造を再利用する目的ならCopy elementまたはCopy outerHTMLを使用します。両方が必要な場合には個別にコピーし、HTMLとCSSをそれぞれ適切な場所に配置します。

根拠：[DOMTreeWidget.tsのCopy styles処理](https://github.com/ChromeDevTools/devtools-frontend/blob/355a1a846712422d1b3e2ef3a8e1e7af15c00b48/front_end/panels/elements/DOMTreeWidget.ts#L2661-L2689)。

## XPathをコピーと完全なXPathをコピーの違い

XPathは、文書のツリー構造からノードを検索するための式です。CSSセレクタと同様に要素を検索できますが、記述する構文と受け渡すAPIが異なります。

### XPathをコピー

`Copy XPath` のコピー結果は次の式です。

```text
//*[@id="product-name"]
```

`//` は文書内を子孫方向に検索する経路、`*` は任意の要素名、`[@id="product-name"]` は指定したID属性を持つ要素に絞り込む条件です。

この機能はIDを利用できる場合に、それより上の階層を省略します。対象自身または祖先のIDを利用できない場合は、ルートからのXPathになることもあります。つまり、Copy XPathが必ず短い式になるわけではありません。

### 完全なXPathをコピー

同じ要素に対して `Copy full XPath` を実行すると、次の式になります。

```text
/html/body/main/p[2]
```

`/` は文書のルートから始まる経路を表し、後続の名前は階層ごとにたどる子要素を指定します。`p[2]` はmain直下の2番目のp要素を意味します。すべての子要素の中で2番目という意味ではありません。

完全なXPathはIDによって経路を省略せず、文書のルートから対象までの階層を指定します。同じ名前の兄弟要素が存在するときは、位置を区別する番号が付きます。

### コピーしたXPathで要素を検索する

どちらのXPathもElementsパネル内で検索できます。元のHTMLを表示した状態でElementsパネルにフォーカスし、Ctrl+F（macOSはCommand+F）を押して検索欄にいずれかのXPathを貼り付けます。選択した `<p id="product-name">` が検索結果として表示されれば、目的の要素に一致しています。

JavaScriptでXPathを使用する場合は、CSSセレクタを受け取る `document.querySelector()` ではなく、XPathを評価する `document.evaluate()` を使用します。Consoleで次の式を実行します。

```javascript
document.evaluate('//*[@id="product-name"]', document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue
```

第1引数はコピーしたXPath、第2引数は検索の基点となる文書です。第3引数は名前空間を解決する関数で、ここでは不要なためnullを指定します。第4引数は文書順で最初に一致したノードを取得する指定、第5引数は再利用する結果オブジェクトで、ここではnullです。`singleNodeValue` で実際の要素を取り出します。

完全なXPathを試す場合は、第1引数だけを `'/html/body/main/p[2]'` に置き換えます。元のHTMLではどちらも同じp要素を返します。一致する要素が存在しなければ、結果の `singleNodeValue` はnullになります。

### HTMLの構造が変わった場合

例えば、mainの先頭に `<p>在庫情報</p>` を追加すると、p要素の順番が変わります。元の「ノート」は3番目のpになります。

| 元のコピー結果 | 追加後の検索結果 |
| --- | --- |
| `#product-name` | ノート |
| `//*[@id="product-name"]` | ノート |
| `/html/body/main/p[2]` | 商品名 |

IDが変わらず文書内で一意である限り、IDを使ったCSSセレクタやXPathは、兄弟要素の追加に影響されません。完全なXPathは位置を指定しているため、式がエラーにならなくても別の要素に一致する場合があります。反対に、IDだけが変更され、階層と位置が維持されている場合は、元の完全なXPathで検索できることがあります。

XPathを必要とするツールで要素を探す場合、安定したIDが利用できればCopy XPathを選ぶと階層への依存を減らせます。要素のIDではなく、現在のDOM上の位置や祖先の構造を確認したい場合にはCopy full XPathを選びます。コピー結果が将来も同じ要素を指す保証はないため、継続利用する検索式は目的の要素に一致することを確認して使用します。

根拠：[DOMPath.tsのXPath生成処理](https://github.com/ChromeDevTools/devtools-frontend/blob/355a1a846712422d1b3e2ef3a8e1e7af15c00b48/front_end/panels/elements/DOMPath.ts)、[Chrome公式のDOM検索の説明](https://developer.chrome.com/docs/devtools/dom#search-for-nodes)。

## まとめ

要素の構造を取得するならCopy elementまたはCopy outerHTML、適用されているCSS宣言を再利用するならCopy stylesを選びます。CSSセレクタを使う作業にはCopy selector、JavaScriptから要素を直接取得する作業にはCopy JS pathが対応します。

XPathが必要な場合は、IDを利用する経路とルートからたどる経路のうち、対象の識別に必要な方を選びます。検索式のコピーはHTML自体のコピーではないため、実際に検索して目的の要素に一致することを確認します。

## 参考資料

- [Chrome DevTools：DOMの表示と変更](https://developer.chrome.com/docs/devtools/dom)
- [Chrome DevTools：コピー機能の公式実装（DOMTreeWidget.ts）](https://github.com/ChromeDevTools/devtools-frontend/blob/355a1a846712422d1b3e2ef3a8e1e7af15c00b48/front_end/panels/elements/DOMTreeWidget.ts#L2638-L2700)
- [Chrome DevTools：セレクタ・JSパス・XPathの生成実装（DOMPath.ts）](https://github.com/ChromeDevTools/devtools-frontend/blob/355a1a846712422d1b3e2ef3a8e1e7af15c00b48/front_end/panels/elements/DOMPath.ts)
