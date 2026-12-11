# Content review — for the Tamil teacher

All 8 Kurals in `src/data/kurals.json` are still `verified: false`. Moving them from TypeScript to JSON
copied them exactly (checked by comparison); **no Tamil text or meaning has been edited.**

How to approve a Kural: check the checklist below, fix anything in `kurals.json`, then set `"verified": true`.
The "Draft content · to be verified" note disappears for that Kural.

## Please check every Kural for

- the word split (line 1 = 4 words, line 2 = 3 words): these are the exact tiles children catch;
- the Tamil meaning, the English meaning and the "real life" line;
- the Adhikaram name.

## Points worth a closer look

These are questions, not confirmed errors.

| Kural | Question |
|---|---|
| 3 | `நீடுவாழ்` + `வார்` splits one word (நீடுவாழ்வார்) across two tiles, following the metre. Is that clear enough for children? |
| 66 | `என்பதம்` joins என்ப and தம் in one tile. Keep as the traditional seer, or note it for learners? Chapter 7 is shown as புதல்வரைப் பெறுதல்; some editions call it மக்கட்பேறு. |
| 100 | The chapter name is written `இனியவைகூறல்`; some editions write it as two words (இனியவை கூறல்). Which should the app use? |
| 396 | `தூறும்` appears twice. The game accepts either tile for either position. |

## Not yet available in Tamil

The "real life" line exists only in English (`life` field), so it stays in English when the app language is Tamil.

## Tamil interface text

The Tamil button and label strings in `src/ui/i18n.ts` (shown when the language is set to தமிழ்) were written
during development and have not been checked by a Tamil speaker. Please read them through, especially the game
terms: `ஓலைகள்` (lives), `தொடர் வெற்றி` (combo), `ஒரு பார்வை` (peek), `சிறப்புப் பதக்கம்` (master badge).
