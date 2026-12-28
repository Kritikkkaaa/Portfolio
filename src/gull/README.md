# Gull scene

A seagull that flies in, sits on the title card, travels with the reader and lands on the like button, plus a boat that sails across pastel waves at the end, looping while the reader stays there.
Everything is in `gull-scene.js` (drawn in code, no images, no libraries).

## Connect it to a work page

```astro
<script>
  import { mountGullScene } from '../../gull/gull-scene.js';
  mountGullScene({ startPerch: '.tldr', endPerch: '#like', sections: '.chap' });
</script>
```

| Option | What it is | Default |
| --- | --- | --- |
| `startPerch` | element the gull lands on when the page opens | `.tldr` |
| `endPerch` | like button: final perch, and a first like sends the gull off, clicking again calls it back (the button needs `aria-pressed`) | `#like` |
| `sections` | it crosses the page in the gaps between these | `.chap` |
| `after` | put the sea after this element (otherwise end of the page) | — |
| `wavesFrom` | share of the page read before the waves move | `0.7` |
| `idleMs` | pause before the gull leaves by the top corner | `2000` |
| `size` | gull size | `0.85` |

The function returns `destroy()`. With "reduce motion" switched on, the gull just sits at its two perches and the water is still.
