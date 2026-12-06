---
layout: page
title: GitHub
permalink: /repositories/
nav: false
nav_order: 6
---

## GitHubプロフィール

{% for user in site.data.repositories.github_users %}- [{{ user }}](https://github.com/{{ user }})
{% endfor %}

## 公開リポジトリ

{% for repository in site.data.repositories.github_repos %}
### {{ repository | split: '/' | last }}

- 概要：未設定
- 使用言語：公開情報で未確認
- [ソースコード](https://github.com/{{ repository }})
{% endfor %}
