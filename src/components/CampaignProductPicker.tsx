import { useState } from "react";
import type { Product } from "../types";

export function CampaignProductPicker({ products, selectedProduct, disabled = false, onSelect }: {
  products: Product[];
  selectedProduct: Product;
  disabled?: boolean;
  onSelect: (product: Product) => void;
}) {
  const [categoryFilter, setCategoryFilter] = useState("Todos");
  const categories = ["Todos", ...new Set(products.map(product => product.category))];
  return (
    <div className="min-w-0 self-start bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-base font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
          <span className="w-6 h-6 rounded-lg bg-slate-900 text-white text-xs font-mono-code flex items-center justify-center font-bold shadow-2xs">
            1
          </span>
          <span>Escolha o Produto</span>
        </h2>
        <span className="text-xs font-mono-code text-slate-400">
          {products.length} produtos disponíveis
        </span>
      </div>

      {/* Category Chips */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button" disabled={disabled} aria-pressed={categoryFilter === cat}
                  onClick={() => setCategoryFilter(cat)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
              categoryFilter === cat
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Selectable Product Cards List */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-72 overflow-y-auto pr-1">
        {products.filter(p => categoryFilter === "Todos" || p.category === categoryFilter).map((p) => {
          const isSelected = selectedProduct.id === p.id;
          return (
            <button type="button" disabled={disabled} aria-pressed={isSelected}
              key={p.id}
              onClick={() => onSelect(p)}
              className={`text-left min-w-0 p-3 rounded-xl border cursor-pointer transition-all flex items-center gap-3 ${
                isSelected
                  ? "border-[#FF5722] bg-[#FFF4F0] ring-1 ring-[#FF5722]"
                  : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
              }`}
            >
              <img
                src={p.imageUrl}
                alt={p.name}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                className="w-12 h-12 rounded-lg object-cover shrink-0 border border-slate-200"
              />
              <div className="min-w-0 flex-1">
                <div className="font-bold text-xs text-slate-900 truncate">
                  {p.name}
                </div>
                <div className="text-[11px] text-slate-500">
                  {p.category} • {p.rankBadge || "Top Oferta"}
                </div>
                <div className="text-xs font-black text-[#FF5722] mt-0.5">
                  {p.listingSourceUrl ? "Preço no anúncio" : `R$ ${p.price.toFixed(2).replace(".", ",")}`}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
