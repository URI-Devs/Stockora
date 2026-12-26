import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/server/auth";
import { errorResponse } from "@/server/api";
import { syncItem } from "@/server/services/itemService";
import { invalidateInventoryCaches } from "@/server/redis";

const schema = z.object({
  syncUuid: z.string().uuid(),
  serverId: z.number().int().positive().optional(),
  categoryId: z.number().int().positive(),
  name: z.string().trim().min(1),
  urduName: z.string().optional(),
  skuCode: z.string().optional(),
  brand: z.string().optional(),
  specification: z.string().optional(),
  notes: z.string().optional(),
  baseUnitName: z.string().trim().min(1),
  pricePerBaseUnit: z.number().nonnegative(),
  costPerBaseUnit: z.number().nonnegative().optional(),
  lowStockThreshold: z.number().nonnegative(),
  saleMode: z.enum(["QTY", "PACK", "WEIGHT", "AMOUNT_EST"]).optional(),
  fractionalPackAllowed: z.boolean().optional(),
  icon: z.string().optional(),
  photoUrl: z.string().optional(),
  initialQtyInBaseUnit: z.number().nonnegative().optional(),
  isActive: z.boolean().optional(),
  units: z.array(z.object({
    syncUuid: z.string().uuid(),
    serverId: z.number().int().positive().optional(),
    unitName: z.string().trim().min(1),
    conversionToBase: z.number().positive(),
    isBaseUnit: z.boolean(),
  })).min(1),
});

export async function POST(request: NextRequest) {
  const authError = requireAuth(request);
  if (authError) return authError;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: true, message: parsed.error.message }, { status: 400 });
  }
  try {
    const synced = await syncItem(parsed.data);
    await invalidateInventoryCaches("item_synced");
    return NextResponse.json(synced);
  } catch (error) {
    return errorResponse(error);
  }
}
