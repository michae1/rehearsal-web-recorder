import { NextResponse } from "next/server";

export type ApiError = { error: string; details?: unknown };

export function jsonError(message: string, status: number, details?: unknown) {
  const body: ApiError = { error: message };
  if (details !== undefined) body.details = details;
  return NextResponse.json(body, { status });
}

export const err = {
  badRequest: (msg: string, details?: unknown) => jsonError(msg, 400, details),
  unauthorized: () => jsonError("Unauthorized", 401),
  notFound: (msg = "Not found") => jsonError(msg, 404),
  internal: (msg = "Internal server error") => jsonError(msg, 500),
};
