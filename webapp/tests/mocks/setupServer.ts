import { server } from "./server";

/**
 * Call inside a describe block to wire up MSW for integration tests.
 */
export function useMockServer() {
  beforeAll(() => server.listen({ onUnhandledRequest: "warn" }));
  afterEach(() => server.resetHandlers());
  afterAll(() => server.close());
}
