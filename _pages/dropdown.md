---
layout: page
title: プロフィール
permalink: /profile/
nav: true
nav_order: 4
dropdown: true
sitemap: false
children:
  - title: 設計思想
    permalink: /philosophy/
  - title: 資格
    permalink: /qualifications/
  - title: GitHub
    permalink: /repositories/
---

{% for child in page.children %}- [{{ child.title }}]({{ child.permalink | relative_url }})
{% endfor %}
