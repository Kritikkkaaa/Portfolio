# Rulebook

## 1. Colour
- Bordeaux background highlights the most important thing.
- Mauve is for everything else.
- Anything clickable is always grey, so people get used to it.
- Handwriting is ink blue on mauve and light blue (`--ink-light`, #9fb4ff) on bordeaux, because ink blue is hard to read on bordeaux. Put `.on-bordeaux` on the bordeaux block and the note turns light blue by itself.

## 2. Type
- Readability and formatting decide the text size.

| Style | Class | Laptop | Mobile |
|---|---|---|---|
| Page title (Marcellus) | `.t-title` | 76px | 40px |
| Section heading (Marcellus) | `.t-section` | 56px | 32px |
| Sub heading, one or two words (Marcellus) | `.t-sub` | 32px | 24px |
| Card heading (Marcellus) | `.t-card` | 24px | later |
| Statement: a big line, like a pull quote or a takeaway (Figtree) | `.t-statement` | 30px | later |
| Description (Figtree) | `.desc` | 18px | later |
| Big number, the one a page is about (Marcellus) | `.num-hero` | 96px | 60px |
| Number inside a card (Marcellus) | `.num` | 56px | 44px |
| Label above a block, small caps (Marcellus) | `.t-label` | 15px | later |
| Caption under a number or a card (Figtree) | `.t-caption` | 15px | later |
| Pill (Marcellus) | `.pill` | 16px | 16px |
| Handwriting large (Kritika Hand, ink blue; light blue on bordeaux) | `.note.hand-l` | 26px | 22px |
| Handwriting medium (Kritika Hand, ink blue; light blue on bordeaux) | `.note.hand-m` | 20px | 18px |
| Buttons (Marcellus) | `.kbtn`, `.li` / `-sm` | 18px / 15px | same |

- Laptop sizes are for a 1440px wide window. Headings, numbers, descriptions, labels and captions scale with the window down to 80% at 1100px, so a page never needs its own scaling. Handwriting, pills and buttons stay fixed.
- Sizes come from the tokens in tokens.css (`--size-*`). A page uses the classes or the tokens, never its own pixel sizes.

## 3. Components
- The primary button is large. Use the small one only when the text needs it to stay readable.
- Two button variants only: primary and secondary. Secondary is the underlined button. Always say primary or secondary.
- Pill: one only, the caption pill. Small, bordeaux, no icons, nothing on hover.
- Tabs: vertical. The selected tab is a grey block with the button shadow and slides to the next tab.
- Cards: two, the info card and the proof card. Info card: bordeaux on a mauve page, mauve on a bordeaux page. Proof card: cream, never white.
- Arrows: the hand-drawn curvy arrow only, in ink blue, on every background.
- Corners are 6px on everything.

## 4. Interaction
- Every clickable element animates on hover or click.
- The cursor never focuses on anything. Clickable elements show their own hover and click animation.
- Moving between pages is a camera shutter: a round iris closes to the point that was clicked (0.25s), the screen is bordeaux for an instant, and the next page opens from that same point (0.25s). Every page loads `kritikal-shutter.js` first thing in its head. On laptop and phone (it closes to where you tapped), and off for reduced motion. Links that leave the site, and new-tab clicks, have no shutter.

## 5. Building pages
- A new page uses only the design system and nothing else. If something is unclear or conflicts, call out the conflict and ask.
- No new element is created, anywhere.
