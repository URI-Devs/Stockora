import {
  calculateEstimatedWeightSale,
  calculateWeightedAverageCost,
  checkBelowCost,
  round2,
  stockDisplay,
  toBase,
} from "../../lib/business";
import type { Item } from "../../lib/types";

describe("Extended business rule unit tests", () => {
  test("round2 uses deterministic financial rounding", () => {
    expect(round2(1.005)).toBe(1.01);
    expect(round2(-1.005)).toBe(-1.01);
  });

  test("estimated-weight sale rejects invalid amount and rate", () => {
    expect(() => calculateEstimatedWeightSale(0, 450)).toThrow();
    expect(() => calculateEstimatedWeightSale(100, 0)).toThrow();
  });

  test("estimated-weight sale keeps exact revenue and rounds stock to 10g", () => {
    expect(calculateEstimatedWeightSale(100, 350)).toEqual({
      unroundedGrams: 285.71,
      roundedGrams: 290,
      lineTotal: 100,
    });
  });

  test("weighted-average cost handles negative or empty opening stock", () => {
    expect(calculateWeightedAverageCost(0, 20, 5, 10)).toBe(10);
    expect(calculateWeightedAverageCost(-2, 20, 5, 10)).toBe(10);
  });

  test("below-cost checks allow equal-cost sales", () => {
    expect(checkBelowCost(350, 350).isBelowCost).toBe(false);
    expect(checkBelowCost(349, 350).isBelowCost).toBe(true);
  });

  test("stock display uses the largest configured larger unit", () => {
    const item: Item = {
      id: 1,
      shopId: 1,
      categoryId: 1,
      name: "Nail",
      icon: "nail",
      baseUnitName: "Piece",
      qtyInBaseUnit: 25,
      initialQtyInBaseUnit: 25,
      pricePerBaseUnit: 10,
      lowStockThreshold: 5,
      isActive: true,
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
      units: [
        { id: 1, itemId: 1, unitName: "Piece", conversionToBase: 1, isBaseUnit: true, createdAt: "2026-01-01T00:00:00.000Z" },
        { id: 2, itemId: 1, unitName: "Box", conversionToBase: 10, isBaseUnit: false, createdAt: "2026-01-01T00:00:00.000Z" },
      ],
    };
    expect(stockDisplay(item)).toBe("2 Box + 5 Piece (25 Piece)");
  });

  test("toBase converts configured units", () => {
    const item = {
      units: [{ id: 2, itemId: 1, unitName: "Box", conversionToBase: 12, isBaseUnit: false, createdAt: "" }],
    } as unknown as Item;
    expect(toBase(item, 2, 2.5)).toBe(30);
  });
});
