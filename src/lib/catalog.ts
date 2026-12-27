export type Audience = "women" | "men";
export type Category = "varsity" | "bomber";
export type Size = "S" | "M" | "L" | "XL" | "XXL";

/** Store-wide size availability, as confirmed by the business. */
export const SIZE_AVAILABILITY: Record<Size, boolean> = {
  S: false,
  M: true,
  L: true,
  XL: true,
  XXL: false,
};

/** Upper limit for one bag line. This is an order limit, not a stock count. */
export const MAX_PER_LINE = 10;

export type Product = {
  id: string;
  name: string;
  price: number;
  audience: Audience | "unisex";
  category: Category;
  newest: boolean;
  /** First image is the cover. Files containing "-illus" are labelled as illustrations. */
  images: string[];
  alt: string;
  description: string;
  note?: string;
  /** Why the piece cannot be ordered yet. Delete this line once it is confirmed. */
  hold?: string;
  sizes: Size[];
  /** Add sizes here when one jacket runs out, e.g. ["M"]. */
  soldOut?: Size[];
};

const SIZES: Size[] = ["S", "M", "L", "XL", "XXL"];

export const products: Product[] = [
  {
    id: "cobalt-court",
    name: "Cobalt Court Jacket",
    price: 1299,
    audience: "unisex",
    category: "bomber",
    newest: false,
    images: ["/products/01-front.jpg", "/products/01-detail.jpg", "/products/01-illus-1.jpg", "/products/01-illus-2.jpg"],
    alt: "White and cobalt jacket with an XTEP 07 chest patch",
    description: "White body with cobalt sleeves, collar and hem, finished with a numbered chest patch and snap front.",
    note: "Visible branding: XTEP",
    hold: "Pending verification: branding and supplier authorisation are not yet confirmed.",
    sizes: SIZES,
  },
  {
    id: "heritage-k",
    name: "Heritage K Varsity",
    price: 1499,
    audience: "unisex",
    category: "varsity",
    newest: true,
    images: ["/products/02-cover.jpg", "/products/02-front.jpg", "/products/02-detail.jpg", "/products/02-illus-1.jpg"],
    alt: "Brown and tan varsity jacket with a large K",
    description: "Deep brown body with tan sleeves, striped trims and a raised K across the chest.",
    note: "Visible branding: KASHENG",
    hold: "Pending verification: branding and supplier authorisation are not yet confirmed.",
    sizes: SIZES,
  },
  {
    id: "noir-crest",
    name: "Noir Crest Varsity",
    price: 1449,
    audience: "unisex",
    category: "varsity",
    newest: false,
    images: ["/products/03-cover.jpg", "/products/03-front.jpg", "/products/03-detail.jpg", "/products/03-illus-1.jpg"],
    alt: "Black varsity jacket with cream sleeves and a gold-tone crest",
    description: "A black body set against cream sleeves, marked with a gold-tone crest and striped trims.",
    sizes: SIZES,
  },
  {
    id: "ivory-racing",
    name: "Ivory Racing Jacket",
    price: 1399,
    audience: "unisex",
    category: "bomber",
    newest: false,
    images: ["/products/04-cover.jpg", "/products/04-front.jpg", "/products/04-detail.jpg", "/products/04-illus-1.jpg", "/products/04-illus-2.jpg"],
    alt: "Ivory collared jacket with black sleeves",
    description: "An ivory body with black sleeves, a point collar, flap pockets and checked details.",
    note: "Visible text: TREND",
    hold: "Pending verification: branding and supplier authorisation are not yet confirmed.",
    sizes: SIZES,
  },
  {
    id: "midnight-patch",
    name: "Midnight Patch Varsity",
    price: 1499,
    audience: "unisex",
    category: "varsity",
    newest: true,
    images: ["/products/05-cover.jpg", "/products/05-front.jpg", "/products/05-detail.jpg"],
    alt: "Black varsity jacket with tonal patches",
    description: "Black on black, layered with tonal patches and finished with white-striped trims.",
    sizes: SIZES,
  },
  {
    id: "graphite-letterman",
    name: "Graphite Letterman",
    price: 1449,
    audience: "unisex",
    category: "varsity",
    newest: false,
    images: ["/products/06-cover.jpg", "/products/06-front.jpg", "/products/06-detail.jpg", "/products/06-illus-1.jpg"],
    alt: "Grey varsity jacket with brown sleeves and an A patch",
    description: "A grey body with deep brown sleeves, letter patches and red and ivory striped trims.",
    note: "Visible text: Team Spirits",
    hold: "Pending verification: branding and supplier authorisation are not yet confirmed.",
    sizes: SIZES,
  },
  {
    id: "navy-court",
    name: "Navy Court Varsity",
    price: 1499,
    audience: "unisex",
    category: "varsity",
    newest: true,
    images: ["/products/07-cover.jpg", "/products/07-front.jpg", "/products/07-detail.jpg"],
    alt: "Navy varsity jacket with white sleeves and a basketball crest",
    description: "Navy with white sleeves, a basketball crest, a large letter patch and script detailing.",
    sizes: SIZES,
  },
  {
    id: "azure-script",
    name: "Azure Script Varsity",
    price: 1349,
    audience: "unisex",
    category: "varsity",
    newest: false,
    images: ["/products/08-cover.jpg", "/products/08-front.jpg", "/products/08-detail.jpg", "/products/08-illus-1.jpg"],
    alt: "Blue varsity jacket with cream sleeves and olive lettering",
    description: "Soft blue with cream sleeves and bold olive lettering across the chest.",
    sizes: SIZES,
  },
  {
    id: "dreamer",
    name: "Dreamer Varsity",
    price: 1299,
    audience: "unisex",
    category: "varsity",
    newest: false,
    images: ["/products/09-cover.jpg", "/products/09-front.jpg", "/products/09-detail.jpg"],
    alt: "Charcoal varsity jacket with white sleeves",
    description: "Dark charcoal with white sleeves, script embroidery and a raised letter patch.",
    sizes: SIZES,
  },
  {
    id: "cognac-letterman",
    name: "Cognac Letterman",
    price: 1449,
    audience: "unisex",
    category: "varsity",
    newest: true,
    images: ["/products/10-cover.jpg", "/products/10-front.jpg", "/products/10-detail.jpg", "/products/10-illus-1.jpg"],
    alt: "Camel brown varsity jacket with ivory sleeves",
    description: "Camel brown with ivory sleeves, raised lettering and striped ribbed trims.",
    note: "Visible text: Rich Hurt Man",
    hold: "Pending verification: branding and supplier authorisation are not yet confirmed.",
    sizes: SIZES,
  },
  {
    id: "blush-monogram",
    name: "Blush Monogram Varsity",
    price: 1399,
    audience: "unisex",
    category: "varsity",
    newest: false,
    images: ["/products/11-illus-cover.jpg", "/products/11-illus-1.jpg"],
    alt: "Illustration of the Blush Monogram Varsity",
    description: "Soft pink with white sleeves, deep rose stripes and a gothic letter at the chest.",
    hold: "Real product photos are pending.",
    sizes: SIZES,
  },
  {
    id: "cloud-letter",
    name: "Cloud Letter Varsity",
    price: 1449,
    audience: "unisex",
    category: "varsity",
    newest: false,
    images: ["/products/12-illus-cover.jpg", "/products/12-illus-1.jpg"],
    alt: "Illustration of the Cloud Letter Varsity",
    description: "Vivid blue with white sleeves, a black letter patch, cloud motifs and script detailing.",
    hold: "Real product photos are pending.",
    sizes: SIZES,
  },
  {
    id: "sky-stripe",
    name: "Sky Stripe Varsity",
    price: 1349,
    audience: "unisex",
    category: "varsity",
    newest: false,
    images: ["/products/13-illus-cover.jpg", "/products/13-illus-1.jpg"],
    alt: "Illustration of the Sky Stripe Varsity",
    description: "Pale blue with a lined texture, multicolour lettering and yellow and maroon trims.",
    note: "Lettering as illustrated: GOHAFRIU",
    hold: "Pending verification: real photos, branding and supplier authorisation are not yet confirmed.",
    sizes: SIZES,
  },
  {
    id: "espresso-arch",
    name: "Espresso Arch Varsity",
    price: 1449,
    audience: "unisex",
    category: "varsity",
    newest: false,
    images: ["/products/14-illus-cover.jpg", "/products/14-illus-1.jpg"],
    alt: "Illustration of the Espresso Arch Varsity",
    description: "Deep brown with cream sleeves and large arched lettering across the front.",
    note: "Lettering as illustrated: GINE",
    hold: "Pending verification: real photos, branding and supplier authorisation are not yet confirmed.",
    sizes: SIZES,
  },
  {
    id: "royal-1990",
    name: "Royal 1990 Varsity",
    price: 1399,
    audience: "unisex",
    category: "varsity",
    newest: false,
    images: ["/products/15-illus-cover.jpg", "/products/15-illus-1.jpg", "/products/15-illus-2.jpg"],
    alt: "Illustration of the Royal 1990 Varsity",
    description: "Royal blue with white sleeves, collegiate lettering and striped trims.",
    note: "Lettering differs between images: CEJEE / GEJEI",
    hold: "Pending verification: real photos, branding and supplier authorisation are not yet confirmed.",
    sizes: SIZES,
  },
  {
    id: "midnight-gold",
    name: "Midnight Gold Varsity",
    price: 1499,
    audience: "unisex",
    category: "varsity",
    newest: false,
    images: ["/products/16-illus-cover.jpg", "/products/16-illus-1.jpg", "/products/16-illus-2.jpg"],
    alt: "Illustration of the Midnight Gold Varsity",
    description: "Navy with cream sleeves, golden script and striped trims.",
    note: "Visible branding: Dark Harvest",
    hold: "Pending verification: real photos, branding and supplier authorisation are not yet confirmed.",
    sizes: SIZES,
  },
  {
    id: "scarlet-crest",
    name: "Scarlet Crest Varsity",
    price: 1299,
    audience: "unisex",
    category: "varsity",
    newest: false,
    images: ["/products/17-illus-cover.jpg", "/products/17-illus-1.jpg"],
    alt: "Illustration of the Scarlet Crest Varsity",
    description: "Scarlet with cream sleeves and a compact chest emblem.",
    note: "Visible branding: Centre Walk",
    hold: "Pending verification: real photos, branding and supplier authorisation are not yet confirmed.",
    sizes: SIZES,
  },
  {
    id: "cobalt-script",
    name: "Cobalt Script Varsity",
    price: 1449,
    audience: "unisex",
    category: "varsity",
    newest: false,
    images: ["/products/18-illus-cover.jpg", "/products/18-illus-1.jpg"],
    alt: "Illustration of the Cobalt Script Varsity",
    description: "Cobalt and cream with sweeping script, sleeve numbers and patches.",
    note: "Visible branding: Dorstyle, Chinn Club",
    hold: "Pending verification: real photos, branding and supplier authorisation are not yet confirmed.",
    sizes: SIZES,
  },
  {
    id: "crimson-signature",
    name: "Crimson Signature Varsity",
    price: 1399,
    audience: "unisex",
    category: "varsity",
    newest: false,
    images: ["/products/19-illus-cover.jpg", "/products/19-illus-1.jpg"],
    alt: "Illustration of the Crimson Signature Varsity",
    description: "Crimson with striped trims, flap pockets and a large script sleeve.",
    note: "Visible branding: Kith&Kin Originals",
    hold: "Pending verification: real photos, branding and supplier authorisation are not yet confirmed.",
    sizes: SIZES,
  },
];

export const categories: { id: "all" | Category; label: string }[] = [
  { id: "all", label: "All" },
  { id: "varsity", label: "Varsity" },
  { id: "bomber", label: "Bomber" },
];

export function productById(id: string) {
  return products.find((item) => item.id === id);
}

export function canOrder(product: Product, size: string): boolean {
  return (
    !product.hold &&
    product.sizes.includes(size as Size) &&
    SIZE_AVAILABILITY[size as Size] === true &&
    !product.soldOut?.includes(size as Size)
  );
}

export function maxQty(product: Product, size: string) {
  return canOrder(product, size) ? MAX_PER_LINE : 0;
}

export function availability(product: Product): "held" | "sold-out" | "available" {
  if (product.hold) return "held";
  return product.sizes.some((size) => canOrder(product, size)) ? "available" : "sold-out";
}

export function inr(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}

export function isIllustration(src: string) {
  return src.includes("-illus");
}
