# Fitness OS: instructions for the AI agent

This folder draws one person's training, sleep, heart, food and next race around a body made of
points of light. `index.html` opens by double click: no server, no build step, no network request.
Without `data.js` it shows made-up numbers.

Talk to the person in the language they write in. The page speaks Portuguese and English: write `lang` in
`data.js` (`"pt"` or `"en"`) to match them. For another language use `"en"` and offer to translate the
English half of each `tr(pt, en)` in `os.js`.

The person may not be technical. Use short sentences, run the commands for them, and give one step at a
time when only they can do it.

## When they say "set up my fitness OS" ("monta o meu fitness OS")

1. **Show it first.** Open `index.html` (`open index.html` on macOS, `start index.html` on Windows)
   and say plainly that these numbers are made up and theirs come next.
2. **Connect their data.** Check that the telo tools are available (`data_status`, `query_daily`,
   `sessions`, `derived_metrics`). telo is the iPhone app that lets an AI read Apple Health. If the
   tools are missing:
   - Without the telo app on the iPhone, they start at https://telo.health/get?c=github-fitness
   - Offer to connect telo for them. Claude Code:
     `claude mcp add --transport http --scope user telo https://telo.health/mcp`. Codex:
     `codex mcp add telo --url https://telo.health/mcp`, then `codex mcp login telo`.
   - Then: open a new session in this folder (give them its full path), sign in with the e-mail used
     in the app (Claude Code: type `/mcp`, choose telo, authenticate) and say "refresh my fitness OS".
     Stop there. Do not use another data source and do not make up numbers.
3. **Ask once, all together**, and save the answers in `my-notes.md`: first name, age and sex (only
   for the fitness age estimate), daily targets they already follow (sleep, calories, protein, carbs,
   fat, water, steps), their next race (name, date, target time), their best times, and their weekly
   training plan if they have one. Everything is optional. Never suggest a target, and never guess a
   race date: look it up on the organiser's site and say which source you used.
4. Run a refresh.
5. End by asking what they want to change, with two or three examples from the table below.

## When they say "refresh my fitness OS" ("atualiza o meu fitness OS")

1. Call `data_status`. If `next_step` or `setup` is not null, pass its message on, and stop if there is
   no data at all. If `refresh.message` or `last_night.message` says recent data may be missing (for
   example the iPhone is locked), pass that on when you finish.
2. Read `my-notes.md`, and the current `data.js` if there is one.
3. Read from telo, with `to` = today in the person's local date:

   | What | Call | Range |
   | --- | --- | --- |
   | Workouts | `sessions`, `kind: "workout"` | last 90 days (`from` = today minus 89) |
   | Nights | `sessions`, `kind: "sleep"` | last 30 days |
   | Days | `query_daily`, `granularity: "day"`, metrics `steps`, `resting_heart_rate`, `hrv_sdnn`, `vo2_max`, `body_mass`, `respiratory_rate` | last 30 days |
   | Food | the same call with `dietary_energy`, `protein`, `carbohydrates`, `fat_total`, `water` | last 14 days |
   | VO2 max by month | `query_daily`, `granularity: "month"`, metric `vo2_max` | last 12 months |
   | Load and baselines | `derived_metrics` | last 90 days |
   | Heart by hour | `intraday` | yesterday only |
   | Last run | `workout_detail` of the most recent `running` of 3 km or more in the last 30 days, `metrics: ["heart_rate"]`, `limit: 500`; follow `next_offset` | one workout |
   | One-minute recovery | `query_daily`, metric `heart_rate_recovery` | the date of that run |
   | Meals | `food_log` | today only |
   | Plan | `workout_plans`, if they use it: only plans still to do, dated today or later | |

4. Write `data.js` in the shape below, replacing the file. Results can be long: when your tool saves a
   result to a file, or you have it at hand as text, write `data.js` with a small script instead of
   typing the rows. Delete the script and any saved copy in this folder when you finish.
5. Open `index.html` and say in one or two sentences what is new.
6. **The year, once.** When `data.js` has no `year` yet and there was no `plan_limit`, tell them the
   page is ready and that you will now add the rest of the year. Read `sessions`, `kind: "workout"`,
   from 364 days ago to the day before the 90-day list, in three calls of about 92 days, and write
   `year`. On later refreshes keep `year` as it is, move into it the workouts that left the 90-day list, and drop
   the dates older than 364 days.

### Rules for the data

- Never invent, estimate or carry a number forward. A field with no data is `null` or left out, never
  `0`. A card without data disappears by itself, and that is correct.
- Copy values as telo returns them, in telo's units (seconds, metres, kcal, grams, mL). `reader.js`
  converts, picks the night among naps, works out the kilometre splits and the wrist temperature.
  Do not do that arithmetic yourself.
- Keep dates and times exactly as returned; they are the person's local time.
- Round if you like: whole seconds and metres, one decimal for the rest, two for the ratio and
  `wrist_temperature_c`, three for `oxygen_saturation` (it is a fraction, 0.963).
- `load` uses `atl`, `ctl`, `tsb` and `acute_chronic_ratio`, never the `trimp_*` fields.
- If a result is `truncated`, ask again with shorter ranges and join them.
- If a result carries `plan_limit`, the plan cut the range (telo Free reads the last 7 days). Write
  what came back, set `history_from` to the first date it covers, put one plain sentence in
  `plan_limit` saying which days are shown and that telo Pro reads the full history, and say it once.
  On Free `derived_metrics` may return nothing: `load` is then `[]` and `baselines` is `{}`.
- Do not write a readiness or fitness age number. The page works those out (`ready` and `age` in
  `os.js`). If they ask how, explain the formula from the code.
- `headline` is optional, at most five words, about training today. Leave it out and the page picks one
  from the readiness. Do not diagnose, name a medical condition or promise a result.

### The shape of data.js

```js
window.MY_DATA = {
  generated_at: "2027-01-15T07:05:00-03:00", // local time now, with the offset the sessions carry
  today: "2027-01-15",
  lang: "en",                                // "pt" or "en", the language of the page
  name: null,
  profile: { age: 34, sex: "female" },       // "male" or "female"; leave out unless they gave both
  headline: null,
  plan_limit: null,
  history_from: "2026-01-16",                // the first date you asked workouts for, year included
  targets: { sleep_h: 8, kcal: 2200, protein_g: 120, carbs_g: 250, fat_g: 70, water_ml: 2500, steps: 10000 }, // only the ones they gave
  baselines: {                               // derived_metrics.baselines: the latest "available" row of each metric
    hrv_sdnn: { mean: 58.4, sd: 5.3 }, resting_heart_rate: { mean: 49.5, sd: 1.8 } },
  workouts: [                                // last 90 days, oldest first, walks included
    { date: "2027-01-02", activity: "running", title: null, duration_s: 3120, distance_m: 9200, avg_hr: 148 } ],
  year: [                                    // older ones: [date, activity, duration_s, distance_m or null]; leave "walking" out unless they have no other kind of workout
    ["2026-01-20", "cycling", 4100, 31200] ],
  nights: [                                  // every row, naps too; stages is the parsed stages_json, in seconds
    { date: "2027-01-02", start_at: "2027-01-01T23:10:00-03:00", end_at: "2027-01-02T06:40:00-03:00",
      stages: { deep: 0, core: 0, rem: 0, awake: 0 },
      respiratory_rate: 14.1, oxygen_saturation: 0.963, wrist_temperature_c: 35.1 } ],
  daily: [                                   // one object per date with telo's metric names; join the rows by `period`
    { date: "2027-01-02", steps: 9100, resting_heart_rate: 49, hrv_sdnn: 61.2, vo2_max: 47.1, body_mass: 71.2,
      respiratory_rate: 14.2, dietary_energy: 2100, protein: 118, carbohydrates: 240, fat_total: 66, water: 1900 } ],
  load: [["2027-01-02", 52.1, 48.3, -3.8, 1.08]], // [date, atl, ctl, tsb, acute_chronic_ratio]
  heart_hours: { date: "2027-01-14", rows: [[6, 52.6, 49, 58]] }, // [hour, avg, min, max]
  vo2_months: [["2026-02", 45.2]],           // oldest first, only the months returned
  last_run: {                                // leave out with no run
    date: "2027-01-10", title: null, distance_m: 12040, duration_s: 3900, avg_hr: 151,
    zones_s: [0, 0, 40, 1755, 160, 0],       // hr_zones.seconds, zones 0 to 5
    segments: [[0, 418.6]],                  // detail.events of type "segment": [offset_s, duration_s], all of them
    pauses: [[461.9, 3.8]],                  // detail.events of type "pause": [offset_s, duration_s]
    hr: { interval_s: 10, values: [120, null, 131] }, // the heart_rate series, all pages joined
    recovery_bpm: null },                    // heart_rate_recovery of that date
  meals: [["12:40", "Rice, beans and chicken", 640]], // food_log of today: one row per meal, its foods joined, energy in kcal
  race: { name: "Maratona de São Paulo", date: "2027-04-04", target: "3:45:00", pace: "5:20",
    phases: [["Base", 28], ["Construção", 35], ["Pico", 20], ["Polimento", 14]] }, // days of each phase, ending on race day; only if they follow a plan or ask you for one
  upcoming: [{ date: "2027-01-15", activity: "running", title: "Tiros de 800 m", duration_min: 50 }], // from their plan, next 5 weeks
  records: [["5 km", "23:41"]]               // best times they told you
};
```

In `sessions`, the overnight readings are in `vitals`: `respiratory_rate.avg`, `oxygen_saturation.avg`
and `wrist_temperature_c`.

## When they ask to change it

It is theirs: change anything. Edit, open the page, look at it, and fix what broke. A WebGL shader error
shows in the browser console, and the page keeps working without the body.

| They want | Where |
| --- | --- |
| Colour of each screen | the `.s-…` classes in `index.html` for the cards, `SCENES` in `body.js` for the body |
| Another build: shoulders, waist, legs | the parts of the figure at the top of `body.js` |
| How the body runs, sleeps or stands | the poses `run`, `lie` and `stand` in `body.js` |
| Camera of each screen | `cam` in each scene of `body.js`: angle, height, distance, where it looks |
| Remove or reorder screens | `SCREENS` in `os.js` |
| Cards and numbers of each screen | `HOJE`, `TREINO`, `ANALISE`, `CORACAO`, `SONO`, `COMIDA`, `PROVA`, `ANO` in `os.js` |
| How readiness is worked out | `parts` in `os.js` |
| Card style, font, menu | the `<style>` of `index.html` |
| A new metric | `list_metrics` to find it, a field in `data.js`, a line in `reader.js`, a card in `os.js` |
| Strength sets and loads | Apple Health has no field for them: ask the person to tell you, keep them in `my-notes.md`, add a card |

Keep three things: it opens from the file with no server, it makes no network request, and it keeps
reading `data.js`, so a refresh never breaks their changes. The layout is drawn for a computer window.

`index.html#gravar` plays the whole tour by itself for recording the screen: `f` for full screen, Enter to
start, `r` to go back. The arrow keys take over. `index.html#record` is the same in English, opening on the
body already running.

## Privacy

`data.js` and `my-notes.md` hold health data and are in `.gitignore`. Never commit them, paste them into
an issue or a gist, or send them anywhere.
