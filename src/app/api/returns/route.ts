import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/server/db";
import { requireAuth } from "@/server/auth";
import { errorResponse } from "@/server/api";
import { createCustomerReturn, createSupplierReturn } from "@/server/services/returnService";
import { invalidateSalesAndInventoryCaches } from "@/server/redis";

const schema = z.object({
  saleBillLineId: z.number().int().positive(),
  qtyReturnedInBaseUnit: z.number().positive(),
  reason: z.string().min(1),
  disposition: z.enum(["back_to_sellable_stock", "damaged_pile"]),
});
const supplierSchema = z.object({
  purchaseBillLineId: z.number().int().positive(),
  qtyReturnedInBaseUnit: z.number().positive(),
  reason: z.string().min(1),
});

export async function GET(request: NextRequest) {
  const authError = requireAuth(request);
  if (authError) return authError;
  return NextResponse.json(await db.return.findMany({ orderBy: { returnDate: "desc" } }));
}

export async function POST(request: NextRequest) {
  const authError = requireAuth(request);
  if (authError) return authError;
  const body = await request.json().catch(() => null);
  const supplier = supplierSchema.safeParse(body);
  if (supplier.success) {
    try {
      const entry = await createSupplierReturn(supplier.data);
      await invalidateSalesAndInventoryCaches("supplier_return_created");
      return NextResponse.json(entry, { status: 201 });
    } catch (error) { return errorResponse(error); }
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: true, message: parsed.error.message }, { status: 400 });
  try {
    const entry = await createCustomerReturn(parsed.data);
    await invalidateSalesAndInventoryCaches("customer_return_created");
    return NextResponse.json(entry, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
