# EvenWeek

**Live app: https://berkaydiin.github.io/evenweek/** (no sign-in, runs on demo data)

Teachers pick test dates without seeing the rest of their students' week, so the same students end up with three exams and a project due in five days. EvenWeek shows a teacher how a new test date will land on every student who takes the course, and suggests the dates that keep any one student from getting buried.

Built for [Cosmo Hacks 2026](https://cosmohacks.devpost.com/), Middle/High School division, theme "Tech for Student & Community Life". Everything in this repository was written during the build period (December 19, 2026 to January 18, 2027).

![Plan a test screen](docs/plan.png)

## What it does

- **Plan a test.** Pick the course, the type and a window of dates. EvenWeek ranks every day in the window when the class meets, explains each of the top three in one line, and previews the choice on a heat map of every course combination before you schedule it. You can also check a date you already had in mind.
- **Student view.** Pick a course combination and see each week against the limit. Export the dates to any calendar app as `.ics`.
- **Backtest.** Replays a whole calendar as if every teacher had used EvenWeek and shows the before and after.
- **Data.** Change the weights and limits, add or remove assessments, import or export the calendar as JSON. Edits stay in your browser.

## How it works

1. **Load score.** Every assessment has a weight: exam 3, project 2, essay 2, quiz 1. Preparation is spread over the days before it: 100% on the day, 60% the day before, 30% two days before. A week's load is the sum of what is due that week.
2. **Per student, not per class.** Students who take exactly the same courses form an anonymous group, counted but never named. In an IB or AP school two students from the same homeroom can have very different weeks because of their electives, so load is computed for each group.
3. **Choosing a date.** Candidate days are ranked by, in order:
   1. students who would sit more than 2 exams that day (the school rule),
   2. the highest weekly load any student would carry. We protect the worst-off student, not the average,
   3. the total overload, squared, so one student far over the limit counts more than several just over it,
   4. the busiest single day, which keeps exams off back-to-back days.

   A week is over the limit when it holds more than two exams' worth of work.
4. **Backtest.** The calendar is replayed in date order. Each teacher sees only what was already scheduled. EvenWeek moves an assessment only if its real date breaks the exams-per-day rule or pushes someone over the limit, and never by more than five school days.

On the synthetic demo calendar (120 students, January), the backtest cuts student-weeks over the limit from 135 to 42 and student-days with two or more exams from 65 to 18, by moving 8 of 15 assessments.

**Limits.** The demo data is made up. The five-day window is an assumption. The model does not know a teacher's unit plan, and choosing dates one at a time does not guarantee the best possible calendar.

## Run it

```bash
npm install
npm test        # 21 engine tests (Vitest)
npm run dev     # local app at http://localhost:5173
npm run build   # static site in dist/
```

## Project layout

```
src/engine/       the model, no UI code
  load.ts         load score, daily and weekly load
  suggest.ts      ranking of candidate dates, one-line reasons
  metrics.ts      overloaded student-weeks, double-exam days, peak and spread
  backtest.ts     replay of a past calendar
  *.test.ts       tests for each module
src/components/   React screens: heat map, plan, student view, backtest, data
src/data/         sample.json, a synthetic 11th grade of 120 students
```

The calendar format is plain JSON: `courses` (with the weekdays they meet), `groups` (course combinations with a student count), `assessments` (course, type, date) and `settings`. Use the Data tab to export one and see the shape.

## Team

Berk, Egemen, Ayşe and Selcen, Üsküdar American Academy, Istanbul.
