import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { err } from "@/lib/api-helpers";
import { getAuthenticatedUser } from "@/lib/auth";

const PAGE_SIZE = 10;

// ────────────────────────────────────────────────────────────
// GET /api/records
// Query params: page (1-based), search, from, to
// ────────────────────────────────────────────────────────────
const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  search: z.string().optional(),
  from: z.string().datetime({ offset: true }).optional(),
  to: z.string().datetime({ offset: true }).optional(),
});

export async function GET(req: NextRequest) {
  const user = await getAuthenticatedUser(req);
  if (!user) return err.unauthorized();

  const parsed = listQuerySchema.safeParse(
    Object.fromEntries(req.nextUrl.searchParams),
  );
  if (!parsed.success)
    return err.badRequest("Invalid query parameters", parsed.error.flatten());

  const { page, search, from, to } = parsed.data;

  const where = {
    userId: user.id,
    ...(search
      ? { filename: { contains: search, mode: "insensitive" as const } }
      : {}),
    ...(from || to
      ? {
          createdAt: {
            ...(from ? { gte: new Date(from) } : {}),
            ...(to ? { lte: new Date(to) } : {}),
          },
        }
      : {}),
  };

  const [total, records] = await Promise.all([
    prisma.audioRecord.count({ where }),
    prisma.audioRecord.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ]);

  return NextResponse.json({
    records,
    pagination: {
      page,
      pageSize: PAGE_SIZE,
      total,
      totalPages: Math.ceil(total / PAGE_SIZE),
    },
  });
}

// ────────────────────────────────────────────────────────────
// POST /api/records
// Body: { filename, duration, storagePath }
// ────────────────────────────────────────────────────────────
const createBodySchema = z.object({
  filename: z.string().min(1).max(255),
  duration: z.number().int().min(0),
  storagePath: z.string().min(1),
});

export async function POST(req: NextRequest) {
  const user = await getAuthenticatedUser(req);
  if (!user) return err.unauthorized();

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return err.badRequest("Invalid JSON body");
  }

  const parsed = createBodySchema.safeParse(body);
  if (!parsed.success)
    return err.badRequest("Validation failed", parsed.error.flatten());

  const { filename, duration, storagePath } = parsed.data;

  const record = await prisma.audioRecord.create({
    data: { userId: user.id, filename, duration, storagePath },
  });

  return NextResponse.json(record, { status: 201 });
}
