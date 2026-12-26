import { db } from "@/server/db";
import { round2 } from "@/lib/business";
import { ServiceError } from "./shared";

export const listItems = () =>
  db.item.findMany({ include: { units: true }, orderBy: { name: "asc" } });

export const listLowStockItems = async () => {
  const active = await db.item.findMany({
    where: { isActive: true },
    include: { units: true, category: true },
    orderBy: [{ qtyInBaseUnit: "asc" }, { name: "asc" }],
  });
  return active.filter((item) => item.qtyInBaseUnit <= item.lowStockThreshold);
};

export const getItem = (id: number) =>
  db.item.findUnique({ where: { id }, include: { units: true } });

export const createItem = async (input: {
  name: string;
  urduName?: string;
  skuCode?: string;
  brand?: string;
  specification?: string;
  notes?: string;
  categoryId: number;
  baseUnitName: string;
  pricePerBaseUnit: number;
  costPerBaseUnit?: number;
  lowStockThreshold: number;
  saleMode?: "QTY" | "PACK" | "WEIGHT" | "AMOUNT_EST";
  fractionalPackAllowed?: boolean;
  icon?: string;
  initialQtyInBaseUnit?: number;
  photoUrl?: string;
  extraUnits?: { unitName: string; conversionToBase: number }[];
}) =>
  db.$transaction(async (tx) => {
    if (!input.name.trim() || !input.baseUnitName.trim()) {
      throw new ServiceError("Item name and base unit are required");
    }
    if (input.pricePerBaseUnit < 0 || input.lowStockThreshold < 0) {
      throw new ServiceError("Price and stock threshold cannot be negative");
    }
    const opening = round2(input.initialQtyInBaseUnit ?? 0);
    if (opening < 0) throw new ServiceError("Opening stock cannot be negative");
    const item = await tx.item.create({
      data: {
        name: input.name.trim(),
        urduName: input.urduName?.trim() || null,
        skuCode: input.skuCode?.trim() || null,
        brand: input.brand?.trim() || null,
        specification: input.specification?.trim() || null,
        notes: input.notes?.trim() || null,
        categoryId: input.categoryId,
        baseUnitName: input.baseUnitName.trim(),
        pricePerBaseUnit: input.pricePerBaseUnit,
        costPerBaseUnit: input.costPerBaseUnit,
        lowStockThreshold: input.lowStockThreshold,
        saleMode: input.saleMode ?? "QTY",
        fractionalPackAllowed: input.fractionalPackAllowed ?? false,
        icon: input.icon ?? "📦",
        initialQtyInBaseUnit: opening,
        qtyInBaseUnit: opening,
        photoUrl: input.photoUrl,
        units: {
          create: [
            { unitName: input.baseUnitName.trim(), conversionToBase: 1, isBaseUnit: true },
            ...(input.extraUnits ?? []).map((unit) => ({
              unitName: unit.unitName.trim(),
              conversionToBase: unit.conversionToBase,
              isBaseUnit: false,
            })),
          ],
        },
      },
      include: { units: true },
    });
    if (opening > 0) {
      const adjustment = await tx.stockAdjustment.create({
        data: {
          itemId: item.id,
          type: "initial",
          deltaInBaseUnit: opening,
          newQtyInBaseUnit: opening,
          reason: "Opening stock at item creation",
        },
      });
      await tx.inventoryMovement.create({
        data: {
          itemId: item.id,
          type: "OPENING",
          deltaInBaseUnit: opening,
          newQtyInBaseUnit: opening,
          referenceType: "adjustment",
          referenceId: adjustment.id,
          reason: "Opening stock at item creation",
          costSnapshot: item.costPerBaseUnit,
        },
      });
    }
    return item;
  });

export const syncItem = async (input: {
  syncUuid: string;
  serverId?: number;
  categoryId: number;
  name: string;
  urduName?: string;
  skuCode?: string;
  brand?: string;
  specification?: string;
  notes?: string;
  baseUnitName: string;
  pricePerBaseUnit: number;
  costPerBaseUnit?: number;
  lowStockThreshold: number;
  saleMode?: "QTY" | "PACK" | "WEIGHT" | "AMOUNT_EST";
  fractionalPackAllowed?: boolean;
  icon?: string;
  photoUrl?: string;
  initialQtyInBaseUnit?: number;
  isActive?: boolean;
  units: Array<{
    syncUuid: string;
    serverId?: number;
    unitName: string;
    conversionToBase: number;
    isBaseUnit: boolean;
  }>;
}) =>
  db.$transaction(async (tx) => {
    const category = await tx.category.findUnique({ where: { id: input.categoryId } });
    if (!category) throw new ServiceError("Product category is not synced to the server", 409);

    let item = await tx.item.findUnique({
      where: { syncUuid: input.syncUuid },
      include: { units: true },
    });
    if (!item && input.serverId) {
      item = await tx.item.findUnique({
        where: { id: input.serverId },
        include: { units: true },
      });
    }

    const itemData = {
      syncUuid: input.syncUuid,
      categoryId: category.id,
      name: input.name.trim(),
      urduName: input.urduName?.trim() || null,
      skuCode: input.skuCode?.trim() || null,
      brand: input.brand?.trim() || null,
      specification: input.specification?.trim() || null,
      notes: input.notes?.trim() || null,
      baseUnitName: input.baseUnitName.trim(),
      pricePerBaseUnit: input.pricePerBaseUnit,
      costPerBaseUnit: input.costPerBaseUnit,
      lowStockThreshold: input.lowStockThreshold,
      saleMode: input.saleMode ?? "QTY",
      fractionalPackAllowed: input.fractionalPackAllowed ?? false,
      icon: input.icon ?? "📦",
      photoUrl: input.photoUrl,
      isActive: input.isActive ?? true,
    };

    if (item && item.syncUuid && item.syncUuid !== input.syncUuid) {
      throw new ServiceError("Server item id belongs to a different product", 409);
    }

    if (item) {
      await tx.item.update({ where: { id: item.id }, data: itemData });
    } else {
      const opening = round2(input.initialQtyInBaseUnit ?? 0);
      if (opening < 0) throw new ServiceError("Opening stock cannot be negative");
      item = await tx.item.create({
        data: {
          ...itemData,
          initialQtyInBaseUnit: opening,
          qtyInBaseUnit: opening,
        },
        include: { units: true },
      });
      if (opening > 0) {
        const adjustment = await tx.stockAdjustment.create({
          data: {
            itemId: item.id,
            type: "initial",
            deltaInBaseUnit: opening,
            newQtyInBaseUnit: opening,
            reason: "Opening stock at item creation",
          },
        });
        await tx.inventoryMovement.create({
          data: {
            itemId: item.id,
            type: "OPENING",
            deltaInBaseUnit: opening,
            newQtyInBaseUnit: opening,
            referenceType: "adjustment",
            referenceId: adjustment.id,
            reason: "Opening stock at item creation",
            costSnapshot: item.costPerBaseUnit,
          },
        });
      }
    }

    for (const unit of input.units) {
      let existingUnit = await tx.itemUnit.findUnique({
        where: { syncUuid: unit.syncUuid },
      });
      if (!existingUnit && unit.serverId) {
        existingUnit = await tx.itemUnit.findUnique({ where: { id: unit.serverId } });
      }
      if (existingUnit && existingUnit.itemId !== item.id) {
        throw new ServiceError("Server unit id belongs to a different product", 409);
      }
      if (existingUnit && existingUnit.syncUuid && existingUnit.syncUuid !== unit.syncUuid) {
        throw new ServiceError("Server unit id belongs to a different unit", 409);
      }
      const unitData = {
        syncUuid: unit.syncUuid,
        itemId: item.id,
        unitName: unit.unitName.trim(),
        conversionToBase: unit.conversionToBase,
        isBaseUnit: unit.isBaseUnit,
      };
      if (existingUnit) {
        await tx.itemUnit.update({ where: { id: existingUnit.id }, data: unitData });
      } else {
        await tx.itemUnit.create({ data: unitData });
      }
    }

    return tx.item.findUniqueOrThrow({
      where: { id: item.id },
      include: { units: true },
    });
  });

export const updateItem = (id: number, data: Record<string, unknown>) =>
  db.item.update({ where: { id }, data });

export const deactivateItem = (id: number) =>
  db.item.update({ where: { id }, data: { isActive: false } });
