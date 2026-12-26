"use client";

import { useState, useRef } from "react";
import { useApp, stockDisplay, fmtRs } from "@/lib/store";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Sheet } from "@/components/parts/Sheet";
import type { SaleMode } from "@/lib/types";

const EMOJI_OPTIONS = ["📍", "🪛", "🔒", "🚪", "⚙️", "🔩", "🛠️", "🎨", "📦", "🧱", "🪚", "🛢️"];

export function ItemAddEditScreen() {
  const params = useApp((s) => s.params);
  const items = useApp((s) => s.items);
  const categories = useApp((s) => s.categories);
  const addItem = useApp((s) => s.addItem);
  const updateItem = useApp((s) => s.updateItem);
  const softDeleteItem = useApp((s) => s.softDeleteItem);
  const addCategory = useApp((s) => s.addCategory);
  const deleteCategory = useApp((s) => s.deleteCategory);
  const uploadImageFile = useApp((s) => s.uploadImageFile);
  const shopConfig = useApp((s) => s.shopConfig);
  const navigate = useApp((s) => s.navigate);

  const editing = params.itemId ? items.find((i) => i.id === params.itemId) : null;
  const editingCategory = editing ? categories.find((c) => c.id === editing.categoryId) : null;
  const initialMainCatId = editingCategory
    ? (editingCategory.parentCategoryId ?? editingCategory.id)
    : null;
  const initialSubCatId = editingCategory?.parentCategoryId ? editingCategory.id : null;

  const [name, setName] = useState(editing?.name || "");
  const [urduName, setUrduName] = useState(editing?.urduName || "");
  const [skuCode, setSkuCode] = useState(editing?.skuCode || "");
  const [brand, setBrand] = useState(editing?.brand || "");
  const [specification, setSpecification] = useState(editing?.specification || "");
  const [saleMode, setSaleMode] = useState<SaleMode>(
    (editing?.saleMode as SaleMode | null | undefined) || "QTY"
  );
  const [fractionalPackAllowed, setFractionalPackAllowed] = useState(editing?.fractionalPackAllowed ?? false);
  const [icon, setIcon] = useState(editing?.icon || "📦");
  const [mainCategoryId, setMainCategoryId] = useState<number | null>(initialMainCatId);
  const [subCategoryId, setSubCategoryId] = useState<number | null>(initialSubCatId);
  const categoryId = subCategoryId ?? mainCategoryId;
  // Per resolution #2: initial_qty_in_base_unit (only used when creating)
  const [baseUnitName, setBaseUnitName] = useState(
    editing?.baseUnitName || shopConfig.baseUnitDefault
  );
  const [price, setPrice] = useState(editing ? String(editing.pricePerBaseUnit) : "");
  const [cost, setCost] = useState(editing?.costPerBaseUnit ? String(editing.costPerBaseUnit) : "");
  // For NEW items: opening stock input
  const [initialQty, setInitialQty] = useState(editing ? String(editing.initialQtyInBaseUnit) : "0");
  const [threshold, setThreshold] = useState(
    editing ? String(editing.lowStockThreshold) : String(shopConfig.lowStockThresholdDefault)
  );
  const [extraUnits, setExtraUnits] = useState(
    editing
      ? editing.units.filter((u) => !u.isBaseUnit).map((u) => ({
          unitName: u.unitName,
          conversionToBase: u.conversionToBase,
        }))
      : []
  );
  const [showNewCat, setShowNewCat] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [newCatIcon, setNewCatIcon] = useState("📦");
  const [newCatParentId, setNewCatParentId] = useState<number | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [catDeleteErr, setCatDeleteErr] = useState("");
  const [err, setErr] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadErr, setUploadErr] = useState("");
  const [localPhotoUrl, setLocalPhotoUrl] = useState<string | undefined>(editing?.photoUrl);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const mainCategories = categories.filter((c) => !c.parentCategoryId);
  const subCategories = mainCategoryId
    ? categories.filter((c) => c.parentCategoryId === mainCategoryId)
    : [];

  // Image: either uploaded/edited local photo, item's own photoUrl, or draft photo from library
  const draftItemPhoto = useApp((s) => s.draftItemPhoto);
  const setDraftItemPhoto = useApp((s) => s.setDraftItemPhoto);
  const photoUrl = localPhotoUrl ?? (!editing ? draftItemPhoto : undefined);
  const category = categories.find((c) => c.id === categoryId);
  const parentCategory = category?.parentCategoryId
    ? categories.find((c) => c.id === category.parentCategoryId)
    : null;
  // What's currently shown (priority: item photo → category default → parent category default → emoji)
  const effectivePhotoUrl =
    photoUrl ||
    category?.defaultImageUrl ||
    category?.imageUrl ||
    parentCategory?.defaultImageUrl ||
    parentCategory?.imageUrl;

  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploadErr("");
    setUploadingImage(true);
    try {
      const res = await uploadImageFile(file);
      if (!res.ok || !res.url) {
        setUploadErr(res.error || "Could not upload image");
        return;
      }
      setLocalPhotoUrl(res.url);
      if (!editing) {
        setDraftItemPhoto(res.url);
      }
    } finally {
      setUploadingImage(false);
    }
  };

  const valid =
    name.trim() &&
    categoryId &&
    baseUnitName.trim() &&
    parseFloat(price) > 0 &&
    parseFloat(threshold) >= 0;

  const handleSave = () => {
    if (!valid) {
      if (!name.trim()) {
        setErr("Item name is required");
      } else if (!categoryId) {
        setErr("Select a category before adding the item");
      } else if (!baseUnitName.trim()) {
        setErr("Base unit is required");
      } else if (!(parseFloat(price) > 0)) {
        setErr("Enter a price greater than zero");
      } else {
        setErr("Please complete the required fields");
      }
      return;
    }
    if (editing) {
      const newPrice = parseFloat(price);
      const priceChanged = newPrice !== editing.pricePerBaseUnit;
      if (
        priceChanged &&
        !confirm(
          `Change price from ${fmtRs(editing.pricePerBaseUnit)} to ${fmtRs(
            newPrice
          )}? Past bills are unaffected.`
        )
      ) {
        return;
      }
      const baseUnit = editing.units.find((u) => u.isBaseUnit) || {
        id: Date.now(),
        itemId: editing.id,
        unitName: baseUnitName.trim(),
        conversionToBase: 1,
        isBaseUnit: true,
        createdAt: new Date().toISOString(),
      };
      const updatedBaseUnit = {
        ...baseUnit,
        unitName: baseUnitName.trim(),
      };
      const validExtras = extraUnits.filter((u) => u.unitName.trim().length > 0);
      const updatedExtraUnits = validExtras.map((u, idx) => {
        const existingUnit = editing.units.find(
          (eu) => !eu.isBaseUnit && eu.unitName.toLowerCase() === u.unitName.trim().toLowerCase()
        );
        return {
          id: existingUnit ? existingUnit.id : Date.now() + idx + 1,
          itemId: editing.id,
          unitName: u.unitName.trim(),
          conversionToBase: u.conversionToBase > 0 ? u.conversionToBase : 1,
          isBaseUnit: false,
          createdAt: existingUnit ? existingUnit.createdAt : new Date().toISOString(),
        };
      });
      const finalUnits = [updatedBaseUnit, ...updatedExtraUnits];

      updateItem(editing.id, {
        name: name.trim(),
        urduName: urduName.trim() || undefined,
        skuCode: skuCode.trim() || undefined,
        brand: brand.trim() || undefined,
        specification: specification.trim() || undefined,
        saleMode,
        fractionalPackAllowed,
        icon,
        photoUrl: localPhotoUrl,
        categoryId: categoryId!,
        baseUnitName: baseUnitName.trim(),
        pricePerBaseUnit: newPrice,
        costPerBaseUnit: cost ? parseFloat(cost) : undefined,
        lowStockThreshold: parseFloat(threshold),
        units: finalUnits,
      });
      navigate("item-detail", { itemId: editing.id });
    } else {
      // Per resolution #2 — pass initialQtyInBaseUnit + photoUrl
      addItem({
        name: name.trim(),
        urduName: urduName.trim() || undefined,
        skuCode: skuCode.trim() || undefined,
        brand: brand.trim() || undefined,
        specification: specification.trim() || undefined,
        saleMode,
        fractionalPackAllowed,
        categoryId: categoryId!,
        baseUnitName: baseUnitName.trim(),
        pricePerBaseUnit: parseFloat(price),
        lowStockThreshold: parseFloat(threshold),
        icon,
        initialQtyInBaseUnit: parseFloat(initialQty) || 0,
        photoUrl: photoUrl, // custom photo (overrides category default)
        extraUnits,
      });
      setDraftItemPhoto(undefined); // clear draft
      navigate("inventory");
    }
  };

  const handleDelete = () => {
    if (!editing) return;
    const res = softDeleteItem(editing.id);
    if (!res.ok) {
      setErr(res.error || "Cannot delete");
      setConfirmDelete(false);
      return;
    }
    navigate("inventory");
  };

  return (
    <div className="px-3 pt-3 pb-32">
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <div>
            <Label className="text-[11px] font-bold uppercase text-slate-500">SKU Code</Label>
            <Input value={skuCode} onChange={(e) => setSkuCode(e.target.value)} placeholder="Optional code" />
          </div>
          <div>
            <Label className="text-[11px] font-bold uppercase text-slate-500">Brand</Label>
            <Input value={brand} onChange={(e) => setBrand(e.target.value)} placeholder="Optional brand" />
          </div>
        </div>
        <div>
          <Label className="text-[11px] font-bold uppercase text-slate-500">Size / Specification</Label>
          <Input value={specification} onChange={(e) => setSpecification(e.target.value)} placeholder="e.g. 2 inch, M8" />
        </div>
        <div>
          <Label className="text-[11px] font-bold uppercase text-slate-500">Sale Mode</Label>
          <select
            value={saleMode}
            onChange={(e) => setSaleMode(e.target.value as SaleMode)}
            className="w-full h-10 rounded-md border border-slate-200 bg-white px-3 text-sm"
          >
            <option value="QTY">Quantity</option>
            <option value="PACK">Pack / Box</option>
            <option value="WEIGHT">Measured Weight</option>
            <option value="AMOUNT_EST">Amount / Estimated Weight</option>
          </select>
          {saleMode === "PACK" && (
            <label className="flex items-center gap-2 mt-2 text-xs text-slate-600">
              <input
                type="checkbox"
                checked={fractionalPackAllowed}
                onChange={(e) => setFractionalPackAllowed(e.target.checked)}
              />
              Allow half / fractional packs
            </label>
          )}
        </div>
        {/* Product Photo — direct Upload Image button + preview + category library */}
        <div>
          <Label className="text-[11px] font-bold uppercase text-slate-500">Product Photo</Label>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleImageFileChange}
            className="hidden"
            data-testid="product-image-input"
          />
          <div className="flex items-center gap-3 mt-1">
            <div className="w-20 h-20 rounded-xl bg-slate-50 border-2 border-slate-200 flex items-center justify-center overflow-hidden shrink-0">
              {effectivePhotoUrl ? (
                <img
                  src={effectivePhotoUrl}
                  alt={name || "Product photo"}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-4xl">{icon}</span>
              )}
            </div>
            <div className="flex-1 min-w-0 space-y-1.5">
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingImage}
                  className="flex-1 py-2 px-3 bg-teal-600 hover:bg-teal-500 disabled:opacity-50 text-white font-bold text-sm rounded-lg transition active:scale-95"
                >
                  {uploadingImage ? "Uploading…" : "📤 Upload Image"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!categoryId) {
                      setErr("Pick a category first to choose from its library");
                      return;
                    }
                    setErr("");
                    if (editing) {
                      navigate("category-image-pick", {
                        categoryId,
                        pickForItemId: editing.id,
                      });
                    } else {
                      navigate("category-image-pick", { categoryId, pickForNew: true });
                    }
                  }}
                  disabled={!categoryId}
                  className="px-3 py-2 bg-violet-600 hover:bg-violet-500 disabled:opacity-40 text-white font-bold text-xs rounded-lg transition active:scale-95"
                >
                  🖼️ Library
                </button>
              </div>
              {photoUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setLocalPhotoUrl(undefined);
                    if (!editing) setDraftItemPhoto(undefined);
                  }}
                  className="text-[11px] font-semibold text-rose-600 hover:underline"
                >
                  Remove uploaded photo
                </button>
              )}
              {uploadErr && (
                <p className="text-[11px] text-rose-600 font-semibold">{uploadErr}</p>
              )}
              <p className="text-[10px] text-slate-500">
                {photoUrl
                  ? "Custom photo selected (will be saved with this product)"
                  : effectivePhotoUrl
                  ? "Using category default photo — tap Upload Image to override"
                  : "No photo set — tap Upload Image to select one from your device."}
              </p>
            </div>
          </div>
        </div>

        {/* Icon picker (fallback emoji — used when no image) */}
        <div>
          <Label className="text-[11px] font-bold uppercase text-slate-500">
            Icon (fallback when no photo)
          </Label>
          <div className="flex flex-wrap gap-1.5 mt-1">
            {EMOJI_OPTIONS.map((e) => (
              <button
                key={e}
                onClick={() => setIcon(e)}
                className={`w-10 h-10 rounded-lg flex items-center justify-center text-xl border-2 transition ${
                  icon === e ? "bg-teal-50 border-teal-500" : "border-slate-200 bg-white"
                }`}
              >
                {e}
              </button>
            ))}
          </div>
        </div>

        {/* Name */}
        <div>
          <Label className="text-[11px] font-bold uppercase text-slate-500">Name *</Label>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Steel Nail 2x8"
            className="h-11 mt-1"
          />
        </div>

        {/* Urdu name */}
        <div>
          <Label className="text-[11px] font-bold uppercase text-slate-500">
            Urdu Name (optional)
          </Label>
          <Input
            value={urduName}
            onChange={(e) => setUrduName(e.target.value)}
            placeholder="اسٹیل کیل"
            className="h-11 mt-1"
            dir="rtl"
          />
        </div>

        {/* Category & Subcategory */}
        <div>
          <div className="flex items-center justify-between">
            <Label className="text-[11px] font-bold uppercase text-slate-500">Category *</Label>
            <button
              type="button"
              onClick={() => {
                setNewCatParentId(null);
                setShowNewCat(true);
              }}
              className="text-[11px] font-bold text-teal-700 hover:underline"
            >
              + New category
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5 mt-1">
            {mainCategories.map((c) => (
              <div key={c.id} className="relative group inline-flex">
                <button
                  type="button"
                  onClick={() => {
                    setMainCategoryId(c.id);
                    setSubCategoryId(null);
                    setCatDeleteErr("");
                  }}
                  className={`pl-3 pr-7 py-1.5 rounded-lg border-2 text-sm font-bold transition ${
                    mainCategoryId === c.id
                      ? "bg-teal-50 border-teal-500 text-teal-700"
                      : "border-slate-200 text-slate-600"
                  }`}
                >
                  {c.icon} {c.name}
                </button>
                {/* Delete button — always visible, small red ✕ */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    const res = deleteCategory(c.id);
                    if (!res.ok) {
                      setCatDeleteErr(res.error || "Cannot delete category");
                    } else {
                      setCatDeleteErr("");
                      if (mainCategoryId === c.id) {
                        setMainCategoryId(null);
                        setSubCategoryId(null);
                      }
                    }
                  }}
                  title="Delete category"
                  className="absolute right-1 top-1/2 -translate-y-1/2 w-5 h-5 flex items-center justify-center rounded-full text-[10px] font-bold text-red-400 hover:bg-red-100 hover:text-red-600 transition"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>

          {mainCategoryId && (
            <div className="mt-2.5 bg-slate-50 border border-slate-200 rounded-xl p-2.5">
              <div className="flex items-center justify-between mb-1.5">
                <Label className="text-[11px] font-bold uppercase text-slate-500">
                  Subcategory (optional)
                </Label>
                <button
                  type="button"
                  onClick={() => {
                    setNewCatParentId(mainCategoryId);
                    setShowNewCat(true);
                  }}
                  className="text-[11px] font-bold text-teal-700 hover:underline"
                >
                  + New subcategory
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setSubCategoryId(null)}
                  className={`px-2.5 py-1 rounded-lg border text-xs font-bold transition ${
                    subCategoryId === null
                      ? "bg-slate-800 border-slate-800 text-white"
                      : "bg-white border-slate-200 text-slate-600"
                  }`}
                >
                  General
                </button>
                {subCategories.map((sub) => (
                  <div key={sub.id} className="relative inline-flex">
                    <button
                      type="button"
                      onClick={() => {
                        setSubCategoryId(sub.id);
                        setCatDeleteErr("");
                      }}
                      className={`pl-2.5 pr-6 py-1 rounded-lg border text-xs font-bold transition ${
                        subCategoryId === sub.id
                          ? "bg-teal-600 border-teal-600 text-white"
                          : "bg-white border-slate-200 text-slate-700"
                      }`}
                    >
                      {sub.icon} {sub.name}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        const res = deleteCategory(sub.id);
                        if (!res.ok) {
                          setCatDeleteErr(res.error || "Cannot delete subcategory");
                        } else {
                          setCatDeleteErr("");
                          if (subCategoryId === sub.id) setSubCategoryId(null);
                        }
                      }}
                      title="Delete subcategory"
                      className="absolute right-0.5 top-1/2 -translate-y-1/2 w-5 h-5 flex items-center justify-center rounded-full text-[10px] font-bold text-red-400 hover:bg-red-100 hover:text-red-600 transition"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {!categoryId && (
            <p className="text-[11px] text-amber-700 bg-amber-50 rounded-lg px-2 py-1.5 mt-2">
              Select an existing category or tap “+ New category” to continue.
            </p>
          )}
          {catDeleteErr && (
            <p className="text-[11px] text-red-600 mt-1">{catDeleteErr}</p>
          )}
        </div>

        {/* Base unit */}
        <div>
          <Label className="text-[11px] font-bold uppercase text-slate-500">Base Unit *</Label>
          <Input
            value={baseUnitName}
            onChange={(e) => setBaseUnitName(e.target.value)}
            placeholder="e.g. Piece, Kg, Tin"
            className="h-11 mt-1"
          />
          <p className="text-[11px] text-slate-500 mt-1">
            The smallest unit this item is tracked in (stock is stored in this unit).
          </p>
        </div>

        {/* Price + cost */}
        <div className="grid grid-cols-2 gap-2">
          <div>
            <Label className="text-[11px] font-bold uppercase text-slate-500">
              Price per {baseUnitName || "unit"} *
            </Label>
            <Input
              type="number"
              inputMode="numeric"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="0"
              className="h-11 mt-1 font-bold"
            />
          </div>
          <div>
            <Label className="text-[11px] font-bold uppercase text-slate-500">
              Cost (optional)
            </Label>
            <Input
              type="number"
              inputMode="numeric"
              value={cost}
              onChange={(e) => setCost(e.target.value)}
              placeholder="0"
              className="h-11 mt-1"
            />
          </div>
        </div>

        {/* Opening stock (per resolution #2) — only for new items */}
        {!editing && (
          <div>
            <Label className="text-[11px] font-bold uppercase text-slate-500">
              Opening Stock (in {baseUnitName || "unit"})
            </Label>
            <Input
              type="number"
              inputMode="numeric"
              value={initialQty}
              onChange={(e) => setInitialQty(e.target.value)}
              placeholder="0"
              className="h-11 mt-1 font-bold"
            />
            <p className="text-[11px] text-slate-500 mt-1">
              Initial stock count when this item is added. Recorded as an opening stock adjustment.
            </p>
          </div>
        )}
        {editing && (
          <div className="bg-slate-50 rounded-lg p-3">
            <p className="text-[11px] font-bold uppercase text-slate-500">
              Opening Stock (locked)
            </p>
            <p className="font-bold">
              {editing.initialQtyInBaseUnit} {editing.baseUnitName}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              Set at creation. Use &quot;Stock Adjustment&quot; to change current stock.
            </p>
          </div>
        )}

        {/* Threshold */}
        <div>
          <Label className="text-[11px] font-bold uppercase text-slate-500">
            Low-stock threshold
          </Label>
          <Input
            type="number"
            inputMode="numeric"
            value={threshold}
            onChange={(e) => setThreshold(e.target.value)}
            placeholder="0"
            className="h-11 mt-1"
          />
          <p className="text-[11px] text-slate-500 mt-1">
            Shop default: {shopConfig.lowStockThresholdDefault}. Alert fires when stock ≤ this.
          </p>
        </div>

        {/* Extra units */}
        <div>
          <div className="flex items-center justify-between">
            <Label className="text-[11px] font-bold uppercase text-slate-500">
              Additional Units (Box, Dozen…)
            </Label>
            <button
              onClick={() =>
                setExtraUnits([...extraUnits, { unitName: "", conversionToBase: 1 }])
              }
              className="text-[11px] font-bold text-teal-700 hover:underline"
            >
              + Add unit
            </button>
          </div>
          {extraUnits.length === 0 && (
            <p className="text-[11px] text-slate-400 mt-1">
              Optional. Add to sell in boxes etc. (e.g. Box = 12 {baseUnitName || "units"})
            </p>
          )}
          <div className="space-y-1.5 mt-1">
            {extraUnits.map((u, i) => (
              <div key={i} className="flex items-center gap-2">
                <Input
                  value={u.unitName}
                  onChange={(e) => {
                    const next = [...extraUnits];
                    next[i] = { ...next[i], unitName: e.target.value };
                    setExtraUnits(next);
                  }}
                  placeholder="Box"
                  className="h-10 flex-1"
                />
                <span className="text-slate-500 text-sm">=</span>
                <Input
                  type="number"
                  inputMode="numeric"
                  value={String(u.conversionToBase)}
                  onChange={(e) => {
                    const next = [...extraUnits];
                    next[i] = {
                      ...next[i],
                      conversionToBase: parseFloat(e.target.value) || 1,
                    };
                    setExtraUnits(next);
                  }}
                  className="h-10 w-20"
                />
                <span className="text-slate-500 text-xs">{baseUnitName}</span>
                <button
                  onClick={() => setExtraUnits(extraUnits.filter((_, idx) => idx !== i))}
                  className="w-8 h-8 rounded-full bg-rose-100 text-rose-600 hover:bg-rose-200"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </div>

        {err && (
          <p className="text-rose-600 text-sm text-center bg-rose-50 p-2 rounded-lg">{err}</p>
        )}

        {/* Live preview */}
        {editing && (
          <div className="bg-slate-50 rounded-lg p-3">
            <p className="text-[11px] font-bold uppercase text-slate-500">Current stock</p>
            <p className="text-lg font-bold">{stockDisplay(editing)}</p>
          </div>
        )}
      </div>

      {/* Bottom save bar */}
      <div
        className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[560px] bg-white border-t border-slate-200 z-30 p-3"
        style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom))" }}
      >
        <div className="flex gap-2">
          {editing && (
            <>
              <Button
                variant="outline"
                onClick={() => setConfirmDelete(true)}
                className="border-rose-200 text-rose-600 hover:bg-rose-50 font-bold h-12"
              >
                🗑
              </Button>
              <Button
                variant="outline"
                onClick={() => navigate("stock-adjust", { itemId: editing.id })}
                className="border-amber-300 text-amber-700 hover:bg-amber-50 font-bold h-12"
              >
                ⚖️
              </Button>
            </>
          )}
          <Button
            onClick={handleSave}
            disabled={!valid}
            className="flex-1 bg-emerald-600 hover:bg-emerald-500 font-extrabold h-12"
          >
            {editing ? "💾 Update Item" : "➕ Add Item"}
          </Button>
        </div>
      </div>

      {/* New category / subcategory sheet */}
      <Sheet
        open={showNewCat}
        onClose={() => setShowNewCat(false)}
        title={newCatParentId ? "New Subcategory" : "New Category"}
      >
        <div className="space-y-3">
          {newCatParentId && (
            <p className="text-xs text-slate-600 bg-slate-50 px-2.5 py-1.5 rounded-lg">
              Parent Category:{" "}
              <b>{categories.find((c) => c.id === newCatParentId)?.name}</b>
            </p>
          )}
          <Input
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
            placeholder={newCatParentId ? "Subcategory name (e.g. Brass Taps)" : "Category name (e.g. Pipes)"}
            className="h-11"
          />
          <div className="flex flex-wrap gap-1.5">
            {["📦", "🧱", "🪒", "🛢️", "🪚", "🧰", "🔩", "🪛", "⚡", "🚰"].map((e) => (
              <button
                key={e}
                type="button"
                onClick={() => setNewCatIcon(e)}
                className={`w-10 h-10 rounded-lg flex items-center justify-center text-xl border-2 ${
                  newCatIcon === e ? "bg-teal-50 border-teal-500" : "border-slate-200"
                }`}
              >
                {e}
              </button>
            ))}
          </div>
          <Button
            onClick={() => {
              if (!newCatName.trim()) return;
              const c = addCategory(newCatName.trim(), newCatIcon, newCatParentId);
              if (newCatParentId) {
                setMainCategoryId(newCatParentId);
                setSubCategoryId(c.id);
              } else {
                setMainCategoryId(c.id);
                setSubCategoryId(null);
              }
              setNewCatName("");
              setShowNewCat(false);
            }}
            className="w-full bg-teal-600 hover:bg-teal-500 font-bold h-11"
          >
            {newCatParentId ? "Add Subcategory" : "Add Category"}
          </Button>
        </div>
      </Sheet>

      {/* Confirm delete */}
      <Sheet open={confirmDelete} onClose={() => setConfirmDelete(false)} title="Delete item?">
        <p className="text-sm text-slate-600">
          This will soft-delete <b>{editing?.name}</b>. It will no longer appear in inventory, but
          old bills keep referencing it. Items on a bill in the last {shopConfig.itemDeletionWindowDays}{" "}
          days cannot be deleted.
        </p>
        <div className="grid grid-cols-2 gap-2 mt-4">
          <Button variant="outline" onClick={() => setConfirmDelete(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleDelete}
            className="bg-rose-600 hover:bg-rose-500 font-bold"
          >
            Delete
          </Button>
        </div>
      </Sheet>
    </div>
  );
}
