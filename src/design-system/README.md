# Kritikal design system

Only decided things live here.

| File | What it holds |
|---|---|
| `tokens.css` | Colours, fonts, corner radius, button shadow, text sizes (laptop sizes scale with the window; mobile) |
| `components.css` | Buttons (primary, secondary = underlined), caption pill, vertical tabs, two cards, text styles, arrow |
| `components.js` | Secondary (underlined) button animation and the sliding tab highlight |
| `kritikal-shutter.js` | The camera shutter between pages. Load it first thing in every page's `<head>` |
| `RULEBOOK.md` | The rules for using all of it |
| `fonts/` | Kritika Hand (handwriting) |
| `index.html` | One page showing everything, built from the files above |

## The base for every new design

This design system is the starting point for every new design Kritika makes, wherever it lives:
- new pages and redesigns on the portfolio (kritikal.work)
- artifacts and any other new design made with Claude

Use only what is in this folder. If something is missing, unclear or conflicts with a design she made on purpose, call it out and ask before building. Old pages move to it one at a time, starting with `/work` and the case studies.

## Use

```html
<link rel="stylesheet" href="tokens.css">
<link rel="stylesheet" href="components.css">
<script src="components.js" defer></script>
```

Marcellus and Figtree load from Google Fonts inside `tokens.css`.

Put `class="on-bordeaux"` on a bordeaux background so buttons, links and cards switch to their bordeaux versions.

## Not here yet

Animation library, Pages and spacing scale are not decided, so they are not in this folder.
