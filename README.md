# Atharva Gawas: portfolio

A portfolio you walk around. The name on the front is cut from foam and only lines up from one spot; scrolling takes the camera behind it and along a desk of projects.

No framework and no build step. Any static host will serve it.

## Run it

```bash
python3 -m http.server 4100
```

Then open http://localhost:4100. Opening `index.html` straight from disk won't load the 3D scene, because browsers block modules on `file://`.

## What is where

| Path | What |
| --- | --- |
| `index.html` | The whole home page: words, links and the flat reading |
| `css/site.css` | Home page, flat reading and the walk |
| `js/stage.js` | The 3D desk: models, camera stops (`keys`), scroll |
| `work/` | Project pages: Livewires, Sheetal Empire, Experiments |
| `assets/work/` | Screenshots and the two poster images |
| `docs/DESIGN.md` | Study of the reference, the design plan and the rules |
| `tools/` | How `js/glyphs.js` and `js/lib/three.min.js` were made |
| `first-site.html`, `public/`, `assets/images/` | My first website, kept as it was |

## Changing things

- **Words:** edit the `.say` blocks in `index.html`. `data-in` is the stretch of the walk where a caption shows.
- **A screenshot:** replace the file in `assets/work/` with one of the same shape.
- **GeoPilot:** shown as a foam model. When there are screenshots, add them to the `#geopilot` section and give it a page in `work/`.
- **The poster:** if the letters or colours change, take new `poster.webp` and `poster-tall.webp` pictures. They show while the scene loads and in the flat reading.

## Licences

Fonts are under the SIL Open Font License (`fonts/OFL.txt`). three.js is MIT (`js/lib/three-LICENSE.txt`).
