import { BRAND_NAME } from "../brand";

export function ShopSellLogo({ size = "sm", iconOnly = false }: {
  size?: "sm" | "lg";
  iconOnly?: boolean;
}) {
  const large = size === "lg";

  return (
    <span role="img" aria-label={BRAND_NAME} className="inline-flex shrink-0 select-none items-center gap-2.5">
      <img src="/shop-sell-icon.svg" alt="" width={large ? 46 : 30} height={large ? 46 : 30} className="shrink-0" />
      {!iconOnly && (
        <span aria-hidden="true" className={`whitespace-nowrap leading-none font-black tracking-[-.05em] text-slate-900 ${large ? "text-[2rem]" : "text-[1.2rem]"}`}>
          Shop <span className="text-orange-800">Sell<span className="ml-[.04em] text-orange-600">.</span></span>
        </span>
      )}
    </span>
  );
}
