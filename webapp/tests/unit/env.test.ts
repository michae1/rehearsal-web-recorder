import { validateEnv } from "@/lib/env";

describe("validateEnv", () => {
  const REQUIRED_KEYS = ["SUPABASE_URL", "SUPABASE_ANON_KEY", "DATABASE_URL"];

  // Store original values to restore after each test
  let savedEnv: Partial<Record<string, string>>;

  beforeEach(() => {
    savedEnv = {};
    REQUIRED_KEYS.forEach((k) => {
      savedEnv[k] = process.env[k];
    });
  });

  afterEach(() => {
    REQUIRED_KEYS.forEach((k) => {
      if (savedEnv[k] === undefined) {
        delete process.env[k];
      } else {
        process.env[k] = savedEnv[k];
      }
    });
  });

  it("returns all required values when all env vars are set", () => {
    process.env.SUPABASE_URL = "https://example.supabase.co";
    process.env.SUPABASE_ANON_KEY = "anon-key-123";
    process.env.DATABASE_URL = "postgresql://localhost:5432/test";

    const env = validateEnv();

    expect(env.SUPABASE_URL).toBe("https://example.supabase.co");
    expect(env.SUPABASE_ANON_KEY).toBe("anon-key-123");
    expect(env.DATABASE_URL).toBe("postgresql://localhost:5432/test");
  });

  it("throws when SUPABASE_URL is missing", () => {
    process.env.SUPABASE_ANON_KEY = "anon-key-123";
    process.env.DATABASE_URL = "postgresql://localhost:5432/test";
    delete process.env.SUPABASE_URL;

    expect(() => validateEnv()).toThrow(/SUPABASE_URL/);
  });

  it("throws when SUPABASE_ANON_KEY is missing", () => {
    process.env.SUPABASE_URL = "https://example.supabase.co";
    process.env.DATABASE_URL = "postgresql://localhost:5432/test";
    delete process.env.SUPABASE_ANON_KEY;

    expect(() => validateEnv()).toThrow(/SUPABASE_ANON_KEY/);
  });

  it("throws when DATABASE_URL is missing", () => {
    process.env.SUPABASE_URL = "https://example.supabase.co";
    process.env.SUPABASE_ANON_KEY = "anon-key-123";
    delete process.env.DATABASE_URL;

    expect(() => validateEnv()).toThrow(/DATABASE_URL/);
  });

  it("includes all missing keys in the error message", () => {
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_ANON_KEY;
    delete process.env.DATABASE_URL;

    expect(() => validateEnv()).toThrow(
      /SUPABASE_URL.*SUPABASE_ANON_KEY.*DATABASE_URL/,
    );
  });
});
