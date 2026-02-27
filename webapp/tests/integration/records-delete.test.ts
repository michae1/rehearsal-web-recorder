/** @jest-environment node */

/**
 * Integration test for DELETE /api/records/[id]
 */

import { NextRequest } from "next/server";

// ─── Mock dependencies ──────────────────────────────────────────────────────

const mockFindUnique = jest.fn();
const mockDelete = jest.fn();

jest.mock("@/lib/prisma", () => ({
  prisma: {
    audioRecord: {
      findUnique: (...args: unknown[]) => mockFindUnique(...args),
      delete: (...args: unknown[]) => mockDelete(...args),
    },
  },
}));

const mockStorageRemove = jest.fn();

jest.mock("@/lib/supabase", () => ({
  createSupabaseAdminClient: () => ({
    storage: {
      from: () => ({
        remove: (...args: unknown[]) => mockStorageRemove(...args),
      }),
    },
  }),
  extractBearerToken: jest.requireActual("@/lib/supabase").extractBearerToken,
}));

jest.mock("@/lib/auth", () => ({
  getAuthenticatedUser: jest.fn(async () => ({ id: "user-123" })),
}));

import { DELETE } from "@/app/api/records/[id]/route";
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

function makeDeleteRequest(
  id: string,
): [NextRequest, { params: Promise<{ id: string }> }] {
  const req = new NextRequest(`http://localhost/api/records/${id}`, {
    method: "DELETE",
  });
  const params = Promise.resolve({ id });
  return [req, { params }];
}

// ─── Tests ───────────────────────────────────────────────────────────────────

describe("DELETE /api/records/[id]", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (getAuthenticatedUser as jest.Mock).mockResolvedValue({ id: "user-123" });
    mockFindUnique.mockResolvedValue(baseRecord);
    mockStorageRemove.mockResolvedValue({ data: null, error: null });
    mockDelete.mockResolvedValue(baseRecord);
  });

  it("deletes record and returns 204", async () => {
    const [req, context] = makeDeleteRequest("rec-1");
    const res = await DELETE(req, context);
    expect(res.status).toBe(204);
    expect(mockStorageRemove).toHaveBeenCalled();
    expect(mockDelete).toHaveBeenCalledWith({ where: { id: "rec-1" } });
  });

  it("returns 404 when record does not exist", async () => {
    mockFindUnique.mockResolvedValue(null);
    const [req, context] = makeDeleteRequest("no-such-id");
    const res = await DELETE(req, context);
    expect(res.status).toBe(404);
  });

  it("returns 404 when record belongs to different user", async () => {
    mockFindUnique.mockResolvedValue({ ...baseRecord, userId: "other-user" });
    const [req, context] = makeDeleteRequest("rec-1");
    const res = await DELETE(req, context);
    expect(res.status).toBe(404);
  });

  it("returns 500 when storage deletion fails", async () => {
    mockStorageRemove.mockResolvedValue({
      data: null,
      error: { message: "network error" },
    });
    const [req, context] = makeDeleteRequest("rec-1");
    const res = await DELETE(req, context);
    expect(res.status).toBe(500);
    const json = await res.json();
    expect(json.error).toMatch(/Failed to delete/i);
  });

  it("returns 401 when user is not authenticated", async () => {
    (getAuthenticatedUser as jest.Mock).mockResolvedValue(null);
    const [req, context] = makeDeleteRequest("rec-1");
    const res = await DELETE(req, context);
    expect(res.status).toBe(401);
  });
});
