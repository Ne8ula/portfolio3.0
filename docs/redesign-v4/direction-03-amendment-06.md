# Redesign v4 — direction 03, amendment 06: six rulings on review 16 (2026-11-22)

Ruled from review 16, the rubric and `captures/round-4/`. 01 to 05 stand except at **Changes**. V16: 1u = 1 px; boxes and tones by eye, ±16u. CV = deviation over mean; ratios are WCAG contrast.

## 1. Ink edges, steam, dark steps

- **Wash edge**, round every wash: the mask's own edge moved 2 to 6u by tooth, wavelengths 40 to 160u; the tide line on 40 to 70% of it, in unequal runs. No ink outside the mask.
- **Dry break**, one per wash, in the 15 to 30% of it farthest from the light: ground showing through, never ink added. 4 to 9 slits within 8° of the wash's bearing, tapering at both ends; lengths 30 to 240u, widths 2 to 16u, gaps 6 to 90u, each with CV 0.45 or more; ends staggered over 60u.
- **None** at the lit panel's foot (the grass fringe goes), toward the light, on tight objects, in §2's margin or under text. MAIN has two at most: under the table, under the crate.
- **Steam:** `sheet`, two strokes at most, each 9u at its widest, tapering to nothing, on an S with no radius under 24u and no corner; its top third a dry break of 2 to 4 slits.
- **Dark steps:** floor `bed`; pool `topShade`; legs and crate body `top` lit, `topShade` shaded, never `row`; front cover `row`; back sleeves parted by 2u `rule` gaps.

Tests (script; E3 V16, both themes): on three lines across each break, ink runs and ground runs each have CV 0.45 or more and, past its first zero, autocorrelation under 0.35; elsewhere a line across a wash edge meets two ink runs at most. Dark medians: cover to leg and to the wall behind, 1.35 or more; leg and crate to floor, 1.7. Reviewer, 100% and 200%: no comb, no ribbon; at 320 px cover, legs and floor are three values.

## 2. A quiet field

**Changes 05 §2(c)** to x 640–900, y 150–330. The margin beats §1's breaks.

- **Leaves:** one cluster, in c, near and middle steps. Every other group leaves MAIN. Leaves cast no shadow.
- **Margin:** the disc and Arm's silhouette grown 96u holds only plinth, slab, wall wash and floor.
- **Single:** lies on the slab, propped 10° at most, clear of the margin; 40% of the platter disc's screen area at most.
- **Stay:** lantern, tea set and steam in 05's region b; the band; `PICK A RECORD`.

Tests (script; E3; V16, V21, V32; both themes): leaf masks hold 1.2% of the frame's upper half at most, all in c; the margin holds nothing else; added width brings no leaf within 480u of the player. Reviewer, beside robin-a at 320 px: a turntable with records, nothing outweighing it; all four sources found.

## 3. Current place

**Changes DESIGN §7's way back** into the place Player: the same Plinth in the same slot (V16: x 410–700) in every state, the desk included. Legend one is the place; legend two the way back as now, `ESC` on the label; the desk has neither. In the band this beats §2. The destinations Arm lowers only on the Side whose place it is.

Places: `DESK`, `CRATE`, `DECK`, `NOTES` (a project) and `SUMMARY`, Arm parked; `ASK`, Arm on 问; `PROJECTS` (the list), on 唱片; `ABOUT`, on its Side; `CONTACT`, on 联系. A track is told as now: band in play and leader (deck); `jade` numeral on index and gutter Side (notes).

Tests (script; nine states, both themes): one `[data-place]` holding its word, its rect the same within 2u; the Arm as ruled. Reviewer: names nine of nine from the band's crop alone.

## 4. The crate's cue

A Player 24u under the proof's foot, on its left edge. Label: the highlighted sleeve's numeral in `jade`. Legends: `ENTER  PLAY THIS RECORD` and `ARROWS  NEXT SLEEVE`. A click on it is Enter.

Tests (script; `?view=crate`): its numeral follows the highlight within one frame; Enter and a click both reach that record's deck. Reviewer, E5a: says what to press.

## 5. One element per record

Each is built from §6's forms, the cover and numerals, in whole catalogue strings, and heads Outcomes unless another section is named. None repeats; outcomes elsewhere are plain rows.

| Record | Element |
|---|---|
| Song of Maka | round 4's: the 480u cover, `outcomes[0]` at display, the other five as rows |
| Chu Yu Hong | Context: a Plinth the column's width; legends `constraints[0]` at display and `team` |
| Tencent Games | Contributions: three 280u Sides abreast, labels 壹 贰 叁; `contributions[0]` to `[2]` each a row under its Side; `constraints[0]` in mono above |
| NYU Welcome 2022 | two 320u Sides, a centred pair; `outcomes[0]` and `[1]` their captions |
| Shanghai Noir | one 400u Side at the right, quiet outline, no bands; `outcomes[0]` at display its caption |
| ProcGen Dungeon | Contributions: the deck's band list, the five `contributions` at display, numerals right, the gutter leader on the mid-screen row |

Tests (script; six pages, both themes): one `[data-own]` each; every text node equals a catalogue string whole; the six differ in counts of Sides, covers and display lines; E6's scrolled frame holds it whole. Reviewer: words covered, six silhouettes; uncovered, each sets strings only its record has.

## 6. The summary's name

**Changes DESIGN §8:** Silk is deleted at every size, E3's specks with it. 熊浩辰 is flat `letter`, whole, nothing over or behind it.

Tests (script; E1, E3, E8, E9; both themes): in the name's rect grown 16u every pixel is `letter`, one ground hex, or their mix within 1.5 px of a glyph's contour. Reviewer, 200%: no mark.

## Not checked

01 to 04, not read: where 04 §4 differs, §1 wins. V21, V32, phone; light frames but E3; ask, contact, the landing. Whether 问 reads lying flat (about 14u). No render of any ruling.

## Assumed

The legs are `row` today; the wall behind the crate is `top` or darker. The slab has room for the single flat; if not, it leans behind the kettle under the same 40%. H6 is the owner's: if 熊浩辰 goes, §6 is moot.

## Order

§1, §2, §6 (axes 6 and 1); §3, §4 (axis 2); §5 (a 10, under H6).

Changes `DESIGN.md` §3, §5, §7, §8.
