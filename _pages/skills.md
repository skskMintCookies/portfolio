---
layout: page
title: 技術スキル
permalink: /skills/
nav: true
nav_order: 1
pretty_table: true
---

## 担当工程・業務

{% for process in site.data.processes %}- {{ process }}
{% endfor %}

## 使用経験のある技術

リンクのある技術名を選択すると、その技術を使用した開発実績を確認できます。

<table data-toggle="table" data-search="true" data-sort-name="category" data-search-placeholder="技術スキルを検索" class="table">
  <thead><tr><th data-field="category" data-sortable="true">カテゴリ</th><th data-field="technology" data-sortable="true">技術</th></tr></thead>
  <tbody>
  {% assign project_technology_ids = '' | split: ',' %}
  {% for project in site.projects %}
    {% assign project_technology_ids = project_technology_ids | concat: project.technology_ids %}
  {% endfor %}
  {% for technology in site.data.skills %}
    {% assign technology_id = technology[0] %}
    {% assign skill = technology[1] %}
    <tr><td>{{ skill.category | escape }}</td><td>{% if project_technology_ids contains technology_id %}<a href="{{ '/projects/' | relative_url }}?technology={{ technology_id | url_encode }}">{{ skill.name | escape }}</a>{% else %}{{ skill.name | escape }}{% endif %}</td></tr>
  {% endfor %}
  </tbody>
</table>

[資格取得情報を見る]({{ '/qualifications/' | relative_url }})
