"use client";

import { useState } from "react";
import { ITEMS, type Item } from "../../lib/ration-desk";
import { can } from "../../lib/auth/roles";
import { useDesk, type DeskNotice } from "./DeskContext";
import SectionCard from "../SectionCard";
import MessageBanner from "../MessageBanner";
import FormField from "../FormField";
import Button from "../Button";
import StockGrid from "../StockGrid";

export default function StockView() {
  const { user, stock, busy, notice, post } = useDesk();
  const [formMessage, setFormMessage] = useState<DeskNotice>(null);
  const [invalidFields, setInvalidFields] = useState<Set<string>>(new Set());
  const [stockItem, setStockItem] = useState<Item | "">("");
  const [stockQuantity, setStockQuantity] = useState("");

  const canAdd = can(user.role, "stock.add");

  function handleAddStock(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    const emptyFields = new Set<string>();
    if (stockItem === "") emptyFields.add("stock-item");
    if (stockQuantity.trim() === "") emptyFields.add("stock-quantity");

    if (emptyFields.size > 0) {
      setInvalidFields(emptyFields);
      setFormMessage({
        text: "Select a stock item and enter a quantity.",
        kind: "error",
      });
      return;
    }

    setInvalidFields(new Set());
    const quantity = Number(stockQuantity);
    void (async () => {
      const result = await post({
        action: "stock",
        item: stockItem,
        quantity,
      });
      if (!result.ok) {
        setFormMessage({
          text: result.error ?? "Could not update stock.",
          kind: "error",
        });
        return;
      }
      setFormMessage({
        text: `${stockItem} stock updated successfully.`,
        kind: "success",
      });
      setStockItem("");
      setStockQuantity("");
    })();
  }

  return (
    <main id="main">
      <h1>Stock</h1>
      <p className="card__subtitle">
        Quantities on the shelf. Stock never goes below zero.
      </p>

      {notice && <MessageBanner text={notice.text} kind={notice.kind} />}

      {canAdd ? (
        <SectionCard
          id="stock-add"
          title="Add arriving stock"
          subtitle="Record what arrives at the desk."
        >
          <form onSubmit={handleAddStock} noValidate>
            <div className="form-grid">
              <FormField
                id="stock-item"
                label="Stock item"
                error={
                  invalidFields.has("stock-item")
                    ? "Select a stock item."
                    : undefined
                }
              >
                <select
                  id="stock-item"
                  value={stockItem}
                  onChange={(event) =>
                    setStockItem(event.target.value as Item | "")
                  }
                  aria-invalid={
                    invalidFields.has("stock-item") ? "true" : undefined
                  }
                  aria-describedby={
                    invalidFields.has("stock-item")
                      ? "stock-item-error"
                      : undefined
                  }
                  required
                >
                  <option value="">Select an item</option>
                  {ITEMS.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField
                id="stock-quantity"
                label="Quantity"
                error={
                  invalidFields.has("stock-quantity")
                    ? "Enter a quantity."
                    : undefined
                }
              >
                <input
                  id="stock-quantity"
                  type="number"
                  min="1"
                  step="1"
                  value={stockQuantity}
                  onChange={(event) => setStockQuantity(event.target.value)}
                  aria-invalid={
                    invalidFields.has("stock-quantity") ? "true" : undefined
                  }
                  aria-describedby={
                    invalidFields.has("stock-quantity")
                      ? "stock-quantity-error"
                      : undefined
                  }
                  required
                />
              </FormField>
            </div>
            <Button type="submit" disabled={busy}>
              Add stock
            </Button>
          </form>

          {formMessage && (
            <MessageBanner text={formMessage.text} kind={formMessage.kind} />
          )}
        </SectionCard>
      ) : (
        <MessageBanner
          text="Your role can view stock but not change quantities. Ask a supervisor to record arrivals."
          kind="success"
        />
      )}

      <SectionCard
        id="stock-levels"
        title="Current stock"
        subtitle="Live quantities from the desk database."
      >
        <StockGrid stock={stock} />
      </SectionCard>
    </main>
  );
}
