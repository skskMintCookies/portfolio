---
layout: page
title: 資格
permalink: /qualifications/
nav: false
nav_order: 5
---

| 取得年月 | 資格 |
| --- | --- |
{% for qualification in site.data.qualifications %}| {{ qualification.date }} | {{ qualification.name }} |
{% endfor %}
