# Atharva Gawas: portfolio

A portfolio you walk around. The front looks like a poster: a portrait between tall red letters. It only lines up from one spot; scrolling takes the camera behind it and through the projects backstage.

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
| `js/stage.js` | The 3D set: models, camera stops (`keys`), scroll |
| `work/` | Project pages: Livewires, Sheetal Empire, Delulu, Experiments, Earlier work |
| `assets/me.webp` | The cut-out portrait, 1106 by 1032. If its size or the face moves, change `MAN` in `js/stage.js` |
| `assets/work/` | Screenshots and the two poster images |
| `docs/DESIGN.md` | Study of the reference, the design plan and the rules |
| `tools/` | How `js/glyphs.js` and `js/lib/three.min.js` were made |
| `first-site.html`, `public/`, `assets/images/` | My first website, kept as it was |

## Domain

The site is set up for https://atharvagawas.com on GitHub Pages. `CNAME` holds the domain, and each page names its own address in its `<head>`. DNS is managed where the domain was bought.

## Changing things

- **Words:** edit the `.say` blocks in `index.html`. `data-in` is the stretch of the walk where a caption shows.
- **A screenshot:** replace the file in `assets/work/` with one of the same shape.
- **GeoPilot's map:** the pins on the table are placed by pixel position on `geopilot-map.webp`. A new map picture needs new positions in `js/stage.js`.
- **The poster:** if the letters, portrait or colours change, take new `poster.webp` and `poster-tall.webp` pictures. They show while the scene loads and in the flat reading.

## Licences

Fonts are under the SIL Open Font License (`fonts/OFL.txt`). three.js is MIT (`js/lib/three-LICENSE.txt`).
