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

## What this site keeps, and what is its own

Kept: the poster that is secretly an object, the single walk, spoken captions, work as physical things, the second poster at the end.

Not copied: the film studio, the portrait, the red, blue and black palette, the typeface, the wording, or any code.

**The idea here: a maker's desk.** The name is cut from pink modelling foam and stands on a green cutting mat. One A is two pencils and a ruler. The camera is small enough to walk between them.

| Stop | Object | What it says |
| --- | --- | --- |
| Poster | ATHARVA GAWAS in foam | Lines up from one spot only |
| Behind it | Raw backs, propped on sticks, a card reading अथर्व | Who I am |
| Livewires | One board with two sides | Website on the front, admin dashboard on the back |
| Sheetal Empire | A model cinema | The real site plays on the screen as you scroll |
| GeoPilot | A layered foam landscape being scanned | The idea only; labelled as a model, not a screenshot |
| Experiments | A letter that unfolds, a loop of tape, before and after tiles | Unfold, LogicLoop, SatQuery |
| First website | A sheet taped to a card | The original page from this repository, still working |
| Second poster | SAY HELLO, colours reversed | Contact |

## Tokens

- Mat green `#0d5f48`, foam pink `#ffb3c6`, ruler yellow `#f5c53a`, masking-tape blue `#2f6fd0`, kraft `#b98a5a`, ink `#08281f`. All are materials found on a modelling desk.
- Display: Sofia Sans Extra Condensed 900. Text: Familjen Grotesk. Handwriting (one word only): Kalam. All open licence, all self-hosted.
- The ruler along the bottom is the navigation and the progress bar.

## Two ways to read it

1. **Walk** (WebGL 2, motion allowed): the 3D desk.
2. **Flat**: an editorial page with real screenshots. It is the base HTML, so it is what you get with JavaScript off, reduced motion, data saver, or no WebGL. Anyone can switch with the button at the top.

Project pages in `work/` are plain HTML and hold the detail.

## Rules

- Nothing on the site is claimed that the project repositories do not show. No client results, awards or numbers.
- Admin screenshots use sample people. SatQuery is credited as a team project.
