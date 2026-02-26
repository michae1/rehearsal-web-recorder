## Context

We are building a modern web application for recording and managing audio files. The application needs to integrate browser-based audio capture with a scalable cloud backend using industry-standard tools. Users expect responsive recording controls, reliable file storage, and a clean interface to manage their audio library.

## Goals / Non-Goals

**Goals:**

- Provide a user-friendly interface for recording audio directly in the browser
- Store recordings persistently with metadata in a PostgreSQL database via Prisma
- Upload audio files to cloud storage (Supabase Storage) with reliable error handling
- Display a searchable list of existing recordings with play-back capability
- Implement comprehensive test coverage with TDD practices from the start
- Validate database and storage connections with clear error messaging to users

**Non-Goals:**

- Real-time collaborative recording or live streaming
- Advanced audio processing or effects (editing, mixing, EQ, etc.)
- Mobile app (web-only initially, though designed to be responsive)
- Video recording or multi-track recording
- Public sharing or permission management beyond basic storage access

## Decisions

### 1. Use Next.js (App Router) for Full-Stack Application

**Rationale**: Next.js provides seamless integration of frontend and API routes, enabling us to manage audio uploads directly and coordinate with Supabase. The App Router provides better code organization and enables streaming for large file uploads.
**Alternatives Considered**:

- Separate React + Node.js backend: More complex deployment and CORS overhead for file uploads
- SvelteKit: Similar capabilities but smaller ecosystem for audio tooling

### 2. Prisma as ORM with Supabase PostgreSQL

**Rationale**: Prisma provides type-safe database access, automatic migrations, and seamless Supabase PostgreSQL integration. It allows us to test database interactions reliably.
**Alternatives Considered**:

- Raw SQL queries: More error-prone, harder to test and migrate
- Drizzle ORM: Newer, less ecosystem depth

### 3. Web Audio API for Client-Side Recording

**Rationale**: Native browser capability with no additional dependencies. Gives us full control over encoding and file handling.
**Alternatives Considered**:

- MediaRecorder API alone: Simpler but less control over codec and quality
- Third-party recording library: Added dependency overhead

### 4. Supabase Storage for Audio Files

**Rationale**: Integrates seamlessly with PostgreSQL for metadata, provides direct bucket access, and includes automatic expiring/non-expiring signed URLs for playback.
**Alternatives Considered**:

- AWS S3: More complex IAM setup, overkill for this scale
- Local file storage: Not scalable, requires server disk management

### 5. Test-Driven Development with Jest + React Testing Library + Integration Tests

**Rationale**: Ensures reliability of critical paths (recording, uploading, listing). TDD catches edge cases like failed uploads or connection issues early.
**Alternatives Considered**:

- Tests after implementation: Risks missing critical paths, harder to refactor confidently

### 6. Environment Configuration via .env.local

**Rationale**: Matches Next.js conventions. Allows validation at startup time before attempting operations. Used during deployment to configure Supabase credentials.

## Risks / Trade-offs

**[Risk] Browser audio API compatibility across browsers**
→ Mitigation: Test on Chrome, Firefox, Safari. Provide graceful degradation if recording unavailable.

**[Risk] Large audio file uploads timing out**
→ Mitigation: Implement chunked uploads via Supabase Storage. Add client-side upload progress tracking.

**[Risk] Network interruption during file upload or database save**
→ Mitigation: Implement retry logic with exponential backoff. Store recorded audio in local IndexedDB as backup before upload finishes.

**[Risk] Supabase credentials exposed in environment**
→ Mitigation: Use anon key for storage uploads (restricted by RLS), keep service role key only on server. Add validation checks at startup time.

**[Risk] Database connections failing at startup or runtime**
→ Mitigation: Health check endpoint. Graceful error UI if database unavailable. Connection pooling via Prisma.

**[Risk] Storage quota exceeded on Supabase**
→ Mitigation: Document quota limits. Implement cleanup job to remove old recordings after retention period. Add quota check before upload.

## Migration Plan

1. **Phase 1 - Setup**: Initialize Next.js project with Prisma, configure Supabase connection, validate environment
2. **Phase 2 - Database**: Create audio records schema, implement ORM migrations, write database tests
3. **Phase 3 - Recording**: Implement Web Audio API recording UI, write component tests
4. **Phase 4 - Upload**: Integrate Supabase file upload, implement API endpoints, add upload tests
5. **Phase 5 - Display**: Build records list component with filtering, write list tests
6. **Phase 6 - Playback**: Add audio player UI, write playback tests
7. **Phase 7 - Integration**: End-to-end tests, error handling validation, connection diagnostics
8. **Phase 8 - Deploy**: Verify .env.local configuration, test in staging, production deployment

## Open Questions

1. What retention policy should we have for old recordings? (e.g., keep only last 30 days, unlimited, quota-based)
2. Should we support batch deletion of recordings, or only individual deletion?
3. Do we need recording categories/tags or is creation timestamp sufficient for organization?
4. What should be the maximum recording duration?
5. Should we implement transcription or only store raw audio?
