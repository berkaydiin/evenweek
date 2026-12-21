# EvenWeek

Teachers pick test dates without seeing the rest of their students' week. EvenWeek shows a teacher how a new test date will land on every student who takes the course, and suggests the dates that keep any one student from getting buried.

Built for [Cosmo Hacks 2026](https://cosmohacks.devpost.com/) (Middle/High School division), December 19, 2026 to January 18, 2027. Everything in this repository was written during the event.

## Status

Week 1 of 4. The scheduling engine and its tests are done. The web interface (heat map and the "add an assessment" screen) comes next.

## How it works

1. **Load score.** Every assessment has a weight (exam 3, project 2, essay 2, quiz 1). Preparation spreads over the days before it: 100% on the day, 60% the day before, 30% two days before.
2. **Per student, not per class.** Students who take the same courses form an anonymous group. Two students in the same homeroom can have very different weeks because of their electives, so load is computed for each group.
3. **Date suggestions.** For a new assessment, every day in the teacher's window when the class meets is scored. Dates are ranked by, in order:
   - students who would sit more than 2 exams that day (school rule),
   - the highest weekly load any student would carry (we protect the worst-off student, not the average),
   - the total overload, squared so a big overload counts more than several small ones,
   - the busiest single day, which keeps exams from landing back to back.
4. **Metrics.** Overloaded student-weeks, double-exam student-days, and the peak and spread of weekly load. The backtest will use these to compare a real past calendar with the one EvenWeek would have produced.

A week counts as overloaded when it carries more than two exams' worth of work. All weights are settings and will be tuned with our own calendars.

## Run it

```bash
npm install
npm test        # engine tests (Vitest)
npm run dev     # local web app
```

## Project layout

```
src/engine/   load.ts, suggest.ts, metrics.ts, dates.ts, types.ts and their tests
src/data/     sample.json: a synthetic 11th grade of 120 students (no real people)
```

## Team

Berk, Egemen, Ayşe and Selcen. Üsküdar American Academy, Istanbul.
