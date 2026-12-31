# Summit · Study planner

[**Open the planner**](https://suhaspatil1502.github.io/Summit/) · [Run locally](#run-locally) · [How scheduling works](#how-scheduling-works)

[![Mountain ridge at sunset. Open Summit.](./dusk.webp)](https://suhaspatil1502.github.io/Summit/)

Summit helps students plan around written papers, lab exams and full days of college. Start with a question, work through it with the timer, then save the mistake you want to revisit.

## Try a session

1. In **Today**, open **Sets & Venn diagrams**. Solve the problem before revealing the answer.
2. Start the timer. The exercise stays visible while you work.
3. In **Planner**, add an exam with its reporting, start and end times.
4. Open **Progress** to check your focus time, record a mistake or try a typing test.

## How scheduling works

| Phase | Suggested work |
| --- | --- |
| Study leave | Five practice sessions with room for breaks and no scheduled classes |
| Written exams | Recall, timed answers and corrections around the next paper |
| Final labs | Rebuild a practical, check edge cases and practise viva questions |
| Semester 4 | Morning practice and evening revision around 9 am to 5 pm classes |

Dates use Indian Standard Time. Change the phase, reopening date, Saturday classes and timer lengths in **Settings**. Exam attendance takes priority over the usual timetable. You can edit suggested tasks on any day.

## Inside the planner

- 32 original exercises with worked answers in maths, web development, digital design, operating systems, data structures and Git
- A 12-week plan and seven roadmaps for SSC, GATE, AI, UPSC, risk, English and robotics
- A grade calculator, typing test, study streaks and mistake reviews after two and seven days
- A responsive interface with bundled fonts and artwork

## Where progress lives

The GitHub Pages edition saves records in the current browser using local storage. There is no login or planner backend. Use **Settings → Export my records** to save a JSON copy before clearing browser data. Keep the exported file private. This edition does not sync across devices.

## Run locally

Use Node.js 22.13 or newer.

```sh
npm ci
npm test
npm run build
npm start
```

Open [localhost on port 8080](http://127.0.0.1:8080/). After changing TypeScript or React components, run the build again to refresh `summit.js`.

| File | Purpose |
| --- | --- |
| `Summit.tsx`, `Timer.tsx`, `tools.tsx` | Dashboard, focus timer and study tools |
| `model.ts`, `planner.test.ts` | Scheduling rules and tests |
| `content.ts` | Practice problems, weekly themes and roadmaps |
| `store.ts` | Local data storage |
| `index.html`, `main.tsx`, `globals.css` | Browser entry point and styles |

The prebuilt bundle uses relative asset paths, so GitHub Pages can serve the root of the main branch. Commit the rebuilt bundle alongside source changes.

Third-party credits and licence terms are in [THIRD_PARTY_NOTICES.txt](./THIRD_PARTY_NOTICES.txt).
