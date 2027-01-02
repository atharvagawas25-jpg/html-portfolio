# Design plan

Reference: https://clonesite.dev/p/joseph-badiger/

## What the reference actually does

- **One idea, held for the whole page.** The opening looks like a flat magazine cover. Scroll, and the camera steps aside: it was a film set all along, and it only lined up from one spot.
- **One continuous shot.** No sections stacked on sections. Scrolling is walking. It ends by lining up a second poster.
- **Two type voices.** A huge, very heavy condensed face for the name and short headlines, and a plain grotesque for one or two sentences. Nothing else.
- **Captions, not copy.** Headlines are spoken sentences of three to eight words. Each project gets one line and one object.
- **Work shown as props.** A project is a thing in the room, not a card in a grid.
- **Quiet controls.** Small chapter links, a contact link, and no conventional header.
- **Its weak spots.** Without WebGL it falls back to a bare column of pictures. Hidden captions disappear for screen readers. There is no calm version for people who prefer less motion.

## What this site takes from it

This version follows the reference closely, on purpose: a portrait between giant red letters on a pale studio backdrop, black label links, a dark backstage with raw plywood, short centred captions, and a second poster at the end. (The first version was a green modelling desk; it is in the git history.)

Written or made for this site: all code, the letters, the project scenes, the wording and the content. Nothing was taken from the reference's source or its film clips. The parts that were plainly the reference's own have since been replaced: the hands and phones beside the portrait, the wall reading THE BACK OF, the boards rising in steps, and the THANK YOU poster. The portrait was supplied by Atharva as an edited picture and still contains the suit of the reference's portrait. A photo of Atharva's own would be better before this is widely shared.

| Stop | Object | What it says |
| --- | --- | --- |
| Poster | Portrait and ATHARVA GAWAS | Lines up from one spot only |
| Behind it | A plywood wall, painted by hand, that lifts | Who I am, what I study, what I use |
| Livewires | One board with two sides | Website on the front, admin dashboard on the back |
| Sheetal Empire | A small cinema | The real site plays on the screen as you scroll |
| Delulu | A document beside the app | Passages leave the page and land under the answer |
| GeoPilot | Its real map on a table, pinned | 20 ranked places around Bandra and one walking route |
| Experiments | A letter that unfolds, a loop of tape, before and after tiles | Unfold, LogicLoop, SatQuery |
| Earlier work | Five hanging boards | First projects and the InAmigos internship |
| Second poster | Portrait and WRITE TO ME | Contact |

## Tokens

- Backdrop `#9dbcc3`, letter red `#cc1f0b`, dark `#0e0f0f`, card `#f4ead6`, plywood `#d3a872`, trestle yellow `#d8ae2c`.
- Display: Big Shoulders 900. Text: Schibsted Grotesk. Handwriting on the wall only: Kalam. All open licence, all self-hosted.

## Two ways to read it

1. **Walk** (WebGL 2, motion allowed): the 3D set.
2. **Flat**: an editorial page with real screenshots. It is the base HTML, so it is what you get with JavaScript off, reduced motion, data saver, or no WebGL. Anyone can switch with the button at the top.

Project pages in `work/` are plain HTML and hold the detail.

## Rules

- Nothing on the site is claimed that the project repositories or the résumé do not show. No client results, awards or numbers.
- The phone number on the résumé is left off the site.
- No code or repository links for Livewires, Sheetal Empire, Delulu, GeoPilot or SatQuery. Their code is private; words and pictures are fine.
- Admin screenshots use sample people. SatQuery and Delulu are credited as team projects. Delulu’s screenshots and recording come from the real app and models, with a made-up document.

## Phones

Tall screens get their own framing, not a shrunken desktop. ATHARVA and GAWAS each take one full-width row with the portrait between them, letters stay clear of the address bar and chapter links, and each project fills the width (`wt` and `tt` in `keys`, `js/stage.js`). Phones also load smaller pictures from `assets/work/phone/`, unpacked off the main thread; remake those when a picture in `assets/work/` changes.
