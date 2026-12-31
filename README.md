# Summit · Study planner

[Run locally](#run-locally) · [Personalise your planner](#personalise-your-planner) · [How scheduling works](#how-scheduling-works)

![Mountain ridge at sunset](./dusk.webp)

Summit helps students plan around written papers, lab exams and full days of college. Start with a question, work through it with the timer, then save the mistake you want to revisit.

## Open or install Summit

This is a private development version. Use the [local setup](#run-locally) to try changes. The public Pages deployment is disabled. Installing on a phone requires serving the build from a secure origin reachable on that device.

Choose **Install** on the welcome screen or **Account → Install Summit** inside the planner. Confirm the browser prompt. Where an in-page prompt is unavailable, Summit shows instructions for the current device. On iPhone, open the link in Safari and choose **Share → Add to Home Screen**. An internet connection is needed on the first visit to cache the app. The installed icon launches Summit in its own window on supported devices.

**Create profile** sets up a username and password for this browser. Use **Sign in** to reopen it. **Continue as guest** starts a temporary session with all study tools. Guests cannot open history or export saved work. Reloading or leaving guest mode discards that session.

## Personalise your planner

1. In **Subjects**, pick Semesters 1–8 or add a named semester. Choose the pencil to rename a term or hide Semester 3’s starter courses. Add your own courses with one topic per line. Edit a custom course to move it to another term.
2. **Use this semester in planner** switches suggested tasks to the chosen syllabus. **Settings → Planner semester** restores automatic switching. The grade calculator in Subjects uses the selected term.
3. In **Roadmap → Customise**, choose which goals appear, set the first week and write your next steps. Hide goals without losing progress. You can clear the weekly schedule separately to start fresh.
4. Use **Add goal** for a new checklist with a target date. Expand a goal to edit it or move it to the top. The plus beside a step schedules it.
5. **Add week** creates a milestone. Edit its week number to move it. Checkmarks follow the milestone. Regular class days use your custom weekly plan.

## Try a session

1. In **Today**, open **Sets & Venn diagrams**. Solve the problem before revealing the answer.
2. Start the timer. The exercise stays visible while you work.
3. In **Planner**, add an exam with its reporting, start and end times.
4. Open **Progress** to check your focus time, record a mistake or try a typing test.

## How scheduling works

| Phase | Suggested work |
| --- | --- |
| Study leave | Up to five practice sessions with room for breaks and no scheduled classes |
| Written exams | Recall, timed answers and corrections around the next paper |
| Final labs | Rebuild a practical, check edge cases and practise viva questions |
| Regular classes | Morning practice and evening revision around 9 am to 5 pm classes |

Dates use Indian Standard Time. Change the phase, reopening date, Saturday classes and timer lengths in **Settings**. Exam attendance takes priority over the usual timetable. You can edit suggested tasks on any day.

## Inside the planner

- 32 original exercises with worked answers in maths, web development, digital design, operating systems, data structures and Git
- A 12-week plan and seven roadmaps for SSC, GATE, AI, UPSC, risk, English and robotics
- A grade calculator, typing test, study streaks and mistake reviews after two and seven days
- A responsive interface with bundled fonts and artwork

## Where progress lives

Open **Account → Study history** or **Progress → Study history** after signing in. Search by text, select a date or activity, change the order or load older rows. A trash button removes one record after confirmation. **Clear all** includes records hidden by filters. It resets completion marks and preserves today’s plan, upcoming work, subjects and settings. Backups saved earlier are independent.

Summit uses device-local profiles. Each profile's saved study records and timer are encrypted with Web Crypto using AES-GCM and a password-derived key. Only the signed-in session holds the key. Sign out from **Account** before sharing the device. Keep a unique password. There is no password recovery, server-side account or automatic sync. Clearing browser data, removing the app or ending private browsing can erase local work. Other apps hosted on this same GitHub Pages origin share browser storage permissions.

- **Moving to another browser or device** — Download an encrypted backup from **Account**. On the destination choose **Restore a backup**, select the file and use your original username and password. Restoring will never overwrite an existing profile of the same name. Installed apps can have their own separate storage.
- **Upgrading an earlier installation** — If this browser has older unprotected records, select the option to move them when creating your profile. The original records are removed after the new encrypted copy is saved. Only import your own records.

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
| `content.ts`, `custom.ts` | Practice problems, weekly themes and roadmaps |
| `store.ts`, `vault.ts` | Session storage, profile encryption and backups |
| `History.tsx`, `recordList.ts` | Browsing and deleting study history |
| `Install.tsx`, `manifest.webmanifest`, `sw.js` | Installation, icons and offline files |
| `index.html`, `main.tsx`, `globals.css` | Browser entry point and styles |

The prebuilt bundle uses relative asset paths, so GitHub Pages can serve the root of the main branch. Commit the rebuilt bundle alongside source changes. For each release, bump the offline cache version in `sw.js` and keep asset URLs in sync with `index.html`.

Third-party credits and licence terms are in [THIRD_PARTY_NOTICES.txt](./THIRD_PARTY_NOTICES.txt).
