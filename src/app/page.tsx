"use client";

import { useState, useEffect } from "react";
import { useApp } from "@/lib/store";
import { TopBar } from "@/components/shell/TopBar";
import { BottomTabBar } from "@/components/shell/BottomTabBar";
import { LoginScreen } from "@/components/screens/auth/LoginScreen";
import { DashboardScreen } from "@/components/screens/dashboard/DashboardScreen";
import { InventoryScreen } from "@/components/screens/inventory/InventoryScreen";
import { ItemAddEditScreen } from "@/components/screens/inventory/ItemAddEditScreen";
import { ItemDetailScreen } from "@/components/screens/inventory/ItemDetailScreen";
import { StockAdjustmentScreen } from "@/components/screens/inventory/StockAdjustmentScreen";
import { SaleNewScreen } from "@/components/screens/sales/SaleNewScreen";
import { BillHistoryScreen } from "@/components/screens/sales/BillHistoryScreen";
import { ReturnScreen } from "@/components/screens/sales/ReturnScreen";
import { PurchaseNewScreen } from "@/components/screens/purchases/PurchaseNewScreen";
import { CustomersScreen, CustomerDetailScreen } from "@/components/screens/parties/CustomersScreen";
import { SuppliersScreen, SupplierDetailScreen } from "@/components/screens/parties/SuppliersScreen";
import { NotificationsScreen } from "@/components/screens/dashboard/NotificationsScreen";
import {
  AiImportListScreen,
  AiImportReviewScreen,
} from "@/components/screens/inventory/AiImportScreens";
import { CustomerCatalogScreen } from "@/components/screens/inventory/CustomerCatalogScreen";
import { CategoryImageLibraryScreen } from "@/components/screens/inventory/CategoryImageLibraryScreen";
import { CategoryImagePickScreen } from "@/components/screens/inventory/CategoryImagePickScreen";
import { ReportsScreen } from "@/components/screens/dashboard/ReportsScreen";
import { assertDemoExpected, seedDemoData } from "@/lib/local/demoSeed";
import { loadLocalSnapshot, localDb } from "@/lib/local/localDb";

export default function Home() {
  const [mounted, setMounted] = useState(false);
  const isAuthed = useApp((s) => s.isAuthed);
  const screen = useApp((s) => s.screen);
  const language = useApp((s) => s.shopConfig.language ?? "en");

  useEffect(() => {
    setMounted(true);
    if (new URLSearchParams(window.location.search).get("seed") === "demo") {
      void (async () => {
        const existingDemoItems = (await localDb.items.toArray()).filter((item) => item.isDemo);
        if (existingDemoItems.length === 0) {
          await seedDemoData();
        }
        try {
          await assertDemoExpected();
        } catch (error) {
          console.error("Demo data was loaded but verification reported an issue", error);
        }
        window.history.replaceState({}, "", window.location.pathname);
        const snapshot = await loadLocalSnapshot();
        if (snapshot) {
          useApp.setState(snapshot);
        }
      })().catch((error: unknown) => {
        console.error("Demo data could not be loaded into this browser", error);
      });
    }
    if ("serviceWorker" in navigator) {
      void navigator.serviceWorker.register("/sw.js");
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === "ur" ? "rtl" : "ltr";
    document.documentElement.style.fontFamily = language === "ur" ? "Noto Naskh Arabic, var(--font-geist-sans)" : "var(--font-geist-sans)";
  }, [language]);

  if (!mounted) {
    return (
      <div className="min-h-screen bg-[#f1f5f4] flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-teal-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!isAuthed || screen === "login") {
    return <LoginScreen />;
  }

  return (
    <div className="min-h-screen bg-[#f1f5f4] max-w-[560px] mx-auto">
      <TopBar />
      <main className="min-h-[calc(100vh-110px)]">
        {screen === "dashboard" && <DashboardScreen />}
        {screen === "inventory" && <InventoryScreen />}
        {(screen === "item-add" || screen === "item-edit") && <ItemAddEditScreen />}
        {screen === "item-detail" && <ItemDetailScreen />}
        {screen === "stock-adjust" && <StockAdjustmentScreen />}
        {screen === "sale-new" && <SaleNewScreen />}
        {screen === "bill-history" && <BillHistoryScreen />}
        {screen === "return" && <ReturnScreen />}
        {screen === "purchase-new" && <PurchaseNewScreen />}
        {screen === "customers" && <CustomersScreen />}
        {screen === "customer-detail" && <CustomerDetailScreen />}
        {screen === "suppliers" && <SuppliersScreen />}
        {screen === "supplier-detail" && <SupplierDetailScreen />}
        {screen === "notifications" && <NotificationsScreen />}
        {screen === "ai-import-list" && <AiImportListScreen />}
        {screen === "ai-import-review" && <AiImportReviewScreen />}
        {screen === "customer-catalog" && <CustomerCatalogScreen />}
        {screen === "category-images" && <CategoryImageLibraryScreen />}
        {screen === "category-image-pick" && <CategoryImagePickScreen />}
        {screen === "reports" && <ReportsScreen />}
      </main>
      <BottomTabBar />
    </div>
  );
}
