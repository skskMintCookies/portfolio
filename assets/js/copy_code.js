// create element for copy button in code blocks
var codeBlocks = document.querySelectorAll("pre");
codeBlocks.forEach(function (codeBlock) {
  if (
    (codeBlock.querySelector("pre:not(.lineno)") || codeBlock.querySelector("code")) &&
    codeBlock.querySelector("code:not(.language-chartjs)") &&
    codeBlock.querySelector("code:not(.language-diff2html)") &&
    codeBlock.querySelector("code:not(.language-echarts)") &&
    codeBlock.querySelector("code:not(.language-geojson)") &&
    codeBlock.querySelector("code:not(.language-mermaid)") &&
    codeBlock.querySelector("code:not(.language-plotly)") &&
    codeBlock.querySelector("code:not(.language-vega_lite)")
  ) {
    // create copy button
    var copyButton = document.createElement("button");
    copyButton.className = "copy";
    copyButton.type = "button";
    const initialLabel = "コードをクリップボードにコピー";
    const feedbackDurationMs = 3000;
    let feedbackTimer;
    let copying = false;

    function setFeedback(label, icon) {
      copyButton.ariaLabel = label;
      copyButton.title = label;
      copyButton.innerHTML = '<i class="fa-solid ' + icon + '" aria-hidden="true"></i>';
    }

    setFeedback(initialLabel, "fa-clipboard");

    // get code from code block and copy to clipboard
    copyButton.addEventListener("click", async function () {
      if (copying) return;
      copying = true;
      clearTimeout(feedbackTimer);
      copyButton.setAttribute("aria-busy", "true");
      setFeedback("コピーしています", "fa-clipboard");
      // check if code block has line numbers
      // i.e. `kramdown.syntax_highlighter_opts.block.line_numbers` set to true in _config.yml
      // or using `jekyll highlight` liquid tag with `linenos` option
      if (codeBlock.querySelector("pre:not(.lineno)")) {
        // get code from code block ignoring line numbers
        var code = codeBlock.querySelector("pre:not(.lineno)").innerText.trim();
      } else {
        // if (codeBlock.querySelector('code')) {
        // get code from code block when line numbers are not displayed
        var code = codeBlock.querySelector("code").innerText.trim();
      }
      try {
        await window.navigator.clipboard.writeText(code);
        setFeedback("コードをコピーしました", "fa-clipboard-check");
      } catch {
        setFeedback("コピーできませんでした。もう一度お試しください", "fa-circle-exclamation");
      } finally {
        copying = false;
        copyButton.removeAttribute("aria-busy");
        feedbackTimer = setTimeout(() => setFeedback(initialLabel, "fa-clipboard"), feedbackDurationMs);
      }
    });

    // create wrapper div
    var wrapper = document.createElement("div");
    wrapper.className = "code-display-wrapper";

    // add copy button and code block to wrapper div
    const parent = codeBlock.parentElement;
    parent.insertBefore(wrapper, codeBlock);
    wrapper.append(codeBlock);
    wrapper.append(copyButton);
  }
});
