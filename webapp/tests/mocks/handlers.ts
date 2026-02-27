import { http, HttpResponse } from "msw";

export const mockRecords = [
  {
    id: "record-1",
    userId: "user-123",
    filename: "meeting.wav",
    duration: 120_000,
    storagePath: "recordings/meeting.wav",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

export const handlers = [
  http.get("/api/records", () =>
    HttpResponse.json({
      records: mockRecords,
      pagination: {
        page: 1,
        pageSize: 10,
        total: mockRecords.length,
        totalPages: 1,
      },
    }),
  ),

  http.post("/api/upload", () =>
    HttpResponse.json(
      {
        storagePath: "recordings/mock.wav",
        filename: "recording.wav",
        signedUrl: "https://storage.example.com/mock.wav",
      },
      { status: 201 },
    ),
  ),

  http.get("/api/playback/:recordId", () =>
    HttpResponse.json({
      signedUrl: "https://storage.example.com/mock.wav",
      expiresIn: 3600,
      recordId: "record-1",
    }),
  ),

  http.delete(
    "/api/records/:id",
    () => new HttpResponse(null, { status: 204 }),
  ),
];
