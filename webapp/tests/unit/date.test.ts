import { formatDate, formatDateTime, formatDuration } from "@/lib/utils/date";

describe("formatDuration", () => {
  it("formats 0 ms as 00:00", () => {
    expect(formatDuration(0)).toBe("00:00");
  });

  it("formats negative values as 00:00", () => {
    expect(formatDuration(-1000)).toBe("00:00");
  });

  it("formats 30 seconds correctly", () => {
    expect(formatDuration(30_000)).toBe("00:30");
  });

  it("formats 1 minute exactly", () => {
    expect(formatDuration(60_000)).toBe("01:00");
  });

  it("formats 1 minute 30 seconds", () => {
    expect(formatDuration(90_000)).toBe("01:30");
  });

  it("formats 10 minutes", () => {
    expect(formatDuration(600_000)).toBe("10:00");
  });

  it("pads single-digit minutes and seconds with zeros", () => {
    expect(formatDuration(5_009)).toBe("00:05");
  });

  it("truncates sub-second precision (does not round up)", () => {
    expect(formatDuration(59_999)).toBe("00:59");
  });
});

describe("formatDate", () => {
  it("formats a valid ISO date string", () => {
    const result = formatDate("2026-02-26T00:00:00.000Z");
    // Result is locale-dependent; just ensure it contains the year and is not an error
    expect(result).toContain("2026");
    expect(result).not.toBe("Invalid date");
  });

  it("returns 'Invalid date' for bad input", () => {
    expect(formatDate("not-a-date")).toBe("Invalid date");
  });

  it("returns 'Invalid date' for empty string", () => {
    expect(formatDate("")).toBe("Invalid date");
  });
});

describe("formatDateTime", () => {
  it("formats a valid ISO date-time string", () => {
    const result = formatDateTime("2026-02-26T14:30:00.000Z");
    expect(result).toContain("2026");
    expect(result).not.toBe("Invalid date");
  });

  it("returns 'Invalid date' for bad input", () => {
    expect(formatDateTime("bad-value")).toBe("Invalid date");
  });
});
