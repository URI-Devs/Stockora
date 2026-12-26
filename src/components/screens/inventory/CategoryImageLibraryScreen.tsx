"use client";

import { useState, useRef, useMemo } from "react";
import { useApp, fmtDate } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/parts/Sheet";
import { ItemImageWithFallback } from "@/components/parts/ItemImage";
import { CategoryImage } from "@/lib/types";

export function CategoryImageLibraryScreen() {
  const params = useApp((s) => s.params);
  const items = useApp((s) => s.items);
  const categories = useApp((s) => s.categories);
  const categoryImages = useApp((s) => s.categoryImages);
  const uploadImageFile = useApp((s) => s.uploadImageFile);
  const addImageToCategoryLibrary = useApp((s) => s.addImageToCategoryLibrary);
  const setCategoryDefaultImage = useApp((s) => s.setCategoryDefaultImage);
  const deleteCategoryImage = useApp((s) => s.deleteCategoryImage);
  const setItemPhoto = useApp((s) => s.setItemPhoto);

  // Only active inventory items (including out-of-stock items)
  const inventoryItems = useMemo(() => items.filter((i) => i.isActive), [items]);

  // Only show main categories that have at least one item in inventory (including via subcategories)
  const inventoryMainCategories = useMemo(() => {
    const mainCats = categories.filter((c) => !c.parentCategoryId);
    return mainCats.filter((main) => {
      const childIds = new Set(
        categories.filter((c) => c.parentCategoryId === main.id).map((c) => c.id)
      );
      return inventoryItems.some((it) => it.categoryId === main.id || childIds.has(it.categoryId));
    });
  }, [categories, inventoryItems]);

  const initialCatId = useMemo(() => {
    if (params.categoryId) {
      const target = categories.find((c) => c.id === params.categoryId);
      const mainId = target?.parentCategoryId ?? target?.id;
      if (mainId && inventoryMainCategories.some((c) => c.id === mainId)) return mainId;
    }
    return inventoryMainCategories[0]?.id ?? null;
  }, [params.categoryId, categories, inventoryMainCategories]);

  const [activeCat, setActiveCat] = useState<number | null>(initialCatId);
  const [uploading, setUploading] = useState(false);
  const [uploadingItemId, setUploadingItemId] = useState<number | null>(null);
  const [err, setErr] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<CategoryImage | null>(null);
  const catFileInputRef = useRef<HTMLInputElement>(null);
  const itemFileInputRef = useRef<HTMLInputElement>(null);
  const targetItemIdRef = useRef<number | null>(null);

  const selectedCatId =
    activeCat && inventoryMainCategories.some((c) => c.id === activeCat)
      ? activeCat
      : inventoryMainCategories[0]?.id ?? null;

  const category = inventoryMainCategories.find((c) => c.id === selectedCatId) ?? null;

  const categoryChildIds = useMemo(() => {
    if (!selectedCatId) return new Set<number>();
    return new Set(
      categories.filter((c) => c.parentCategoryId === selectedCatId).map((c) => c.id)
    );
  }, [categories, selectedCatId]);

  const itemsInCategory = useMemo(() => {
    if (!selectedCatId) return [];
    return inventoryItems.filter(
      (it) => it.categoryId === selectedCatId || categoryChildIds.has(it.categoryId)
    );
  }, [inventoryItems, selectedCatId, categoryChildIds]);

  const images = categoryImages.filter((i) => i.categoryId === selectedCatId);

  const handleCategoryUpload = async (files: FileList | null) => {
    if (!files || files.length === 0 || !selectedCatId) return;
    setErr("");
    setUploading(true);
    try {
      for (const file of Array.from(files)) {
        const res = await uploadImageFile(file);
        if (!res.ok || !res.url) {
          setErr(res.error || "Upload failed");
          break;
        }
        // Make uploaded category image the overall default for this category
        addImageToCategoryLibrary(selectedCatId, res.url, true);
      }
    } finally {
      setUploading(false);
      if (catFileInputRef.current) catFileInputRef.current.value = "";
    }
  };

  const handleItemUpload = async (file: File | undefined) => {
    const itemId = targetItemIdRef.current;
    if (!file || !itemId) return;
    setErr("");
    setUploadingItemId(itemId);
    try {
      const res = await uploadImageFile(file);
      if (!res.ok || !res.url) {
        setErr(res.error || "Upload failed");
        return;
      }
      setItemPhoto(itemId, res.url);
    } finally {
      setUploadingItemId(null);
      targetItemIdRef.current = null;
      if (itemFileInputRef.current) itemFileInputRef.current.value = "";
    }
  };

  if (inventoryMainCategories.length === 0) {
    return (
      <div className="px-3 pt-6 pb-28 text-center">
        <p className="text-4xl mb-2">📦</p>
        <p className="font-bold text-slate-700 text-sm">No products in inventory yet</p>
        <p className="text-xs text-slate-500 mt-1">
          Add products in Inventory first — image upload options appear only for inventory items and their categories.
        </p>
      </div>
    );
  }

  return (
    <div className="px-3 pt-3 pb-28 space-y-3">
      <div className="bg-violet-50 border border-violet-200 rounded-xl p-3">
        <p className="text-sm font-bold text-violet-800">🖼️ Category & Product Images</p>
        <p className="text-xs text-violet-700 mt-0.5">
          Set an overall category image (used automatically for all items in that category), or upload a special image for any inventory product.
        </p>
      </div>

      {/* Hidden input for per-item special image upload */}
      <input
        ref={itemFileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => void handleItemUpload(e.target.files?.[0])}
      />

      {/* Inventory-only main category chips */}
      <div className="flex gap-1.5 overflow-x-auto scrollbar-hide pb-1 -mx-3 px-3">
        {inventoryMainCategories.map((c) => (
          <button
            key={c.id}
            onClick={() => setActiveCat(c.id)}
            className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-bold border-2 transition ${
              selectedCatId === c.id
                ? "bg-teal-50 border-teal-500 text-teal-700"
                : "bg-white border-slate-200 text-slate-600"
            }`}
          >
            {c.icon} {c.name}
          </button>
        ))}
      </div>

      {err && <p className="text-rose-600 text-xs font-semibold bg-rose-50 p-2 rounded-lg">{err}</p>}

      {category && (
        <>
          {/* Overall Category Image Card */}
          <div className="bg-white rounded-xl p-3 border border-slate-200 space-y-2.5">
            <div className="flex items-center gap-3">
              <div className="w-14 h-14 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center text-2xl overflow-hidden shrink-0">
                {category.defaultImageUrl ? (
                  <img
                    src={category.defaultImageUrl}
                    alt={category.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span>{category.icon}</span>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-extrabold text-sm">{category.icon} {category.name} (Overall Category Pic)</p>
                <p className="text-[11px] text-slate-500">
                  {itemsInCategory.length} inventory {itemsInCategory.length === 1 ? "product" : "products"}
                </p>
                {category.defaultImageUrl ? (
                  <p className="text-[11px] text-emerald-600 font-bold mt-0.5">
                    ✓ Shown for products without a special pic
                  </p>
                ) : (
                  <p className="text-[11px] text-amber-600 font-bold mt-0.5">
                    No category pic yet — upload below
                  </p>
                )}
              </div>
            </div>

            <input
              ref={catFileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => void handleCategoryUpload(e.target.files)}
            />
            <Button
              onClick={() => catFileInputRef.current?.click()}
              disabled={uploading}
              className="w-full bg-violet-600 hover:bg-violet-500 font-bold h-11"
            >
              {uploading ? "⏳ Uploading…" : `📤 Upload Overall ${category.name} Image`}
            </Button>

            {images.length > 0 && (
              <div className="grid grid-cols-3 gap-2 pt-1">
                {images.map((img) => (
                  <div
                    key={img.id}
                    className={`bg-slate-50 rounded-xl p-1.5 border-2 ${
                      img.isDefault ? "border-emerald-400" : "border-slate-200"
                    }`}
                  >
                    <div className="aspect-square bg-white rounded-lg overflow-hidden relative">
                      <img
                        src={img.url}
                        alt={`Category image ${img.id}`}
                        className="w-full h-full object-cover"
                      />
                      {img.isDefault && (
                        <span className="absolute top-1 left-1 text-[8px] font-bold bg-emerald-500 text-white px-1 py-0.5 rounded">
                          DEFAULT
                        </span>
                      )}
                    </div>
                    <div className="mt-1.5 flex gap-1">
                      {!img.isDefault && (
                        <button
                          onClick={() => setCategoryDefaultImage(category.id, img.id)}
                          className="flex-1 py-1 text-[9px] font-bold rounded bg-emerald-50 text-emerald-700"
                        >
                          Default
                        </button>
                      )}
                      <button
                        onClick={() => setConfirmDelete(img)}
                        className="flex-1 py-1 text-[9px] font-bold rounded bg-rose-50 text-rose-700"
                      >
                        Delete
                      </button>
                    </div>
                    <p className="text-[8px] text-slate-400 text-center mt-0.5">
                      {fmtDate(img.createdAt)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Inventory Products under this category (special per-product image upload) */}
          <div className="space-y-1.5">
            <h3 className="text-[11px] font-bold uppercase text-slate-500 px-0.5">
              Inventory Products in {category.name} ({itemsInCategory.length})
            </h3>
            {itemsInCategory.map((it) => {
              const subCat = categories.find((c) => c.id === it.categoryId);
              const outOfStock = it.qtyInBaseUnit <= 0;
              return (
                <div
                  key={it.id}
                  className="bg-white rounded-xl p-2.5 border border-slate-200 flex items-center gap-2.5"
                >
                  <ItemImageWithFallback item={it} size="md" />
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-sm text-slate-900 truncate">{it.name}</p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {subCat && subCat.id !== category.id ? `${subCat.name} • ` : ""}
                      {outOfStock ? (
                        <span className="text-rose-600 font-bold">Out of Stock</span>
                      ) : (
                        <span>Stock: {it.qtyInBaseUnit} {it.baseUnitName}</span>
                      )}
                    </p>
                    <p className="text-[10px] font-semibold mt-0.5 text-slate-500">
                      {it.photoUrl ? (
                        <span className="text-teal-700">★ Special product image set</span>
                      ) : category.defaultImageUrl ? (
                        <span>Using {category.name} category pic</span>
                      ) : (
                        <span>No image set</span>
                      )}
                    </p>
                  </div>
                  <div className="flex flex-col gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={uploadingItemId === it.id}
                      onClick={() => {
                        targetItemIdRef.current = it.id;
                        itemFileInputRef.current?.click();
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-[11px] font-bold transition"
                    >
                      {uploadingItemId === it.id ? "…" : it.photoUrl ? "Change Pic" : "Upload Pic"}
                    </button>
                    {it.photoUrl && (
                      <button
                        type="button"
                        onClick={() => setItemPhoto(it.id, undefined)}
                        className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-[10px] font-bold transition"
                      >
                        Use Category
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Delete confirm */}
      <Sheet open={!!confirmDelete} onClose={() => setConfirmDelete(null)} title="Delete image?">
        {confirmDelete && (
          <div>
            <div className="bg-slate-50 rounded-lg p-2 mb-3 flex items-center justify-center">
              <img
                src={confirmDelete.url}
                alt="To delete"
                className="max-h-40 rounded-lg object-cover"
              />
            </div>
            <p className="text-sm text-slate-600 mb-3">
              {confirmDelete.isDefault
                ? "Deleting the default category image promotes the next image (or falls back to emoji)."
                : "This image will be removed from the category library."}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="outline" onClick={() => setConfirmDelete(null)}>
                Cancel
              </Button>
              <Button
                onClick={() => {
                  deleteCategoryImage(confirmDelete.id);
                  setConfirmDelete(null);
                }}
                className="bg-rose-600 hover:bg-rose-500 font-bold"
              >
                Delete
              </Button>
            </div>
          </div>
        )}
      </Sheet>
    </div>
  );
}
