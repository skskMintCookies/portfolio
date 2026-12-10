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

Chromeの開発者ツール（DevTools）のコピー機能は、HTML構造を取得する機能、要素を検索するための式を取得する機能、CSS宣言を取得する機能に分けられます。

## 7種類のコピー結果と使い分け

次のHTMLを共通の比較例とします。HTMLの構造はbody内の部分だけを示しています。

```html
<main>
  <p>商品名</p>
  <p id="product-name"><span>ノート</span></p>
</main>
```

スタイルシートには次の規則があるものとします。

```css
#product-name {
  color: #0645ad;
  font-weight: 700;
}
```

「ノート」を含む2番目のp要素を選択した場合のコピー結果と選択基準は以下のとおりです。

| コピー機能 | コピーされる文字列の例 | 選択する場面 |
| --- | --- | --- |
| 要素をコピー（Copy element） | `<p id="product-name"><span>ノート</span></p>` | Shadow DOMも含めてHTMLを取得したい |
| outerHTML をコピー（Copy outerHTML） | `<p id="product-name"><span>ノート</span></p>` | 通常のHTML構造を取得したい |
| selector をコピー（Copy selector） | `#product-name` | CSSやCSSセレクタを受け取る検索機能を使いたい |
| JS パスをコピー（Copy JS path） | `document.querySelector("#product-name")` | JavaScriptで要素を取得したい |
| スタイルをコピー（Copy styles） | `color: #0645ad;` と `font-weight: 700;` | 適用されているCSS宣言を再利用したい |
| XPath をコピー（Copy XPath） | `//*[@id="product-name"]` | XPathで要素を検索し、利用できるIDで経路を省略したい |
| 完全な XPath をコピー（Copy full XPath） | `/html/body/main/p[2]` | 文書のルートから要素の位置を指定したい |

CSSセレクタとXPathは、文書内の要素を指定するための異なる構文です。JSパスはCSSセレクタを使用して要素を取得するJavaScript式です。スタイルのコピー結果は宣言ごとに改行され、行頭のインデントはDevToolsの設定に依存します。

要素をコピーとouterHTMLをコピーは、通常のHTMLでは同じ出力になります。違いが生じるのは、要素の内部に独立したDOMツリーを設けるShadow DOMが存在する場合です。

この記事は、デスクトップ版Chromeを対象とします。2026年12月8日に通常の安定版へ昇格したChrome 159のうち、159.0.8154.58のChromium DEPSで指定されたDevToolsの実装を参照しています。比較表の文字列はその実装から導いた例です。HTML取得、検索式、CSSの適用結果はChromium 144.0.7559.96で確認していますが、Chrome 159のGUIで7種類のクリップボード出力を直接測定したものではありません。

## 開発者ツールでコピーする方法 {#copy-procedure}

### 1. 比較用のHTMLを開く

以下をテキストエディタに貼り付け、UTF-8のHTMLファイルとして `devtools-copy.html` という名前で保存します。Chromeでそのファイルを開きます。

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

「商品名」と、青色の太字の「ノート」が表示されます。比較対象は `<p id="product-name">` の要素全体です。内側のspan要素だけを選択すると、コピー結果が変わります。

### 2. コピーする要素を選択する

1. ページ上の「ノート」を右クリックして `検証（Inspect）` を選択します。
2. 開いた `Elements（要素）` パネルのDOMツリーで、span要素を囲む `<p id="product-name">` の行を選択します。DOM（Document Object Model）は、ブラウザがHTMLを読み取って構築する文書の構造です。
3. p要素の行を右クリックし、`コピー（Copy）` を開いて目的のコピー機能を選択します。
4. テキストエディタに貼り付け、冒頭の比較表と照合します。別の機能を比較するときは、HTMLやCSSを変更せず同じp要素を選択します。

必要な文字列がクリップボードから取得できた時点で、コピー操作は完了です。7種類をすべて実行する必要はありません。

以下はコピーした文字列の利用方法と、条件によってコピー結果が変わる場合の説明です。各利用例でファイルを編集する場合は保存してChromeで再読み込みし、次の独立した例を試す前に上記のHTMLへ戻してください。

---

## 要素をコピーとouterHTMLをコピーの違い

違いは、選択した要素をHTML文字列に変換するときにShadow DOMも含めるかどうかです。Shadow DOMは、要素の内部に設ける、通常の子要素とは別のDOMツリーです。通常のHTML構造だけを取得するならCopy outerHTML、Shadow DOMの内部構造も取得するならCopy elementを選びます。Shadow DOMが存在しない要素では、どちらを選んでも同じHTML文字列になります。

| 比較項目 | 要素をコピー | outerHTML をコピー |
| --- | --- | --- |
| 選択した要素自身のタグ・属性 | 含む | 含む |
| 通常の子孫要素・テキスト | 含む | 含む |
| Shadow DOM | 含めて取得する指定 | 含めない |
| 外部CSSの宣言 | 含まない | 含まない |
| JavaScriptで登録したイベントリスナー | 含まない | 含まない |

### 通常のHTMLでのコピー結果

共通例のp要素を選択すると、両方の機能で次のHTMLが得られます。

```html
<p id="product-name"><span>ノート</span></p>
```

親のmain要素や隣のp要素は含まれません。両方ともファイルに書かれた原文ではなく、現在のDOMをHTML文字列に変換するため、JavaScriptやElementsパネルで変更した内容も反映されます。

### Shadow DOMが存在する場合のコピー結果

違いを確認するため、共通例とは別に、次のHTMLをbody内に配置したHTMLファイルを用意します。コピー結果の改行や空白を比較対象に含めないよう、この例では1行で記述しています。

```html
<div id="product"><template shadowrootmode="open"><span>ノート</span></template></div>
```

ブラウザはtemplateの内容を通常の子要素として残さず、divに属するShadow DOMとして構築します。Elementsパネルでdivを展開すると、`#shadow-root (open)` と、その内部のspanを確認できます。

spanではなくdivの行を右クリックして2種類の機能を実行します。

要素をコピー（Copy element）の結果：

```html
<div id="product"><template shadowrootmode="open"><span>ノート</span></template></div>
```

outerHTML をコピー（Copy outerHTML）の結果：

```html
<div id="product"></div>
```

通常の子要素とは別のDOMツリーに「ノート」が存在するため、Copy outerHTMLではその内容が省略されます。Copy elementではShadow DOMを表すtemplateとして取得します。

DevToolsは両方とも同じHTML取得処理を呼び出しますが、Copy elementだけがShadow DOMを含める引数をtrueにします。この値はChrome DevTools Protocol（ブラウザと開発者ツールが通信するAPI）の`DOM.getOuterHTML`に渡されます。上記の違いはChromium 144でこの引数を切り替えて確認した結果に基づきます。

### 具体的な利用方法

例えば、ページの一部分をHTMLとして共有したり、別のHTMLファイルのbodyに貼り付けたりする場合は、通常のHTML構造であればどちらでも目的を達成できます。一方、Shadow DOMを使用するコンポーネントの内部構造も共有したい場合はCopy elementを選びます。

両方を実行する必要はありません。DevTools内部のPaste用のノード情報も両方の操作で保持されますが、テキストエディタへの貼り付けではHTML文字列として扱われます。共通例のp要素を別のHTMLファイルに貼り付けても、外部のCSSによる色や太字、JavaScriptで登録されたイベントリスナーは引き継がれません。

根拠：[コピー項目の実装](https://github.com/ChromeDevTools/devtools-frontend/blob/40da9a2f224cd64c35cc55d804891e70885339ba/front_end/panels/elements/DOMTreeContextMenu.ts#L363-L390)、[HTML取得処理](https://github.com/ChromeDevTools/devtools-frontend/blob/40da9a2f224cd64c35cc55d804891e70885339ba/front_end/core/sdk/DOMModel.ts#L788-L791)、[DOM.getOuterHTML](https://chromedevtools.github.io/devtools-protocol/tot/DOM/#method-getOuterHTML)。

## selectorとJSパスの違い

違いは、要素を指定する条件だけをコピーするか、その条件を使って実際に要素を取得するJavaScript式までコピーするかです。通常のDOMでは、JSパスはCSSセレクタを`document.querySelector()`に組み込んだものであり、異なる検索方式を使用するわけではありません。CSSや検索APIの引数として使用するならCopy selector、Consoleで直接要素を取得するならCopy JS pathを選びます。

| 比較項目 | selector をコピー | JS パスをコピー |
| --- | --- | --- |
| コピーされる内容 | CSSセレクタ | JavaScript式 |
| 共通例のコピー結果 | `#product-name` | `document.querySelector("#product-name")` |
| CSSのセレクタとして使用 | そのまま使用 | 使用不可 |
| JavaScriptで要素を取得 | 検索APIの引数に渡す | 式をそのまま実行 |
| open Shadow DOM内の要素を取得 | 文書に対する単一のセレクタでは境界を越えられない | Shadow DOMをたどる式を生成 |

### CSSセレクタとJavaScript式の関係

共通例ではCopy selectorが返す`#product-name`は、IDがproduct-nameの要素を指定するCSSセレクタです。Copy JS pathは次の式を生成します。

```javascript
document.querySelector("#product-name")
```

`document.querySelector()`は文書内で指定されたCSSセレクタに最初に一致する要素を返します。セレクタは検索の条件であり、JSパスを実行するとその条件に一致する要素を取得します。一致する要素がなければnullを返します。コピー操作そのものでは、検索式が実行されるわけではありません。

### Shadow DOM内の要素を取得する場合

前の節のShadow DOM例で、今度はdivではなく内部のspanを選択してコピーします。

| コピー機能 | コピー結果 |
| --- | --- |
| selector をコピー | `span` |
| JS パスをコピー | `document.querySelector("#product").shadowRoot.querySelector("span")` |

通常の文書を検索する`document.querySelector("span")`はShadow DOMの境界を越えません。一方、JSパスはShadow DOMを保持するdivを取得し、そのshadowRoot内部でspanを検索する経路を生成します。この例はopenのShadow DOMを対象としています。closedのShadow DOM内の要素では公式実装でCopy JS pathが無効になります。

### 具体的な利用方法

CSSで下線を追加する場合は、共通例のstyle要素内にCopy selectorの文字列を使用した次の規則を追加します。

```css
#product-name {
  text-decoration: underline;
}
```

保存して再読み込みし、「ノート」に下線が付くことを確認します。

JavaScriptで要素のテキストを取得する場合は、DevToolsの`Console（コンソール）`タブでCopy JS pathの結果を実行します。対象のp要素が返ることを確認してから、次のように`textContent`を参照します。

```javascript
document.querySelector("#product-name").textContent
```

結果は`"ノート"`です。textContentは対象要素とその子孫のテキストを取得するプロパティです。CSSセレクタを手動でquerySelectorに渡しても同じ結果になるため、両方をコピーする必要はありません。

根拠：[CSSセレクタ・JSパスの生成処理](https://github.com/ChromeDevTools/devtools-frontend/blob/40da9a2f224cd64c35cc55d804891e70885339ba/front_end/panels/elements/DOMPath.ts#L14-L187)、[Chrome公式のDOM検索・JSパスの説明](https://developer.chrome.com/docs/devtools/dom)。

## XPathと完全なXPathの違い

違いは、IDを利用して上位の階層を省略するか、文書のルートからの階層を省略せずに記述するかです。両者は同じXPathという検索言語を使用しており、「完全なXPath」の方が正確に検索できるという意味ではありません。IDを基準に経路を省略したい場合はCopy XPath、文書のルートからの位置を基準にしたい場合はCopy full XPathを選びます。

| 比較項目 | XPath をコピー | 完全な XPath をコピー |
| --- | --- | --- |
| IDによる上位階層の省略 | 対象または祖先にIDがあれば行う | 行わない |
| 共通例のコピー結果 | `//*[@id="product-name"]` | `/html/body/main/p[2]` |
| 対象と祖先にIDがない通常のDOM | 完全なXPathと同じ経路 | ルートからの経路 |
| 共通例でIDだけを変更した場合 | 一致しない | 同じ要素に一致 |
| 共通例で同じ名前の兄弟要素を先頭に追加した場合 | 同じ要素に一致 | 別の要素に一致 |

### IDが存在する場合のコピー結果

XPathをコピー：

```text
//*[@id="product-name"]
```

`//`は子孫方向の検索、`*`は任意の要素名、`[@id="product-name"]`は指定されたID属性を持つ要素に絞り込む条件です。共通例では対象自身にIDがあるため、上位の階層を記述せずに要素を指定します。

完全なXPathをコピー：

```text
/html/body/main/p[2]
```

先頭のスラッシュは文書のルートを表します。後続の名前は順にたどる子要素です。`p[2]`はmainの直接の子のうち2番目のp要素を意味します。IDには依存せず、階層と同じ名前の兄弟要素の順序を使って指定します。

DevToolsは両方で同じXPath生成処理を使用し、Copy XPathではIDによる経路の省略を有効にし、Copy full XPathでは無効にします。

### IDが存在しない場合のコピー結果 {#xpath-without-id}

共通例を基に、mainの先頭にh2要素を追加し、対象p要素のIDを削除した別の条件を考えます。XPathと完全なXPathの結果が一致する場合と、CSSセレクタとの位置番号の違いを確認します。

```html
<main>
  <h2>商品情報</h2>
  <p>商品名</p>
  <p><span>ノート</span></p>
</main>
```

main以下のHTMLを上記に置き換えて再読み込みし、最後のp要素を選択します。対象と祖先にIDがなく、同じ名前のp要素が複数存在する場合の比較です。CSSの変更はこの検索式の比較には必要ありません。

| コピー機能 | コピー結果 |
| --- | --- |
| selector をコピー | `body > main > p:nth-child(3)` |
| JS パスをコピー | `document.querySelector("body > main > p:nth-child(3)")` |
| XPath をコピー | `/html/body/main/p[2]` |
| 完全な XPath をコピー | `/html/body/main/p[2]` |

CSSセレクタの `>` は直接の子要素を指定します。`:nth-child(3)` はすべての兄弟要素のうち3番目であることを要求します。一方、XPathの `p[2]` はp要素に絞った後で2番目を指定します。

| mainの子要素 | CSSの子要素番号 | XPathのp要素番号 |
| --- | --- | --- |
| h2（商品情報） | 1 | 対象外 |
| p（商品名） | 2 | 1 |
| p（ノート） | 3 | 2 |

どちらの番号も1から始まりますが、数える対象が異なるため結果が3と2に分かれます。また、IDを使用できない場合はCopy XPathとCopy full XPathが同じ文字列になることがあります。

DevToolsのセレクタ生成では、IDがなくてもクラス名によって兄弟要素を区別できる場合があります。常に位置番号を使用するわけではありません。

### DOMの変更が検索結果に与える影響

コピーされた検索式は、将来も同じ要素を指すことを保証するものではありません。元の共通例に戻し、コピーした式を変更せずに、次の2つの変更をそれぞれ独立して加えた場合を比較します。

| 元の検索式 | mainの先頭に別のp要素を追加 | 対象のIDだけを変更 |
| --- | --- | --- |
| `#product-name` | ノート | 一致なし |
| `document.querySelector("#product-name")` | ノート | null |
| `//*[@id="product-name"]` | ノート | 一致なし |
| `/html/body/main/p[2]` | 商品名 | ノート |

1つ目の変更では `<p>在庫情報</p>` をmainの先頭に追加します。元の「ノート」は3番目のp要素になるため、完全なXPathは2番目の「商品名」に一致します。2つ目の変更では、元のHTMLのIDだけを `item-name` に変更します。位置は変わらないため、完全なXPathは引き続き「ノート」に一致します。

IDが文書内で一意かつ変わらない場合、IDを使う検索式は兄弟要素の追加に影響されません。逆に、IDが変更されても位置が変わらない場合は、位置による検索が成立します。継続的に利用する検索式は、対象を識別する条件が維持されるかを考慮して選択します。

### 具体的な利用方法

共通例のHTMLに戻してから、Elementsパネルにフォーカスし、Ctrl+F（macOSはCommand+F）を押します。検索欄にコピーしたXPathを貼り付け、Enterを押します。`<p id="product-name">`が検索結果として選択されることを確認します。両方のXPathを実行する必要はありません。

JavaScriptからXPathを使う場合は、`Console（コンソール）`で`document.evaluate()`を使用します。どちらのコピー結果も同じAPIで評価できます。

```javascript
document.evaluate(
  '//*[@id="product-name"]',
  document,
  null,
  XPathResult.FIRST_ORDERED_NODE_TYPE,
  null
).singleNodeValue
```

第1引数はXPath、第2引数は検索の基点となる文書です。第3引数は名前空間を解決する関数で、ここでは不要なためnullを指定します。第4引数は文書順で最初に一致するノードを取得する指定、第5引数は再利用する結果オブジェクトで、ここではnullです。`singleNodeValue`は結果から実際のノードを取り出します。

完全なXPathを使用する場合は第1引数だけを`'/html/body/main/p[2]'`に置き換えます。対象のp要素が返れば検索は成功です。一致するノードがなければnullになります。

根拠：[XPathの生成処理](https://github.com/ChromeDevTools/devtools-frontend/blob/40da9a2f224cd64c35cc55d804891e70885339ba/front_end/panels/elements/DOMPath.ts#L189-L335)、[コピー時の生成処理の呼び出し](https://github.com/ChromeDevTools/devtools-frontend/blob/40da9a2f224cd64c35cc55d804891e70885339ba/front_end/panels/elements/DOMTreeWidget.ts#L2652-L2658)。

## CSSセレクタとXPathの使い分け

両方とも要素を検索できますが、利用するAPIと指定できる検索条件が異なります。CSSの規則やquerySelectorで使う場合はCSSセレクタ、XPath対応の検索機能でテキスト内容などを条件にする場合はXPathを使用します。Elementsパネルの検索欄は両方の構文に対応しています。

| 利用目的・検索条件 | CSSセレクタ | XPath |
| --- | --- | --- |
| ID・クラス・属性による検索 | 対応 | 対応 |
| 階層・位置による検索 | 対応 | 対応 |
| 要素のテキスト内容による検索 | 標準構文では非対応 | 対応 |
| CSSによるスタイルの適用 | 対応 | 非対応 |
| JavaScriptでの要素取得 | querySelector | evaluate |

例えば、[IDがない場合のHTML](#xpath-without-id)に再び置き換えて、「ノート」というテキスト内容を条件にp要素を探したい場合は、次のXPathを使えます。

```text
//p[normalize-space(.)="ノート"]
```

`normalize-space(.)` は対象pの文字列値から前後の空白を除き、連続する空白を1つにまとめます。内側にspanがある場合も、そのテキストを含めて比較します。Elementsの検索欄にこの式を入力すると、テキストが一致するp要素を検索できます。

この式はDevToolsがコピー機能で自動生成するものではなく、検索条件に応じて手動で作成した例です。標準のCSSセレクタには要素のテキスト内容を直接比較する条件がないため、CSSセレクタだけでは同じ条件を指定できません。

根拠：[DevToolsのパス生成処理](https://github.com/ChromeDevTools/devtools-frontend/blob/40da9a2f224cd64c35cc55d804891e70885339ba/front_end/panels/elements/DOMPath.ts)、[Chrome公式のDOM検索・JSパスの説明](https://developer.chrome.com/docs/devtools/dom)、[Selectors Level 4](https://www.w3.org/TR/selectors-4/)、[XPath 1.0](https://www.w3.org/TR/xpath-10/)。

## スタイルをコピーする機能

スタイルをコピー（Copy styles）は、現在の見た目を完全に複製する機能でも、元のスタイルシートを丸ごとコピーする機能でもありません。選択した要素に適用されている有効なCSS宣言（プロパティ名と値の組み合わせ）を抽出します。別の要素に同じ宣言を適用したい場合に使用します。ブラウザが解決したCSSの値を確認する場合は、Elements内のComputed（計算済み）パネルを使用します。

| 取得対象 | スタイルをコピー |
| --- | --- |
| 有効なCSS宣言 | 含む（下記の抽出条件に従う） |
| 親から継承される有効な宣言 | 含む（下記の抽出条件に従う） |
| 上書き・無効化された宣言 | 含まない |
| ブラウザ標準のスタイルシートの宣言 | 含まない |
| 元のCSSセレクタ・規則の波括弧 | 含まない |
| 子要素固有のCSS宣言 | 含まない |
| Computedに表示される解決済みのCSS値の一覧 | 含まない |

### 継承・上書きによるコピー結果の違い

共通例では、色と文字の太さの宣言がコピー対象になります。

継承や上書きがある場合を確認するため、共通例のstyle要素の内容だけを次のCSSに置き換えます。

```css
main {
  font-size: 20px;
  padding: 16px;
}

p {
  color: red;
}

#product-name {
  color: blue;
  font-weight: 700;
}
```

ページを再読み込みすると、「商品名」は赤色、「ノート」は青色の太字になり、両方の文字サイズは20pxになります。対象は引き続き `<p id="product-name">` です。

| 宣言 | コピー対象 | 理由 |
| --- | --- | --- |
| `font-size: 20px;` | 含む | 親のmainから継承される |
| `padding: 16px;` | 含まない | main自体に適用され、pには継承されない |
| `color: red;` | 含まない | IDセレクタの色指定に上書きされる |
| `color: blue;` | 含む | 対象pで有効な色指定 |
| `font-weight: 700;` | 含む | 対象pで有効な太さの指定 |

DevToolsはCSSのカスケード（複数の宣言から適用される宣言を決める仕組み）を参照します。構文解析できない宣言、無効化された宣言、上書きされた宣言、暗黙に展開されたプロパティ、ブラウザ標準のスタイルシートの宣言などを除外し、継承元からは継承対象のプロパティを抽出します。この例でコピー対象になる宣言は次の3つです（順序やインデントではなく宣言内容の比較です）。

```css
font-size: 20px;
color: blue;
font-weight: 700;
```

これらの抽出結果は公式実装から導いたものです。Chromiumで実際にCSSを適用し、p要素の文字サイズ、色、太さ、paddingがそれぞれ20px、青色、700、0pxになることを確認しています。

### Computedとの違い

違いは、CSS宣言に記述された値を取得するか、ブラウザが適用時に解決した値を確認するかです。Copy stylesはstyle属性だけでなくスタイルシートの有効な宣言も対象とします。

上記の例で対象pを選択し、Computedパネルのcolorを確認します。CSSの色指定と、ブラウザが解決した色の表現は異なります。

| 確認対象 | 色の値 |
| --- | --- |
| Copy stylesの宣言 | `color: blue;` |
| 解決済みのCSS値 | `rgb(0, 0, 255)` |

例えば、CSS変数や相対単位を含む宣言を別のページに貼り付けると、変数の定義や親要素が異なるため、元の見た目と一致しない場合があります。

### コピーしたCSSの利用方法

共通例のCSSに戻してからCopy stylesを選択し、コピーした色と太さを「商品名」にも適用するとします。CSSセレクタと波括弧はコピーされないため、コピーした宣言を適用先の規則の中に配置します。

```css
main > p:first-child {
  color: #0645ad;
  font-weight: 700;
}
```

`:first-child` は親要素の最初の子要素を表します。この規則を共通例のstyle要素内に追加して再読み込みし、「商品名」も青色の太字になれば適用できています。

HTML構造とスタイルの両方を再利用したい場合は、Copy elementまたはCopy outerHTMLでHTMLを取得し、Copy stylesでCSS宣言を別途取得して、それぞれHTMLとスタイルシートの適切な位置に配置します。

根拠：[Copy stylesの公式実装](https://github.com/ChromeDevTools/devtools-frontend/blob/40da9a2f224cd64c35cc55d804891e70885339ba/front_end/panels/elements/DOMTreeWidget.ts#L2660-L2688)。

## まとめ

HTMLを共有・再利用する場合、通常のHTMLであればCopy elementとCopy outerHTMLのどちらでも同じ結果になります。Shadow DOMも必要ならCopy elementを選びます。CSS宣言も再利用する場合はCopy stylesで別途取得します。

要素を検索する場合は、必要な形式に応じて選びます。CSSセレクタだけならCopy selector、要素取得まで含むJavaScript式ならCopy JS pathです。XPathが必要なら、IDによる経路の省略を行うCopy XPathと、ルートからの位置を記述するCopy full XPathを使い分けます。IDや階層が変更されると検索結果も変わり得るため、利用時に目的の要素に一致することを確認します。

## 参考資料

- [Chrome 159の安定版リリース（2026年12月8日）](https://chromereleases.googleblog.com/2026/12/stable-channel-update-for-desktop_01009249016.html)
- [Chromium 159.0.8154.58のDEPS（DevToolsの参照コミット）](https://github.com/chromium/chromium/blob/159.0.8154.58/DEPS#L405)
- [Chrome DevTools：DOMの表示と変更](https://developer.chrome.com/docs/devtools/dom)
- [DevToolsの日本語メニュー定義](https://github.com/ChromeDevTools/devtools-frontend/blob/40da9a2f224cd64c35cc55d804891e70885339ba/front_end/core/i18n/locales/ja.json)
- [DOMTreeWidget.ts：コピー処理](https://github.com/ChromeDevTools/devtools-frontend/blob/40da9a2f224cd64c35cc55d804891e70885339ba/front_end/panels/elements/DOMTreeWidget.ts#L2637-L2699)
- [DOMPath.ts：セレクタ・JSパス・XPathの生成処理](https://github.com/ChromeDevTools/devtools-frontend/blob/40da9a2f224cd64c35cc55d804891e70885339ba/front_end/panels/elements/DOMPath.ts)
