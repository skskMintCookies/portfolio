---
layout: page
permalink: /blog/
title: ブログ
description: ソフトウェアの設計・開発に関する技術記事
nav: true
nav_order: 7
pagination:
  enabled: true
  collection: posts
  permalink: /page/:num/
  per_page: 5
  sort_field: date
  sort_reverse: true
  trail:
    before: 1 # The number of links before the current page
    after: 3 # The number of links after the current page
---

{% capture fields %}
  <label class="portfolio-filter-field">カテゴリ
    <select name="category">
      <option value="">すべて</option>
      {% assign active_categories = site.categories | sort %}
      {% for entry in active_categories %}
        <option value="{{ entry[0] | escape }}">{{ entry[0] | escape }}</option>
      {% endfor %}
    </select>
  </label>
  <label class="portfolio-filter-field">タグ
    <select name="tag">
      <option value="">すべて</option>
      {% assign active_tags = site.tags | sort %}
      {% for entry in active_tags %}
        <option value="{{ entry[0] | escape }}">{{ entry[0] | escape }}</option>
      {% endfor %}
    </select>
  </label>
{% endcapture %}
<div data-filter-root data-filter-total="{{ site.posts.size }}">
  {% include portfolio-filter.liquid label="ブログの検索・絞り込み" placeholder="記事を検索" fields=fields %}
  <p data-filter-empty hidden>条件に一致する記事はありません。</p>
  <div data-filter-paged>
{% assign featured_posts = site.posts | where: "featured", "true" %}
{% if featured_posts.size > 0 %}
<br>

<div class="container featured-posts">
{% assign is_even = featured_posts.size | modulo: 2 %}
<div class="row row-cols-1 row-cols-md-{% if featured_posts.size <= 2 or is_even == 0 %}2{% else %}3{% endif %}">
{% for post in featured_posts %}
<div class="col mb-4">
<a href="{{ post.url | relative_url }}">
<div class="card hoverable">
<div class="row g-0">
<div class="col-md-12">
<div class="card-body">
<div class="float-right">
<i class="fa-solid fa-thumbtack fa-xs"></i>
</div>
<h2 class="card-title">{{ post.title }}</h2>
<p class="card-text">{{ post.description }}</p>

                    <p class="post-meta">{{ post.date | date: '%Y年%m月%d日' }}</p>
                  </div>
                </div>
              </div>
            </div>
          </a>
        </div>
      {% endfor %}
      </div>
    </div>
    <hr>

{% endif %}


    {% if site.posts.size == 0 %}
      <p>現在、公開中の記事はありません。</p>
    {% endif %}
    <ul class="post-list">
      {% if page.pagination.enabled %}
        {% assign postlist = paginator.posts %}
      {% else %}
        {% assign postlist = site.posts %}
      {% endif %}
      {% for post in postlist %}
        {% include portfolio-post-item.liquid post=post %}
      {% endfor %}
    </ul>
    {% if page.pagination.enabled %}
      {% include pagination.liquid %}
    {% endif %}
  </div>
  <div data-filter-matches hidden></div>
  <template data-filter-template>
    <ul class="post-list">
      {% for post in site.posts %}
        {% include portfolio-post-item.liquid post=post %}
      {% endfor %}
    </ul>
  </template>
</div>
<script type="module" src="{{ '/assets/js/portfolio-filter.js' | relative_url }}"></script>
