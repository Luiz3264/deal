"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { addProducts, deleteProduct, getProducts } from "../server";
import { Item } from "../types";

export default function Products() {
  const [products, setProducts] = useState<Item[]>([]);

  useEffect(() => {
    getProducts().then(setProducts);
  }, []);

  async function handleDelete(barcode: string) {
    const deleted = await deleteProduct(barcode);
    if (deleted) {
      setProducts((currentProducts) =>
        currentProducts.filter((product) => product.barcode !== barcode),
      );
    }
  }

  return (
    <div className="text-center text-2xl">
      <div>
        <table className="mx-auto border-collapse">
          <thead>
            <tr>
              <th className="border-2 px-2">ref</th>
              <th className="border-2 px-2">name</th>
              <th className="border-2 px-2">barcode</th>
              <th className="border-2 px-2">value</th>
              <th className="border-2 px-2">units</th>
              <th className="border-2 px-2">delete</th>
            </tr>
          </thead>
          <tbody>
            {products.map((product) => (
              <tr key={product.barcode}>
                <td className="border-2 px-2">{product.ref}</td>
                <td className="border-2 px-2">{product.name}</td>
                <td className="border-2 px-2">{product.barcode}</td>
                <td className="border-2 px-2">{product.value.toFixed(2)}</td>
                <td className="border-2 px-2">{product.units}</td>
                <td className="border-2 px-2">
                  <button
                    type="button"
                    onClick={() => handleDelete(product.barcode)}
                  >
                    {"\u{1F5D9}"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <form
        action={async (form) => {
          const product = await addProducts(form);
          if (product) {
            setProducts((currentProducts) => {
              const existing = currentProducts.find(
                (current) =>
                  current.ref === product.ref &&
                  current.name === product.name &&
                  current.barcode === product.barcode &&
                  current.value === product.value,
              );

              if (!existing) {
                return [...currentProducts, product];
              }

              return currentProducts.map((current) =>
                current === existing ? product : current,
              );
            });
          }
        }}
      >
        &gt;&gt;{" "}
        <input
          placeholder="ref,name,bar,value,unit"
          style={{ width: "24ch" }}
          className="mr-2"
          name="data"
          type="text"
          required
        />
        <button type="submit">add</button>
      </form>
      <Link href="/">back</Link>
    </div>
  );
}
