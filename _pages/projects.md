---
layout: page
title: 開発実績
permalink: /projects/
description: 設計・開発・技術支援の実績
nav: true
nav_order: 2
---

{% assign category_ids = '' | split: ',' %}
{% assign technology_ids = '' | split: ',' %}
{% for project in site.projects %}
  {% assign category_ids = category_ids | concat: project.category_ids %}
  {% assign technology_ids = technology_ids | concat: project.technology_ids %}
{% endfor %}
{% assign category_ids = category_ids | uniq | sort %}
{% assign technology_ids = technology_ids | uniq | sort %}
{% capture fields %}
    <label class="portfolio-filter-field">カテゴリ
      <select name="category">
        <option value="">すべて</option>
        {% for category_id in category_ids %}
          <option value="{{ category_id | escape }}">{{ site.data.project_categories[category_id].name | escape }}</option>
        {% endfor %}
      </select>
    </label>
    <label class="portfolio-filter-field">使用技術
      <select name="technology">
        <option value="">すべて</option>
        {% for technology_id in technology_ids %}
          <option value="{{ technology_id | escape }}">{{ site.data.skills.technologies[technology_id].name | escape }}</option>
        {% endfor %}
      </select>
    </label>
{% endcapture %}
<div data-filter-root>
  {% include portfolio-filter.liquid label="開発実績の検索・絞り込み" placeholder="開発実績を検索" fields=fields %}
  <p data-filter-empty hidden>条件に一致する開発実績はありません。</p>
  <div class="projects">
    {% assign sorted_projects = site.projects | sort: 'importance' %}
    <div class="row row-cols-1 row-cols-md-2">
      {% for project in sorted_projects %}
        {% capture category_names %}{% for category_id in project.category_ids %}{{ site.data.project_categories[category_id].name }}{% unless forloop.last %}・{% endunless %}{% endfor %}{% endcapture %}
        {% capture keywords %}{{ project.title }} {{ project.description }} {{ category_names }} {% for technology_id in project.technology_ids %}{{ site.data.skills.technologies[technology_id].name }} {% endfor %}{% endcapture %}
        <div class="col portfolio-project mb-3" data-filter-record data-filter-values='{"category":{{ project.category_ids | jsonify | escape }},"technology":{{ project.technology_ids | jsonify | escape }}}' data-filter-keywords="{{ keywords | strip | escape }}">
          <p class="portfolio-project-icon post-tags mb-2"><i class="fa-solid fa-{{ project.icon }}" aria-hidden="true"></i> {{ category_names | escape }}</p>
          {% include projects.liquid %}
        </div>
      {% endfor %}
    </div>
  </div>
</div>
<script type="module" src="{{ '/assets/js/portfolio-filter.js' | relative_url }}"></script>
