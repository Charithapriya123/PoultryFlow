import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";

interface ChickenType {
  name: string;
  defaultRate?: number;
}

interface Company {
  id: string;
  name: string;
  phone: string;
  address: string;
  type: "supplier" | "buyer" | "both";
  createdAt: number;
}

interface Sale {
  id: string;
  date: string;
  customerName: string;
  companyId?: string; // Optional company link
  chickenType: string;
  birdsCount?: number; // Added: number of birds sold
  weight: number; // in kg
  rate: number; // price per kg
  totalAmount: number;
  paymentStatus: "Paid" | "Pending" | "Partial";
  paymentMethod: "Cash" | "Bank Transfer" | "UPI" | "Credit";
  notes: string;
  createdAt: number;
}

interface Purchase {
  id: string;
  date: string;
  companyId: string;
  companyName: string;
  itemType: string;
  quantity: number;
  unit: string;
  rate: number; // price per unit
  totalAmount: number;
  paymentStatus: "Paid" | "Pending" | "Partial";
  paymentMethod: "Cash" | "Bank Transfer" | "UPI" | "Credit";
  notes: string;
  birdsCount?: number; // Added: option to track birds count in purchase
  weight?: number; // Added: option to track weight in purchase
  createdAt: number;
}

interface DB {
  companies: Company[];
  sales: Sale[];
  purchases: Purchase[];
  birdsStock?: number;
  weightStock?: number;
  chickenTypes?: ChickenType[];
  purchaseClassifications?: string[];
}

const DB_FILE = path.join(process.cwd(), "db_chicken.json");

// Default initial data
const INITIAL_DATA: DB = {
  companies: [
    {
      id: "co_1",
      name: "Apex Feeds Ltd",
      phone: "+1 (555) 019-2834",
      address: "102 Industrial Parkway, Sector 4",
      type: "supplier",
      createdAt: Date.now() - 30 * 24 * 60 * 60 * 1000,
    },
    {
      id: "co_2",
      name: "Standard Hatcheries",
      phone: "+1 (555) 023-4567",
      address: "45 Hatchery Road, Green Valley",
      type: "supplier",
      createdAt: Date.now() - 25 * 24 * 60 * 60 * 1000,
    },
    {
      id: "co_3",
      name: "Metro Chicken Wholesalers",
      phone: "+1 (555) 034-5678",
      address: "Downtown Market Stall 12, City Center",
      type: "buyer",
      createdAt: Date.now() - 20 * 24 * 60 * 60 * 1000,
    },
    {
      id: "co_4",
      name: "Golden Farms Poultry",
      phone: "+1 (555) 045-6789",
      address: "Route 9 North, Farmville",
      type: "both",
      createdAt: Date.now() - 15 * 24 * 60 * 60 * 1000,
    },
    {
      id: "co_5",
      name: "Swift Logistics & Buyers",
      phone: "+1 (555) 056-7890",
      address: "88 Logistics Way, Port Area",
      type: "buyer",
      createdAt: Date.now() - 10 * 24 * 60 * 60 * 1000,
    }
  ],
  sales: [
    {
      id: "sale_1",
      date: "2026-07-10",
      customerName: "Metro Chicken Wholesalers",
      companyId: "co_3",
      chickenType: "Live",
      weight: 450,
      rate: 3.2,
      totalAmount: 1440,
      paymentStatus: "Paid",
      paymentMethod: "Bank Transfer",
      notes: "Batch #B203, average weight 1.8kg per bird.",
      createdAt: Date.now() - 6 * 24 * 60 * 60 * 1000,
    },
    {
      id: "sale_2",
      date: "2026-07-11",
      customerName: "Local Retailer Market",
      chickenType: "Dressed",
      weight: 120,
      rate: 4.8,
      totalAmount: 576,
      paymentStatus: "Paid",
      paymentMethod: "Cash",
      notes: "Delivered fresh early morning.",
      createdAt: Date.now() - 5 * 24 * 60 * 60 * 1000,
    },
    {
      id: "sale_3",
      date: "2026-07-12",
      customerName: "Golden Farms Poultry",
      companyId: "co_4",
      chickenType: "Parts",
      weight: 80,
      rate: 5.5,
      totalAmount: 440,
      paymentStatus: "Pending",
      paymentMethod: "Credit",
      notes: "Chicken breasts and wings order.",
      createdAt: Date.now() - 4 * 24 * 60 * 60 * 1000,
    },
    {
      id: "sale_4",
      date: "2026-07-14",
      customerName: "Swift Logistics & Buyers",
      companyId: "co_5",
      chickenType: "Live",
      weight: 680,
      rate: 3.1,
      totalAmount: 2108,
      paymentStatus: "Partial",
      paymentMethod: "UPI",
      notes: "Advance payment received. Balance due in 7 days.",
      createdAt: Date.now() - 2 * 24 * 60 * 60 * 1000,
    },
    {
      id: "sale_5",
      date: "2026-07-15",
      customerName: "Hotel Regency Grill",
      chickenType: "Dressed",
      weight: 95,
      rate: 4.9,
      totalAmount: 465.5,
      paymentStatus: "Paid",
      paymentMethod: "UPI",
      notes: "Premium grade clean dressed chicken.",
      createdAt: Date.now() - 1 * 24 * 60 * 60 * 1000,
    }
  ],
  purchases: [
    {
      id: "purch_1",
      date: "2026-07-08",
      companyId: "co_1",
      companyName: "Apex Feeds Ltd",
      itemType: "Feed",
      quantity: 50,
      unit: "bags",
      rate: 28,
      totalAmount: 1400,
      paymentStatus: "Paid",
      paymentMethod: "Bank Transfer",
      notes: "Broiler Starter Feed, 50kg bags.",
      createdAt: Date.now() - 8 * 24 * 60 * 60 * 1000,
    },
    {
      id: "purch_2",
      date: "2026-07-09",
      companyId: "co_2",
      companyName: "Standard Hatcheries",
      itemType: "Chicks",
      quantity: 1500,
      unit: "pcs",
      rate: 0.85,
      totalAmount: 1275,
      paymentStatus: "Paid",
      paymentMethod: "Bank Transfer",
      notes: "Day-old broiler chicks high yield.",
      createdAt: Date.now() - 7 * 24 * 60 * 60 * 1000,
    },
    {
      id: "purch_3",
      date: "2026-07-12",
      companyId: "co_1",
      companyName: "Apex Feeds Ltd",
      itemType: "Feed",
      quantity: 30,
      unit: "bags",
      rate: 30,
      totalAmount: 900,
      paymentStatus: "Pending",
      paymentMethod: "Credit",
      notes: "Broiler Finisher Feed, high protein.",
      createdAt: Date.now() - 4 * 24 * 60 * 60 * 1000,
    },
    {
      id: "purch_4",
      date: "2026-07-13",
      companyId: "co_4",
      companyName: "Golden Farms Poultry",
      itemType: "Medicine",
      quantity: 10,
      unit: "boxes",
      rate: 45,
      totalAmount: 450,
      paymentStatus: "Paid",
      paymentMethod: "Cash",
      notes: "Essential poultry vaccines & vitamins.",
      createdAt: Date.now() - 3 * 24 * 60 * 60 * 1000,
    }
  ],
  birdsStock: 1200,
  weightStock: 2500,
  chickenTypes: [
    { name: "Live", defaultRate: 160 },
    { name: "Dressed", defaultRate: 220 },
    { name: "Parts", defaultRate: 250 },
    { name: "Other", defaultRate: 150 }
  ],
  purchaseClassifications: [
    "Chicks",
    "Feed",
    "Medicine",
    "Equipment",
    "Live Chicken",
    "Other"
  ]
};

// Ensure DB file exists
function readDB(): DB {
  try {
    if (fs.existsSync(DB_FILE)) {
      const content = fs.readFileSync(DB_FILE, "utf-8");
      const db = JSON.parse(content);
      // Migration fallback for baseline stock
      if (db.birdsStock === undefined) db.birdsStock = 1200;
      if (db.weightStock === undefined) db.weightStock = 2500;
      if (!db.chickenTypes) {
        db.chickenTypes = [
          { name: "Live", defaultRate: 160 },
          { name: "Dressed", defaultRate: 220 },
          { name: "Parts", defaultRate: 250 },
          { name: "Other", defaultRate: 150 }
        ];
      }
      if (!db.purchaseClassifications) {
        db.purchaseClassifications = [
          "Chicks",
          "Feed",
          "Medicine",
          "Equipment",
          "Live Chicken",
          "Other"
        ];
      }
      return db;
    }
  } catch (error) {
    console.error("Error reading database file, using defaults:", error);
  }
  // If reading fails or file doesn't exist, write defaults and return
  writeDB(INITIAL_DATA);
  return INITIAL_DATA;
}

function writeDB(data: DB) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf-8");
  } catch (error) {
    console.error("Error writing database file:", error);
  }
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Endpoints
  // 1. Get entire synced state
  app.get("/api/data", (req, res) => {
    const db = readDB();
    res.json(db);
  });

  // 2. Add a sale
  app.post("/api/sales", (req, res) => {
    const db = readDB();
    const newSale: Sale = {
      id: "sale_" + Math.random().toString(36).substr(2, 9),
      date: req.body.date || new Date().toISOString().split("T")[0],
      customerName: req.body.customerName || "Walk-in Customer",
      companyId: req.body.companyId || undefined,
      chickenType: req.body.chickenType || "Live",
      birdsCount: req.body.birdsCount !== undefined ? Number(req.body.birdsCount) : undefined,
      weight: Number(req.body.weight) || 0,
      rate: Number(req.body.rate) || 0,
      totalAmount: Number(req.body.totalAmount) || (Number(req.body.weight) * Number(req.body.rate)) || 0,
      paymentStatus: req.body.paymentStatus || "Pending",
      paymentMethod: req.body.paymentMethod || "Cash",
      notes: req.body.notes || "",
      createdAt: Date.now(),
    };
    db.sales.unshift(newSale); // Newest first
    writeDB(db);
    res.status(201).json(newSale);
  });

  // Delete a sale
  app.delete("/api/sales/:id", (req, res) => {
    const db = readDB();
    const id = req.params.id;
    const initialCount = db.sales.length;
    db.sales = db.sales.filter(s => s.id !== id);
    if (db.sales.length < initialCount) {
      writeDB(db);
      res.json({ success: true, message: "Sale deleted successfully" });
    } else {
      res.status(404).json({ success: false, message: "Sale not found" });
    }
  });

  // 3. Add a purchase
  app.post("/api/purchases", (req, res) => {
    const db = readDB();
    const newPurchase: Purchase = {
      id: "purch_" + Math.random().toString(36).substr(2, 9),
      date: req.body.date || new Date().toISOString().split("T")[0],
      companyId: req.body.companyId || "",
      companyName: req.body.companyName || "Unknown supplier",
      itemType: req.body.itemType || "Other",
      quantity: Number(req.body.quantity) || 0,
      unit: req.body.unit || "pcs",
      rate: Number(req.body.rate) || 0,
      totalAmount: Number(req.body.totalAmount) || (Number(req.body.quantity) * Number(req.body.rate)) || 0,
      paymentStatus: req.body.paymentStatus || "Pending",
      paymentMethod: req.body.paymentMethod || "Cash",
      notes: req.body.notes || "",
      birdsCount: req.body.birdsCount !== undefined ? (req.body.birdsCount ? Number(req.body.birdsCount) : undefined) : undefined,
      weight: req.body.weight !== undefined ? (req.body.weight ? Number(req.body.weight) : undefined) : undefined,
      createdAt: Date.now(),
    };
    db.purchases.unshift(newPurchase); // Newest first
    writeDB(db);
    res.status(201).json(newPurchase);
  });

  // Delete a purchase
  app.delete("/api/purchases/:id", (req, res) => {
    const db = readDB();
    const id = req.params.id;
    const initialCount = db.purchases.length;
    db.purchases = db.purchases.filter(p => p.id !== id);
    if (db.purchases.length < initialCount) {
      writeDB(db);
      res.json({ success: true, message: "Purchase deleted successfully" });
    } else {
      res.status(404).json({ success: false, message: "Purchase not found" });
    }
  });

  // 4. Add a company
  app.post("/api/companies", (req, res) => {
    const db = readDB();
    const newCompany: Company = {
      id: "co_" + Math.random().toString(36).substr(2, 9),
      name: req.body.name || "Unnamed Company",
      phone: req.body.phone || "",
      address: req.body.address || "",
      type: req.body.type || "both",
      createdAt: Date.now(),
    };
    db.companies.push(newCompany);
    writeDB(db);
    res.status(201).json(newCompany);
  });

  // Delete a company
  app.delete("/api/companies/:id", (req, res) => {
    const db = readDB();
    const id = req.params.id;
    const initialCount = db.companies.length;
    db.companies = db.companies.filter(c => c.id !== id);
    if (db.companies.length < initialCount) {
      writeDB(db);
      res.json({ success: true, message: "Company deleted successfully" });
    } else {
      res.status(404).json({ success: false, message: "Company not found" });
    }
  });

  // Edit a sale
  app.put("/api/sales/:id", (req, res) => {
    const db = readDB();
    const id = req.params.id;
    const saleIndex = db.sales.findIndex(s => s.id === id);
    if (saleIndex !== -1) {
      db.sales[saleIndex] = {
        ...db.sales[saleIndex],
        date: req.body.date || db.sales[saleIndex].date,
        customerName: req.body.customerName || db.sales[saleIndex].customerName,
        companyId: req.body.companyId !== undefined ? req.body.companyId : db.sales[saleIndex].companyId,
        chickenType: req.body.chickenType || db.sales[saleIndex].chickenType,
        birdsCount: req.body.birdsCount !== undefined ? (req.body.birdsCount ? Number(req.body.birdsCount) : undefined) : db.sales[saleIndex].birdsCount,
        weight: req.body.weight !== undefined ? Number(req.body.weight) : db.sales[saleIndex].weight,
        rate: req.body.rate !== undefined ? Number(req.body.rate) : db.sales[saleIndex].rate,
        totalAmount: req.body.totalAmount !== undefined ? Number(req.body.totalAmount) : (req.body.weight !== undefined && req.body.rate !== undefined ? Number(req.body.weight) * Number(req.body.rate) : db.sales[saleIndex].totalAmount),
        paymentStatus: req.body.paymentStatus || db.sales[saleIndex].paymentStatus,
        paymentMethod: req.body.paymentMethod || db.sales[saleIndex].paymentMethod,
        notes: req.body.notes !== undefined ? req.body.notes : db.sales[saleIndex].notes,
      };
      writeDB(db);
      res.json(db.sales[saleIndex]);
    } else {
      res.status(404).json({ success: false, message: "Sale not found" });
    }
  });

  // Edit a purchase
  app.put("/api/purchases/:id", (req, res) => {
    const db = readDB();
    const id = req.params.id;
    const purchIndex = db.purchases.findIndex(p => p.id === id);
    if (purchIndex !== -1) {
      db.purchases[purchIndex] = {
        ...db.purchases[purchIndex],
        date: req.body.date || db.purchases[purchIndex].date,
        companyId: req.body.companyId || db.purchases[purchIndex].companyId,
        companyName: req.body.companyName || db.purchases[purchIndex].companyName,
        itemType: req.body.itemType || db.purchases[purchIndex].itemType,
        quantity: req.body.quantity !== undefined ? Number(req.body.quantity) : db.purchases[purchIndex].quantity,
        unit: req.body.unit || db.purchases[purchIndex].unit,
        rate: req.body.rate !== undefined ? Number(req.body.rate) : db.purchases[purchIndex].rate,
        totalAmount: req.body.totalAmount !== undefined ? Number(req.body.totalAmount) : (req.body.quantity !== undefined && req.body.rate !== undefined ? Number(req.body.quantity) * Number(req.body.rate) : db.purchases[purchIndex].totalAmount),
        paymentStatus: req.body.paymentStatus || db.purchases[purchIndex].paymentStatus,
        paymentMethod: req.body.paymentMethod || db.purchases[purchIndex].paymentMethod,
        notes: req.body.notes !== undefined ? req.body.notes : db.purchases[purchIndex].notes,
        birdsCount: req.body.birdsCount !== undefined ? (req.body.birdsCount ? Number(req.body.birdsCount) : undefined) : db.purchases[purchIndex].birdsCount,
        weight: req.body.weight !== undefined ? (req.body.weight ? Number(req.body.weight) : undefined) : db.purchases[purchIndex].weight,
      };
      writeDB(db);
      res.json(db.purchases[purchIndex]);
    } else {
      res.status(404).json({ success: false, message: "Purchase not found" });
    }
  });

  // Edit a company
  app.put("/api/companies/:id", (req, res) => {
    const db = readDB();
    const id = req.params.id;
    const coIndex = db.companies.findIndex(c => c.id === id);
    if (coIndex !== -1) {
      db.companies[coIndex] = {
        ...db.companies[coIndex],
        name: req.body.name || db.companies[coIndex].name,
        phone: req.body.phone !== undefined ? req.body.phone : db.companies[coIndex].phone,
        address: req.body.address !== undefined ? req.body.address : db.companies[coIndex].address,
        type: req.body.type || db.companies[coIndex].type,
      };
      writeDB(db);
      res.json(db.companies[coIndex]);
    } else {
      res.status(404).json({ success: false, message: "Company not found" });
    }
  });

  // Update base stock
  app.post("/api/stock", (req, res) => {
    const db = readDB();
    if (req.body.birdsStock !== undefined) db.birdsStock = Number(req.body.birdsStock);
    if (req.body.weightStock !== undefined) db.weightStock = Number(req.body.weightStock);
    writeDB(db);
    res.json({ success: true, birdsStock: db.birdsStock, weightStock: db.weightStock });
  });

  // Add a chicken type
  app.post("/api/chicken-types", (req, res) => {
    const db = readDB();
    const name = req.body.name;
    const defaultRate = req.body.defaultRate !== undefined ? Number(req.body.defaultRate) : undefined;
    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: "Name is required" });
    }
    if (!db.chickenTypes) db.chickenTypes = [];
    if (db.chickenTypes.some(t => t.name.toLowerCase() === name.trim().toLowerCase())) {
      return res.status(400).json({ success: false, message: "Type already exists" });
    }
    const newType = { name: name.trim(), defaultRate };
    db.chickenTypes.push(newType);
    writeDB(db);
    res.status(201).json(newType);
  });

  // Delete a chicken type
  app.delete("/api/chicken-types/:name", (req, res) => {
    const db = readDB();
    const name = req.params.name;
    if (!db.chickenTypes) db.chickenTypes = [];
    const initialLen = db.chickenTypes.length;
    db.chickenTypes = db.chickenTypes.filter(t => t.name.toLowerCase() !== name.toLowerCase());
    if (db.chickenTypes.length < initialLen) {
      writeDB(db);
      res.json({ success: true });
    } else {
      res.status(404).json({ success: false, message: "Chicken type not found" });
    }
  });

  // Add a purchase classification
  app.post("/api/purchase-classifications", (req, res) => {
    const db = readDB();
    const name = req.body.name;
    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: "Name is required" });
    }
    if (!db.purchaseClassifications) db.purchaseClassifications = [];
    if (db.purchaseClassifications.some(c => c.toLowerCase() === name.trim().toLowerCase())) {
      return res.status(400).json({ success: false, message: "Classification already exists" });
    }
    db.purchaseClassifications.push(name.trim());
    writeDB(db);
    res.status(201).json({ name: name.trim() });
  });

  // Delete a purchase classification
  app.delete("/api/purchase-classifications/:name", (req, res) => {
    const db = readDB();
    const name = req.params.name;
    if (!db.purchaseClassifications) db.purchaseClassifications = [];
    const initialLen = db.purchaseClassifications.length;
    db.purchaseClassifications = db.purchaseClassifications.filter(c => c.toLowerCase() !== name.toLowerCase());
    if (db.purchaseClassifications.length < initialLen) {
      writeDB(db);
      res.json({ success: true });
    } else {
      res.status(404).json({ success: false, message: "Classification not found" });
    }
  });

  // 5. Reset to default data (utility)
  app.post("/api/reset", (req, res) => {
    writeDB(INITIAL_DATA);
    res.json({ success: true, message: "Database reset to defaults", data: INITIAL_DATA });
  });

  // Vite middleware setup for Development vs Production
  const distPath = path.join(process.cwd(), "dist");
  const distIndexPath = path.join(distPath, "index.html");
  if (process.env.NODE_ENV === "production" && fs.existsSync(distIndexPath)) {
    // Serving built index in production
    app.use(express.static(distPath));
    app.get("*", (req, res, next) => {
      // If requests api routes, pass through
      if (req.path.startsWith("/api")) {
        return next();
      }
      res.sendFile(distIndexPath);
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Express server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
});
