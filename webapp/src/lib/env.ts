const REQUIRED_ENV_KEYS = [
  "SUPABASE_URL",
  "SUPABASE_ANON_KEY",
  "DATABASE_URL",
] as const;

type EnvKey = (typeof REQUIRED_ENV_KEYS)[number];

type RequiredEnv = Record<EnvKey, string>;

export function validateEnv(): RequiredEnv {
  const missing = REQUIRED_ENV_KEYS.filter((key) => !process.env[key]);

  if (missing.length) {
    throw new Error(
      `Missing environment variables: ${missing.join(", ")}. ` +
        "Please configure them in .env.local before starting the app.",
    );
  }

  return REQUIRED_ENV_KEYS.reduce<RequiredEnv>((acc, key) => {
    acc[key] = process.env[key]!;
    return acc;
  }, {} as RequiredEnv);
}
