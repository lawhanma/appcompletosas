import { Supplier, Product } from "../types";
import { PRODUCTS_ELETRONICOS } from "./productsEletronicos";
import { PRODUCTS_COSMETICOS } from "./productsCosmeticos";
import { PRODUCTS_SAZONAIS } from "./productsSazonais";
import { PRODUCTS_UTILIDADES } from "./productsUtilidades";
import { PRODUCTS_COZINHA } from "./productsCozinha";
import { PRODUCTS_CASA_JARDIM } from "./productsCasaJardim";
import { PRODUCTS_BRINQUEDOS } from "./productsBrinquedos";
import { getWorkingShopeeUrl } from "../utils/shopee";
import { getShopeeCatalogAdditions } from "./realShopeeListings";

export const SUPPLIERS: Supplier[] = [
  {
    id: "innova-partners",
    name: "Innova Partners - SP",
    location: "São Paulo, SP",
    category: "Eletrônicos",
    subtitle: "Eletrônicos e eletrodomésticos de ponta",
    productsCountText: "+5000 produtos disponíveis",
    isRegistered: true,
    rating: 4.9,
    ordersCount: 38400,
    imageUrl: "https://images.unsplash.com/photo-1579586337278-3befd40fd17a?w=600&auto=format&fit=crop&q=80"
  },
  {
    id: "glow-cosmeticos",
    name: "Glow Cosméticos - PR",
    location: "Curitiba, PR",
    category: "Cosméticos",
    subtitle: "Perfumes, maquiagens e produtos de beleza",
    productsCountText: "+1200 produtos disponíveis",
    isRegistered: true,
    rating: 4.9,
    ordersCount: 29500,
    imageUrl: "https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?w=600&auto=format&fit=crop&q=80"
  },
  {
    id: "vantaggio-supply",
    name: "Vantaggio Supply - MG",
    location: "Belo Horizonte, MG",
    category: "Sazonais",
    subtitle: "Ofertas sazonais para todas as datas",
    productsCountText: "+3000 produtos disponíveis",
    isRegistered: true,
    rating: 4.8,
    ordersCount: 18200,
    imageUrl: "https://images.unsplash.com/photo-1543258103-a62bdc069871?w=600&auto=format&fit=crop&q=80"
  },
  {
    id: "selecta-importadora",
    name: "Selecta Importadora - SP",
    location: "Guarulhos, SP",
    category: "Utilidades",
    subtitle: "Utilidades e achadinhos para o dia a dia",
    productsCountText: "+2500 produtos disponíveis",
    isRegistered: true,
    rating: 4.8,
    ordersCount: 42000,
    imageUrl: "https://images.unsplash.com/photo-1559454403-b8fb88521f11?w=600&auto=format&fit=crop&q=80"
  },
  {
    id: "cozdrop",
    name: "CozDrop - RJ",
    location: "Rio de Janeiro, RJ",
    category: "Cozinha",
    subtitle: "Eletroportáteis e utilidades para cozinha",
    productsCountText: "+1800 produtos disponíveis",
    isRegistered: true,
    rating: 4.9,
    ordersCount: 51200,
    imageUrl: "https://images.unsplash.com/photo-1556911220-e15b29be8c8f?w=600&auto=format&fit=crop&q=80"
  },
  {
    id: "habitat-jardim",
    name: "Habitat Jardim - SC",
    location: "Joinville, SC",
    category: "Casa & Jardim",
    subtitle: "Decoração, jardinagem e organização do lar",
    productsCountText: "+1400 produtos disponíveis",
    isRegistered: true,
    rating: 4.8,
    ordersCount: 16500,
    imageUrl: "https://images.unsplash.com/photo-1585320806297-9794b3e4eeae?w=600&auto=format&fit=crop&q=80"
  },
  {
    id: "kids-world",
    name: "Kids World - RS",
    location: "Porto Alegre, RS",
    category: "Brinquedos",
    subtitle: "Brinquedos educativos e infantis virais",
    productsCountText: "+900 produtos disponíveis",
    isRegistered: true,
    rating: 4.9,
    ordersCount: 34100,
    imageUrl: "https://images.unsplash.com/photo-1596461404969-9ae70f2830c1?w=600&auto=format&fit=crop&q=80"
  }
];

const RAW_ALL_PRODUCTS: Product[] = [
  ...PRODUCTS_COSMETICOS,
  ...PRODUCTS_ELETRONICOS,
  ...PRODUCTS_UTILIDADES,
  ...PRODUCTS_COZINHA,
  ...PRODUCTS_SAZONAIS,
  ...PRODUCTS_CASA_JARDIM,
  ...PRODUCTS_BRINQUEDOS,
  ...SUPPLIERS.flatMap(supplier => getShopeeCatalogAdditions(supplier.category, supplier.id)),
];

export const PRODUCTS: Product[] = RAW_ALL_PRODUCTS.map((p) => ({
  ...p,
  shopeeUrl: getWorkingShopeeUrl(p)
}));

// December selection: the 12.12 listings still feature Christmas decor.
// Public listing totals support adding the Mondial fan and 400-thread-count bedding.
// These totals do not measure sales during the campaign.
export const MINED_PRODUCTS: Product[] = [
  PRODUCTS_ELETRONICOS[0],
  PRODUCTS_COSMETICOS[0],
  PRODUCTS_ELETRONICOS[1],
  PRODUCTS_SAZONAIS[1],
  PRODUCTS_SAZONAIS[0],
  PRODUCTS_COSMETICOS[1],
  PRODUCTS_COSMETICOS[2],
  PRODUCTS.find(product => product.id === "shopee-359168917-20999203046") ?? PRODUCTS_COZINHA[2],
  PRODUCTS_BRINQUEDOS[4],
  PRODUCTS_ELETRONICOS[5],
  PRODUCTS_CASA_JARDIM[3],
  PRODUCTS_UTILIDADES[4],
  PRODUCTS.find(product => product.id === "shopee-313660590-22893738408") ?? PRODUCTS_COZINHA[7],
  PRODUCTS_BRINQUEDOS[0],
].map((product, index) => ({
  ...product,
  shopeeUrl: getWorkingShopeeUrl(product),
  rankBadge: `#${index + 1} BLACK FRIDAY`,
}));

export const NICHES = [
  "Todos",
  "Eletrônicos",
  "Cosméticos",
  "Sazonais",
  "Utilidades",
  "Cozinha",
  "Casa & Jardim",
  "Brinquedos"
];
