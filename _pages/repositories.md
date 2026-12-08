---
layout: page
title: GitHub
permalink: /repositories/
nav: false
nav_order: 6
---

## GitHubプロフィール

- [{{ site.data.socials.github_username }}](https://github.com/{{ site.data.socials.github_username }})

## 公開リポジトリ

{% for repository in site.data.repositories.github_repos %}
### {{ repository | split: '/' | last }}

- 概要：未設定
- 使用言語：公開情報で未確認
- [ソースコード](https://github.com/{{ repository }})
{% endfor %}
