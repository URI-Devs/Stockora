const mockTransaction = jest.fn();

jest.mock("@/server/db", () => ({
  db: {
    $transaction: (callback: (tx: unknown) => Promise<unknown>) => mockTransaction(callback),
  },
}));

import { syncItem } from "@/server/services/itemService";

const itemUuid = "80309ca4-1fac-4b9e-88ad-0cb395d12528";
const unitUuid = "e475c888-1ef2-4551-8c31-7c74d705fe63";

const input = {
  syncUuid: itemUuid,
  categoryId: 7,
  name: "Hammer",
  baseUnitName: "Piece",
  pricePerBaseUnit: 10,
  lowStockThreshold: 2,
  initialQtyInBaseUnit: 5,
  units: [{
    syncUuid: unitUuid,
    unitName: "Piece",
    conversionToBase: 1,
    isBaseUnit: true,
  }],
};

describe("product sync service", () => {
  beforeEach(() => {
    mockTransaction.mockReset();
  });

  test("creates a product and opening stock in one transaction", async () => {
    const syncedItem = { id: 21, costPerBaseUnit: null, units: [{ id: 25, syncUuid: unitUuid }] };
    const tx = {
      category: { findUnique: jest.fn().mockResolvedValue({ id: 7 }) },
      item: {
        findUnique: jest.fn().mockResolvedValue(null),
        create: jest.fn().mockResolvedValue({ id: 21, costPerBaseUnit: null }),
        findUniqueOrThrow: jest.fn().mockResolvedValue(syncedItem),
      },
      itemUnit: { findUnique: jest.fn().mockResolvedValue(null), create: jest.fn() },
      stockAdjustment: { create: jest.fn().mockResolvedValue({ id: 33 }) },
      inventoryMovement: { create: jest.fn() },
    };
    mockTransaction.mockImplementation((callback) => callback(tx));

    await expect(syncItem(input)).resolves.toEqual(syncedItem);
    expect(tx.item.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        syncUuid: itemUuid,
        initialQtyInBaseUnit: 5,
        qtyInBaseUnit: 5,
      }),
    }));
    expect(tx.itemUnit.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ syncUuid: unitUuid, itemId: 21 }),
    });
    expect(tx.stockAdjustment.create).toHaveBeenCalledTimes(1);
    expect(tx.inventoryMovement.create).toHaveBeenCalledTimes(1);
  });

  test("updates an existing synced product without duplicating opening stock", async () => {
    const tx = {
      category: { findUnique: jest.fn().mockResolvedValue({ id: 7 }) },
      item: {
        findUnique: jest.fn().mockResolvedValue({ id: 21, syncUuid: itemUuid }),
        update: jest.fn(),
        findUniqueOrThrow: jest.fn().mockResolvedValue({ id: 21 }),
      },
      itemUnit: {
        findUnique: jest.fn().mockResolvedValue({ id: 25, itemId: 21, syncUuid: unitUuid }),
        update: jest.fn(),
      },
      stockAdjustment: { create: jest.fn() },
      inventoryMovement: { create: jest.fn() },
    };
    mockTransaction.mockImplementation((callback) => callback(tx));

    await syncItem(input);
    expect(tx.item.update).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: 21 },
      data: expect.objectContaining({ syncUuid: itemUuid }),
    }));
    expect(tx.itemUnit.update).toHaveBeenCalled();
    expect(tx.stockAdjustment.create).not.toHaveBeenCalled();
    expect(tx.inventoryMovement.create).not.toHaveBeenCalled();
  });

  test("rejects products whose category has not synced", async () => {
    const tx = {
      category: { findUnique: jest.fn().mockResolvedValue(null) },
      item: { findUnique: jest.fn() },
    };
    mockTransaction.mockImplementation((callback) => callback(tx));

    await expect(syncItem(input)).rejects.toThrow("Product category is not synced to the server");
    expect(tx.item.findUnique).not.toHaveBeenCalled();
  });
});
