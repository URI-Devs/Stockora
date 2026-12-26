import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/server/db";
import { requireAuth } from "@/server/auth";
import { errorResponse } from "@/server/api";
import { ServiceError } from "@/server/services/shared";
import { invalidateInventoryCaches } from "@/server/redis";

const schema = z.object({
  syncUuid: z.string().uuid(),
  serverId: z.number().int().positive().optional(),
  name: z.string().trim().min(1),
  urduName: z.string().optional(),
  icon: z.string().optional(),
  parentCategoryId: z.number().int().positive().nullable().optional(),
});

export async function POST(request: NextRequest) {
  const authError = requireAuth(request);
  if (authError) return authError;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: true, message: parsed.error.message }, { status: 400 });
  }
  try {
    const category = await db.$transaction(async (tx) => {
      let existing = await tx.category.findUnique({ where: { syncUuid: parsed.data.syncUuid } });
      if (!existing && parsed.data.serverId) {
        existing = await tx.category.findUnique({ where: { id: parsed.data.serverId } });
      }
      if (existing?.syncUuid && existing.syncUuid !== parsed.data.syncUuid) {
        throw new ServiceError("Server category id belongs to a different category", 409);
      }
      if (existing) {
        return tx.category.update({
          where: { id: existing.id },
          data: {
            syncUuid: parsed.data.syncUuid,
            name: parsed.data.name,
            urduName: parsed.data.urduName,
            icon: parsed.data.icon ?? "📦",
            ...(parsed.data.parentCategoryId !== undefined
              ? { parentCategoryId: parsed.data.parentCategoryId }
              : {}),
          },
          include: { images: true },
        });
      }
      return tx.category.create({
        data: {
          syncUuid: parsed.data.syncUuid,
          name: parsed.data.name,
          urduName: parsed.data.urduName,
          icon: parsed.data.icon ?? "📦",
          parentCategoryId: parsed.data.parentCategoryId ?? null,
        },
        include: { images: true },
      });
    });
    await invalidateInventoryCaches("category_synced");
    return NextResponse.json(category, { status: 200 });
  } catch (error) {
    return errorResponse(error);
  }
}
