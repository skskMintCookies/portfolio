---
layout: page
title: 技術スキル
permalink: /skills/
nav: true
nav_order: 1
---

## 担当工程・業務

{% for process in site.data.processes %}- {{ process }}
{% endfor %}

## 使用経験のある技術

公開している開発実績と関連する技術には、その実績へのリンクを掲載しています。リンクがない技術も使用経験のある技術です。

{% capture fields %}
  <label class="portfolio-filter-field">カテゴリ
    <select name="category">
      <option value="">すべて</option>
      {% assign skill_categories = site.data.skills.categories | sort %}
      {% for category_entry in skill_categories %}
        <option value="{{ category_entry[0] | escape }}">{{ category_entry[1].name | escape }}</option>
      {% endfor %}
    </select>
  </label>
{% endcapture %}
<div data-filter-root data-default-sort="category:asc">
  {% include portfolio-filter.liquid label="技術スキルの検索・絞り込み" placeholder="技術スキルを検索" fields=fields %}
  <p data-filter-empty hidden>条件に一致する技術はありません。</p>
  <div class="portfolio-table-container">
<table class="table portfolio-skills-table">
  <thead><tr><th scope="col"><button type="button" class="portfolio-sort" data-sort-key="category">カテゴリ</button></th><th scope="col"><button type="button" class="portfolio-sort" data-sort-key="technology">技術</button></th><th scope="col">開発実績</th></tr></thead>
  <tbody>
  {% for technology in site.data.skills.technologies %}
    {% assign technology_id = technology[0] %}
    {% assign skill = technology[1] %}
    {% assign category = site.data.skills.categories[skill.category_id] %}
    {% assign related_projects = site.projects | where_exp: 'project', 'project.technology_ids contains technology_id' %}
    <tr data-filter-record data-filter-values='{"category":[{{ skill.category_id | jsonify | escape }}]}' data-sort-values='{"category":{{ category.name | jsonify | escape }},"technology":{{ skill.name | jsonify | escape }}}' data-filter-keywords="{{ category.name | escape }} {{ skill.name | escape }}">
      <td>{{ category.name | escape }}</td>
      <td>{{ skill.name | escape }}</td>
      <td>{% if related_projects.size > 0 %}<a href="{{ '/projects/' | relative_url }}?technology={{ technology_id | url_encode }}" aria-label="{{ skill.name | escape }}を使用した開発実績（{{ related_projects.size }}件）を見る">実績を見る（{{ related_projects.size }}件）</a>{% else %}—{% endif %}</td>
    </tr>
  {% endfor %}
  </tbody>
</table>
  </div>
</div>
<script type="module" src="{{ '/assets/js/portfolio-filter.js' | relative_url }}"></script>

[資格取得情報を見る]({{ '/qualifications/' | relative_url }})
