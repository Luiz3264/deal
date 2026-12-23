"use client";
import { useEffect, useState, useTransition } from "react";
import { getProduct, getSaleCount, newSale } from "./server";
import { Item } from "./types";
import Link from "next/link";

const SYMBOL = "$";

export default function Home() {
  const [date, setDate] = useState("welcome!");
  const [items, setItems] = useState<Item[]>([]);
  const [id, setId] = useState(0);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    getSaleCount().then(setId);

    const interval = setInterval(() => {
      const newdate = new Date();
      setDate(newdate.toLocaleString(navigator.language));
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);

    startTransition(async () => {
      const result = await getProduct(formData);
      if (!result.ok || !result.products?.length) {
        return;
      }

      const [product] = result.products;

      setItems((currentItems) => {
        const existingItem = currentItems.find(
          (item) => item.barcode === product.barcode,
        );

        if (!existingItem) {
          return [...currentItems, product];
        }

        return currentItems.map((item) =>
          item.barcode === product.barcode
            ? { ...item, units: item.units + product.units }
            : item,
        );
      });

      form.reset();
    });
  }

  const printNote = (text: string) => {
    const printWindow = window.open("", "_blank", "width=600,height=400");
    if (!printWindow) return;
    printWindow.document.write(
      `<pre style="font-family: monospace; white-space: pre-wrap;">${text}</pre>`,
    );
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
    printWindow.close();
  };

  async function handleSell() {
    if (items.length === 0) return;

    const saleCount = await newSale(items);
    if (saleCount !== undefined) {
      setId(saleCount);
    }

    const totalAmount = items
      .reduce((total, item) => total + item.value * item.units, 0)
      .toFixed(2);

    const receiptLines = items
      .map(
        (item, index) =>
          `${(index + 1).toString().padStart(3, "0")} ${item.barcode}  ${item.ref}  ${item.name.toUpperCase()}  ${item.units
            .toString()
            .padStart(3, "0")} X ${item.value.toFixed(2)}  ${(
            item.value * item.units
          ).toFixed(2)}\n`,
      )
      .join("");

    printNote(
      "deal XXXX-XXXX-XXXX-XXXX\n" +
        `Id:  ${id + 1}  Date:${date}\n` +
        "--------------------------------------------------\n" +
        `ITEM  CODE  DESC  QTD X UN  VL  TOT\n` +
        "--------------------------------------------------\n" +
        receiptLines +
        "--------------------------------------------------\n" +
        `Items:  ${items.length}\nTotal:  ${totalAmount}`,
    );

    setItems([]);
  }

  const cartTotal = items
    .reduce((total, item) => total + item.value * item.units, 0)
    .toFixed(2);

  return (
    <div className="text-2xl">
      <span>{"deal - " + date}</span>
      <table className="w-full">
        <thead>
          <tr>
            <th className="border-2 px-2">ref</th>
            <th className="border-2 px-2">name</th>
            <th className="border-2 px-2">price</th>
            <th className="border-2 px-2">units</th>
            <th className="border-2 px-2">total</th>
            <th className="border-2 px-2">action</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.barcode}>
              <td className="border-2 px-2">{item.ref}</td>
              <td className="border-2 px-2">{item.name}</td>
              <td className="border-2 px-2">
                {SYMBOL + item.value.toFixed(2)}
              </td>
              <td className="border-2 px-2">{item.units}</td>
              <td className="border-2 px-2">
                {SYMBOL + (item.value * item.units).toFixed(2)}
              </td>
              <td className="border-2 px-2 text-center">
                <button
                  type="button"
                  onClick={() =>
                    setItems((prev) =>
                      prev.filter(
                        (current) => current.barcode !== item.barcode,
                      ),
                    )
                  }
                >
                  {"\u{1F5D9}"}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="flex justify-between">
        <span>
          Total: {SYMBOL}
          {cartTotal}
        </span>
        <span>
          Id:
          {id + 1}
        </span>
      </div>
      <form onSubmit={handleSubmit}>
        &gt;&gt;{" "}
        <input name="barcode" placeholder="barcode" required autoFocus />
        x
        <input
          name="units"
          defaultValue="1"
          step="any"
          required
          style={{ width: "8ch" }}
          type="number"
          className="mr-2"
        />
        <button disabled={pending} type="submit">
          ok
        </button>
      </form>
      <div className="flex justify-between">
        <div className="flex gap-4">
          <Link href="/products">products</Link>
          <Link href="/sales">sales</Link>
        </div>
        <button onClick={handleSell} disabled={items.length === 0}>
          sell
        </button>
      </div>
    </div>
  );
}
