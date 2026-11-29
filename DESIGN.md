# Interface design

Subject: a growing set of Windows tools made by one person, free to use and open to build on.
The one idea the site is known by is **the 45° cut**. The KRNELL mark is drawn with every
slope at 45 degrees, so panels, buttons, the theme change and the logo's split all use the
same angle.

## Tokens

Declared in `src/index.css`. Components use tokens, never raw values.

| Role | Night | Day |
|---|---|---|
| Page | `#000000` | `#eceef1` |
| Panel | `#0c0c0c` | `#f8f9fa` |
| Raised panel | `#161616` | `#dfe2e6` |
| Rule | white at 12% | ink at 13% |
| Text | `#ffffff` | `#0b0d10` |
| Quiet text | `#a6a6a6` | `#565d67` |
| Light (`--glow`) | `#dfe4ea` | `#2a3038` |
| Fog behind the sculpture | `#17191c` | `#d9dde2` |

Black, white and silver. Every product logo is the same colour; products are told apart by
their marks and their sounds, never by hue.

## Type

Two families, both self-hosted.
Display and subheadings: Tektur (variable weight and width). Its corners are chamfered at
45 degrees, the closest typeface to the KRNELL wordmark, which is custom traced artwork
rather than a font. Body: Archivo.
The hero headline is three React Bits Shuffle lines that hand over to React Bits TechText
once they settle, so the letters open into dashed vector outlines under the cursor.
Sentence case everywhere. Changing figures use tabular numerals.

## Shape

`.cut` removes the top-left and bottom-right corners at 45°. `--c` sets the cut size.
Outlines on cut shapes come from a one pixel padded wrapper, because CSS borders do not
follow `clip-path`. Corner brackets mark the active item in the hero selector and the
bottom bar.

## Motion

* The hero logo is a GPU particle simulation: each particle has a position, a velocity and
  a heat. Hot particles swirl on a curl-noise flow; as they cool they are drawn home.
* A change of logo, or of day and night, splits the logo along a 45° line; it breaks open
  from the cut and rebuilds.
* Day and night: the new mode is cut in from the top right while the old one recedes.
* Everything else answers an action: hover, press, select, download, copy.
* Press: `scale(0.97)`, 120 ms. UI transitions stay under 300 ms,
  `cubic-bezier(0.23, 1, 0.32, 1)`.
* The command palette opens without animation because it is keyboard driven.
* `prefers-reduced-motion` stops canvases, smooth scrolling, timelines and the theme wipe.

## Sound

Synthesised with the Web Audio API; no audio files. Silent until the first click or key
press. The switch is always visible and its state is remembered.

## Writing

Facts come from each product's README. Where a tool has a limit, the page says so.

## Sources

Applied from: Anthropic frontend-design, theme-factory and canvas-design; Emil
Kowalski's design engineering skills; Jakub Krehel's interface skills; Tastemaker;
Owl-Listener designer skills; shadcn/ui. The particle hero takes its cue from Igloo Inc.
