# Gull scene

A seagull that flies in, wanders the screen while the reader scrolls, lands at a random spot on the nearest box when they pause (waiting in the right margin if there is none), startles when hovered or tapped (back after 3 seconds), and lands on the like button, plus a boat that sails across pastel waves at the end, looping while the reader stays there.
Everything is in `gull-scene.js` (drawn in code, no images, no libraries).

## Connect it to a work page

```astro
<script>
  import { mountGullScene } from '../../gull/gull-scene.js';
  mountGullScene({ perches: '.tldr, .stats, .proof, [data-perch]', endPerch: '#like' });
</script>
```

| Option | What it is | Default |
| --- | --- | --- |
| `perches` | boxes it can rest on | `.tldr, .stats, .proof, [data-perch]` |
| `pauseMs` | how long without scrolling before it lands | `1200` |
| `endPerch` | like button: final perch, and a first like sends the gull off, clicking again calls it back (the button needs `aria-pressed`) | `#like` |
| `after` | put the sea after this element (otherwise end of the page) | — |
| `wavesFrom` | share of the page read before the waves move | `0.7` |
| `size` | gull size | `0.85` |

The function returns `destroy()`. With "reduce motion" switched on, the gull just sits on the box on screen and the water is still.
