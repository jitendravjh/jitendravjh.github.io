---
title: 'Bringing Dark Mode to TuringLang Docs'
description: 'Writing a dark version of Quarto''s Cosmo theme for the TuringLang website and docs, and fixing the colours it missed.'
pubDate: '2024-09-15'
updatedDate: '2026-12-28'
authors:
  - jitendra-verma
toc: true
tags:
  - open-source
  - web
  - css
---

The [TuringLang](https://turinglang.org) website and documentation are both built with [Quarto](https://quarto.org), and both only had a light theme. I added a dark one to each.

## Why it wasn't one line

Quarto supports a light and a dark theme out of the box. You name one of each, and it adds the toggle to the page and remembers what the reader picked.

The sites use a theme called Cosmo, and Cosmo has no dark version. Quarto does ship other dark themes, but switching to one would have changed the look of the site as well as its colours. So I wrote a dark Cosmo.

## Layering a theme on Cosmo

A Quarto theme can be a list. Each file builds on the one before it, so the dark theme starts from Cosmo and only overrides what has to change:

```yaml
format:
  html:
    theme:
      light: cosmo
      dark: [cosmo, theming/theme-dark.scss]
```

The new file starts with a small palette, then points Cosmo's own variables at it:

```scss
/*-- scss:defaults --*/
$background-nav: #192222;
$background-body: #131818;
$foreground: #1bb3ac;
$links: #2aa198;
$links-hover: #31dce6;
$code-background-color: #172424;

$navbar-bg: $background-nav;
$navbar-fg: $foreground;
$body-bg: $background-body;
$body-color: $white;
```

Most of the page follows from those variables. The rest needed rules of its own: inline code, code cells, list items, breadcrumbs and selected text.

<div class="callout" data-callout="note">
  <p><strong>Start from the variables.</strong> Changing one colour variable fixes every component that uses it. A separate rule fixes one thing, and has to be found again when the theme changes.</p>
</div>

## The colours I missed

A dark theme is easy to get mostly right. The follow-up pull requests were for the parts I only noticed later:

- Tooltips needed their own text and background colours.
- Code inside list items kept the wrong background.
- Plain code output and dimmed terminal text were too dark to read.

All of these show up only on certain pages. If I did it again, I would list every kind of content the docs contain and check each one in both themes before opening the first pull request.

## The pull requests

- Website: the [dark theme](https://github.com/TuringLang/turinglang.github.io/pull/92) and its [fixes](https://github.com/TuringLang/turinglang.github.io/pull/98).
- Docs: the [dark theme](https://github.com/TuringLang/docs/pull/509), and fixes in [#523](https://github.com/TuringLang/docs/pull/523) and [#602](https://github.com/TuringLang/docs/pull/602).

It's a small feature that many readers use, and a good first contribution if you want to help with a docs site.
