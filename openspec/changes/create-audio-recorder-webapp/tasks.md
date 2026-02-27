## 1. Project Setup and Environment Configuration

[x] 1.1 Create Next.js project with App Router (`create-next-app`)
[x] 1.2 Install dependencies: prisma, @supabase/supabase-js, @supabase/storage-js
[x] 1.3 Create .env.local with Supabase credentials (SUPABASE_URL, SUPABASE_ANON_KEY, DATABASE_URL)
[x] 1.4 Add environment variable validation utility to check required keys at startup
[x] 1.5 Validate database connection on application startup

## 2. Database Schema and Prisma Configuration

[x] 2.1 Initialize Prisma schema with PostgreSQL provider
[x] 2.2 Configure DATABASE_URL connection string for Supabase PostgreSQL
[x] 2.3 Create `AudioRecord` model with fields: id, userId, filename, duration, storagePath, createdAt, updatedAt
[x] 2.4 Add database migration: create audio_records table
[x] 2.5 Set up Prisma Client with connection pooling
[x] 2.6 Add database connection health check utility for startup validation

## 3. Testing Infrastructure and Configuration

[x] 3.1 Install testing dependencies: jest, @testing-library/react, @testing-library/jest-dom, vitest
[x] 3.2 Configure Jest for Next.js with jsdom
[x] 3.3 Set up test directory structure in **tests** folders
[x] 3.4 Create mock utilities for Supabase client and Web Audio API
[x] 3.5 Configure coverage thresholds (minimum 80%)
[x] 3.6 Add test scripts to package.json: `test`, `test:watch`, `test:coverage`
[x] 3.7 Set up MSW (Mock Service Worker) for HTTP mocking in tests

## 4. API Endpoints - Records Management

- [x] 4.1 Create API route: GET /api/records (list user's recordings with pagination)
- [x] 4.2 Create API route: POST /api/records (create new record metadata after upload)
- [x] 4.3 Create API route: DELETE /api/records/[id] (delete record and storage file)
- [x] 4.4 Add request/response validation middleware using Zod or similar
- [x] 4.5 Implement error handling with proper HTTP status codes (400, 404, 500)
- [x] 4.6 Add user authentication check to all record endpoints

## 5. API Endpoints - File Upload

- [x] 5.1 Create API route: POST /api/upload (receive WAV file and upload to Supabase Storage)
- [x] 5.2 Implement file validation (check WAV format, file size limits)
- [x] 5.3 Generate unique storage path: recordings/{timestamp}-{uuid}.wav
- [ ] 5.4 Implement chunked upload for large files with progress tracking
- [x] 5.5 Add retry logic with exponential backoff for failed uploads
- [x] 5.6 Return signed URL from upload response for immediate playback

## 6. API Endpoints - Audio Playback

- [x] 6.1 Create API route: GET /api/playback/[recordId] (generate signed URL for playback)
- [x] 6.2 Implement signed URL generation with 1-hour expiration
- [x] 6.3 Add error handling for missing or expired files in storage
- [ ] 6.4 Create API route: GET /api/download/[recordId] (returns signed URL used for file download)

## 7. Web Audio API - Recording Feature

- [x] 7.1 Create useRecorder hook for Web Audio API usage (start, stop, cancel)
- [x] 7.2 Implement microphone permission request and handling
- [x] 7.3 Implement audio buffer capture and WAV encoding
- [x] 7.4 Create RecordingButton component with record/stop/cancel controls
- [x] 7.5 Add real-time recording duration display (MM:SS format)
- [x] 7.6 Implement preview playback button for recorded audio before upload
- [x] 7.7 Add error handling for browser compatibility and permission denial

## 8. Recording UI Components

- [x] 8.1 Create RecordingPage component (main recording interface)
- [x] 8.2 Create AudioRecorder component (visual recording state indicators)
- [x] 8.3 Create UploadDisplay component (shows upload progress and status)
- [x] 8.4 Implement preview player component for before-upload playback
- [x] 8.5 Add visual feedback during recording (animated waveform or timer)
- [x] 8.6 Create error display components for microphone and recording errors

## 9. Records Management UI

- [x] 9.1 Create RecordsListPage component (main records display page)
- [x] 9.2 Create RecordsTable component (table displaying recordings)
- [x] 9.3 Create SearchBox component (filter recordings by filename)
- [x] 9.4 Create DateRangeFilter component (filter by date range)
- [x] 9.5 Create DeleteButton component with confirmation dialog
- [ ] 9.6 Add download button and handler for each record
- [x] 9.7 Implement pagination controls for large record lists
- [ ] 9.8 Add sorting options (by date, by filename, by duration)
- [x] 9.9 Implement loading states while fetching records

## 10. Audio Playback UI

- [x] 10.1 Create AudioPlayer component with play/pause/stop controls
- [x] 10.2 Implement progress bar with seek functionality
- [x] 10.3 Create duration display (current time / total duration)
- [x] 10.4 Add volume slider control (0-100%)
- [x] 10.5 Implement playback error handling and retry
- [ ] 10.6 Add keyboard controls (spacebar for play/pause, arrows for seeking)
- [x] 10.7 Create modal interface for playback display

## 11. Supabase Integration

- [x] 11.1 Initialize Supabase client in Next.js
- [ ] 11.2 Login/authentication setup (if authentication required)
- [ ] 11.3 Create storage bucket "recordings" in Supabase
- [ ] 11.4 Configure Row Level Security (RLS) policies for storage bucket
- [x] 11.5 Implement storage file upload with error handling
- [x] 11.6 Generate and refresh signed URLs for playback

## 12. Unit Tests

- [ ] 12.1 Write tests for audio encoding utility functions
- [x] 12.2 Write tests for date/time formatting utilities
- [x] 12.3 Write tests for environment variable validation
- [ ] 12.4 Write tests for URL generation helpers
- [x] 12.5 Write tests for file validation functions
- [ ] 12.6 Write tests for data transformation utilities

## 13. Component Tests (React Testing Library)

- [ ] 13.1 Write tests for RecordingButton component interactions
- [ ] 13.2 Write tests for UploadDisplay component (progress states)
- [ ] 13.3 Write tests for RecordsTable component (rendering, sorting, deletion)
- [ ] 13.4 Write tests for SearchBox and DateRangeFilter components
- [ ] 13.5 Write tests for AudioPlayer component (playback controls, seeking)
- [ ] 13.6 Write tests for DeleteButton confirmation dialog

## 14. Integration Tests

- [x] 14.1 Write integration test: GET /api/records returns user's recordings
- [x] 14.2 Write integration test: POST /api/records creates record with valid data
- [x] 14.3 Write integration test: DELETE /api/records/[id] removes record and file
- [ ] 14.4 Write integration test: POST /api/upload saves file and returns URL
- [x] 14.5 Write integration test: GET /api/playback/[recordId] generates valid signed URL
- [ ] 14.6 Write integration test: File upload fails gracefully on network error
- [ ] 14.7 Write integration test: Database errors are handled properly

## 15. Error Handling and Edge Cases

- [ ] 15.1 Handle missing or invalid .env.local variables with clear startup error
- [ ] 15.2 Handle database connection failures with fallback message
- [ ] 15.3 Handle storage quota exceeded errors
- [ ] 15.4 Handle microphone permission denial gracefully
- [ ] 15.5 Handle network interruption during file upload with retry
- [ ] 15.6 Handle expired signed URLs with re-fetch
- [ ] 15.7 Handle browser compatibility issues (recording not supported)
- [ ] 15.8 Handle corrupted audio file detection

## 16. End-to-End Tests

- [ ] 16.1 Write E2E test: Record audio → Upload → View in list → Play → Delete
- [ ] 16.2 Write E2E test: Filter recordings by date range
- [ ] 16.3 Write E2E test: Search recordings by filename
- [ ] 16.4 Write E2E test: Handle upload failure and retry successfully
- [ ] 16.5 Write E2E test: Handle playback with expired signed URL

## 17. CI/CD Pipeline

- [ ] 17.1 Create GitHub Actions workflow file for running tests
- [ ] 17.2 Configure workflow to run on pull requests and commits to main
- [ ] 17.3 Add test coverage reporting to CI pipeline
- [ ] 17.4 Block merge if tests fail or coverage drops below 80%
- [ ] 17.5 Configure workflow to run E2E tests on specific branches

## 18. Documentation and Deployment

- [ ] 18.1 Write project README with setup instructions
- [ ] 18.2 Document environment variables and how to configure .env.local
- [ ] 18.3 Write testing guide with examples (unit, component, integration, E2E)
- [ ] 18.4 Document how to run application locally
- [ ] 18.5 Document how to debug tests and run specific test suites
- [ ] 18.6 Create database schema documentation
- [ ] 18.7 Document Supabase setup and RLS policies
- [ ] 18.8 Create deployment checklist and validation steps
- [ ] 18.9 Document known limitations and future enhancements
