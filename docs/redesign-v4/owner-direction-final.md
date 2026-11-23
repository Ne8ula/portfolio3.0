# Redesign v4 — the finalized direction (owner, 2026-11-21)

One list of what the owner has settled, so nobody has to re-read the four
direction files to know it. His own words are in `owner-direction-02.md`,
`owner-direction-03.md`, `owner-direction-04.md`, `owner-direction-05.md`,
`owner-direction-06.md` and `owner-direction-07.md`; where this list and his
words differ, his words win. This file settles what is built. It is not the
build spec: `portfolio-design` writes that from it (see `RESUME.md`,
"Automated run").

## The idea

- **Needle Drop.** The record player and the records are the subject. The
  site is a set of composed camera shots of one desk, cut between and
  travelled between; picking a record, putting it on the deck and dropping
  the needle on a band is the navigation. The vinyl interaction (crate,
  record, deck, project) stays whole.
- **Place.** Chongqing, a tea room at night: dark, dim, cinematic, warm
  light. Flat ink objects, with glass and glow in a few lit parts only.
- **Minimal and modern, with the jazz-bar light** (2026-11-23,
  `owner-direction-06.md`): "the result right now feels too busy. However,
  I do like the ink shaders, just make it more minimal and modern like the
  modern chinese reference images ive attached as well as remember to
  retain that jazz bar lighting, its straying further away from it."
- **Direction 07 (2026-11-23) settles the look and the interface anew** and wins
  over anything below that differs: `owner-direction-07.md`. In short: the
  line picture with a few ink strokes; the glass pagoda poster as the
  minimal reference; the bamboo screen back; a clean floor; objects spaced
  out, the record boxes off the ground and smaller; dark by default with
  real-time jazz-bar light (the red lantern, objects glowing as glass); a
  simple glass top bar with one big pointer and a spinning record, Night/Day
  apart; no idle cue; overlays on mist, not shade; the question single
  becomes a 问 gourd from which a figure of glowing fragments rises.
- **Not this:** the printing desk, hanging sheet, print bridge, pin-feed
  paper or perforations of the old FEED TABLE site. None may appear.

## The scene

- A tea-table desk with the crate of records, the deck, a pendant lantern,
  a teapot and teacup with steam. An empty field around it.
- Behind it, a wall-to-wall frosted jade glass wall with bamboo leaf shadow
  at several depths and a ribbed panel, wider than the desk. No words on
  the wall: 山城 and the wall name are removed.
- **Accent:** one dark red, `#BE2A1F`. **Lantern:** dark red, with a
  reddish-orange glow. The glow is light, not a second accent; it stays
  inside the rubric's lamp limit (H3, 2:1 on the desk top).
- **Jade** stays in the palette and does a job on every page and theme.
- A model object on the desk (the Ask record, a jade disc) answers
  questions. See "Ask" below.

## Weather

- The weather cycles on its own with one control to hold it; the first
  20 s are clear; reduced motion gets a still.
- **Rain only. Fog is removed** from the cycle and from the lettering
  ("it doesn't fit right with the scene"). 雾 is placed nowhere.
- **Rain:** drawn in ASCII characters in the pale jade `rain` token, the
  characters large enough to read as characters, about twice the streams
  of round 4c, with drawn landings; 雨 may lead a line. It falls across
  the whole frame in every shot. It stays off the letters themselves and
  nothing else: it may run between lines of text.
- **Awning:** when rain comes, one layer of flat canopy on thin posts
  rises over the table and keeps it dry: an umbrella, not a pagoda. Same
  details as the other objects, with more detail than round 4c's plain
  slab (ribs, a fabric edge). It arrives as a blueprint, then a wireframe,
  then the object, and leaves in reverse.
- **Camera:** when the awning appears the camera pulls back so all of it
  is seen, framed so it clears the name. Track shots keep their own pose.
- **Reframing licence:** "reframe anything as long as it makes it more
  aesthetic." Any shot may be re-posed for looks, in any weather.

## Lettering and interface

- **Header b.** Headers a and c are deleted.
- **Chinese face:** ZCOOL XiaoWei, as built. Characters partly behind a
  silk screen (selective soft patches); a character must still read as
  itself (熊 keeps its four dots).
- **English sans:** Autarchist, from his Adobe kit
  (`https://use.typekit.net/yoe5igz.css`, family `autarchist-vf`, weight
  100 to 800). Main header about 500, never as bold as 800; small headers
  400, which he likes. The mono stays for labels.
- **The name does not cover the table or the screen,** and holds its
  place in every weather.
- **Hierarchy** in the record column as amendment 02, B8: the title once,
  the band in play, the other bands in one stacked list with their names,
  labels, then status. One underlined level per shot.
- **English and Chinese fused,** with more interface elements and a
  livelier top line than a plain row of links (his references
  `refs/owner/d03-4` and `d03-6`).
- **The top navigation bar stays, in the main shot too** (2026-11-23,
  `owner-direction-05.md`): the rule above "mainly means that the top
  navigation bar should be aesthetic as well a unique view of a top
  menu/navigation bar that usual websites have not seen before."
- **Chinese on screen** only from the confirmed set: 壹 贰 叁 肆 伍 陆 柒 捌
  玖, 问, 答, 渝, 熊浩辰, 晴, 雨, 唱片, 联系. Approved but placed nowhere:
  雾, 山城. 渝 carries no `CHONGQING` label.
- **Track names** `WHAT IT IS`, `THE PROBLEM`, `THE WORK`, `OUTCOMES`,
  `MADE WITH` stand "for now, before I change the actual content".
- **Tracks** are numbered 壹 to 伍.

## Motion

- He likes the camera flow between shots. Every change carries its own
  effect, with particles and animation; no shared wipe.
- Still to be designed and built (review 10): Arrive, Arm cursor, Track to
  track and Ask read as weak or generic devices and must each come from a
  physical object; the jade model disc does not exist yet.

## Pages and content

- Every fact on screen is DOM text from `lib/projects/catalog.ts` and
  `lib/portfolio/profile.ts`, unmodified. Three placeholder records.
- Project pages are one sheet of liner notes; on phones (under 768 px)
  they sit under a still of the desk.
- A condensed recruiter version in the same system, also shown when the
  renderer fails.
- Light and dark themes, the light one a re-toning of the dark, reached
  by a visible control (rubric H9).
- The desk holds at 21:9 and 32:9; ultrawide adds field, not a larger
  desk.
- Education lines from his resume are not shown.

## Ask

- Pressed answers (written ahead) and improvised answers (from the model,
  always labelled as improvised). Ready questions come first.
- **Until he supplies an OpenAI key, a spending cap, his approval of the
  ready questions and his ruling on the five resume disagreements,** the
  loop builds everything else, drafts the ready questions and their
  pressed answers from the catalogue and the profile only, and gives
  improvised answers a designed unavailable state. The rubric's H10 asks
  for an answer or "a designed unavailable state", so this can still
  score; his approval of the drafts stays an open checkpoint afterwards.

## How the work runs

- **Fully unattended** from his next prompt, with no stop for him, until
  a fresh reviewer scores every rubric axis at 9 or above after caps.
- When the Fable usage limit hits, engineering moves to GPT-6 Astra and
  the loop carries on; design work waits for Fable.
- When consecutive rounds do not improve: audit the scores against the
  captures, change the approach, continue. After six scored rounds with no
  axis improved, stop and report to him.
- Unchanged: no push, publication or deploy; no Kimi;
  `content/portfolio-approvals.json` and the recovered 8A trees untouched;
  a permission denial stops that step.

## Still open, all in scope (his verdict on round 4c)

- From review 10: the four weak devices and the jade disc (above); the
  wall more saturated and sparser than his reference 2; the lantern and
  the lit wall rivalling the player; sleeves brighter than the platter;
  the DECK disc at 572u; T1 a weak shot; the name block sitting inward at
  3440; the light theme untuned; nobody has watched the motion live.
- From round 4c: the awning's pale smudges; the track shot's legend over
  the cartridge; the lantern out-shining the player in CRATE; three long
  titles wrapping in the deck column; a fresh deck with no band pressed;
  `arrive()` two frames late.
- Waiting on him, none blocking the loop: the Ask inputs above; the
  final track names and content; his approval of the drafted questions.
