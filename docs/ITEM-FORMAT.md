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
| `grade` | yes | `"K"` for kindergarten, or 1 to 8 or 11 as a number. It must match the file name (`math-K.json`, `ela-11.json`). |
| `claim` | yes | CAASPP claim slug from `content/blueprints/<subject>-<grade>.json`, e.g. `m-c1` |
| `target` | yes | Target code from the same file, e.g. `M.G4.C1.TA` |
| `standards` | yes | One or more CCSS codes listed under that target, e.g. `["4.OA.A.1"]` |
| `dok` | yes | 1, 2, 3 or 4, inside the levels the target allows (its `doks` text in the blueprint). Only a `full-write` can be 4. `npm run check` fails on a level outside the range. |
| `type` | yes | One of the types below |
| `stem` | yes | The question. Text with light markup (below). |
| `passage` | ELA reading and listening | Passage id from `content/passages/` |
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
- `full-write` (ELA): an essay or narrative prompt. `answer` is null; `rubric` is required. A built assessment always puts the full write last; if it names a `passage`, students see that passage again beside the prompt. Kindergarten to grade 2 have no full writes; use `short-text` instead.
- `drag-drop`: the student moves tiles. Two modes, below. Scored automatically, 1 point.
- `graphing` (math): the student places points on a grid or number line, sets bar heights, or adds X marks to a line plot. Scored automatically, 1 point, below.

### Drag and drop

Every drag question has `tiles: [{"id": "t1", "text": "..."}]` (at least 3, text may use markup) and a `mode`.

**Sort into groups** (`"mode": "sort"`): add `bins: [{"id": "b1", "label": "..."}]` (at least 2). `answer` maps every tile to a bin: `{"t1": "b1", "t2": "b2"}`. Full credit when every tile is in its bin.

```json
{
  "type": "drag-drop", "mode": "sort",
  "stem": "Sort the shapes. Is each shape always a quadrilateral?",
  "tiles": [{"id": "t1", "text": "square"}, {"id": "t2", "text": "triangle"}, {"id": "t3", "text": "rhombus"}],
  "bins": [{"id": "b1", "label": "Always a quadrilateral"}, {"id": "b2", "label": "Never a quadrilateral"}],
  "answer": {"t1": "b1", "t2": "b2", "t3": "b1"}
}
```

**Put in order** (`"mode": "order"`): `answer` is the tile ids in order: `["t2", "t1", "t3"]`. There is one empty box per answer tile; tiles left out of `answer` are extra tiles that should not be used. `"layout": "row"` shows the boxes side by side, for building an equation or a sentence; the default `"list"` stacks them, for steps or events. `alsoAccept` lists other orders that also earn credit (`[["t3", "t2", "t1"]]`), for example `6 x 4 = 24` as well as `4 x 6 = 24`. Tiles with the same text count as the same tile when scoring, so two `=` tiles can go in either box.

Students can drag with a mouse or a finger, or select a tile and then select where it goes (click, tap, or Tab and Enter or Space). Dragging is never the only way. On paper, the tiles print in dashed boxes with labeled boxes to write in or glue into; order questions print numbered boxes. The answer key lists each group's tiles, or the order, and any other accepted orders.

### Graphing

A graphing question has a `graph` object with a `kind`. Axes are `{"min": 0, "max": 10, "step": 1, "label": "Hours"}`; an axis can have at most 40 steps, and `(max - min)` must be a whole number of steps. Add `"denominator": 4` to print tick labels as fractions (`1/4`, `2/4`). Points snap to the grid.

| `kind` | other fields | `answer` | full credit when |
|---|---|---|---|
| `points` | `x`, `y`, optional `maxPoints` | list of points `[[1, 2], [3, 4]]` | the student placed exactly these points, in any order |
| `line` | `x`, `y` | two different points on the line `[[0, 3], [2, -1]]` | both student points lie on the key line and are different, so any two points on the line count |
| `numberline` | `x`, optional `maxPoints` | list of numbers `[0.75]` | exactly these marks, in any order |
| `bars` | `y`, `categories: ["Apples", "Pears"]` | one height per bar `[8, 4]` | every bar has the key height |
| `lineplot` | `ticks: ["5", "5 1/2", "6"]`, optional `x.label`, `maxCount` | X count per tick `[0, 2, 3]` | every count matches |

`tolerance` (default 0) lets a point, mark or bar be that far from the key and still count, for an estimate: a mark for the square root of 10 with `"tolerance": 0.05` accepts 3.1 to 3.2. A line plot always needs exact counts. On a number line, `"labels": "whole"` on `x` prints labels only at whole numbers, so the tick a student must find is not already labeled. Use `"square": false` to let a coordinate grid stretch its axes to different spacings; by default a grid with equal steps uses square cells.

Every graph can also be answered with the keyboard: typed coordinates or numbers, typed bar heights, and add and remove buttons for line plot X marks. Screen readers hear a description of the graph and of each change. On paper the graph prints blank for the student to draw on; the answer key draws the answer and says it in words.

### Markup in `stem`, choices and rows

- `**bold**` and `*italic*`.
- Math between dollar signs, KaTeX syntax: `$\frac{3}{4}$`, `$4 \times 6$`, `$x^2$`. Keep it to what a grade-level student would see on paper.
- A simple table: lines starting with `|`, as in Markdown.
- A blank line starts a new paragraph.
- Pictures come only from the built-in set below. There are no image files: every picture is drawn in the browser, so it prints and works offline.

### Pictures (any grade, made for kindergarten to grade 2)

Write a picture as `[[name]]` or `[[name:details]]` in a stem, a choice, a matching row or a drag and drop tile. A choice that is only one picture shows as a large picture card.

| token | draws | example |
|---|---|---|
| `[[apple:7]]` | 1 to 20 objects in rows of five, so they can be counted. Objects: apple, banana, pear, strawberry, carrot, cookie, cupcake, egg, bread, pizza, milk, cup, star, ball, balloon, kite, drum, bell, book, pencil, crayon, scissors, bag, key, cap, sock, shoe, mitten, coat, umbrella, house, bed, chair, car, bus, truck, train, boat, bike, plane, rocket, cat, dog, pig, cow, hen, sheep, horse, rabbit, mouse, bear, frog, duck, bird, owl, penguin, fish, whale, crab, octopus, turtle, snail, ant, bee, ladybug, butterfly, caterpillar, spider, shell, flower, tree, leaf, sprout, cactus, sun, moon, cloud, rain, snowflake, rainbow, tent, gift, paint | `[[frog:3]]` |
| `[[tenframe:n]]` | a ten frame (two frames past 10), n from 0 to 20 | `[[tenframe:13]]` |
| `[[blocks:t,o]]`, `[[blocks:h,t,o]]` | base ten blocks, each 0 to 9 | `[[blocks:2,4]]` |
| `[[clock:H:MM]]` | an analog clock, minutes in fives | `[[clock:3:30]]` |
| `[[coins:q,d,n,p,b]]` | coins and a one dollar bill (`b`), listed in any order and repeated as needed | `[[coins:q,q,d,p]]` |
| `[[shape:name]]` | circle, square, triangle, rectangle, hexagon, trapezoid, rhombus, pentagon, oval, halfcircle, cube, cone, cylinder, sphere; an optional turn in degrees | `[[shape:hexagon]]` |
| `[[parts:shape:n:shaded]]` | a rect, circle or square cut into n parts (add `-unequal` for unequal parts), some shaded | `[[parts:circle:4:1]]` |
| `[[grid:r:c]]` | a rectangle of rows and columns, 1 to 8 | `[[grid:3:4]]` |
| `[[bar:len:label]]`, `[[cubes:n]]`, `[[ruler:len:in]]` | a bar, a train of cubes, or a ruler, for measuring | `[[ruler:6:in]]` |
| `[[tally:n]]` | tally marks, 1 to 30 | `[[tally:7]]` |

Screen readers and the "Read to me" voice say "picture of apples" or "picture of a clock", never the count, time or value, because that is often the answer. A teacher reading aloud should do the same. `npm run check` rejects an unknown picture or a count out of range.

### Kindergarten to grade 2

- No `full-write`; use `short-text` with a 2-point rubric, and say the teacher can write the student's words.
- Keep stems to one or two short sentences. The student view reads each stem aloud on request, so write what a teacher would say.
- Typed number answers get a number keypad on screen. Choices that are pictures show as large cards.
- Passages are short and decodable-leaning. A poem is a literary passage with `"form": "poem"`.

### Grade 11 codes

High school math uses the official dotted codes with the conceptual category first: `HSA.SSE.A.1`, `HSF.IF.C.7a`, `HSG.SRT.C.8`, `HSS.ID.A.2`, `HSN.RN.A.1`. ELA uses the 11-12 band: `RL.11-12.2`, `L.11-12.4.a`.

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

`kind` is `literary`, `informational` or `listening`.

Optional fields: `"form": "drama"` labels a literary passage as a play (students see "Read the play"), and `"form": "poem"` labels it a poem, with each paragraph a stanza whose line breaks (`\n`) are kept; `"sources"` is a list of where the facts in an informational passage were checked. Paragraphs may use `**bold**` and `*italic*`, for example for speaker names and stage directions.

### Listening passages (CAASPP Claim 3)

A passage with `"kind": "listening"` is a script students hear and do not see. Add `"intro"`, one sentence students see before they listen ("Listen to a presentation about a mystery in Death Valley."). Scripts run 120 to 700 words, about one to five minutes read aloud, with no math markup or tables. Questions on a listening passage use claim `e-c3` and the listening target; every `e-c3` question needs a listening passage, and each listening passage needs at least 3 questions. Any selected-response type works, including drag and drop.

In the student view the browser reads the script aloud with its built-in voice (the Web Speech API, no paid service and no audio files). Students can play, pause, start over and pick a slower or faster speed, as many times as they like. A browser with no voice shows "This browser cannot read aloud; ask your teacher to read the script." The printed student copy says "Listen to your teacher read" with room for notes, and the answer key prints the whole script for the teacher to read aloud.

Passages are written for this project and released under CC BY 4.0. A district that adds a published passage must have the right to use it.
