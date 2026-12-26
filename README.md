# UniMate

UniMate is a study platform for first-year Computer Science students, built with
Next.js, TypeScript, PostgreSQL, and Prisma.

## Run locally

```bash
npm install
cp .env.example .env
```

Set `DATABASE_URL` to a PostgreSQL database and `AUTH_SECRET` to a unique secret
of at least 32 bytes (for example, generate one with `openssl rand -base64 32`).
Then prepare the database:

```bash
npm run db:generate
npm run db:migrate -- --name init
```

To create the initial admin account, set `ADMIN_EMAIL`, `ADMIN_NAME`, and a
unique `ADMIN_PASSWORD` of 16 to 128 characters in `.env`, then run:

```bash
npm run db:seed
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Confirmed Semester 1 subjects

- Communication Skills
- Electronics
- English
- Fundamentals
- Human Rights
- Math 1
- Scientific Thinking
- Math 0

Each has a dedicated page. Until verified teaching material is supplied,
lecture, PDF, video, and progress areas remain explicitly empty. No exam dates,
lecture titles, links, or official syllabus details are fabricated. Semester 2
is present as configurable metadata and has no invented subjects.

## Implemented

- Responsive dashboard and all requested navigation sections.
- English/Arabic dashboard and navigation, RTL layout, and light/dark controls.
- Subject cards and individual pages for the confirmed first-semester subjects.
- PostgreSQL/Prisma schema for users, roles, semesters, subjects, chapters,
  lectures, tasks, exams, resources, quizzes, attempts, announcements, community,
  reports, and per-user lecture progress.
- Student registration/login/logout with bcrypt password hashes and signed,
  HttpOnly session cookies.
- Server-side role checks and database-backed admin create/edit/delete for
  subjects. Students cannot assign themselves admin privileges.
- Idempotent seed for the eight confirmed subjects, empty Semester 2 metadata,
  roles, and the explicitly configured admin account.
- Private, database-backed study tasks with add, edit/completion, and delete APIs.
- Public exam schedule backed by published database records and protected admin
  create/update/delete APIs.
- Administrator-verified resource library backed by database records and protected
  admin create/update/delete APIs.
- Arabic-only RTL interface with persistent light/dark preference.
- Pending student registration with server-side approval, rejection, suspension,
  restoration, profile editing, and account audit events.
- Password-reset token infrastructure. Email delivery remains setup-dependent
  and is not claimed to be active until a provider is configured.
- Paginated, searchable, server-authorized student account management.
- Actual student dashboard metrics calculated from enrollments, lecture completion,
  study tasks, video progress, material downloads, quizzes, exams, and notifications.
- Administrative overview counts for users, subjects, lectures, materials,
  videos, study tasks, and audit activity.
- Lecture completion recording and private notification list.
- Published quiz and question-bank APIs with MCQ, true/false, short answers,
  difficulty levels, explanations, automatic scoring, and private attempt history.
- Published flashcard decks with front/back review and personal spaced-review
  scheduling for known and revision-needed cards.
- Academic calendar for published calendar events and exams.
- Study-task priorities, deadlines, reminders, monthly calendar view, and
  rule-based study plan suggestions. No AI provider is implied.
- CS tools for number-system conversion, logic gates, truth tables, and programming references.
- Step-by-step client-side visualizations for linear/binary search and basic sorting.
- Educational Ohm's Law and resistor network calculators.
- Programming playground setup state that explicitly disables execution until an
  isolated execution provider is configured.
- Verified learning resource favorites and 1–5 ratings.
- Academic community posts, comments, replies, likes, solved questions, and reports.
- Admin moderation APIs for reports and removed posts/comments.
- XP, achievements, streaks, leaderboard, and anti-repetition activity awards.
- Optional RAG study assistant with indexed lecture text, retrieved citations,
  private conversations, and a clear setup/no-content state.
- Production health endpoint and HTTP security headers.
- Rate limiting for login, registration, password reset, and AI requests.
- Course units, weeks, chapters, and lectures stored in PostgreSQL.
- Dedicated published lecture pages and public subject content API.
- Lecture material and video metadata with enrollment and progress records.
- S3-compatible presigned upload/download support; uploads remain disabled until
  S3 credentials and bucket are explicitly configured.

Lecture management, quizzes, community operations, and activity-derived progress
still need their application flows. Their dashboard destinations currently show
honest empty states, not sample records. A PostgreSQL connection is required to
exercise authentication and administrative database operations.

## Validation

```bash
npm run lint
npx tsc --noEmit
npx prisma validate
npm run build
```
