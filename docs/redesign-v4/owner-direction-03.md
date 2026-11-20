# Redesign v4 — owner direction 03 (2026-11-20)

The owner tried the motion spike live at `/v4-scene?look=ink` and answered.
This file quotes him. It outranks `direction-02.md` and every agent's
reading, and it adds to `owner-direction-02.md` without replacing it.

## The owner's words

> I really like this camera view flow. However, I was hoping for more VFX
> and particles/animations during the different transitions:
>
> Also I dont want the name to block the table and the screen. I do approve
> of the direction but please improve the spike first. This also means I
> want more UI elements and retry the different text/font placements, for
> example, the header is way too boring right now.
>
> Furthermore, for the screen, I was hoping for it look similar to this
> second image, and for the screen to extend all the way (left to right),
> so it should be longer than the desk.
>
> For the Chinese fonts, do you think we can try a different font, and
> design it in a way where it looks like the third image: where it feels
> like parts of the chinese characters are being hidden behind a silk
> screen, etc.
>
> For UI elements and how the typography/words/fonts interact and fit
> together, think more outside the box. Take a look at the fourth image and
> how english and chinese are combined and fused together.
>
> Additionally, since we know that Chongqing always has fog and rain, take
> a look at the fifth image as well the video download path to view the
> video, to see if we can edit these references slightly to give a
> different weather cycle for the portfolio, these effects should be on top
> of the existing setup. The rain would fall on the ground in the style in
> the fifth image, and the fog (which shouldnt be as opaque as the one in
> the video, it should be more transparent), should glide through on top of
> the scene. When the rain is coming, there should be an automatic, cool,
> animated sequence where the silk screen or some sort of object pops up
> some sort of awning to prevent the rain from dropping on the table.
>
> You can also reconsider the english fonts or chinese fonts if needed.
> Like the sixth image I've attached. Ask any clarifying questions if these
> requests arew confusing.

## His references (local only, `refs/owner/`, not in Git)

| File | What it shows |
|---|---|
| `d03-1-spike-main-name-blocks.png` | His screenshot of the spike's MAIN shot: the dark field with ALEX XIONG, 熊浩辰, Creative Technologist and PICK A RECORD covers the left of the jade glass and sits over the table. This is what he does not want. |
| `d03-2-bamboo-glass-wall.png` | A tea room: a frosted, back-lit glass wall running the full width, soft out-of-focus bamboo leaf shadows at several depths, a ribbed glass panel at the left, a glass table with a teapot and cups, a dark reflective floor. The screen is to look like this and run wall to wall, wider than the desk. |
| `d03-3-han-behind-silk.png` | Two Chinese characters in thin sharp strokes; parts of them (upper right, lower strokes) are blurred and grey as if behind a translucent screen, the rest sharp in front. |
| `d03-4-english-chinese-fused.png` | A poster where heavy Chinese type, tight grotesque capitals and a brush script overlap and interlock: Chinese set across the middle of large English words, small captions tucked into the gaps, brackets, numbered items, one red accent. |
| `d03-5-rain-lines-ripples.png` | Rain drawn as thin red diagonal lines with small text riding along them, and red ellipses for the ripples where drops land on water, over a photograph. |
| `d03-6-brush-and-grotesque.png` | Three title cards: very large brush calligraphy behind the subject, heavy grotesque names cropped by the frame edge, tiny mono labels, one flat colour per card. |
| `d03-video/f-01.jpg` … `f-08.jpg`, `sheet.jpg` | One frame per second of his fog video: opaque white cloud shapes with a thin torn black outline drift across large serif lettering and hide parts of it. He wants the same drifting shapes but more transparent. |

## Orchestrator's reading

- **The direction is approved** (Needle Drop and the cut between composed
  camera shots: "I really like this camera view flow"). The look and feel
  are not yet approved; the spike is to be improved first. No full build.
- **Transitions:** more visual effects, particles and animation in every
  change. Agrees with the reviewer (`reviews/09`): four of five changes
  shared one iris.
- **The name must not cover the table or the screen.** The wash that cleared
  a dark text field over the scene is rejected on MAIN. Lettering has to
  live with the scene, not on a blanked area of it.
- **More interface elements, and the lettering placed again.** The header
  (the name block and the top line) is "way too boring". English and
  Chinese are to interlock as in reference 4; reference 6 shows the scale
  and cropping he likes. Fonts, English and Chinese, may change.
- **Chinese characters** in a different face, treated as in reference 3:
  parts of a character read as behind a silk screen (blurred, greyed),
  parts in front (sharp).
- **The screen** becomes a wall-to-wall frosted glass wall with bamboo
  shadow, as in reference 2, wider than the desk.
- **Weather, on top of what exists:** a cycle with fog and rain. Rain in
  the drawn style of reference 5, landing on the ground. Fog as drifting
  shapes like the video, more transparent, passing over the scene. When
  rain is coming, an automatic animated sequence in which the silk screen
  or another object puts up an awning that keeps the rain off the table.
- Standing rules still hold unless he lifts them: Chinese text only from
  his confirmed set (壹 贰 叁 肆 伍 陆 柒 捌 玖, 问, 答, 渝, 熊浩辰); every
  fact is DOM text from the catalogue and the profile; one red-orange
  accent; reduced motion gets a still path.

## Questions put to the owner (defaults apply until he answers)

1. Weather trigger: default is an automatic cycle (clear, fog, rain, clear)
   with one control to hold it, and a still under reduced motion.
2. Rain colour: default is the one red-orange accent, as in reference 5.
3. More Chinese text: fusing the two scripts wants more Chinese than the
   confirmed set. Default is the confirmed set only; the design agent lists
   proposed additions for his approval and none ships without it.
4. Fonts: default is open-licence faces only (loadable with `next/font`).
5. "Header": read as the name block plus the top line of navigation.

## The owner's answers to the five questions (2026-11-20)

> 1. Accept Default.
> 2. No, change the accent to something that fits the scene.
> 3. Accept default.
> 4. Open license faces, I have Adobe Fonts though. So anything there also counts
> 5. Yes, both elements are too boring. Especially the top navigation line.

Orchestrator's reading:

1. The weather cycles on its own (clear, fog, rain, clear) with one control
   to hold it; a still under reduced motion.
2. The rain is not red-orange. Its colour is one that fits the scene. Read
   narrowly: this is about the rain's lines and ripples. Whether he also
   wants the site's one red-orange accent replaced everywhere is not
   settled; ask before changing it outside the weather.
3. Only the confirmed Chinese set ships. The design agent lists proposed
   additions; he approves or strikes each.
4. Faces may come from open-licence sources or from Adobe Fonts. An Adobe
   face needs a web project on his Adobe account and its kit ID from him;
   it cannot be loaded with `next/font`.
5. Both the name block and the top navigation line are to be redesigned;
   the navigation line most of all.
