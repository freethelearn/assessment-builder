# Question bank format

Every question lives in a plain JSON file under `content/items/`, one file per subject and grade (`math-4.json`, `ela-6.json`). Reading passages live in `content/passages/` (`ela-6.json`). A district can edit these files, add its own, or delete ours; the builder reads whatever is there. Run `npm run check` after any change: it refuses a question with a missing key, a wrong answer reference or an unknown standard.

## A file

```json
{
  "subject": "math",
  "grade": 4,
  "items": [ ... ]
}
```

## A question

| field | required | meaning |
|---|---|---|
| `id` | yes | Unique, lowercase, e.g. `m4-oa-a1-03` or `e6-lit1-05`. Never reuse an id. |
| `subject` | yes | `math` or `ela` |
| `grade` | yes | 3 to 8 |
| `claim` | yes | CAASPP claim slug from `content/blueprints/<subject>-<grade>.json`, e.g. `m-c1` |
| `target` | yes | Target code from the same file, e.g. `M.G4.C1.TA` |
| `standards` | yes | One or more CCSS codes listed under that target, e.g. `["4.OA.A.1"]` |
| `dok` | yes | 1, 2, 3 or 4, inside the levels the target allows (its `doks` text in the blueprint). Only a `full-write` can be 4. `npm run check` fails on a level outside the range. |
| `type` | yes | One of the types below |
| `stem` | yes | The question. Text with light markup (below). |
| `passage` | ELA reading | Passage id from `content/passages/` |
| `choices` | by type | `[{"id": "a", "text": "..."}]` |
| `answer` | by type | See each type |
| `rubric` | open response | What a full-credit answer includes, and points |
| `explanation` | no | One or two sentences for the answer key |

### Types

- `multiple-choice`: 4 choices, `answer` is one choice id: `"b"`.
- `multi-select`: 5 or 6 choices, `answer` is a list of two or more ids: `["a", "d"]`. The stem says how many to pick, or "Select all that apply."
- `numeric`: the student types a number or expression. `answer` is a list of accepted strings: `["24"]`, `["3/4", "0.75"]`.
- `matching-table`: `rows` (statements) and `columns` (e.g. `["Yes", "No"]` or category names); `answer` maps each row id to a column: `{"r1": "Yes", "r2": "No"}`. Rows are `[{"id": "r1", "text": "..."}]`.
- `short-text`: a few sentences typed. `answer` is null; `rubric` is required (2 points, with what earns 2, 1, 0).
- `ebsr` (evidence-based selected response, ELA): two parts. `parts: [{stem, choices, answer}, {stem, choices, answer}]`. Part B asks for the evidence that supports Part A. Each part's `answer` is a choice id or a list of ids.
- `hot-text` (ELA): the student selects sentences from a short excerpt. `selectable` is a list of sentences `[{"id": "s1", "text": "..."}]`; `answer` is a list of the correct ids.
- `full-write` (ELA): an essay or narrative prompt. `answer` is null; `rubric` is required.

### Markup in `stem`, choices and rows

- `**bold**` and `*italic*`.
- Math between dollar signs, KaTeX syntax: `$\frac{3}{4}$`, `$4 \times 6$`, `$x^2$`. Keep it to what a grade-level student would see on paper.
- A simple table: lines starting with `|`, as in Markdown.
- A blank line starts a new paragraph.
- No images yet. Write questions that work in words, numbers and tables.

## A passage

Passage files hold a list: `{"grade": 6, "passages": [ ... ]}`. One passage:

```json
{
  "id": "e6-lit1",
  "grade": 6,
  "kind": "literary",
  "title": "...",
  "author": "Free the Learn",
  "license": "CC BY 4.0",
  "paragraphs": ["...", "..."]
}
```

Optional fields: `"form": "drama"` labels a literary passage as a play (students see "Read the play"); `"sources"` is a list of where the facts in an informational passage were checked. Paragraphs may use `**bold**` and `*italic*`, for example for speaker names and stage directions.

Passages are written for this project and released under CC BY 4.0. A district that adds a published passage must have the right to use it.
