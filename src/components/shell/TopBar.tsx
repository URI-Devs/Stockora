"use client";

import { useApp } from "@/lib/store";
import { ScreenId } from "@/lib/types";

interface HeaderConfig {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  showSync?: boolean;
}

const CONFIG: Record<string, HeaderConfig> = {
  login: { title: "Hardware Shop", subtitle: "PIN to unlock" },
  dashboard: { title: "🔩 Hardware Shop", subtitle: "Today's overview" },
  inventory: { title: "📦 Inventory", subtitle: "Stock list & items", showBack: true },
  "item-add": { title: "➕ Add Item", showBack: true },
  "item-edit": { title: "✏️ Edit Item", showBack: true },
  "item-detail": { title: "📦 Item Detail", showBack: true },
  "stock-adjust": { title: "⚖️ Stock Adjustment", showBack: true },
  "category-images": { title: "🖼️ Category Images", subtitle: "Library & defaults", showBack: true },
  "category-image-pick": { title: "🖼️ Pick Image", showBack: true },
  "sale-new": { title: "🧾 New Sale Bill", subtitle: "Quick billing" },
  "bill-history": { title: "📜 Bill History", showBack: true },
  "purchase-new": { title: "🚚 Record Purchase", showBack: true },
  return: { title: "↩️ Return Item", showBack: true },
  customers: { title: "📒 Customer Khata", subtitle: "Receivables" },
  "customer-detail": { title: "Customer Ledger", showBack: true },
  suppliers: { title: "🚚 Suppliers", subtitle: "Payables" },
  "supplier-detail": { title: "Supplier Ledger", showBack: true },
  notifications: { title: "🔔 Notifications" },
  "ai-import-review": { title: "🤖 AI Import Review", showBack: true },
  "ai-import-list": { title: "🤖 AI Import", subtitle: "Photo/PDF → items", showBack: true },
  "customer-catalog": { title: "🛍️ Price List", subtitle: "Customer view", showBack: true },
  reports: { title: "📊 Reports", subtitle: "Sales, stock & khata", showBack: true },
};

export function TopBar() {
  const screen = useApp((s) => s.screen) as ScreenId;
  const navigate = useApp((s) => s.navigate);
  const goBack = useApp((s) => s.goBack);

  const cfg = CONFIG[screen] || CONFIG.dashboard;

  return (
    <header
      className="sticky top-0 z-30 bg-teal-700 text-white shadow-md"
      style={{ paddingTop: "max(10px, env(safe-area-inset-top))" }}
    >
      <div className="px-3 py-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {cfg.showBack && (
            <button
              onClick={goBack}
              className="shrink-0 px-2.5 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center gap-1 text-sm font-bold transition active:scale-95"
              aria-label="Back"
            >
              <span className="text-base leading-none">‹</span>
              <span>Back</span>
            </button>
          )}
          <div className="min-w-0">
            <h1 className="font-extrabold text-[15px] leading-tight truncate">
              {cfg.title}
            </h1>
            {cfg.subtitle && (
              <p className="text-[11px] text-white/80 font-medium leading-tight truncate">
                {cfg.subtitle}
              </p>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
