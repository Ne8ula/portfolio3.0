# Redesign v4 — owner direction 02 (2026-11-19)

The owner reviewed the amendment 04 prototype captures in session and
replaced the printing idea. This file records what he said. It outranks
`direction.md` and its amendments 01–04 wherever they conflict; the
"Must hold" list in AGENTS.md (vinyl interaction, jade, redesigned lamp,
freestanding desk, unchanged facts) still applies.

## In the owner's words

On the printed sheet and the cut:

> I am a little confused on why the printing punch cards. I feel that is not
> really related to my projects and what I want to do.

On what stays and what the site is about:

> I like the style of the desk, crate, record and deck. However, I want the
> main emphasis to be vinyl records, and the vinyl player. I love jazz, and I
> love graphic design, and tech, especially LLMs, so I want the overall
> aesthetics to fuse jazz and tech. So I think the printing idea needs to be
> replaced.

Answers to the orchestrator's eight questions:

1. Which jazz, visually: "I'm from Chongqing China, that city's visuals are
   bamboos, tea, while the city is fused with technology, so think of it
   this way instead."
2. The LLM side, as look or as feature: "Both. We should treat the LLM such
   as asking a model about your projects also tied to the aesthetics, so an
   additional object on the desk."
3. What a record becomes when played: "Leave it open for the design agent."
4. How much of the current look stays: "Print bridge and hanging sheet
   should be off the desk entirely, redesign the objects based on my answers
   in question 1. I like the shader though, make it more ink like, sort of
   like chinese traditional painting."
5. Palette and mood: "I am open to both, include a dark/light mode."
6. Sound: "Yes please. However, I can add that later, there should be a
   title and author (which is probably by me) looping as an intuitive UI."
7. Audience: "Its for viewers of innovative website/portfolio design but
   also for recruiters to understand my proficiency as a product designer
   and creative technologist."
8. The rubric: "Rewrite the rubric (dont do a complete rewrite but take into
   what I answered and rewrite the rubric accordingly), keep the rules of
   scoring to 9."

## Orchestrator's reading

- The subject is the record player and the records. The desk, crate, record
  and deck keep their present style; the print bridge and the hanging sheet
  leave the desk; the remaining objects are redesigned from Chongqing's
  visuals (bamboo, tea, a city fused with technology).
- Chongqing replaces "which jazz" as the visual source. Jazz stays as what
  the records are.
- A language model is both part of the look and a working feature: a new
  object on the desk that answers questions about the projects.
- The shader stays and moves toward ink, after Chinese traditional painting.
- Light and dark themes are both required.
- Each record on the deck shows a looping title and author. Audio comes
  later and is not part of this task.
- What a played record becomes (the project page's form) is the design
  agent's to propose.
- The rubric is revised in place, not rewritten; the finish line stays at 9
  on every axis.
- The owner asked to set the direction together: concept candidates go to
  him to choose from before anything is built.

## Open for the owner

- Which model provider and key the on-desk model uses, and what it may cost.
  Answers must come only from `lib/projects/catalog.ts` and
  `lib/portfolio/profile.ts`, and there must be a designed state for when
  the model is unavailable.
- Whether the uncommitted amendment 04 rollout (print and stage engineers,
  2026-11-19) is discarded or kept as a commit for the record.

## Owner's image references and two decisions (2026-11-19, later)

The owner sent eight images, "a few image references if you can somehow fuse
them together", and settled both open items. The images are kept locally in
`docs/redesign-v4/refs/owner/` (not tracked by Git; sources unknown, so they
are references only and nothing from them is reproduced on the site).

| File | What it shows |
|---|---|
| `owner-1-glass-turntable` | A translucent, glowing turntable in a dark green field: long-exposure light, bloom, a warm orange record label |
| `owner-2-dragon-tea-poster` | A two-colour poster on worn cream paper: heavy distressed black characters, a matcha-green dragon pouring tea into a cup |
| `owner-3-bamboo-glass-tearoom` | A frosted green glass room with bamboo leaf shadows behind the wall, a clear acrylic table, a glass teapot, a black gloss floor |
| `owner-4-green-lightbox-corridor` | Tall jade light boxes with a fine geometric pattern, glowing in a dark corridor |
| `owner-5-bamboo-shadow-blur` | Blurred frosted green glass with bamboo leaf shadows and soft highlights |
| `owner-6-glass-pagoda-silhouette` | A minimal poster: layered green glass slabs behind a black ink silhouette of a pagoda, a pine and a floating rock, on a pale field |
| `owner-7-lightbox-bar` | A long glowing light-box canopy over a bar in olive-green ambient light |
| `owner-8-red-lantern-interior` | A dark interior with one glowing red-orange pendant lamp, a red curtain and a parked car |

Decisions:

1. The on-desk model uses the GPT API (OpenAI). The key is the owner's to
   supply as an environment variable; it is never committed.
2. "Discard the uncommitted cut." The stage engineer's rollout was discarded
   on receipt; the print engineer's is discarded when that agent stops.

What the images have in common, as the orchestrator reads them: jade glass
lit from behind, bamboo as shadow on that glass, black ink silhouettes and
heavy ink lettering against it, glow held inside objects in a dark room, and
one warm red-orange accent. Questions arising are put to the owner before
the concept candidates are revised.

## Owner's answers on the images (2026-11-19, later still)

Asked seven questions about the eight images, the owner answered:

1. Ink or glass for the objects (a: objects stay flat ink, glass and glow
   only in a few lit parts; b: a glass record player; c: all photographic
   glass): "A is the closest, I want to see the visual evidence before I do
   a final approval though."
2. Default theme: "Open dark, but have warm hued lighting like the jazz
   modern setup reference images around the scene."
3. Warm accent and the lamp: "Yes, please have one warm accent. Have a lamp
   similar but more simplistic and cultural." (Similar to the pendant
   lantern in `owner-8-red-lantern-interior`.)
4. Bamboo only as leaf shadow behind frosted glass: "Yes."
5. The dragon poster: "real chinese characters. And maybe the font, but
   leave that up to the design agent."
6. A room or an empty field: "empty field is good."
7. Image 8 beyond the lantern: "the dim cinematic mood."

"PS: add a teapot and teacup as deocrative, have steam out of it."

Orchestrator's reading and working assumptions:

- Answer 1 is read as rendering option a. It arrived just after the three
  concept candidates (`concepts-02.md`), whose first is also "A" and is the
  design agent's recommendation; concept A (Side A) is taken as the working
  concept until the owner confirms or corrects it. Nothing is approved: the
  owner approves after seeing captures.
- The teapot and teacup are decoration with steam, so the model object is
  something else (concept A had made it a tea bowl).
- Chinese characters must be real and supplied or confirmed by the owner.
  Until then only Chinese text already in the fact files may appear (the
  Chu Yu Hong project's Chinese title).
- Not yet answered: whether model answers are quotes only or free prose;
  free typing or ready questions; the looping author's wording; which
  Chinese text the owner wants and where.
- The rubric (revision 2) needs no change for these answers.

## Owner's answers on the model and the looping author (2026-11-19)

8. Quote-only answers or free writing: "Model write freely. Write it to be
   as impressive to recruiters."
9. Free typing at launch or ready questions: "set of ready questions first."
10. The looping author: "Alex Xiong alone."

Orchestrator's reading:

- This is the owner's exception to "every fact on screen is unmodified text
  from the two fact files", for the model's answers only. The model writes
  its own prose and may argue the owner's case to a recruiter.
- The exception covers wording, not facts. The model is given only
  `catalog.ts` and `profile.ts` and may not state a title, role, date,
  client, metric, outcome or link that is not in them; an invented claim
  about the owner in front of a recruiter is the harm the facts rule exists
  to prevent. Rubric cap H6 is reworded to say exactly this (revision 2.1).
- The model object launches with a set of ready questions; free typing can
  follow later.
- The looping line on the deck reads the record's title and "Alex Xiong".
- This supersedes reading 1 ("quote-only model") at the top of
  `concepts-02.md`.

## Resumes as the model's source (2026-11-19)

The owner supplied three versions of his resume (research, TikTok, product):
"I'll add a few different versions of resume as content for the model to
write freely about."

- The model's source is now `catalog.ts`, `profile.ts` and the resume text.
  Rubric cap H6 is reworded to include it (revision 2.2).
- The text is transcribed in `docs/redesign-v4/refs/owner/resume-*.txt`,
  local only and not tracked by Git, with the contact line left out.
  `profile.ts` already rules that the phone number is never published
  without the owner's explicit word; the model is not given it.
- The three versions are tailored to different readers and disagree on some
  figures and wording for the same work. A freely writing model given all
  three could state either value. The owner is asked which value is
  canonical for each before the model's source file is built; the list was
  put to him in session and is not repeated here, since the resume figures
  are not public in this repository until he says so.
- The resumes describe work that is not among the six catalogue projects.
  Whether any of it becomes a record is the owner's call; nothing is added.

## Owner's answers on the resumes, new records and Chinese text (2026-11-19)

1. Canonical values: "Development ran for 5 years. We used different
   project management techniques throughout like with Scrum and other
   processes."
2. Public figures: "Dont list the GPA, seed raise is okay, not the
   valuation."
3. New records: "Yes new records, however, I need to update the projects
   part. So put placeholders for now, I will ask you to do the information
   later."
4. "Recommend chinese characters as a form of aesthetics."

Orchestrator's reading:

- The model's source states that the studio's development ran for five
  years with Scrum among several project-management methods; the "24
  months" and "48 months" figures are left out.
- The model's source leaves out the GPA and the valuation. The seed raise
  may be stated.
- The owner settled one of the six disagreements between the resume
  versions. Until he settles the others, the model's source leaves the
  disputed figure or wording out and keeps what all versions agree on.
- The crate gains placeholder records for projects the owner will add. A
  placeholder is marked as not yet available, carries no title, role, date
  or other fact, and opens nothing. `catalog.ts` is not edited for them;
  the owner supplies the project information later. Working number: three
  placeholders, to be confirmed.
- Chinese characters: the orchestrator recommends a small set, each doing a
  job, in simplified characters as used in Chongqing. The owner reads
  Mandarin and confirms the set before any of it is built.

## Chinese text, confirmed by the owner (2026-11-19)

The orchestrator recommended the set below and the owner answered "Yes,
confirmed." Simplified characters. Each keeps its English label beside it.

| Where | Characters | Meaning |
|---|---|---|
| Record numbers on sleeves, spines and the index | 壹 贰 叁 肆 伍 陆, and 柒 捌 玖 for placeholder records | formal numerals 1 to 9 |
| The model object | 问; 答 may mark its replies | ask; answer |
| A seal in the warm accent | 渝 | the one-character name for Chongqing |
| Beside the name, small | 山城 | "Mountain City", Chongqing's nickname |

No other Chinese text is placed without the owner's word: no decorative
single words, and no Chinese name unless he supplies the characters. The
typeface is the design agent's choice. Also taken as confirmed with this
answer: three placeholder records, and leaving disputed resume figures out
of the model's source until the owner settles them.

## Owner's verdict on the visual spike (2026-11-19)

Shown frames F1–F6 (`captures/d02-spike/`, commit 28afd8f) and the
orchestrator's list of weak points (the record player is not the emphasis;
little warm light; bamboo barely reads; small tea set; glow as soft
rectangles; shaky line; the desk a dull mass), the owner answered:

> I agree with what is weak. Also the jade (bamboo) screen is not very
> apparent at all. Also change the 山城 into 熊浩辰. which is my name.
>
> Also change the desk to be more modern, creative.
>
> I think the main issue is that the interaction doesn't feel very creative.
> Maybe it's the shader, im not too sure. The interaction UI loop should be
> immersive, like Persona or Metaphor's UI interaction flow. Right now, I
> can only imagine the vinyls being placed in the player, and a scroll
> appears. Think of more outside of the box, in terms of interaction flows
> (not just the objects being outside of the box and creative).

Orchestrator's reading:

- The look is not approved. The palette, the lantern, the tea and the
  Chinese text were not objected to; the weak points stand and are to be
  fixed.
- 熊浩辰 replaces 山城 beside the Latin name. It is the owner's name,
  supplied by him. 山城 is dropped unless he asks for it elsewhere.
- The desk is redesigned to be more modern and creative. This supersedes
  "the desk keeps its present style" for the desk itself; the crate, record
  and deck were not mentioned and keep theirs.
- The main problem is the interaction flow, not the objects. Concept A
  ("the record is the page", liner notes scrolling under the desk) is not
  inventive enough. The owner's reference is the menu and interaction flow
  of the Persona games and Metaphor: ReFantazio: every state a staged,
  composed scene, kinetic lettering, transitions with character, no neutral
  panel or plain scroll.
- The orchestrator had carried "the camera never tweens; yaw, pitch and FOV
  are frozen" over from the printing design, where it protected the join
  between the 3D sheet and the page. That reason is gone. The rule is
  lifted for the new direction: the camera may cut or move between composed
  shots, one per state.
- Next: `portfolio-design` proposes interaction-flow concepts as
  storyboards for the owner to choose from, before any further building.

## Owner's choice of interaction flow (2026-11-19)

Shown the three storyboards in `concepts-03-flow.md` and five questions, the
owner answered:

1. Which flow: "Needle drop with aesthetic and innovative transitions and
   animations."
2. Phones: "One sheet project page under a still of the desk, but still
   make it aesthetic."
3. May 壹 to 伍 also number the tracks: "Yes it may."
4. The ready questions: "I approve a draft."
5. Label every improvised answer as the model's: "Yes."

Orchestrator's reading:

- The flow is concept 1, Needle Drop: the record on the deck is the menu,
  its five bands are the project's tracks, the tonearm is the cursor, the
  needle drop confirms, and each track cuts to its own staged shot. The
  transitions and animations are to be a strength of the site, not a
  finish applied later.
- Answer 5 accepts the model behaviour the design agent attached to it from
  concept 2: answers taken word for word from the catalogue ("pressed") and
  answers written by the model ("improvised"), the latter always labelled.
- Phones get the one-sheet project page under a still of the desk, designed
  with the same care, not the staged flow.
- Track numbers use 壹 贰 叁 肆 伍.
- The design agent drafts the ready questions; the owner approves them
  before they ship.
- This choice is of the flow on paper. The owner still approves the look
  and the feel from a working spike.
