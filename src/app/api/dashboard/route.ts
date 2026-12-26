import { NextRequest } from "next/server";
import { db } from "@/server/db";
import { requireAuth } from "@/server/auth";
import { CACHE_KEYS, jsonWithCacheHeaders, withCache } from "@/server/redis";

export async function GET(request: NextRequest) {
  const authError = requireAuth(request);
  if (authError) return authError;

  const result = await withCache(CACHE_KEYS.DASHBOARD_STATS, async () => {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const [activeItems, todaySales, customers, suppliers, unreadNotificationsCount] =
      await Promise.all([
        db.item.findMany({
          where: { isActive: true },
          include: { units: true, category: true },
          orderBy: [{ qtyInBaseUnit: "asc" }, { name: "asc" }],
        }),
        db.saleBill.findMany({
          where: { cancelled: false, billDate: { gte: todayStart } },
          select: { id: true, totalAmount: true },
        }),
        db.customer.findMany({
          where: { khataBalance: { gt: 0 } },
          select: { khataBalance: true },
        }),
        db.supplier.findMany({
          where: { payableBalance: { gt: 0 } },
          select: { payableBalance: true },
        }),
        db.appNotification.count({ where: { isRead: false } }),
      ]);

    const lowStockItems = activeItems.filter(
      (item) => item.qtyInBaseUnit <= item.lowStockThreshold
    );

    return {
      todaySalesTotal: todaySales.reduce((sum, bill) => sum + bill.totalAmount, 0),
      todaySalesCount: todaySales.length,
      totalActiveProducts: activeItems.length,
      lowStockCount: lowStockItems.length,
      lowStockItems,
      inventoryValuation: activeItems.reduce(
        (sum, item) => sum + item.qtyInBaseUnit * (item.costPerBaseUnit ?? 0),
        0
      ),
      totalReceivable: customers.reduce((sum, c) => sum + c.khataBalance, 0),
      totalPayable: suppliers.reduce((sum, s) => sum + s.payableBalance, 0),
      unreadNotificationsCount,
      generatedAt: new Date().toISOString(),
    };
  });

  return jsonWithCacheHeaders(result);
}
