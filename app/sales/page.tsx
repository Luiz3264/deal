"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { clearSales, getSales } from "../server";
import { Sale } from "../types";

export default function Sales() {
  const [sales, setSales] = useState<Sale[]>([]);

  useEffect(() => {
    getSales().then(setSales);
  }, []);

  function total() {
    let total = 0;
    sales.map((sale) => (total += sale.value));
    return total;
  }

  async function handleClearAll() {
    const cleared = await clearSales();
    if (cleared) {
      setSales([]);
    }
  }

  return (
    <div className="text-center text-2xl">
      <div>
        <table className="mx-auto border-collapse">
          <thead>
            <tr>
              <th className="border-2 px-2">id</th>
              <th className="border-2 px-2">date</th>
              <th className="border-2 px-2">units</th>
              <th className="border-2 px-2">value</th>
            </tr>
          </thead>
          <tbody>
            {sales.map((sale) => (
              <tr key={sale.id}>
                <td className="border-2 px-2">{sale.id}</td>
                <td className="border-2 px-2">
                  {new Date(sale.date).toLocaleString()}
                </td>
                <td className="border-2 px-2">{sale.units}</td>
                <td className="border-2 px-2">{sale.value.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <span>Total:{total().toFixed(2)}</span>
      <br />
      <button type="button" onClick={handleClearAll}>
        clear all
      </button>
      <br />
      <Link href="/">back</Link>
    </div>
  );
}
