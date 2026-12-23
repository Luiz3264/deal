"use server";
import { DatabaseSync } from "node:sqlite";
import { Item, Sale } from "./types";

const db = new DatabaseSync("./data.db");

export async function checkDb() {
  db.exec(
    "CREATE TABLE IF NOT EXISTS products (ref TEXT NOT NULL, name TEXT NOT NULL, barcode TEXT NOT NULL, value REAL NOT NULL, units REAL NOT NULL);",
  );
}

export async function getProduct(data: FormData): Promise<
  | {
      ok: true;
      products: Item[];
    }
  | { ok: false }
> {
  await checkDb();

  const barcode = data.get("barcode");
  const unitsValue = data.get("units");

  if (typeof barcode !== "string" || barcode.trim() === "") {
    return { ok: false };
  }

  if (typeof unitsValue !== "string") {
    return { ok: false };
  }

  const units = Number(unitsValue);
  if (!Number.isFinite(units) || units <= 0) {
    return { ok: false };
  }

  const row = db
    .prepare("SELECT ref, name, barcode, value FROM products WHERE barcode = ?")
    .get(barcode.trim());

  if (!row) {
    return { ok: false };
  }

  const value = Number(row.value);
  if (!Number.isFinite(value)) {
    throw new Error(`Product ${String(row.ref)} has an invalid value.`);
  }

  return {
    ok: true,
    products: [
      {
        ref: String(row.ref),
        name: String(row.name),
        barcode: String(row.barcode),
        value,
        units,
      },
    ],
  };
}

export async function getProducts(): Promise<Item[]> {
  await checkDb();

  const rows = db
    .prepare("SELECT ref, name, barcode, value, units FROM products")
    .all();

  const merged = new Map<string, Item>();

  for (const row of rows) {
    const product: Item = {
      ref: String(row.ref),
      name: String(row.name),
      barcode: String(row.barcode),
      value: Number(row.value),
      units: Number(row.units),
    };
    const key = JSON.stringify([
      product.ref,
      product.name,
      product.barcode,
      product.value,
    ]);
    const existing = merged.get(key);

    if (existing) {
      existing.units += product.units;
    } else {
      merged.set(key, product);
    }
  }

  return [...merged.values()];
}

export async function deleteProduct(barcode: string): Promise<boolean> {
  await checkDb();

  if (!barcode) return false;

  const result = db
    .prepare("DELETE FROM products WHERE barcode = ?")
    .run(barcode);

  return result.changes > 0;
}

export async function newSale(items: Item[]) {
  if (!items || items.length === 0) return;

  await checkDb();

  db.exec(
    "CREATE TABLE IF NOT EXISTS sales (id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL, date TEXT NOT NULL, units REAL NOT NULL, value REAL NOT NULL);",
  );

  let totalPrice = 0;
  let totalUnits = 0;

  const updateStockStmt = db.prepare(
    "UPDATE products SET units = units - ? WHERE barcode = ?",
  );
  const insertSaleStmt = db.prepare(
    "INSERT INTO sales (date, units, value) VALUES (?, ?, ?)",
  );

  db.exec("BEGIN TRANSACTION");
  try {
    for (const item of items) {
      totalPrice += item.value * item.units;
      totalUnits += item.units;
      updateStockStmt.run(item.units, item.barcode);
    }

    insertSaleStmt.run(new Date().toISOString(), totalUnits, totalPrice);
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }

  return getSaleCount();
}

export async function getSaleCount(): Promise<number> {
  db.exec(
    "CREATE TABLE IF NOT EXISTS sales (id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL, date TEXT NOT NULL, units REAL NOT NULL, value REAL NOT NULL);",
  );

  const row = db.prepare("SELECT COUNT(*) AS count FROM sales").get();
  return Number(row?.count ?? 0);
}

export async function getSales(): Promise<Sale[]> {
  db.exec(
    "CREATE TABLE IF NOT EXISTS sales (id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL, date TEXT NOT NULL, units REAL NOT NULL, value REAL NOT NULL);",
  );

  const rows = db
    .prepare("SELECT id, date, units, value FROM sales ORDER BY id")
    .all();

  return rows.map((row) => ({
    id: Number(row.id),
    date: String(row.date),
    units: Number(row.units),
    value: Number(row.value),
  }));
}

export async function clearSales(): Promise<boolean> {
  db.exec(
    "CREATE TABLE IF NOT EXISTS sales (id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL, date TEXT NOT NULL, units REAL NOT NULL, value REAL NOT NULL);",
  );

  db.exec("DELETE FROM sales");
  db.exec("DELETE FROM sqlite_sequence WHERE name = 'sales'");
  return true;
}

export async function addProducts(form: FormData): Promise<Item | null> {
  await checkDb();

  const data = form.get("data");
  if (typeof data !== "string") return null;

  const fields = data.split(",").map((field) => field.trim());
  if (fields.length !== 5) return null;

  const [ref, name, barcode, valueText, unitsText] = fields;
  if (!ref || !name || !barcode) return null;

  const value = Number(valueText);
  const units = Number(unitsText);
  if (
    !Number.isFinite(value) ||
    value < 0 ||
    !Number.isFinite(units) ||
    units < 0
  ) {
    return null;
  }

  const existing = db
    .prepare(
      "SELECT units FROM products WHERE ref = ? AND name = ? AND barcode = ? AND value = ?",
    )
    .get(ref, name, barcode, value);

  if (existing) {
    const mergedUnits = Number(existing.units) + units;
    db.prepare(
      "UPDATE products SET units = ? WHERE ref = ? AND name = ? AND barcode = ? AND value = ?",
    ).run(mergedUnits, ref, name, barcode, value);
    return { ref, name, barcode, value, units: mergedUnits };
  }

  db.prepare(
    "INSERT INTO products (ref, name, barcode, value, units) VALUES (?, ?, ?, ?, ?)",
  ).run(ref, name, barcode, value, units);

  return { ref, name, barcode, value, units };
}
