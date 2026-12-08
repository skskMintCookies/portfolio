---
layout: page
title: 開発実績
permalink: /projects/
description: 設計・開発・技術支援の実績
nav: true
nav_order: 2
---

{% assign categories = '' | split: ',' %}
{% assign technology_ids = '' | split: ',' %}
{% for project in site.projects %}
  {% assign categories = categories | concat: project.categories %}
  {% assign technology_ids = technology_ids | concat: project.technology_ids %}
{% endfor %}
{% assign categories = categories | uniq | sort %}
{% assign technology_ids = technology_ids | uniq | sort %}
<div class="portfolio-filters mb-3" id="project-filters" hidden>
  <label for="project-category">カテゴリ</label>
  <select id="project-category" class="form-control">
    <option value="">すべて</option>
    {% for category in categories %}<option value="{{ category | escape }}">{{ category }}</option>{% endfor %}
  </select>
  <label for="project-technology">使用技術</label>
  <select id="project-technology" class="form-control">
    <option value="">すべて</option>
    {% for technology_id in technology_ids %}<option value="{{ technology_id | escape }}">{{ site.data.skills.technologies[technology_id].name | escape }}</option>{% endfor %}
  </select>
  <p id="project-count" role="status"></p>
</div>
<div class="projects">
  {% assign sorted_projects = site.projects | sort: 'importance' %}
  <div class="row row-cols-1 row-cols-md-2">
    {% for project in sorted_projects %}
      <div class="col portfolio-project mb-3" data-categories="{{ project.categories | jsonify | escape }}" data-technology-ids="{{ project.technology_ids | jsonify | escape }}">
        <p class="portfolio-project-icon mb-2"><i class="fa-solid fa-{{ project.icon }}" aria-hidden="true"></i> {{ project.categories | join: '・' }}</p>
        {% include projects.liquid %}
      </div>
    {% endfor %}
  </div>
</div>
<script type="module" src="{{ '/assets/js/project-filters.js' | relative_url }}"></script>
