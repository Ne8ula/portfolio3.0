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
