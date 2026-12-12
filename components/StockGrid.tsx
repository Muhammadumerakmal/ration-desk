import { ITEMS, type Item } from "../lib/ration-desk";

const STOCK_UNITS: Record<Item, string> = {
  flour: "kg",
  rice: "kg",
  sugar: "kg",
  oil: "litres",
  daal: "kg",
};

export default function StockGrid({
  stock,
}: {
  stock: Record<Item, number>;
}) {
  return (
    <ul className="stock-grid" aria-label="Current stock">
      {ITEMS.map((item) => (
        <li key={item} className="stock-card">
          <span className="stock-card__item">{item}</span>
          <span className="stock-card__qty">{stock[item]}</span>
          <span className="stock-card__unit">{STOCK_UNITS[item]}</span>
        </li>
      ))}
    </ul>
  );
}
