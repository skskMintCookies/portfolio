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

公開している開発実績と関連する技術には、その実績へのリンクを掲載しています。リンクがない技術も使用経験のある技術です。

<table data-toggle="table" data-search="true" data-sort-name="category" data-search-placeholder="技術スキルを検索" class="table">
  <thead><tr><th data-field="category" data-sortable="true">カテゴリ</th><th data-field="technology" data-sortable="true">技術</th><th data-field="projects">開発実績</th></tr></thead>
  <tbody>
  {% for technology in site.data.skills.technologies %}
    {% assign technology_id = technology[0] %}
    {% assign skill = technology[1] %}
    {% assign category = site.data.skills.categories[skill.category_id] %}
    {% assign related_projects = site.projects | where_exp: 'project', 'project.technology_ids contains technology_id' %}
    <tr>
      <td>{{ category.name | escape }}</td>
      <td>{{ skill.name | escape }}</td>
      <td>{% if related_projects.size > 0 %}<a href="{{ '/projects/' | relative_url }}?technology={{ technology_id | url_encode }}" aria-label="{{ skill.name | escape }}を使用した開発実績（{{ related_projects.size }}件）を見る">実績を見る（{{ related_projects.size }}件）</a>{% else %}—{% endif %}</td>
    </tr>
  {% endfor %}
  </tbody>
</table>

[資格取得情報を見る]({{ '/qualifications/' | relative_url }})
