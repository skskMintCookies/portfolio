---
layout: about
title: 自己紹介
permalink: /
subtitle: ソフトウェアエンジニア｜ソフトウェアの設計・開発
profile: null
selected_papers: false
social: true
announcements:
  enabled: false
latest_posts:
  enabled: false
---

{% assign first_career = site.data.cv.cv.sections.Experience | sort: 'start_date' | first %}
{% assign development_start = first_career.start_date | split: '-' %}

<dl>
  <dt>活動拠点</dt><dd>{{ site.data.profile.location }}</dd>
  <dt>就業形態</dt><dd>{{ site.data.profile.employment }}</dd>
  <dt>生年月</dt><dd>{{ site.data.profile.birth }}</dd>
  <dt>性別</dt><dd>{{ site.data.profile.gender }}</dd>
  <dt>開発経験</dt><dd><span id="development-experience" data-start-year="{{ development_start[0] }}" data-start-month="{{ development_start[1] | plus: 0 }}">{{ development_start[0] }}年{{ development_start[1] | plus: 0 }}月から</span></dd>
</dl>
<script type="module" src="{{ '/assets/js/experience.js' | relative_url }}"></script>

## 自己紹介

私は、日本を拠点に活動するフリーランスのソフトウェアエンジニアです。

{{ development_start[0] }}年からソフトウェア開発に携わり、金融、通信、行政、業務システム、クラウドサービスなど、さまざまな分野のシステム開発を経験してきました。

要求分析・要件定義から、システム設計、実装、テスト、リリース、運用・保守まで、ソフトウェア開発の各工程に携わってきました。また、チームリーダーとしての進捗管理や開発支援、顧客との仕様調整、技術選定、既存システムの分析なども経験しています。

現在は、Webアプリケーション、デスクトップアプリケーション、モバイルアプリケーション、業務自動化ツール、ブラウザ拡張機能など、特定の言語やプラットフォームに限定せず、目的や要求に応じたソフトウェアの設計・開発に取り組んでいます。

ソフトウェア開発においては、要求仕様と実装の整合性、設計の一貫性、責務の明確化、保守性、処理効率を重視しています。国際規格や標準仕様、公式API、既存の技術資産を活用し、不要な複雑性を排除しながら、品質と生産性を両立する開発を目指しています。

技術的な課題に対しては、客観的な根拠に基づいて原因を分析し、複数の選択肢を比較・検証したうえで、根本的な解決につながる設計や実装を行うことを心掛けています。

近年は、生成AIやAI開発支援ツールも積極的に活用し、設計、実装、技術調査、品質検証などの開発プロセスの改善に取り組んでいます。

継続的な技術習得を通じて自身の専門性を広げ、利用者の目的やビジネス上の要求を理解し、実際の課題解決につながるソフトウェアを提供することを大切にしています。
