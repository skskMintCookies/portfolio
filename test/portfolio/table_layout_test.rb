require "jekyll"
require_relative "../../_plugins/portfolio_table_layout"

def assert(condition, description)
  raise description unless condition
end

input = <<~HTML
  <p>表の前</p>
  <table id="plain"><thead><tr><th>取得年月</th><th>資格</th></tr></thead><tbody><tr><td>2011年7月</td><td><a href="/qualifications/">資格</a></td></tr></tbody></table>
  <p>表の後</p>
  <div class="portfolio-table-container"><table class="custom" id="existing"><tr><td>既存</td></tr></table></div>
  <div class="card"><table id="card"><tr><td>カード</td></tr></table></div>
  <div class="archive"><table id="archive"><tr><td>アーカイブ</td></tr></table></div>
  <div class="news"><table id="news"><tr><td>ニュース</td></tr></table></div>
  <table id="interactive" data-toggle="table"><tr><td>検索可能</td></tr></table>
  <pre><code>&lt;table&gt;コード&lt;/table&gt;</code></pre>
HTML

output = PortfolioTableLayout.normalize(input)
fragment = Nokogiri::HTML5.fragment(output)
plain = fragment.at_css("#plain")
assert(plain["class"].split.sort == PortfolioTableLayout::TABLE_CLASSES.sort, "standard table classes")
assert(plain.parent["class"] == "table-responsive", "dedicated wrapper")
assert(fragment.at_css("#plain a")["href"] == "/qualifications/", "link retained")
assert(fragment.css("p").map(&:text) == ["表の前", "表の後"], "surrounding content retained")
existing = fragment.at_css("#existing")
assert(existing["class"].split.include?("custom"), "existing classes retained")
assert(existing.parent["class"].split.sort == %w[portfolio-table-container table-responsive].sort, "existing wrapper reused")
%w[card archive news interactive].each do |id|
  assert(fragment.at_css("##{id}")["class"].nil?, "excluded table #{id}")
end
assert(fragment.at_css("pre code").text == "<table>コード</table>", "code block retained")
assert(PortfolioTableLayout.normalize(output) == output, "idempotent transformation")
assert(PortfolioTableLayout.normalize("<p>表なし</p>") == "<p>表なし</p>", "no-table content unchanged")
puts "Portfolio table layout tests passed"
