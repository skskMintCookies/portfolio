---
layout: page
title: 設計思想
permalink: /philosophy/
nav: false
nav_order: 4
---

{% for principle in site.data.philosophy %}
## {{ principle.title }}

{{ principle.description }}
{% endfor %}
