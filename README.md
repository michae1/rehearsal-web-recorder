# Audio Recorder Web Application

A browser-based audio recording application built with Next.js, deployed on Vercel, backed by Supabase for authentication, file storage, and PostgreSQL.

Users can record audio in-browser (manually or via automatic sound-activation), manage a personal library of recordings, and stream or download saved WAV files.

---

## Architecture

```mermaid
flowchart LR
    subgraph Browser["Browser Client"]
        UI["Next.js UI"]
        Recording["Audio Recording"]
    end

    subgraph Vercel["Vercel Platform"]
        API["Next.js API Routes"]
        Auth["Authentication Layer"]
        Prisma["Prisma ORM"]
    end

    subgraph Supabase["Supabase"]
        SupaAuth["Authentication"]
        DB[("PostgreSQL")]
        Storage[("Storage Bucket")]
    end

    User(["User"]) --> Browser
    UI --> API
    Recording --> API
    Auth -->|JWT Tokens| SupaAuth
    Prisma -->|Metadata| DB
    API -->|WAV Files| Storage
```

---

## Tech Stack

| Layer      | Technology                                               |
| ---------- | -------------------------------------------------------- |
| Frontend   | Next.js 16, React 19, MUI v7                             |
| Backend    | Next.js API Routes (serverless functions)                |
| ORM        | Prisma 7 with PostgreSQL adapter                         |
| Database   | Supabase PostgreSQL                                      |
| Storage    | Supabase Storage (WAV files in `recordings` bucket)      |
| Auth       | Supabase Auth (JWT, session managed via `@supabase/ssr`) |
| Deployment | Vercel                                                   |
| Testing    | Jest (integration), Vitest (unit), MSW (API mocking)     |
| Validation | Zod                                                      |

---

## Environment Variables

Create `webapp/.env.local`:

```env
SUPABASE_URL=https://<project>.supabase.co
SUPABASE_ANON_KEY=<anon-key>
SUPABASE_SERVICE_ROLE_KEY=<service-role-key>
DATABASE_URL=postgresql://postgres:<password>@<host>:5432/postgres
```

All three variables (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `DATABASE_URL`) are validated at startup via `src/lib/env.ts`.

---

## Setup

```bash
cd webapp
npm install

# Generate Prisma client
npx prisma generate

# Apply database migrations
npx prisma migrate deploy

# Start development server
npm run dev
```

The application is available at `http://localhost:3000`.

---

## API Routes

| Method | Route                | Description                                                  |
| ------ | -------------------- | ------------------------------------------------------------ |
| POST   | `/api/upload`        | Validate WAV, store in Supabase Storage, save metadata to DB |
| GET    | `/api/records`       | List all records for the authenticated user                  |
| POST   | `/api/records`       | Create a record entry manually                               |
| DELETE | `/api/records/[id]`  | Delete a record and its storage file                         |
| GET    | `/api/playback/[id]` | Stream audio file from Supabase Storage                      |
| GET    | `/api/download/[id]` | Return a signed download URL for a WAV file                  |

All routes require an authenticated Supabase session. Unauthenticated requests return `401`.

---

## Audio Recording

**Manual recording:** Users click the record button. The `useRecorder` hook captures audio via `MediaRecorder`, collects raw PCM samples through an `AudioContext` `ScriptProcessorNode`, and encodes them into a valid WAV file on stop.

**Sound-activated recording:** The `useSoundActivation` hook uses a `Web Audio API` `AnalyserNode` to continuously measure the RMS level of the microphone input. Recording starts when the level exceeds a configurable threshold and stops automatically after a configurable silence duration (default: 3 seconds).

---

## Testing

```bash
cd webapp

# Unit tests (Vitest)
npm run test:unit

# Integration tests (Jest + MSW)
npm test

# Coverage report
npm run test:coverage
```

Integration tests mock Supabase and the database using MSW and custom mock modules. Unit tests cover the WAV utility, validation logic, and sound activation state machine.

---

## CI/CD

**Pull Requests:**
- GitHub Actions runs lint and tests on every PR to `main`
- Vercel automatically creates preview deployments for each PR

**Production:**
- Merging to `main` triggers automatic deployment to Vercel production
- Environment variables configured in Vercel dashboard
