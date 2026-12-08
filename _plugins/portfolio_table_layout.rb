require "nokogiri"

module PortfolioTableLayout
  TABLE_CLASSES = %w[table table-hover portfolio-content-table].freeze
  RESPONSIVE_CLASS = "table-responsive".freeze
  EXISTING_WRAPPER_CLASSES = [RESPONSIVE_CLASS, "portfolio-table-container"].freeze
  EXCLUDED_ANCESTORS = %w[news card archive].freeze
  EXCLUDED_ELEMENTS = %w[pre code].freeze

  def self.eligible?(table)
    return false if table["data-toggle"] == "table"

    table.ancestors.none? do |ancestor|
      ancestor.element? && (
        EXCLUDED_ELEMENTS.include?(ancestor.name) ||
        EXCLUDED_ANCESTORS.any? { |name| ancestor["class"].to_s.include?(name) }
      )
    end
  end

  def self.normalize(content)
    return content unless content.match?(/<table(?:\s|>)/i)

    fragment = Nokogiri::HTML5.fragment(content)
    tables = fragment.css("table").select { |table| eligible?(table) }
    return content if tables.empty?

    tables.each do |table|
      TABLE_CLASSES.each { |name| table.add_class(name) }
      parent = table.parent
      if parent.element? && parent.name == "div" &&
         (parent["class"].to_s.split & EXISTING_WRAPPER_CLASSES).any?
        parent.add_class(RESPONSIVE_CLASS)
      else
        wrapper = Nokogiri::XML::Node.new("div", fragment.document)
        wrapper["class"] = RESPONSIVE_CLASS
        table.add_previous_sibling(wrapper)
        wrapper.add_child(table)
      end
    end

    fragment.to_html
  end
end

Jekyll::Hooks.register [:pages, :documents], :post_convert do |document|
  next unless document.output_ext == ".html"

  original = document.content
  document.content = PortfolioTableLayout.normalize(original)
  if document.content != original
    Jekyll.logger.info "Portfolio tables:", document.relative_path
  end
end
