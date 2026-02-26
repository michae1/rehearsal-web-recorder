## MODIFIED Requirements

### Requirement: Test-driven development workflow

The system SHALL follow a strict test-first workflow where failing tests are written before implementation. Developers SHALL implement code only to make failing tests pass, then refactor while keeping tests green.

#### Scenario: Feature development starts with failing test

- **WHEN** developer begins implementing audio recording feature
- **THEN** they write failing test first expressing expected behavior, verify test fails, then implement code to pass test

#### Scenario: All code must have passing tests

- **WHEN** developer completes implementation of a feature
- **THEN** all tests for that feature pass, CI pipeline runs tests successfully, and code coverage is maintained above 80%

### Requirement: Unit tests for all utility functions

The system SHALL include unit tests for utility functions covering normal cases and error cases. Each pure function (audio encoding, data transformation, URL parsing) SHALL have at least 2 tests minimum.

#### Scenario: Audio utility unit tests

- **WHEN** reviewing audio buffer utilities (WAV encoding, PCM conversion)
- **THEN** each utility function has unit tests covering both success and error paths

#### Scenario: Database query unit tests

- **WHEN** reviewing Prisma query helpers
- **THEN** each helper function is tested with valid and invalid input

### Requirement: Component tests verify user interactions

The system SHALL test React components using React Testing Library, focusing on user interactions rather than implementation details. Component tests SHALL verify that clicking buttons, filling forms, and viewing lists work as expected.

#### Scenario: Recording control component interactions

- **WHEN** testing recording controls (Record, Stop, Cancel buttons)
- **THEN** tests verify user can click Record and recording starts, Stop stops recording, Cancel discards without saving

#### Scenario: Records list component interactions

- **WHEN** testing records list component
- **THEN** tests verify delete button triggers confirmation dialog, filter input filters results, pagination works

### Requirement: Integration tests verify API endpoints and database interactions

The system SHALL test API endpoints with mocked Supabase and actual test database. Integration tests SHALL verify request/response contracts and database state changes.

#### Scenario: Create record endpoint integration test

- **WHEN** testing POST /api/records endpoint
- **THEN** test verifies successful record creation with valid data, proper database storage, and error handling for invalid data

#### Scenario: File upload endpoint integration test

- **WHEN** testing file upload flow
- **THEN** test verifies file successfully uploads to Supabase Storage, metadata saved to database, and proper error handling for storage failures

### Requirement: External services are mocked in tests

The system SHALL mock all external service calls (Supabase Storage, Web Audio API, browser permissions) during testing. Mocks SHALL simulate both success and failure scenarios.

#### Scenario: Supabase calls are mocked

- **WHEN** running tests for database queries or file uploads
- **THEN** tests use mocked Supabase client responding with predetermined success or error responses

#### Scenario: Browser API calls are mocked

- **WHEN** running tests for audio recording (microphone access, Web Audio)
- **THEN** tests use mocked MediaRecorder and browser APIs returning test data

#### Scenario: Mock failures test error handling

- **WHEN** tests configure mocks to return errors
- **THEN** tests verify application handles upload failures, database errors, and permission denials gracefully

### Requirement: CI pipeline runs all tests on pull requests

The system SHALL execute all tests (unit, component, integration) automatically on every pull request using GitHub Actions. Tests MUST pass before merging to main branch.

#### Scenario: Tests run on pull request

- **WHEN** developer pushes code to feature branch and opens pull request
- **THEN** GitHub Actions workflow automatically runs `npm test -- --coverage` and blocks merge if tests fail or coverage drops

#### Scenario: Coverage report is generated

- **WHEN** tests are run in CI
- **THEN** coverage report indicates percentage coverage for each file, failing if below 80% threshold

### Requirement: Test documentation guides developers

The system SHALL include clear documentation on how to run tests locally, debug failing tests, and add new tests. Documentation SHALL include examples of unit, component, and integration tests.

#### Scenario: Developer can run tests locally

- **WHEN** developer needs to verify their changes before pushing
- **THEN** project documentation explains: `npm test` for all tests, `npm test -- --watch` for watch mode, `npm test -- some.test.js` for single file

#### Scenario: Documentation explains test patterns

- **WHEN** developer needs to add a new test
- **THEN** documentation includes example unit test, example component test, and example integration test they can reference
