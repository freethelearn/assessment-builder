# Free the Learn Assessment Builder

A free, open source tool for building common assessments that look like CAASPP, California's Smarter Balanced state test. Kindergarten to grade 8 and grade 11, ELA and math.

Grades 3 to 8 and 11 follow the CAASPP blueprints for those grades. CAASPP does not test kindergarten to grade 2, so those grades follow the grade 3 structure moved down (the same claims, with targets made from the K to 2 Common Core standards). They look and work like the rest of the builder, but they are not a state test and do not predict a CAASPP score.

- **Builder.** A teacher picks a grade, a subject and what the unit covers. The builder chooses a mix of question types in the same proportions CAASPP uses for that grade. The teacher can swap, edit, reorder or write questions.
- **Question types.** The ones students meet on CAASPP: multiple choice, multi-select, typed numbers, matching tables, short answer, two-part evidence questions, hot text, full writes, drag and drop, graphing, and listening sets that the browser reads aloud.
- **Downloads.** A printed student copy and an answer key (or Save as PDF), plus an assessment file that reopens in the builder.
- **Student view.** Students take the assessment on screen: one question at a time, passages beside their questions, flags for review, and a practice score at the end.
- **Young students.** Kindergarten to grade 2 get pictures in questions and answers, a "Read to me" button that reads each question and passage aloud, a number keypad for typed answers, larger type on screen and in print, and short answers in place of full writes.
- **Nothing stored.** There are no accounts, no database and no server code. An assessment lives in the downloaded file and inside the student link itself (after the `#`, which browsers never send to a server). Student answers stay in the student's browser tab.

Live: https://assessment.freethelearn.com

## Run it at your school or district

The built site is a folder of plain files. Put it on any static web host and it works. See **[docs/HOSTING.md](docs/HOSTING.md)** for step-by-step instructions for Netlify, Cloudflare Pages, GitHub Pages and a district web server.

The short version, if you have Node.js 18 or newer:

```
npm install
npm run build
```

Then upload the `dist/` folder to your host.

## Make it yours

- **Name, logo, colors, grades:** edit `site.config.json`. See [docs/CUSTOMIZING.md](docs/CUSTOMIZING.md).
- **Questions:** plain JSON files in `content/items/`, one per subject and grade. Edit ours, add your own, delete what you don't use. The format is in [docs/ITEM-FORMAT.md](docs/ITEM-FORMAT.md). Run `npm run check` after any change.
- **Passages:** `content/passages/`. Sources for the facts in the informational passages are in `content/SOURCES.md`.
- **Collecting answers:** the student view is a practice screen by design. To collect responses, connect it to storage your district already controls. See the last section of [docs/HOSTING.md](docs/HOSTING.md).

Because `site.config.json` and `content/` are read when the page loads, you can change them on your server without rebuilding.

## What is in this repository

| Path | What it is |
|---|---|
| `index.html`, `src/landing/` | The landing page |
| `build/`, `src/builder/` | The builder |
| `take/`, `src/take/` | The student testing screen |
| `src/lib/` | Choosing questions, the CAASPP mix, scoring, the link format |
| `content/blueprints/` | CAASPP claims, targets, standards and question-type shares, per grade |
| `content/items/` | The questions |
| `content/passages/` | Reading passages |
| `site.config.json` | Your district's settings |
| `scripts/check-items.mjs` | Checks every question file |
| `scripts/coverage.mjs` | Lists every standard with how many questions it has (`npm run coverage`) |
| `content/SOURCES.md` | Where the facts in the informational passages were checked |
| `test/` | Automated tests (`npm test`) |

## Development

```
npm install
npm run dev        # local site at http://localhost:5173
npm test           # question selection and scoring
npm run check      # the question bank
npm run coverage   # questions per standard; add --gaps for the thin ones
```

## Roadmap

1. Grades 3 to 8, ELA and math (1.0).
2. Graphing, drag and drop and listening (1.2).
3. Kindergarten to grade 2, and grade 11 (1.3, this release).
4. Hot spot questions.
5. An optional add-on that sends student answers to a Google Sheet the district owns.

## Licenses

- **Code:** MIT. See [LICENSE](LICENSE).
- **Questions and passages** (`content/items/`, `content/passages/`): Creative Commons Attribution 4.0 (CC BY 4.0). Written for this project. Reuse them with credit to Free the Learn. See [CONTENT-LICENSE.md](CONTENT-LICENSE.md).
- **Standards:** the Common Core State Standards text in `content/blueprints/` is © 2010 National Governors Association Center for Best Practices and Council of Chief State School Officers, used under their public license with the required notice. See [NOTICE.md](NOTICE.md).

Not affiliated with or endorsed by the California Department of Education, Smarter Balanced, or the authors of the Common Core State Standards. CAASPP is named only to describe what the assessments are modeled on.

## Privacy

See [docs/PRIVACY.md](docs/PRIVACY.md). In one line: this site does not collect, store or send anything a teacher builds or a student types.
