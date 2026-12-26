import { NextRequest, NextResponse } from "next/server";
import { db } from "@/server/db";
import { requireAuth } from "@/server/auth";
import { CACHE_KEYS, jsonWithCacheHeaders, withCache } from "@/server/redis";

const range = (request: NextRequest) => {
  const url = new URL(request.url);
  const from = url.searchParams.get("from");
  const to = url.searchParams.get("to");
  const endOfDay = (value: string) => {
    const date = new Date(value);
    date.setHours(23, 59, 59, 999);
    return date;
  };
  return {
    ...(from ? { gte: new Date(from) } : {}),
    ...(to ? { lte: endOfDay(to) } : {}),
  };
};

export async function GET(request: NextRequest) {
  const authError = requireAuth(request);
  if (authError) return authError;
  const url = new URL(request.url);
  const kind = url.searchParams.get("kind") ?? "sales";
  const hasDateFilter = Boolean(url.searchParams.get("from") || url.searchParams.get("to"));
  const dates = range(request);

  if (kind === "sales") {
    const fetchSalesReport = async () => {
      const bills = await db.saleBill.findMany({ where: { billDate: dates }, include: { lines: true }, orderBy: { billDate: "desc" } });
      const lineIds = bills.flatMap((bill) => bill.lines.map((line) => line.id));
      const returns = lineIds.length
        ? await db.return.findMany({ where: { saleBillLineId: { in: lineIds } } })
        : [];
      const refundByLine = new Map<number, number>();
      for (const entry of returns) {
        if (!entry.saleBillLineId) continue;
        refundByLine.set(entry.saleBillLineId, (refundByLine.get(entry.saleBillLineId) ?? 0) + entry.refundAmount);
      }
      const total = bills
        .filter((bill) => !bill.cancelled)
        .flatMap((bill) => bill.lines)
        .reduce((sum, line) => sum + (line.lineTotal - (refundByLine.get(line.id) ?? 0)), 0);
      return { kind, bills, total };
    };
    if (!hasDateFilter) {
      return jsonWithCacheHeaders(await withCache(CACHE_KEYS.REPORT_SALES, fetchSalesReport));
    }
    return NextResponse.json(await fetchSalesReport());
  }
  if (kind === "stock") {
    const fetchStockReport = async () => {
      const [items, movements] = await Promise.all([
        db.item.findMany({ where: { isActive: true }, include: { units: true, category: true } }),
        db.inventoryMovement.findMany({ where: { createdAt: dates }, orderBy: { createdAt: "asc" } }),
      ]);
      return { kind, items, movements, valuation: items.reduce((sum, item) => sum + item.qtyInBaseUnit * (item.costPerBaseUnit ?? 0), 0) };
    };
    if (!hasDateFilter) {
      return jsonWithCacheHeaders(await withCache(CACHE_KEYS.REPORT_STOCK, fetchStockReport));
    }
    return NextResponse.json(await fetchStockReport());
  }
  if (kind === "udhaar") {
    const fetchUdhaarReport = async () => {
      const [customers, suppliers, transactions] = await Promise.all([
        db.customer.findMany({ orderBy: { name: "asc" } }),
        db.supplier.findMany({ orderBy: { name: "asc" } }),
        db.khataTransaction.findMany({ where: { transactionDate: dates }, orderBy: { transactionDate: "asc" } }),
      ]);
      return { kind, customers, suppliers, transactions };
    };
    if (!hasDateFilter) {
      return jsonWithCacheHeaders(await withCache(CACHE_KEYS.REPORT_UDHAAR, fetchUdhaarReport));
    }
    return NextResponse.json(await fetchUdhaarReport());
  }
  if (kind === "profit") {
    const fetchProfitReport = async () => {
      const bills = await db.saleBill.findMany({ where: { billDate: dates }, include: { lines: true } });
      const lineIds = bills.flatMap((bill) => bill.lines.map((line) => line.id));
      const returns = lineIds.length
        ? await db.return.findMany({ where: { saleBillLineId: { in: lineIds } } })
        : [];
      const refundByLine = new Map<number, number>();
      for (const entry of returns) {
        if (!entry.saleBillLineId) continue;
        refundByLine.set(entry.saleBillLineId, (refundByLine.get(entry.saleBillLineId) ?? 0) + entry.refundAmount);
      }
      const rows = bills.filter((b) => !b.cancelled).flatMap((bill) => bill.lines.map((line) => ({
        billId: bill.id,
        lineId: line.id,
        revenue: line.lineTotal - (refundByLine.get(line.id) ?? 0),
        cogs: line.qtyInBaseUnit * (line.costSnapshot ?? 0),
        estimated: line.isEstimatedWeight,
      })));
      return { kind, rows, revenue: rows.reduce((s, r) => s + r.revenue, 0), grossProfit: rows.reduce((s, r) => s + r.revenue - r.cogs, 0), estimated: rows.some((r) => r.estimated) };
    };
    if (!hasDateFilter) {
      return jsonWithCacheHeaders(await withCache(CACHE_KEYS.REPORT_PROFIT, fetchProfitReport));
    }
    return NextResponse.json(await fetchProfitReport());
  }
  return NextResponse.json({ error: true, message: "Unknown report kind" }, { status: 400 });
}
