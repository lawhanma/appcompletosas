import { useId, useRef, useState } from "react";
import { Check, ChevronLeft, ChevronRight, ImageOff, PackageSearch, Search, ShoppingBag, X } from "lucide-react";
import type { Product } from "../types";

const pageSize = 4;

function normalizeSearch(value: string) {
  return value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase("pt-BR");
}

function ProductThumbnail({ src }: { src: string }) {
  const [failedSrc, setFailedSrc] = useState<string>();
  if (!src || failedSrc === src) {
    return <ImageOff className="size-5 text-slate-400" aria-hidden="true" />;
  }

  return <img src={src} alt="" loading="lazy" decoding="async" onError={() => setFailedSrc(src)} className="h-full w-full object-contain" />;
}

export function CampaignProductPicker({ products, selectedProduct, disabled, onSelect }: {
  products: Product[];
  selectedProduct: Product;
  disabled: boolean;
  onSelect: (id: string) => void;
}) {
  const headingId = useId();
  const searchId = useId();
  const searchInput = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const searchTerms = normalizeSearch(query.trim()).split(/\s+/).filter(Boolean);
  const matches = searchTerms.length === 0 ? products : products.filter(product => {
    const text = normalizeSearch(`${product.name} ${product.category}`);
    return searchTerms.every(term => text.includes(term));
  });
  const pageCount = Math.ceil(matches.length / pageSize);
  const currentPage = Math.min(page, Math.max(0, pageCount - 1));
  const visible = matches.slice(currentPage * pageSize, (currentPage + 1) * pageSize);
  const selectionVisible = visible.some(product => product.id === selectedProduct.id);

  function updateQuery(value: string) {
    setQuery(value);
    setPage(0);
  }

  return (
    <section aria-labelledby={headingId} className="min-w-0 self-start rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-4 flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-orange-50 text-orange-700">
          <ShoppingBag className="size-5" aria-hidden="true" />
        </span>
        <h2 id={headingId} className="text-lg font-semibold tracking-tight text-slate-900">Produto da oferta</h2>
      </div>

      <label htmlFor={searchId} className="mb-1.5 block text-sm font-medium text-slate-700">Buscar produtos</label>
      <div className="relative mb-4">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-slate-500" aria-hidden="true" />
        <input
          id={searchId}
          ref={searchInput}
          type="search"
          disabled={disabled}
          value={query}
          onChange={event => updateQuery(event.target.value)}
          placeholder="Nome ou categoria"
          className="block min-h-12 w-full appearance-none rounded-xl border border-slate-300 bg-slate-50 pr-12 pl-11 text-base text-slate-900 outline-none placeholder:text-slate-500 focus:border-orange-600 focus:bg-white focus:ring-2 focus:ring-orange-500/25 disabled:opacity-60 [&::-webkit-search-cancel-button]:appearance-none"
        />
        {query && (
          <button
            type="button"
            aria-label="Limpar busca"
            disabled={disabled}
            onClick={() => { updateQuery(""); searchInput.current?.focus(); }}
            className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-xl text-slate-600 hover:text-orange-800 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-orange-600 disabled:opacity-60"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {visible.length > 0 ? (
        <ul className="grid grid-cols-2 gap-2.5">
          {visible.map(product => {
            const selected = product.id === selectedProduct.id;
            return (
              <li key={product.id} className="min-w-0">
                <button
                  type="button"
                  aria-pressed={selected}
                  disabled={disabled}
                  onClick={() => onSelect(product.id)}
                  title={product.name}
                  className={`relative flex h-full w-full flex-col gap-2 rounded-[14px] border p-2 text-left outline-offset-2 focus-visible:outline-2 focus-visible:outline-orange-600 disabled:cursor-not-allowed motion-safe:transition-colors ${selected ? "border-orange-500 bg-orange-50 ring-1 ring-orange-500" : "border-slate-200 bg-white enabled:hover:border-orange-300 enabled:hover:bg-orange-50/40"}`}
                >
                  <span className="flex h-[84px] w-full items-center justify-center overflow-hidden rounded-lg bg-slate-50 lg:h-24">
                    <ProductThumbnail src={product.imageUrl} />
                  </span>
                  {selected && (
                    <span className="absolute top-2.5 right-2.5 grid size-6 place-items-center rounded-full bg-orange-600 text-white ring-2 ring-white">
                      <Check className="size-3.5" strokeWidth={2.5} aria-hidden="true" />
                    </span>
                  )}
                  <span className="min-w-0 px-0.5 pb-0.5">
                    <span aria-hidden="true" className="mb-1 block break-words text-xs font-medium leading-tight text-slate-600">{product.category}</span>
                    <span className="line-clamp-2 break-words text-sm leading-snug font-semibold text-slate-900">{product.name}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <div role="status" className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-5 text-center">
          <PackageSearch className="mx-auto mb-2 size-6 text-slate-500" aria-hidden="true" />
          <p className="text-sm font-semibold text-slate-800">Nenhum produto encontrado</p>
          <p className="mt-1 text-sm text-slate-600">Tente outro nome ou categoria.</p>
        </div>
      )}

      {pageCount > 1 && (
        <div className="mt-3 flex items-center justify-between gap-2">
          <p aria-live="polite" aria-atomic="true" className="text-xs tabular-nums text-slate-600">
            {currentPage * pageSize + 1}–{currentPage * pageSize + visible.length} de {matches.length}
          </p>
          <div className="flex gap-2">
            <button type="button" aria-label="Produtos anteriores" disabled={disabled || currentPage === 0} onClick={() => setPage(currentPage - 1)} className="grid size-11 place-items-center rounded-lg border border-slate-200 text-slate-700 enabled:hover:border-orange-300 enabled:hover:bg-orange-50 focus-visible:outline-2 focus-visible:outline-orange-600 disabled:opacity-40">
              <ChevronLeft className="size-4" aria-hidden="true" />
            </button>
            <button type="button" aria-label="Próximos produtos" disabled={disabled || currentPage + 1 === pageCount} onClick={() => setPage(currentPage + 1)} className="grid size-11 place-items-center rounded-lg border border-slate-200 text-slate-700 enabled:hover:border-orange-300 enabled:hover:bg-orange-50 focus-visible:outline-2 focus-visible:outline-orange-600 disabled:opacity-40">
              <ChevronRight className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {!selectionVisible && (
        <div className="mt-3 flex items-center gap-2.5 rounded-xl border border-orange-200 bg-orange-50 p-2.5">
          <Check className="size-4 shrink-0 text-orange-800" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-xs font-medium text-orange-800">Produto selecionado</p>
            <p title={selectedProduct.name} className="truncate text-sm font-semibold text-slate-900">{selectedProduct.name}</p>
          </div>
        </div>
      )}
    </section>
  );
}
