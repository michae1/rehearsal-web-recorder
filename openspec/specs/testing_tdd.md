# Testing & TDD Guidance

This project will adopt Test-Driven Development (TDD) for future feature work in the `webapp/` codebase. The purpose of this document is to set the baseline developer workflow, tooling, and expectations.

Goals

- Fast, deterministic unit tests for UI and server logic.
- Use mocks for external services (Supabase, browser APIs).
- Make tests part of the CI pipeline; require passing tests before merging.

Tooling

- Vitest + Testing Library + jsdom for unit/component tests.
- MSW for HTTP/network mocking.
- Use `vitest --coverage` to track coverage and highlight untested areas.

Workflow (TDD)

1. Write a failing test that expresses the expected behavior.
2. Implement the minimal code to make the test pass.
3. Refactor the code while keeping tests green.
4. Add integration tests (MSW) for network interactions if needed.

Practices

- Extract side-effectful logic (Supabase calls, file uploads) into small modules that are easy to mock and test.
- Keep UI components presentational and drive behavior through props where possible.
- Prefer small, focused tests over large brittle scenarios.

CI

- Add a CI job (GitHub Actions) that runs `npm ci` and `npm run test -- --coverage` on pull requests.

Notes

- Edge functions and runtime-specific code should be wrapped behind testable helpers; avoid relying on the Edge runtime in unit tests.
- Update this doc when tooling or workflow changes.
