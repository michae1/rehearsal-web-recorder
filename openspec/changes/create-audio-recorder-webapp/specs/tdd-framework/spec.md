## ADDED Requirements

### Requirement: Project has unit tests for all utility functions

The system SHALL include unit tests for all pure functions including audio encoding, URL parsing, and data transformations. Tests SHALL be written before or alongside implementation using Jest. Coverage SHOULD reach minimum 80%.

#### Scenario: Audio utility functions have unit tests

- **WHEN** reviewing audio-recording utilities (WAV encoding, buffer validation)
- **THEN** each function has at least one positive test case and one error case

#### Scenario: Helper function test covers edge cases

- **WHEN** utility function processes edge case input (empty array, null, very large numbers)
- **THEN** test explicitly covers that edge case with expected output

#### Scenario: Coverage report generated

- **WHEN** running `npm test -- --coverage`
- **THEN** coverage report shows minimum 80% coverage for all source files

### Requirement: API endpoints have integration tests

The system SHALL include integration tests for all API endpoints (create record, list records, delete record, upload file). Tests SHALL use test database isolated from production. Each endpoint test SHALL verify both success and error paths.

#### Scenario: Create record endpoint is tested

- **WHEN** running integration tests
- **THEN** POST /api/records test includes: successful creation with valid data, failure with missing fields, failure with invalid userId

#### Scenario: List records endpoint is tested

- **WHEN** running integration tests
- **THEN** GET /api/records test includes: success with user's own records, empty list for new user, error when database unavailable

#### Scenario: Delete record endpoint is tested

- **WHEN** running integration tests
- **THEN** DELETE /api/records/{id} test includes: successful deletion, 404 for non-existent record, 403 for unauthorized user

### Requirement: React components have component tests

The system SHALL include component tests for all React UI components using React Testing Library. Tests SHALL verify user interactions (clicks, form input) and rendered output without testing implementation details.

#### Scenario: Recording button component is tested

- **WHEN** running component tests
- **THEN** RecordButton test verifies: button renders, clicking triggers recording start, disabled state shows correctly

#### Scenario: Records list component is tested

- **WHEN** running component tests
- **THEN** RecordsList test verifies: renders table with data, shows empty message when no data, delete button appears

#### Scenario: Audio player component is tested

- **WHEN** running component tests
- **THEN** AudioPlayer test verifies: play/pause buttons work, volume slider updates, seekbar updates on click

### Requirement: End-to-end tests verify complete user workflows

The system SHALL include end-to-end (E2E) tests using Playwright or Cypress that verify complete user scenarios (record → upload → view → play → delete). Tests SHALL run against deployed application or local test server.

#### Scenario: Complete recording workflow E2E test

- **WHEN** running E2E tests
- **THEN** test verifies: record audio → click upload → file appears in list → click play → audio plays → click delete → file removed

#### Scenario: Error handling E2E test

- **WHEN** running E2E tests with simulated network failure
- **THEN** test verifies: upload fails gracefully with error message, retry button appears, user can retry successfully

### Requirement: Database tests verify schema and query correctness

The system SHALL include tests for Prisma models and database queries. Tests SHALL use test database or in-memory database to verify schema constraints and query logic without affecting production data.

#### Scenario: Audio record model is tested

- **WHEN** running database tests
- **THEN** test verifies: creating record with all required fields succeeds, missing fields fail, duplicate entries are handled

#### Scenario: Query with filters is tested

- **WHEN** running database tests
- **THEN** test verifies: query filters by date range correctly, sorting by timestamp works, pagination returns correct records

### Requirement: Tests are automated in CI/CD pipeline

The system SHALL run all tests (unit, integration, component, E2E) automatically on every code push using GitHub Actions or similar CI service. Tests MUST pass before merging to main branch.

#### Scenario: Tests run on pull request

- **WHEN** developer pushes code to feature branch and opens pull request
- **THEN** CI pipeline automatically runs all tests and blocks merge if any tests fail

#### Scenario: Failed test prevents merge

- **WHEN** a test fails in CI pipeline
- **THEN** pull request shows failed status and merge button is disabled until tests pass

### Requirement: Test documentation and debugging support

The system SHALL include clear test output, skipped test indicators, and debugging guidance. Failed tests SHALL display actual vs expected output clearly. Tests SHALL include comments for complex test logic.

#### Scenario: Failed test output is clear

- **WHEN** a test fails
- **THEN** test output shows test name, expected result, actual result, and stack trace with clear diffs

#### Scenario: Debugging instructions are available

- **WHEN** developer needs to debug a failing test
- **THEN** project documentation includes: how to run tests in watch mode, how to run single test file, how to debug with VSCode debugger
