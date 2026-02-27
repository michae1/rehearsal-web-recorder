/** @jest-environment node */

/**
 * Integration tests for GET /api/records and POST /api/records
 */

import { NextRequest } from "next/server";

// ─── Mock dependencies ──────────────────────────────────────────────────────

const mockFindMany = jest.fn();
const mockCount = jest.fn();
const mockCreate = jest.fn();

jest.mock("@/lib/prisma", () => ({
  prisma: {
    audioRecord: {
      findMany: (...args: unknown[]) => mockFindMany(...args),
      count: (...args: unknown[]) => mockCount(...args),
      create: (...args: unknown[]) => mockCreate(...args),
    },
  },
}));

jest.mock("@/lib/auth", () => ({
  getAuthenticatedUser: jest.fn(async () => ({
    id: "user-123",
    email: "test@example.com",
  })),
}));

// Must import AFTER mocks are defined
import { GET, POST } from "@/app/api/records/route";
import { getAuthenticatedUser } from "@/lib/auth";

// ─── Helpers ────────────────────────────────────────────────────────────────

function makeRequest(method: string, url: string, body?: unknown): NextRequest {
  const init: {
    method: string;
    body?: string;
    headers?: Record<string, string>;
  } = { method };
  if (body !== undefined) {
    init.body = JSON.stringify(body);
    init.headers = { "content-type": "application/json" };
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return new NextRequest(url, init as any);
}

const baseRecord = {
  id: "rec-1",
  userId: "user-123",
  filename: "test.wav",
  duration: 60000,
  storagePath: "recordings/test.wav",
  createdAt: new Date("2026-01-01T00:00:00Z"),
  updatedAt: new Date("2026-01-01T00:00:00Z"),
};

// ─── GET /api/records ────────────────────────────────────────────────────────

describe("GET /api/records", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (getAuthenticatedUser as jest.Mock).mockResolvedValue({ id: "user-123" });
    mockCount.mockResolvedValue(1);
    mockFindMany.mockResolvedValue([baseRecord]);
  });

  it("returns 200 with paginated records", async () => {
    const req = makeRequest("GET", "http://localhost/api/records");
    const res = await GET(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.records).toHaveLength(1);
    expect(json.pagination.page).toBe(1);
    expect(json.pagination.total).toBe(1);
  });

  it("passes search filter to prisma query", async () => {
    mockCount.mockResolvedValue(0);
    mockFindMany.mockResolvedValue([]);
    const req = makeRequest(
      "GET",
      "http://localhost/api/records?search=meeting",
    );
    await GET(req);
    expect(mockFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          filename: expect.objectContaining({ contains: "meeting" }),
        }),
      }),
    );
  });

  it("returns 401 when user is not authenticated", async () => {
    (getAuthenticatedUser as jest.Mock).mockResolvedValue(null);
    const req = makeRequest("GET", "http://localhost/api/records");
    const res = await GET(req);
    expect(res.status).toBe(401);
  });

  it("returns 400 for invalid page param", async () => {
    const req = makeRequest("GET", "http://localhost/api/records?page=0");
    const res = await GET(req);
    expect(res.status).toBe(400);
  });
});

// ─── POST /api/records ───────────────────────────────────────────────────────

describe("POST /api/records", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (getAuthenticatedUser as jest.Mock).mockResolvedValue({ id: "user-123" });
    mockCreate.mockResolvedValue(baseRecord);
  });

  it("creates a record and returns 201", async () => {
    const req = makeRequest("POST", "http://localhost/api/records", {
      filename: "test.wav",
      duration: 60000,
      storagePath: "recordings/test.wav",
    });
    const res = await POST(req);
    expect(res.status).toBe(201);
    const json = await res.json();
    expect(json.id).toBe("rec-1");
  });

  it("returns 400 when filename is missing", async () => {
    const req = makeRequest("POST", "http://localhost/api/records", {
      duration: 60000,
      storagePath: "recordings/test.wav",
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("returns 400 for invalid JSON body", async () => {
    const req = new NextRequest("http://localhost/api/records", {
      method: "POST",
      body: "not-json",
      headers: { "content-type": "application/json" },
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("returns 401 when user is not authenticated", async () => {
    (getAuthenticatedUser as jest.Mock).mockResolvedValue(null);
    const req = makeRequest("POST", "http://localhost/api/records", {
      filename: "test.wav",
      duration: 60000,
      storagePath: "recordings/test.wav",
    });
    const res = await POST(req);
    expect(res.status).toBe(401);
  });
});
