## ADDED Requirements

### Requirement: System can connect to Supabase PostgreSQL database

The system SHALL establish a connection to Supabase PostgreSQL database using Prisma ORM with credentials from environment variables. Connection pooling SHALL be enabled to optimize resource usage.

#### Scenario: Database connection succeeds on startup

- **WHEN** application starts with valid DATABASE_URL in .env.local
- **THEN** Prisma client successfully connects to Supabase PostgreSQL

#### Scenario: Database connection fails on startup

- **WHEN** application starts with invalid DATABASE_URL
- **THEN** application displays startup error: "Failed to connect to database. Check DATABASE_URL in .env.local"

#### Scenario: Connection pool exhausted

- **WHEN** connection pool reaches maximum capacity with too many concurrent requests
- **THEN** new requests are queued until connections become available (handled by Prisma)

### Requirement: Audio records table exists with proper schema

The system SHALL maintain a database table for audio records with fields: id, userId, filename, duration, storagePath, createdAt, updatedAt. All fields SHALL have appropriate constraints (NOT NULL, UNIQUE, defaults).

#### Scenario: Database schema is properly initialized

- **WHEN** application starts with empty database
- **THEN** Prisma migrations create the audio_records table with correct schema

#### Scenario: Schema validation on data insertion

- **WHEN** system attempts to insert a record without required fields
- **THEN** database rejects the insert with constraint violation error

### Requirement: System validates Supabase credentials before operation

The system SHALL validate that SUPABASE_URL and SUPABASE_ANON_KEY are present in environment before attempting any database or storage operations. Validation SHALL occur at application startup.

#### Scenario: Valid Supabase credentials present

- **WHEN** .env.local contains valid SUPABASE_URL and SUPABASE_ANON_KEY
- **THEN** application starts successfully without validation errors

#### Scenario: Missing SUPABASE_URL

- **WHEN** application starts with SUPABASE_URL missing from .env.local
- **THEN** application displays error: "SUPABASE_URL is not configured. Check .env.local"

#### Scenario: Missing SUPABASE_ANON_KEY

- **WHEN** application starts with SUPABASE_ANON_KEY missing from .env.local
- **THEN** application displays error: "SUPABASE_ANON_KEY is not configured. Check .env.local"

### Requirement: System performs database migrations automatically

The system SHALL run Prisma database migrations on startup if pending migrations exist. Migrations SHALL be tracked to prevent duplicate runs.

#### Scenario: Migration needed on startup

- **WHEN** application starts with pending database migrations
- **THEN** Prisma runs migrations automatically and application proceeds normally

#### Scenario: Migration fails due to database schema conflict

- **WHEN** migration is attempted but fails due to existing data conflicts
- **THEN** application displays error with migration name and halts to prevent data corruption

### Requirement: System can create new audio record in database

The system SHALL insert a new audio record document with userId, filename, duration, and storagePath after successful file upload. The system SHALL return the created record with generated id and createdAt timestamp.

#### Scenario: Successfully create audio record

- **WHEN** user uploads audio file and system receives 200 OK from storage
- **THEN** system creates a new record in database with correct metadata and returns record id

#### Scenario: Record creation fails due to database error

- **WHEN** database insert fails due to unique constraint or other error
- **THEN** system displays error: "Failed to save recording metadata. Please try again."

### Requirement: System can query audio records by user

The system SHALL retrieve all audio records belonging to authenticated user from database using Prisma ORM. Query results SHALL support sorting and filtering by createdAt timestamp.

#### Scenario: Query existing user's recordings

- **WHEN** application queries for recordings of authenticated user with id "user-123"
- **THEN** database returns array of all records with userId = "user-123"

#### Scenario: Query user with no recordings

- **WHEN** authenticated user with zero recordings is queried
- **THEN** database returns empty array

### Requirement: System can delete audio record from database

The system SHALL remove an audio record and its associated metadata from database when user requests deletion. Cascading deletes SHALL not affect other users' data.

#### Scenario: Delete existing audio record

- **WHEN** user requests deletion of record with id "record-456"
- **THEN** system removes that record from database

#### Scenario: Delete non-existent record

- **WHEN** user attempts to delete record with invalid id
- **THEN** system displays error: "Recording not found"
