import type { CatalogueAttribute, Category, Item } from "./types";

export interface SelectionOption {
  value: string;
  label: string;
  sublabel?: string;
  icon?: string;
  count: number;
  available: boolean;
}

export interface SelectionLevel {
  key: string;
  label: string;
  stepNumber: number;
  options: SelectionOption[];
  selected?: string;
}

export interface BreadcrumbPart {
  key: string;
  label: string;
  value?: string;
  filled: boolean;
}

export interface HierarchyResolution {
  levels: SelectionLevel[];
  matchingItems: Item[];
  resolvedItem: Item | null;
  allSelected: boolean;
  breadcrumb: BreadcrumbPart[];
}

const HEAD_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  { label: "Headless", regex: /\bheadless\b/i },
  { label: "Headed", regex: /\bheaded\b/i },
  { label: "Countersunk", regex: /\bcountersunk\b/i },
  { label: "Flat Head", regex: /\bflat\s*head\b/i },
  { label: "Round Head", regex: /\bround\s*head\b/i },
];

const USE_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  { label: "Concrete", regex: /\b(concrete|masonry)\b/i },
  { label: "Wall", regex: /\bwall\b/i },
  { label: "Wood", regex: /\b(wood|wooden|carpentry)\b/i },
  { label: "Drywall", regex: /\bdrywall\b/i },
  { label: "Metal", regex: /\b(metal|steel\s*sheet)\b/i },
  { label: "Common", regex: /\b(common|finishing|general)\b/i },
  { label: "Door", regex: /\bdoor\b/i },
  { label: "Cabinet", regex: /\bcabinet\b/i },
  { label: "Padlock", regex: /\bpadlock\b/i },
];

const SIZE_REGEXES: RegExp[] = [
  /\b\d+(?:\.\d+)?\s*[×x]\s*\d+(?:\.\d+)?(?:\s*(?:in|inch|mm|cm))?\b/i,
  /\b\d+\/\d+\s*(?:inch|in)\b/i,
  /\b\d+(?:\.\d+)?\s*(?:inch|in|mm|cm|ft|oz|kg|g|m|l|ml|amp|a)\b/i,
  /\bM\d+(?:\s*[×x]\s*\d+)?\b/i,
  /\b\d+\/\d+\b/,
  /\b\d+\s*[- ]?(?:piece|pcs|pc|gang|pin|way)\b/i,
];

function itemSearchText(item: Item, categories: Category[]): string {
  const cat = categories.find((c) => c.id === item.categoryId);
  return [item.name, item.specification ?? "", item.brand ?? "", cat?.name ?? ""].join(" ");
}

export function extractItemHead(item: Item, categories: Category[]): string | null {
  const text = itemSearchText(item, categories);
  for (const entry of HEAD_PATTERNS) {
    if (entry.regex.test(text)) return entry.label;
  }
  return null;
}

export function extractItemUse(item: Item, categories: Category[]): string | null {
  const primaryText = `${item.name} ${item.specification ?? ""}`;
  for (const entry of USE_PATTERNS) {
    if (entry.regex.test(primaryText)) return entry.label;
  }
  const cat = categories.find((c) => c.id === item.categoryId);
  if (cat) {
    for (const entry of USE_PATTERNS) {
      if (entry.regex.test(cat.name)) return entry.label;
    }
  }
  return null;
}

export function extractItemSize(item: Item): string {
  const spec = (item.specification ?? "").trim();
  const name = item.name.trim();
  for (const source of [spec, name]) {
    if (!source) continue;
    for (const regex of SIZE_REGEXES) {
      const match = source.match(regex);
      if (match) return match[0].trim();
    }
  }
  if (spec) {
    const firstPart = spec.split(",")[0].trim();
    if (firstPart) return firstPart;
  }
  return item.baseUnitName;
}

export function getMainCategoryId(item: Item, categories: Category[]): number {
  const cat = categories.find((c) => c.id === item.categoryId);
  return cat?.parentCategoryId ?? item.categoryId;
}

export function getItemsForMainCategory(
  mainCategoryId: number,
  items: Item[],
  categories: Category[]
): Item[] {
  const childIds = new Set(
    categories.filter((c) => c.parentCategoryId === mainCategoryId).map((c) => c.id)
  );
  return items.filter(
    (item) => item.isActive && (item.categoryId === mainCategoryId || childIds.has(item.categoryId))
  );
}

interface DimensionDef {
  key: string;
  label: string;
  getValue: (item: Item) => string;
  optionMeta?: Map<string, { label: string; sublabel?: string; icon?: string }>;
}

/**
 * Builds ALL option groups for a main category together on one screen (Prototype 3),
 * dynamically derived from actual DB items, subcategories, and optional CatalogueAttributes.
 */
export function buildSelectionHierarchy(
  mainCategoryId: number | null,
  selections: Record<string, string>,
  items: Item[],
  categories: Category[],
  attributes: CatalogueAttribute[] = []
): HierarchyResolution {
  if (!mainCategoryId) {
    return { levels: [], matchingItems: [], resolvedItem: null, allSelected: false, breadcrumb: [] };
  }

  const mainCat = categories.find((c) => c.id === mainCategoryId);
  const categoryItems = getItemsForMainCategory(mainCategoryId, items, categories);

  if (categoryItems.length === 0) {
    return {
      levels: [],
      matchingItems: [],
      resolvedItem: null,
      allSelected: false,
      breadcrumb: mainCat
        ? [{ key: "category", label: "Category", value: mainCat.name, filled: true }]
        : [],
    };
  }

  const dims: DimensionDef[] = [];

  // 1. Optional DB CatalogueAttributes defined for this category or its subcategories
  const childIds = new Set(
    categories.filter((c) => c.parentCategoryId === mainCategoryId).map((c) => c.id)
  );
  const relevantAttrs = attributes
    .filter((a) => a.categoryId === mainCategoryId || childIds.has(a.categoryId))
    .sort((a, b) => a.sortOrder - b.sortOrder);

  for (const attr of relevantAttrs) {
    const meta = new Map<string, { label: string; sublabel?: string }>();
    const opts = attr.options.slice().sort((a, b) => a.sortOrder - b.sortOrder);
    for (const o of opts) meta.set(o.value, { label: o.value, sublabel: o.urduValue });
    const getVal = (item: Item) => {
      const txt = itemSearchText(item, categories);
      const found = opts.find((o) =>
        new RegExp(`\\b${o.value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(txt)
      );
      return found?.value ?? "Other";
    };
    const distinct = new Set(categoryItems.map(getVal));
    if (distinct.size > 1) {
      dims.push({ key: `attr:${attr.id}`, label: attr.name, getValue: getVal, optionMeta: meta });
    }
  }

  // 2. Check Head (e.g. Headed vs Headless) & Use (e.g. Concrete, Wall, Wood, Common) across all items in this category
  const hasExplicitHeadless = categoryItems.some((it) => extractItemHead(it, categories) === "Headless");
  const headValueFor = (it: Item) => {
    const h = extractItemHead(it, categories);
    if (h) return h;
    return hasExplicitHeadless ? "Headed" : "Standard";
  };
  const distinctHeads = new Set(categoryItems.map(headValueFor));
  const hasHeadDim = distinctHeads.size > 1;

  const useValueFor = (it: Item) => extractItemUse(it, categories) ?? "General";
  const distinctUses = new Set(categoryItems.map(useValueFor));
  const hasUseDim = distinctUses.size > 1;

  // 3. Subcategory / Type dimension (used when Head+Use don't already cover the category's split)
  const childCategories = categories.filter((c) => c.parentCategoryId === mainCategoryId);
  const activeSubcats = childCategories.filter((sub) =>
    categoryItems.some((it) => it.categoryId === sub.id)
  );

  if (hasHeadDim && hasUseDim) {
    // Prototype 3 style for fasteners like Nails: Use + Head + Size all shown together!
    dims.push({ key: "use", label: "Use", getValue: useValueFor });
    dims.push({ key: "head", label: "Type / Head", getValue: headValueFor });
  } else {
    if (activeSubcats.length > 0) {
      const meta = new Map<string, { label: string; sublabel?: string; icon?: string }>();
      for (const sub of activeSubcats) {
        meta.set(String(sub.id), { label: sub.name, sublabel: sub.urduName, icon: sub.icon });
      }
      if (categoryItems.some((it) => it.categoryId === mainCategoryId)) {
        meta.set(String(mainCategoryId), {
          label: `General ${mainCat?.name ?? ""}`.trim(),
          icon: mainCat?.icon,
        });
      }
      dims.push({
        key: "subcategory",
        label: "Type",
        getValue: (it) => String(it.categoryId),
        optionMeta: meta,
      });
    }
    if (hasHeadDim) {
      dims.push({ key: "head", label: "Head", getValue: headValueFor });
    }
    if (hasUseDim && activeSubcats.length <= 1) {
      dims.push({ key: "use", label: "Use", getValue: useValueFor });
    }
  }

  // 4. Size / Spec dimension — always shown together on screen
  dims.push({
    key: "size",
    label: "Size / Spec",
    getValue: (it) => extractItemSize(it),
  });

  // Helper to filter categoryItems by all selections EXCEPT an optional excluded key
  const filterPool = (excludeKey?: string) =>
    categoryItems.filter((item) =>
      dims.every((d) => {
        if (d.key === excludeKey) return true;
        const chosen = selections[d.key];
        if (!chosen) return true;
        return d.getValue(item) === chosen;
      })
    );

  // Build every level together (all visible on one screen, with live availability cross-check)
  const levels: SelectionLevel[] = dims.map((dim, idx) => {
    const poolWithoutDim = filterPool(dim.key);
    const allValues = new Map<string, number>();
    for (const item of categoryItems) {
      const v = dim.getValue(item);
      allValues.set(v, (allValues.get(v) ?? 0) + 1);
    }

    const options: SelectionOption[] = [...allValues.entries()].map(([value, totalCount]) => {
      const compatCount = poolWithoutDim.filter((it) => dim.getValue(it) === value).length;
      const meta = dim.optionMeta?.get(value);
      return {
        value,
        label: meta?.label ?? value,
        sublabel: meta?.sublabel,
        icon: meta?.icon,
        count: compatCount > 0 ? compatCount : totalCount,
        available: compatCount > 0,
      };
    });

    const selected =
      selections[dim.key] && options.some((o) => o.value === selections[dim.key])
        ? selections[dim.key]
        : undefined;

    return {
      key: dim.key,
      label: dim.label,
      stepNumber: idx + 1,
      options,
      selected,
    };
  });

  let matchingItems = filterPool();

  // 5. Final Variant / Brand disambiguation only if all base dims are picked and >1 item still matches
  const baseAllSelected = levels.length > 0 && levels.every((l) => Boolean(l.selected));
  if (baseAllSelected && matchingItems.length > 1) {
    const prodOptions: SelectionOption[] = matchingItems.map((it) => ({
      value: String(it.id),
      label: it.brand ? `${it.name} (${it.brand})` : it.name,
      sublabel: `Rs. ${it.pricePerBaseUnit}/${it.baseUnitName}`,
      icon: it.icon,
      count: 1,
      available: true,
    }));
    const selectedProd =
      selections.product && prodOptions.some((o) => o.value === selections.product)
        ? selections.product
        : undefined;
    levels.push({
      key: "product",
      label: "Variant / Brand",
      stepNumber: levels.length + 1,
      options: prodOptions,
      selected: selectedProd,
    });
    if (selectedProd) {
      matchingItems = matchingItems.filter((it) => String(it.id) === selectedProd);
    }
  }

  const breadcrumb: BreadcrumbPart[] = [];
  if (mainCat) {
    breadcrumb.push({ key: "category", label: "Category", value: mainCat.name, filled: true });
  }
  for (const lvl of levels) {
    const opt = lvl.options.find((o) => o.value === lvl.selected);
    breadcrumb.push({
      key: lvl.key,
      label: lvl.label,
      value: opt?.label,
      filled: Boolean(lvl.selected),
    });
  }

  const allSelected = levels.length > 0 && levels.every((l) => Boolean(l.selected));
  const resolvedItem = allSelected && matchingItems.length === 1 ? matchingItems[0] : null;

  return {
    levels,
    matchingItems,
    resolvedItem,
    allSelected,
    breadcrumb,
  };
}

/**
 * Picks/toggles an option in any row (any order!). If the new choice is incompatible
 * with another row's previous selection, clears only the conflicting row(s).
 */
export function applyHierarchySelection(
  mainCategoryId: number,
  currentSelections: Record<string, string>,
  levelKey: string,
  value: string,
  items: Item[],
  categories: Category[],
  attributes: CatalogueAttribute[] = []
): Record<string, string> {
  const next: Record<string, string> = { ...currentSelections };
  if (next[levelKey] === value) {
    delete next[levelKey];
    delete next.product;
    return next;
  }

  next[levelKey] = value;
  delete next.product;

  // If the combination matches at least one item, keep all other rows untouched!
  const test = buildSelectionHierarchy(mainCategoryId, next, items, categories, attributes);
  if (test.matchingItems.length > 0) return next;

  // Otherwise clear only conflicting rows while preserving this newly clicked choice
  const resolvedOnlyNew: Record<string, string> = { [levelKey]: value };
  for (const [k, v] of Object.entries(currentSelections)) {
    if (k === levelKey || k === "product") continue;
    const candidate = { ...resolvedOnlyNew, [k]: v };
    const check = buildSelectionHierarchy(mainCategoryId, candidate, items, categories, attributes);
    if (check.matchingItems.length > 0) {
      resolvedOnlyNew[k] = v;
    }
  }
  return resolvedOnlyNew;
}

/**
 * Pre-populates all selection rows for a specific item (used when clicking a search result).
 */
export function buildSelectionsForItem(
  item: Item,
  items: Item[],
  categories: Category[],
  attributes: CatalogueAttribute[] = []
): { mainCategoryId: number; selections: Record<string, string> } {
  const mainCategoryId = getMainCategoryId(item, categories);
  const initial = buildSelectionHierarchy(mainCategoryId, {}, items, categories, attributes);
  const selections: Record<string, string> = {};

  const categoryItems = getItemsForMainCategory(mainCategoryId, items, categories);
  const hasExplicitHeadless = categoryItems.some((it) => extractItemHead(it, categories) === "Headless");

  for (const lvl of initial.levels) {
    if (lvl.key === "subcategory") {
      selections.subcategory = String(item.categoryId);
    } else if (lvl.key === "head") {
      selections.head = extractItemHead(item, categories) ?? (hasExplicitHeadless ? "Headed" : "Standard");
    } else if (lvl.key === "use") {
      selections.use = extractItemUse(item, categories) ?? "General";
    } else if (lvl.key === "size") {
      selections.size = extractItemSize(item);
    } else if (lvl.key.startsWith("attr:")) {
      const txt = itemSearchText(item, categories);
      const match = lvl.options.find((o) =>
        new RegExp(`\\b${o.value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(txt)
      );
      if (match) selections[lvl.key] = match.value;
    }
  }

  const check = buildSelectionHierarchy(mainCategoryId, selections, items, categories, attributes);
  if (check.matchingItems.length > 1) {
    selections.product = String(item.id);
  }

  return { mainCategoryId, selections };
}
