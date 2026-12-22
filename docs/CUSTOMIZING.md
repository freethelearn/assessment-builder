# Customizing

## site.config.json

| Setting | What it does | Example |
|---|---|---|
| `siteName` | Name in the footer and browser tab | `"Valley USD Assessment Builder"` |
| `organization` | Replaces "Free the Learn" in the header | `"Valley Unified"` |
| `logo` | Path or URL of a logo image for the header. Put the file next to `site.config.json`. | `"valley-logo.png"` |
| `brandColor` | Accent color, six-digit hex | `"#2E7D32"` |
| `subjects` | Which subjects appear | `["math"]` |
| `grades` | Which grades appear. Kindergarten is `"K"`; the others are numbers. | `["K", 1, 2]` or `[6, 7, 8, 11]` |
| `showOpenSourceBanner` | The dark banner at the top. We ask that you keep a link to the project somewhere, but the license does not require it. | `true` |
| `repoUrl` | Where "Get the code" links | your fork's address |
| `supportEmail` | Shown in the footer | `"assessment-help@valleyusd.org"` |
| `collectResponsesUrl` | For the response-collecting add-on (roadmap) | |

The file is read every time a page loads, so edits on your server show up right away.

## Questions

Questions are in `content/items/<subject>-<grade>.json`. The format is in [ITEM-FORMAT.md](ITEM-FORMAT.md). To add your district's own questions, either:

- add them to the existing file for that grade, with ids that start with your district's initials (`vusd-m4-001`) so they never collide with ours when you update; or
- keep ours untouched and maintain your own files, merging when you update.

Run `npm run check` before you publish. It catches a wrong answer reference, an unknown standard, a missing rubric and similar mistakes.

## Passages

Passages are in `content/passages/ela-<grade>.json`. A passage you add must be one you have the right to use. Public domain texts and your own teachers' writing are the safe choices.

## Standards and the CAASPP mix

`content/blueprints/<subject>-<grade>.json` lists each CAASPP claim and target, the Common Core standards under it, and the share of each question type on the test. The builder uses the shares to decide how many of each type to include. Drag and drop and graphing questions get a small share (about 3 in 100) when a blueprint does not list one, so builds include them. You should rarely need to change these files.
