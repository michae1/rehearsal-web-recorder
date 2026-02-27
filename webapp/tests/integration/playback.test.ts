/** @jest-environment node */

/**
 * Integration test for GET /api/playback/[recordId]
 */

import { NextRequest } from "next/server";

// ─── Mock dependencies ──────────────────────────────────────────────────────

const mockFindUnique = jest.fn();

jest.mock("@/lib/prisma", () => ({
  prisma: {
    audioRecord: {
      findUnique: (...args: unknown[]) => mockFindUnique(...args),
    },
  },
}));

const mockCreateSignedUrl = jest.fn();

jest.mock("@/lib/supabase", () => ({
  createSupabaseAdminClient: () => ({
    storage: {
      from: () => ({
        createSignedUrl: (...args: unknown[]) => mockCreateSignedUrl(...args),
      }),
    },
  }),
}));

jest.mock("@/lib/auth", () => ({
  getAuthenticatedUser: jest.fn(async () => ({ id: "user-123" })),
}));

import { GET } from "@/app/api/playback/[recordId]/route";
import { getAuthenticatedUser } from "@/lib/auth";

// ─── Helpers ────────────────────────────────────────────────────────────────

const baseRecord = {
  id: "rec-1",
  userId: "user-123",
  filename: "test.wav",
  duration: 60000,
  storagePath: "recordings/test.wav",
  createdAt: new Date("2026-01-01T00:00:00Z"),
  updatedAt: new Date("2026-01-01T00:00:00Z"),
};

function makeGetRequest(
  recordId: string,
): [NextRequest, { params: Promise<{ recordId: string }> }] {
  const req = new NextRequest(`http://localhost/api/playback/${recordId}`);
  const params = Promise.resolve({ recordId });
  return [req, { params }];
}

// ─── Tests ───────────────────────────────────────────────────────────────────

describe("GET /api/playback/[recordId]", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (getAuthenticatedUser as jest.Mock).mockResolvedValue({ id: "user-123" });
    mockFindUnique.mockResolvedValue(baseRecord);
    mockCreateSignedUrl.mockResolvedValue({
      data: { signedUrl: "https://storage.example.com/signed.wav" },
      error: null,
    });
  });

  it("returns 200 with a signed URL", async () => {
    const [req, context] = makeGetRequest("rec-1");
    const res = await GET(req, context);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.signedUrl).toBe("https://storage.example.com/signed.wav");
    expect(json.expiresIn).toBe(3600);
  });

  it("returns 404 when record does not exist", async () => {
    mockFindUnique.mockResolvedValue(null);
    const [req, context] = makeGetRequest("no-such-id");
    const res = await GET(req, context);
    expect(res.status).toBe(404);
  });

  it("returns 404 when record belongs to different user", async () => {
    mockFindUnique.mockResolvedValue({ ...baseRecord, userId: "other-user" });
    const [req, context] = makeGetRequest("rec-1");
    const res = await GET(req, context);
    expect(res.status).toBe(404);
  });

  it("returns 404 when file is missing from storage", async () => {
    mockCreateSignedUrl.mockResolvedValue({
      data: null,
      error: { message: "Object not found" },
    });
    const [req, context] = makeGetRequest("rec-1");
    const res = await GET(req, context);
    expect(res.status).toBe(404);
    const json = await res.json();
    expect(json.error).toMatch(/not found in storage/i);
  });

  it("returns 500 when signed URL generation fails", async () => {
    mockCreateSignedUrl.mockResolvedValue({
      data: null,
      error: { message: "Internal server error" },
    });
    const [req, context] = makeGetRequest("rec-1");
    const res = await GET(req, context);
    expect(res.status).toBe(500);
  });

  it("returns 401 when user is not authenticated", async () => {
    (getAuthenticatedUser as jest.Mock).mockResolvedValue(null);
    const [req, context] = makeGetRequest("rec-1");
    const res = await GET(req, context);
    expect(res.status).toBe(401);
  });
});
