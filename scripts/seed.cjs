/* eslint-disable @typescript-eslint/no-require-imports */
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

// 5 main hardware categories with 13 subcategories (stored via parentCategoryId)
const MAIN_CATEGORIES = [
  {
    key: "nails",
    syncUuid: "demo-cat-nails-0001",
    name: "Nails",
    urduName: "کیل",
    icon: "📍",
    defaultImageUrl: "/images/products/steel-nail.svg",
    subcategories: [
      { key: "nails-common", syncUuid: "demo-sub-nails-common", name: "Common Nails", urduName: "عام کیل", icon: "📍" },
      { key: "nails-headless", syncUuid: "demo-sub-nails-headless", name: "Headless Nails", urduName: "بغیر سر کیل", icon: "📍" },
      { key: "nails-wall", syncUuid: "demo-sub-nails-wall", name: "Wall & Concrete Nails", urduName: "دیوار و کنکریٹ کیل", icon: "🧱" },
      { key: "nails-wooden", syncUuid: "demo-sub-nails-wooden", name: "Wooden Nails", urduName: "لکڑی کیل", icon: "🪵" },
    ],
  },
  {
    key: "screws",
    syncUuid: "demo-cat-screws-0002",
    name: "Screws",
    urduName: "پیچ",
    icon: "🪛",
    defaultImageUrl: "/images/products/wood-screw.svg",
    subcategories: [
      { key: "screws-wood", syncUuid: "demo-sub-screws-wood", name: "Wood Screws", urduName: "لکڑی پیچ", icon: "🪛" },
      { key: "screws-drywall", syncUuid: "demo-sub-screws-drywall", name: "Drywall Screws", urduName: "ڈرائی وال پیچ", icon: "🔩" },
    ],
  },
  {
    key: "tools",
    syncUuid: "demo-cat-tools-0003",
    name: "Tools",
    urduName: "اوزار",
    icon: "🛠️",
    defaultImageUrl: "/images/products/hammer.svg",
    subcategories: [
      { key: "tools-hammers", syncUuid: "demo-sub-tools-hammers", name: "Hammers", urduName: "ہتھوڑے", icon: "🔨" },
      { key: "tools-screwdrivers", syncUuid: "demo-sub-tools-screwdrivers", name: "Screwdrivers", urduName: "اسکرو ڈرائیور", icon: "🪛" },
      { key: "tools-pliers", syncUuid: "demo-sub-tools-pliers", name: "Pliers", urduName: "پلاس", icon: "🔧" },
    ],
  },
  {
    key: "electrical",
    syncUuid: "demo-cat-electrical-0004",
    name: "Electrical",
    urduName: "بجلی کا سامان",
    icon: "⚡",
    defaultImageUrl: null,
    subcategories: [
      { key: "elec-switches", syncUuid: "demo-sub-elec-switches", name: "Switches", urduName: "سوئچ", icon: "🔘" },
      { key: "elec-sockets", syncUuid: "demo-sub-elec-sockets", name: "Sockets", urduName: "ساکٹ", icon: "🔌" },
      { key: "elec-wire", syncUuid: "demo-sub-elec-wire", name: "Electrical Wire", urduName: "بجلی کی تار", icon: "⚡" },
    ],
  },
  {
    key: "plumbing",
    syncUuid: "demo-cat-plumbing-0005",
    name: "Plumbing",
    urduName: "پلمبنگ",
    icon: "🚰",
    defaultImageUrl: null,
    subcategories: [
      { key: "plumb-pvc-pipes", syncUuid: "demo-sub-plumb-pvc-pipes", name: "PVC Pipes", urduName: "پی وی سی پائپ", icon: "🪠" },
      { key: "plumb-elbows", syncUuid: "demo-sub-plumb-elbows", name: "Elbows & Fittings", urduName: "ایلبو و فٹنگز", icon: "🔩" },
      { key: "plumb-taps", syncUuid: "demo-sub-plumb-taps", name: "Taps", urduName: "نلکے", icon: "🚰" },
    ],
  },
];

// 15 realistic Pakistani hardware store products (prices in PKR)
const DEMO_PRODUCTS = [
  // Nails (5)
  {
    syncUuid: "demo-item-common-nail-2in",
    skuCode: "NL-CMN-20",
    categoryKey: "nails-common",
    name: "Common Wire Nail 2 inch",
    urduName: "عام تار کیل 2 انچ",
    brand: "Pak Steel",
    specification: "2 inch, 12 gauge",
    icon: "📍",
    photoUrl: "/images/products/steel-nail.svg",
    baseUnitName: "Kg",
    openingQty: 30,
    pricePerBaseUnit: 460,
    costPerBaseUnit: 380,
    lowStockThreshold: 6,
    saleMode: "WEIGHT",
    extraUnits: [{ unitName: "Bag", conversionToBase: 25 }],
  },
  {
    syncUuid: "demo-item-headless-nail-15in",
    skuCode: "NL-HDL-15",
    categoryKey: "nails-headless",
    name: "Headless Finishing Nail 1.5 inch",
    urduName: "بغیر سر کیل 1.5 انچ",
    brand: "Pak Steel",
    specification: "1.5 inch, polished",
    icon: "📍",
    photoUrl: "/images/products/steel-nail.svg",
    baseUnitName: "Packet",
    openingQty: 35,
    pricePerBaseUnit: 180,
    costPerBaseUnit: 140,
    lowStockThreshold: 8,
    saleMode: "QTY",
    extraUnits: [{ unitName: "Box", conversionToBase: 10 }],
  },
  {
    syncUuid: "demo-item-wall-nail-2in",
    skuCode: "NL-WLL-20",
    categoryKey: "nails-wall",
    name: "Hardened Wall Nail 2 inch",
    urduName: "دیوار کیل 2 انچ",
    brand: "Master Fasteners",
    specification: "2 inch, hardened steel",
    icon: "🧱",
    photoUrl: "/images/products/steel-nail.svg",
    baseUnitName: "Packet",
    openingQty: 40,
    pricePerBaseUnit: 210,
    costPerBaseUnit: 165,
    lowStockThreshold: 10,
    saleMode: "QTY",
    extraUnits: [{ unitName: "Box", conversionToBase: 10 }],
  },
  {
    syncUuid: "demo-item-wooden-nail-1in",
    skuCode: "NL-WDN-10",
    categoryKey: "nails-wooden",
    name: "Wooden Brad Nail 1 inch",
    urduName: "لکڑی کیل 1 انچ",
    brand: "Pak Steel",
    specification: "1 inch, carpentry grade",
    icon: "🪵",
    photoUrl: "/images/products/steel-nail.svg",
    baseUnitName: "Packet",
    openingQty: 28,
    pricePerBaseUnit: 150,
    costPerBaseUnit: 115,
    lowStockThreshold: 6,
    saleMode: "QTY",
    extraUnits: [],
  },
  {
    syncUuid: "demo-item-concrete-nail-25in",
    skuCode: "NL-CNC-25",
    categoryKey: "nails-wall",
    name: "Concrete Masonry Nail 2.5 inch",
    urduName: "کنکریٹ کیل 2.5 انچ",
    brand: "Master Fasteners",
    specification: "2.5 inch, fluted masonry",
    icon: "🧱",
    photoUrl: "/images/products/steel-nail.svg",
    baseUnitName: "Packet",
    openingQty: 25,
    pricePerBaseUnit: 240,
    costPerBaseUnit: 190,
    lowStockThreshold: 8,
    saleMode: "QTY",
    extraUnits: [{ unitName: "Box", conversionToBase: 10 }],
  },

  // Screws (2)
  {
    syncUuid: "demo-item-wood-screw-15in",
    skuCode: "SC-WD-15",
    categoryKey: "screws-wood",
    name: "Wood Screw 1.5 inch (Countersunk)",
    urduName: "لکڑی پیچ 1.5 انچ",
    brand: "Lahore Fasteners",
    specification: "1.5 inch x #8, zinc plated",
    icon: "🪛",
    photoUrl: "/images/products/wood-screw.svg",
    baseUnitName: "Piece",
    openingQty: 500,
    pricePerBaseUnit: 4,
    costPerBaseUnit: 2.5,
    lowStockThreshold: 100,
    saleMode: "QTY",
    extraUnits: [{ unitName: "Box", conversionToBase: 100 }],
  },
  {
    syncUuid: "demo-item-drywall-screw-125in",
    skuCode: "SC-DW-125",
    categoryKey: "screws-drywall",
    name: "Black Drywall Screw 1.25 inch",
    urduName: "ڈرائی وال پیچ 1.25 انچ",
    brand: "Lahore Fasteners",
    specification: "1.25 inch, black phosphate",
    icon: "🔩",
    photoUrl: "/images/products/wood-screw.svg",
    baseUnitName: "Piece",
    openingQty: 600,
    pricePerBaseUnit: 3,
    costPerBaseUnit: 1.8,
    lowStockThreshold: 120,
    saleMode: "QTY",
    extraUnits: [{ unitName: "Box", conversionToBase: 100 }],
  },

  // Tools (3)
  {
    syncUuid: "demo-item-claw-hammer-16oz",
    skuCode: "TL-HMR-16",
    categoryKey: "tools-hammers",
    name: "Claw Hammer 16 oz (Fiberglass)",
    urduName: "ہتھوڑا 16 اونس",
    brand: "Ingco",
    specification: "16 oz, anti-slip grip",
    icon: "🔨",
    photoUrl: "/images/products/hammer.svg",
    baseUnitName: "Piece",
    openingQty: 15,
    pricePerBaseUnit: 850,
    costPerBaseUnit: 620,
    lowStockThreshold: 4,
    saleMode: "QTY",
    extraUnits: [],
  },
  {
    syncUuid: "demo-item-screwdriver-set-6pc",
    skuCode: "TL-SCD-06",
    categoryKey: "tools-screwdrivers",
    name: "Insulated Screwdriver Set (6-Piece)",
    urduName: "اسکرو ڈرائیور سیٹ",
    brand: "Total Tools",
    specification: "6 pcs flat & Phillips magnetic",
    icon: "🪛",
    photoUrl: "/images/products/screwdriver-set.svg",
    baseUnitName: "Set",
    openingQty: 12,
    pricePerBaseUnit: 950,
    costPerBaseUnit: 710,
    lowStockThreshold: 3,
    saleMode: "QTY",
    extraUnits: [],
  },
  {
    syncUuid: "demo-item-combination-pliers-8in",
    skuCode: "TL-PLR-08",
    categoryKey: "tools-pliers",
    name: "Combination Pliers 8 inch",
    urduName: "پلاس 8 انچ",
    brand: "Ingco",
    specification: "8 inch, heavy-duty chrome vanadium",
    icon: "🔧",
    photoUrl: "/images/products/hammer.svg",
    baseUnitName: "Piece",
    openingQty: 18,
    pricePerBaseUnit: 680,
    costPerBaseUnit: 490,
    lowStockThreshold: 5,
    saleMode: "QTY",
    extraUnits: [],
  },

  // Electrical (3)
  {
    syncUuid: "demo-item-piano-switch-1g",
    skuCode: "EL-SWT-1G",
    categoryKey: "elec-switches",
    name: "1-Gang Piano Light Switch (10A)",
    urduName: "پیانو سوئچ 10 ایمپئر",
    brand: "Clipsal",
    specification: "10A, 250V white polycarbonate",
    icon: "🔘",
    photoUrl: null,
    baseUnitName: "Piece",
    openingQty: 60,
    pricePerBaseUnit: 120,
    costPerBaseUnit: 85,
    lowStockThreshold: 15,
    saleMode: "QTY",
    extraUnits: [{ unitName: "Box", conversionToBase: 12 }],
  },
  {
    syncUuid: "demo-item-power-socket-13a",
    skuCode: "EL-SCK-13",
    categoryKey: "elec-sockets",
    name: "3-Pin Multi Power Socket (13A)",
    urduName: "پاور ساکٹ 13 ایمپئر",
    brand: "Clipsal",
    specification: "13A shuttered universal socket",
    icon: "🔌",
    photoUrl: null,
    baseUnitName: "Piece",
    openingQty: 45,
    pricePerBaseUnit: 240,
    costPerBaseUnit: 175,
    lowStockThreshold: 10,
    saleMode: "QTY",
    extraUnits: [{ unitName: "Box", conversionToBase: 10 }],
  },
  {
    syncUuid: "demo-item-copper-wire-329",
    skuCode: "EL-WIR-329",
    categoryKey: "elec-wire",
    name: "Copper Electrical Wire 3/29",
    urduName: "بجلی کی کاپر تار 3/29",
    brand: "Pakistan Cables",
    specification: "99.9% pure copper, PVC insulated",
    icon: "⚡",
    photoUrl: null,
    baseUnitName: "Meter",
    openingQty: 180,
    pricePerBaseUnit: 95,
    costPerBaseUnit: 72,
    lowStockThreshold: 45,
    saleMode: "QTY",
    extraUnits: [{ unitName: "Coil", conversionToBase: 90 }],
  },

  // Plumbing (3)
  {
    syncUuid: "demo-item-pvc-pipe-1in",
    skuCode: "PL-PVC-10",
    categoryKey: "plumb-pvc-pipes",
    name: "UPVC Pressure Pipe 1 inch (13 ft)",
    urduName: "پی وی سی پائپ 1 انچ",
    brand: "Dadex",
    specification: "1 inch Schedule 40, 13 ft length",
    icon: "🪠",
    photoUrl: null,
    baseUnitName: "Length",
    openingQty: 35,
    pricePerBaseUnit: 780,
    costPerBaseUnit: 610,
    lowStockThreshold: 8,
    saleMode: "QTY",
    extraUnits: [],
  },
  {
    syncUuid: "demo-item-pvc-elbow-1in",
    skuCode: "PL-ELB-10",
    categoryKey: "plumb-elbows",
    name: "PVC 90° Elbow 1 inch",
    urduName: "پی وی سی ایلبو 1 انچ",
    brand: "Dadex",
    specification: "1 inch solvent-weld 90 degree",
    icon: "🔩",
    photoUrl: null,
    baseUnitName: "Piece",
    openingQty: 80,
    pricePerBaseUnit: 65,
    costPerBaseUnit: 45,
    lowStockThreshold: 20,
    saleMode: "QTY",
    extraUnits: [{ unitName: "Bag", conversionToBase: 20 }],
  },
  {
    syncUuid: "demo-item-brass-tap-half",
    skuCode: "PL-TAP-05",
    categoryKey: "plumb-taps",
    name: "Chrome Brass Bib Tap 1/2 inch",
    urduName: "پیتل نلکا آدھا انچ",
    brand: "Master Sanitary",
    specification: "1/2 inch quarter-turn brass body",
    icon: "🚰",
    photoUrl: null,
    baseUnitName: "Piece",
    openingQty: 22,
    pricePerBaseUnit: 650,
    costPerBaseUnit: 480,
    lowStockThreshold: 6,
    saleMode: "QTY",
    extraUnits: [],
  },
];

async function upsertCategory({ syncUuid, name, urduName, icon, parentCategoryId, defaultImageUrl }) {
  let existing = await prisma.category.findUnique({ where: { syncUuid } });
  if (!existing) {
    existing = await prisma.category.findFirst({
      where: { name, parentCategoryId: parentCategoryId ?? null },
    });
  }
  if (existing) {
    return prisma.category.update({
      where: { id: existing.id },
      data: {
        syncUuid: existing.syncUuid ?? syncUuid,
        urduName: existing.urduName ?? urduName,
        icon: existing.icon || icon,
        parentCategoryId: parentCategoryId ?? null,
        defaultImageUrl: existing.defaultImageUrl ?? defaultImageUrl ?? null,
        imageUrl: existing.imageUrl ?? defaultImageUrl ?? null,
      },
    });
  }
  const created = await prisma.category.create({
    data: {
      shopId: 1,
      syncUuid,
      name,
      urduName,
      icon,
      parentCategoryId: parentCategoryId ?? null,
      defaultImageUrl: defaultImageUrl ?? null,
      imageUrl: defaultImageUrl ?? null,
    },
  });
  if (defaultImageUrl) {
    await prisma.categoryImage.create({
      data: { categoryId: created.id, url: defaultImageUrl, isDefault: true },
    });
  }
  return created;
}

async function main() {
  await prisma.shopConfig.upsert({
    where: { id: 1 },
    update: {},
    create: { shopId: 1 },
  });

  const categoryIdByKey = new Map();

  for (const mainCat of MAIN_CATEGORIES) {
    const parent = await upsertCategory({
      syncUuid: mainCat.syncUuid,
      name: mainCat.name,
      urduName: mainCat.urduName,
      icon: mainCat.icon,
      parentCategoryId: null,
      defaultImageUrl: mainCat.defaultImageUrl,
    });
    categoryIdByKey.set(mainCat.key, parent.id);

    for (const sub of mainCat.subcategories) {
      const child = await upsertCategory({
        syncUuid: sub.syncUuid,
        name: sub.name,
        urduName: sub.urduName,
        icon: sub.icon,
        parentCategoryId: parent.id,
        defaultImageUrl: mainCat.defaultImageUrl,
      });
      categoryIdByKey.set(sub.key, child.id);
    }
  }

  let createdItems = 0;
  let skippedItems = 0;

  for (const prod of DEMO_PRODUCTS) {
    const categoryId = categoryIdByKey.get(prod.categoryKey);
    const existing =
      (await prisma.item.findUnique({ where: { syncUuid: prod.syncUuid } })) ||
      (await prisma.item.findFirst({ where: { OR: [{ skuCode: prod.skuCode }, { name: prod.name }] } }));

    if (existing) {
      skippedItems++;
      continue;
    }

    const item = await prisma.item.create({
      data: {
        shopId: 1,
        syncUuid: prod.syncUuid,
        categoryId,
        name: prod.name,
        urduName: prod.urduName,
        skuCode: prod.skuCode,
        brand: prod.brand,
        specification: prod.specification,
        icon: prod.icon,
        photoUrl: prod.photoUrl,
        baseUnitName: prod.baseUnitName,
        initialQtyInBaseUnit: prod.openingQty,
        qtyInBaseUnit: prod.openingQty,
        pricePerBaseUnit: prod.pricePerBaseUnit,
        costPerBaseUnit: prod.costPerBaseUnit,
        lowStockThreshold: prod.lowStockThreshold,
        saleMode: prod.saleMode,
        isActive: true,
        units: {
          create: [
            {
              syncUuid: `${prod.syncUuid}-unit-base`,
              unitName: prod.baseUnitName,
              conversionToBase: 1,
              isBaseUnit: true,
            },
            ...prod.extraUnits.map((u, idx) => ({
              syncUuid: `${prod.syncUuid}-unit-extra-${idx + 1}`,
              unitName: u.unitName,
              conversionToBase: u.conversionToBase,
              isBaseUnit: false,
            })),
          ],
        },
      },
    });

    if (prod.openingQty > 0) {
      await prisma.stockAdjustment.create({
        data: {
          itemId: item.id,
          type: "initial",
          deltaInBaseUnit: prod.openingQty,
          newQtyInBaseUnit: prod.openingQty,
          reason: "Opening stock (demo seed)",
        },
      });
      await prisma.inventoryMovement.create({
        data: {
          shopId: 1,
          itemId: item.id,
          type: "OPENING",
          deltaInBaseUnit: prod.openingQty,
          newQtyInBaseUnit: prod.openingQty,
          referenceType: "opening",
          referenceId: item.id,
          referenceUuid: prod.syncUuid,
          reason: "Opening stock (demo seed)",
          costSnapshot: prod.costPerBaseUnit,
        },
      });
    }
    createdItems++;
  }

  const [totalCategories, totalItems] = await Promise.all([
    prisma.category.count(),
    prisma.item.count(),
  ]);
  console.log(
    `Seed complete: ${createdItems} products added, ${skippedItems} already existed. Totals in DB: ${totalCategories} categories/subcategories, ${totalItems} products.`
  );
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
