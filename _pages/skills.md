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

<table data-toggle="table" data-search="true" data-sort-name="category" data-search-placeholder="技術スキルを検索" class="table">
  <thead><tr><th data-field="category" data-sortable="true">カテゴリ</th><th data-field="technology" data-sortable="true">技術</th></tr></thead>
  <tbody>
  {% for group in site.data.skills %}
    {% for item in group["items"] %}<tr><td>{{ group.name }}</td><td>{{ item }}</td></tr>{% endfor %}
  {% endfor %}
  </tbody>
</table>

[資格取得情報を見る]({{ '/qualifications/' | relative_url }})
