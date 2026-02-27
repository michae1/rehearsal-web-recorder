"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { RecordsTable, AudioRecord } from "@/components/RecordsTable";
import { SearchBox } from "@/components/SearchBox";
import { DateRangeFilter, DateRange } from "@/components/DateRangeFilter";

interface Pagination {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

const EMPTY_RANGE: DateRange = { from: "", to: "" };

export default function RecordsPage() {
  const [records, setRecords] = useState<AudioRecord[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [dateRange, setDateRange] = useState<DateRange>(EMPTY_RANGE);
  const [isLoading, setIsLoading] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const fetchRecords = useCallback(async () => {
    setIsLoading(true);
    setFetchError(null);
    try {
      const params = new URLSearchParams({ page: String(page) });
      if (search) params.set("search", search);
      if (dateRange.from) params.set("from", `${dateRange.from}T00:00:00.000Z`);
      if (dateRange.to) params.set("to", `${dateRange.to}T23:59:59.999Z`);

      const res = await fetch(`/api/records?${params}`);
      if (res.status === 401) {
        setFetchError(
          "\u0412\u0438 \u043d\u0435 \u0430\u0432\u0442\u043e\u0440\u0438\u0437\u043e\u0432\u0430\u043d\u0456.",
        );
        return;
      }
      if (!res.ok) {
        setFetchError(
          "\u041f\u043e\u043c\u0438\u043b\u043a\u0430 \u0437\u0430\u0432\u0430\u043d\u0442\u0430\u0436\u0435\u043d\u043d\u044f.",
        );
        return;
      }
      const data = (await res.json()) as {
        records: AudioRecord[];
        pagination: Pagination;
      };
      setRecords(data.records);
      setPagination(data.pagination);
    } catch {
      setFetchError(
        "\u041f\u043e\u043c\u0438\u043b\u043a\u0430 \u0437\u0430\u0432\u0430\u043d\u0442\u0430\u0436\u0435\u043d\u043d\u044f.",
      );
    } finally {
      setIsLoading(false);
    }
  }, [page, search, dateRange]);

  useEffect(() => {
    void fetchRecords();
  }, [fetchRecords]);

  async function handleDelete(id: string) {
    const res = await fetch(`/api/records/${id}`, { method: "DELETE" });
    if (!res.ok) throw new Error("Failed to delete recording.");
    setRecords((prev) => prev.filter((r) => r.id !== id));
    if (pagination)
      setPagination({ ...pagination, total: pagination.total - 1 });
  }

  async function handleGetPlaybackUrl(recordId: string): Promise<string> {
    const res = await fetch(`/api/playback/${recordId}`);
    if (!res.ok) throw new Error("Failed to get playback URL");
    const data = (await res.json()) as { signedUrl: string };
    return data.signedUrl;
  }

  async function handleGetDownloadUrl(recordId: string): Promise<string> {
    const res = await fetch(`/api/download/${recordId}`);
    if (!res.ok) throw new Error("Failed to get download URL");
    const data = (await res.json()) as { signedUrl: string };
    return data.signedUrl;
  }

  function handleSearchChange(value: string) {
    setSearch(value);
    setPage(1);
  }

  function handleDateRangeChange(range: DateRange) {
    setDateRange(range);
    setPage(1);
  }

  function handleClearFilters() {
    setDateRange(EMPTY_RANGE);
    setSearch("");
    setPage(1);
  }

  const noResults =
    !isLoading &&
    !fetchError &&
    records.length === 0 &&
    (search !== "" || dateRange.from !== "" || dateRange.to !== "");

  return (
    <div className="flex flex-col min-h-[100dvh] bg-black text-white pb-28">
      <div className="px-4 pt-14 pb-2">
        <h1 className="text-[34px] font-bold text-white tracking-tight leading-tight">
          \u0412\u0441\u0456 \u0437\u0430\u043f\u0438\u0441\u0438
        </h1>
        {pagination && (
          <p className="text-[#8e8e93] text-sm mt-0.5">
            {pagination.total}{" "}
            {pagination.total === 1
              ? "\u0437\u0430\u043f\u0438\u0441"
              : "\u0437\u0430\u043f\u0438\u0441\u0456\u0432"}
          </p>
        )}
      </div>

      <div className="px-4 py-2 flex flex-col gap-2">
        <SearchBox value={search} onChange={handleSearchChange} />
        <DateRangeFilter
          value={dateRange}
          onChange={handleDateRangeChange}
          onClear={handleClearFilters}
        />
      </div>

      {fetchError && (
        <div className="mx-4 mt-2 px-4 py-3 rounded-xl bg-[#1c1c1e]">
          <p className="text-red-400 text-sm">{fetchError}</p>
          <button
            onClick={() => void fetchRecords()}
            className="text-[#0a84ff] text-sm mt-2"
          >
            \u0421\u043f\u0440\u043e\u0431\u0443\u0432\u0430\u0442\u0438
            \u0449\u0435 \u0440\u0430\u0437
          </button>
        </div>
      )}

      {noResults && (
        <div className="text-center py-12 text-[#8e8e93] text-sm px-4">
          \u041d\u0435 \u0437\u043d\u0430\u0439\u0434\u0435\u043d\u043e
          \u0437\u0430\u043f\u0438\u0441\u0456\u0432
        </div>
      )}

      {!fetchError && (
        <div className="mt-2 border-t border-[#2c2c2e]">
          <RecordsTable
            records={records}
            isLoading={isLoading}
            onDelete={handleDelete}
            onGetPlaybackUrl={handleGetPlaybackUrl}
            onGetDownloadUrl={handleGetDownloadUrl}
          />
        </div>
      )}

      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-6 px-4 py-4 text-sm">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1 || isLoading}
            className="text-[#0a84ff] disabled:text-[#8e8e93] disabled:opacity-40"
          >
            \u2190 \u041d\u0430\u0437\u0430\u0434
          </button>
          <span className="text-[#8e8e93]">
            {page} / {pagination.totalPages}
          </span>
          <button
            onClick={() =>
              setPage((p) => Math.min(pagination.totalPages, p + 1))
            }
            disabled={page === pagination.totalPages || isLoading}
            className="text-[#0a84ff] disabled:text-[#8e8e93] disabled:opacity-40"
          >
            \u0414\u0430\u043b\u0456 \u2192
          </button>
        </div>
      )}

      <div className="fixed bottom-0 left-0 right-0 flex flex-col items-center pb-10 pt-4 bg-black border-t border-[#2c2c2e]">
        <Link
          href="/"
          className="w-[72px] h-[72px] rounded-full border-[3px] border-[#3a3a3c] flex items-center justify-center"
          aria-label="New recording"
        >
          <div className="w-[62px] h-[62px] rounded-full bg-red-500" />
        </Link>
      </div>
    </div>
  );
}
