import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { Menu, Minus, Plus, ShoppingBag, X } from "lucide-react";
import {
  categories,
  availability,
  inr,
  isIllustration,
  canOrder,
  maxQty,
  SIZE_AVAILABILITY,
  productById,
  products,
  type Audience,
  type Category,
  type Product,
} from "@/lib/catalog";
import { ContactLines } from "@/components/page";
import { founder, INVENTORY_MESSAGE, provider } from "@/lib/business";
import { isRohtakCity } from "@/lib/delivery";
import { useBag } from "@/lib/bag";

type AudienceFilter = "all" | Audience;
type CategoryFilter = "all" | Category;
type SortKey = "featured" | "low" | "high";
type CareTopic = "shipping" | "returns" | "size" | null;

const SIZES_NOTE =
  "M, L and XL are available. S and XXL are unavailable. Garment measurements are not published yet; ask us about fit before ordering.";
const INSTAGRAM = "https://www.instagram.com/mayank._1821";

function scrollToId(id: string) {
  const node = document.getElementById(id);
  if (!node) return;
  node.scrollIntoView({ behavior: "smooth", block: "start" });
}

export function Maison() {
  const lines = useBag((state) => state.lines);
  const add = useBag((state) => state.add);
  const setQty = useBag((state) => state.setQty);
  const remove = useBag((state) => state.remove);
  const clear = useBag((state) => state.clear);

  const [solid, setSolid] = useState(false);
  const [menu, setMenu] = useState(false);
  const [bagOpen, setBagOpen] = useState(false);
  const [piece, setPiece] = useState<Product | null>(null);
  const [size, setSize] = useState<string | null>(null);
  const [shot, setShot] = useState(0);
  const [sizeHint, setSizeHint] = useState(false);
  const [audience, setAudience] = useState<AudienceFilter>("all");
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [sort, setSort] = useState<SortKey>("featured");
  const [phase, setPhase] = useState<"bag" | "checkout">("bag");
  const [store, setStore] = useState<{ ordering: boolean } | null>(null);
  const [placing, setPlacing] = useState(false);
  const [notice, setNotice] = useState("");
  const [care, setCare] = useState<CareTopic>(null);
  const [buyer, setBuyer] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    state: "",
    pincode: "",
  });
  const [formError, setFormError] = useState("");

  useEffect(() => {
    void useBag.persist.rehydrate();
    fetch("/api/config")
      .then((response) => response.json())
      .then(setStore)
      .catch(() => setStore({ ordering: false }));
  }, []);

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const locked = menu || bagOpen || piece !== null || care !== null;
    document.body.style.overflow = locked ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menu, bagOpen, piece, care]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setMenu(false);
      setCare(null);
      setPiece(null);
      setBagOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const detailed = lines
    .map((line) => {
      const product = productById(line.id);
      if (!product) return null;
      const qty = Math.min(line.qty, maxQty(product, line.size));
      return qty > 0 ? { ...line, qty, product } : null;
    })
    .filter((line): line is NonNullable<typeof line> => line !== null);
  const count = detailed.reduce((sum, line) => sum + line.qty, 0);
  const subtotal = detailed.reduce((sum, line) => sum + line.product.price * line.qty, 0);

  const pick = (ids: string[]) => ids.flatMap((id) => productById(id) ?? []);
  const arrivals = products.filter((item) => item.newest);
  const women = pick(["azure-script", "ivory-racing", "noir-crest", "dreamer"]);
  const men = pick(["cobalt-court", "graphite-letterman", "cognac-letterman", "heritage-k"]);

  const edit = useMemo(() => {
    const list = products.filter((item) => {
      if (audience !== "all" && item.audience !== audience && item.audience !== "unisex") return false;
      if (category !== "all" && item.category !== category) return false;
      return true;
    });
    if (sort === "low") list.sort((a, b) => a.price - b.price);
    if (sort === "high") list.sort((a, b) => b.price - a.price);
    return list;
  }, [audience, category, sort]);

  function go(id: string) {
    setMenu(false);
    scrollToId(id);
  }

  function openPiece(product: Product) {
    setPiece(product);
    setSize(null);
    setShot(0);
    setSizeHint(false);
  }

  function addPiece() {
    if (!piece) return;
    if (!size) {
      setSizeHint(true);
      return;
    }
    const held = lines.find((line) => line.id === piece.id && line.size === size)?.qty ?? 0;
    if (held >= maxQty(piece, size)) {
      setNotice(`The limit for one order line is reached.`);
      setBagOpen(true);
      setPiece(null);
      return;
    }
    add(piece.id, size);
    setNotice(`${piece.name}, size ${size}, added to bag.`);
    setPiece(null);
    setPhase("bag");
    setBagOpen(true);
  }

  function openEdit(next: Audience) {
    setAudience(next);
    setCategory("all");
    setSort("featured");
    scrollToId("collections");
  }

  async function placeOrder(event: FormEvent) {
    event.preventDefault();
    if (placing) return;
    setPlacing(true);
    setFormError("");
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          customer: buyer,
          items: detailed.map(({ id, size, qty }) => ({ id, size, qty })),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      clear();
      window.location.assign(`/order/${data.id}#${data.token}`);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Could not place the order.");
      setPlacing(false);
    }
  }

  const navTone = solid || menu ? "text-ink" : "text-inverse";

  return (
    <div className="min-h-screen bg-ivory text-ink">
      <p className="sr-only" aria-live="polite">
        {notice}
      </p>

      <header
        className={`fixed inset-x-0 top-0 z-40 transition-colors duration-300 ${
          solid || menu ? "border-b border-line bg-ivory/95 text-ink backdrop-blur-md" : "text-inverse"
        }`}
      >
        <div className="mx-auto grid h-16 max-w-7xl grid-cols-3 items-center px-4 md:h-20 md:px-8">
          <div className="flex items-center">
            <button
              type="button"
              className="grid h-11 w-11 place-items-center md:hidden"
              aria-label={menu ? "Close menu" : "Open menu"}
              aria-expanded={menu}
              onClick={() => setMenu((open) => !open)}
            >
              {menu ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
            <nav className="hidden items-center gap-7 md:flex" aria-label="Primary">
              <NavLink label="Home" onClick={() => go("top")} tone={navTone} />
              <NavLink label="Men" onClick={() => go("men")} tone={navTone} />
              <NavLink label="Women" onClick={() => go("women")} tone={navTone} />
              <NavLink label="Collections" onClick={() => go("collections")} tone={navTone} />
              <NavLink label="About" onClick={() => go("about")} tone={navTone} />
            </nav>
          </div>
          <button
            type="button"
            onClick={() => go("top")}
            className={`justify-self-center font-serif text-2xl tracking-widest md:text-3xl ${navTone}`}
          >
            ÉLVARÉ
          </button>
          <div className="flex justify-end">
            <button
              type="button"
              className={`relative grid h-11 w-11 place-items-center ${navTone}`}
              aria-label={`Shopping bag, ${count} items`}
              onClick={() => {
                setBagOpen(true);
              }}
            >
              <ShoppingBag className="size-5" strokeWidth={1.5} />
              <span
                className={`absolute top-1 right-0 grid h-5 min-w-5 place-items-center rounded-full px-1 text-xs tabular-nums ${
                  solid || menu ? "bg-ink text-inverse" : "bg-inverse text-ink"
                }`}
              >
                {count}
              </span>
            </button>
          </div>
        </div>
      </header>

      {menu ? (
        <div className="fixed inset-0 z-30 flex flex-col bg-ivory px-8 pt-28 text-ink md:hidden">
          {(
            [
              ["Home", "top"],
              ["Men", "men"],
              ["Women", "women"],
              ["Collections", "collections"],
              ["About", "about"],
              ["Our People", "team"],
            ] as const
          ).map(([label, id]) => (
            <button
              key={id}
              type="button"
              className="border-b border-line py-4 text-left font-serif text-4xl"
              onClick={() => go(id)}
            >
              {label}
            </button>
          ))}
        </div>
      ) : null}

      <main>
        <section id="top" className="relative flex min-h-screen items-end">
          <img
            src="/looks/pex-coat.jpg"
            alt="Beige double-breasted overcoat on a quiet city street"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-ink/55" />
          <div className="relative z-10 mx-auto w-full max-w-4xl px-6 pb-20 text-center text-inverse md:pb-28">
            <p className="text-xs tracking-widest uppercase">The house of</p>
            <h1 className="mt-3 font-serif text-6xl font-medium tracking-wide md:text-8xl">ÉLVARÉ</h1>
            <p className="mt-4 font-serif text-3xl italic md:text-5xl">Beyond the Ordinary</p>
            <button
              type="button"
              onClick={() => go("collections")}
              className="mt-10 inline-flex min-h-11 items-center border border-inverse px-8 text-xs tracking-widest uppercase transition-colors duration-200 hover:bg-inverse hover:text-ink"
            >
              Shop Collection
            </button>
          </div>
        </section>

        <p className="border-y border-line py-4 text-center text-xs tracking-widest text-stone uppercase">
          {INVENTORY_MESSAGE}
        </p>

        <section id="new" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-20 md:px-8 md:py-28">
          <SectionHead
            kicker="Just arrived"
            title="New Arrivals"
            copy="A first look at the ÉLVARÉ jacket collection."
          />
          <div className="mt-12 grid grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-4 md:gap-x-6">
            {arrivals.map((product) => (
              <ProductCard key={product.id} product={product} onOpen={() => openPiece(product)} />
            ))}
          </div>
        </section>

        <section id="women" className="scroll-mt-24 border-t border-line">
          <div className="grid md:grid-cols-2">
            <div className="relative min-h-[28rem]">
              <img
                src="/looks/w-coat.jpg"
                alt="Camel wool coat beside stone steps"
                className="absolute inset-0 h-full w-full object-cover"
              />
            </div>
            <div className="flex flex-col justify-center bg-paper px-6 py-16 md:px-16">
              <p className="text-xs tracking-widest text-stone uppercase">Women</p>
              <h2 className="mt-3 font-serif text-5xl md:text-6xl">Made to stand out</h2>
              <p className="mt-6 max-w-md text-base leading-relaxed text-charcoal">
                Colour-blocked sleeves, textured patches and striped trims. Jackets in the
                collection are presented as unisex.
              </p>
              <button
                type="button"
                onClick={() => openEdit("women")}
                className="mt-8 w-fit min-h-11 border-b border-ink text-xs tracking-widest uppercase"
              >
                View the women’s edit
              </button>
            </div>
          </div>
          <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-4 gap-y-12 px-4 py-16 md:grid-cols-4 md:px-8">
            {women.map((product) => (
              <ProductCard key={product.id} product={product} onOpen={() => openPiece(product)} />
            ))}
          </div>
        </section>

        <section id="men" className="scroll-mt-24 border-t border-line">
          <div className="grid md:grid-cols-2">
            <div className="flex flex-col justify-center bg-charcoal px-6 py-16 text-inverse md:order-1 md:px-16">
              <p className="text-xs tracking-widest text-sand uppercase">Men</p>
              <h2 className="mt-3 font-serif text-5xl md:text-6xl">The letterman, revisited</h2>
              <p className="mt-6 max-w-md text-base leading-relaxed text-sand">
                Varsity and bomber jackets in deep browns, navy, black and ivory, with detail
                worth a closer look.
              </p>
              <button
                type="button"
                onClick={() => openEdit("men")}
                className="mt-8 w-fit min-h-11 border-b border-inverse text-xs tracking-widest uppercase"
              >
                View the men’s edit
              </button>
            </div>
            <div className="relative min-h-[28rem] md:order-2">
              <img
                src="/looks/pex-man.jpg"
                alt="Ivory overcoat, checked scarf and felt hat by a window"
                className="absolute inset-0 h-full w-full object-cover"
              />
            </div>
          </div>
          <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-4 gap-y-12 px-4 py-16 md:grid-cols-4 md:px-8">
            {men.map((product) => (
              <ProductCard key={product.id} product={product} onOpen={() => openPiece(product)} />
            ))}
          </div>
        </section>

        <section id="collections" className="scroll-mt-24 border-t border-line bg-paper">
          <div className="mx-auto max-w-7xl px-4 py-20 md:px-8 md:py-28">
            <SectionHead
              kicker="The edit"
              title="Collections"
              copy={`${INVENTORY_MESSAGE}. Sizes M, L and XL. Prices in Indian rupees.`}
            />
            <div className="mt-10 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
              <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by audience">
                {(
                  [
                    ["all", "All"],
                    ["women", "Women"],
                    ["men", "Men"],
                  ] as const
                ).map(([id, label]) => (
                  <FilterChip
                    key={id}
                    label={label}
                    pressed={audience === id}
                    onClick={() => setAudience(id)}
                  />
                ))}
              </div>
              <label className="flex items-center gap-3 text-xs tracking-widest text-stone uppercase">
                Sort
                <select
                  value={sort}
                  onChange={(event) => setSort(event.target.value as SortKey)}
                  className="min-h-11 border-b border-line bg-transparent text-sm tracking-normal text-ink uppercase"
                >
                  <option value="featured">Featured</option>
                  <option value="low">Price, low</option>
                  <option value="high">Price, high</option>
                </select>
              </label>
            </div>
            <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Filter by category">
              {categories.map((item) => (
                <FilterChip
                  key={item.id}
                  label={item.label}
                  pressed={category === item.id}
                  onClick={() => setCategory(item.id)}
                />
              ))}
            </div>
            {edit.length === 0 ? (
              <p className="mt-16 font-serif text-3xl">Nothing in this edit.</p>
            ) : (
              <div className="mt-12 grid grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-3 md:gap-x-6">
                {edit.map((product) => (
                  <ProductCard key={product.id} product={product} onOpen={() => openPiece(product)} />
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="relative flex min-h-[80vh] items-end" aria-label="Campaign">
          <img
            src="/looks/editorial.jpg"
            alt="Long coat in a stone square, worn over a full-length dress"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-ink/45" />
          <div className="relative z-10 max-w-3xl px-6 py-20 text-inverse md:px-16 md:py-28">
            <p className="text-xs tracking-widest uppercase">The jacket collection</p>
            <p className="mt-4 font-serif text-4xl leading-tight italic md:text-6xl">
              Quiet luxury is not a season. It is a way of choosing what to wear.
            </p>
          </div>
        </section>

        <section id="about" className="scroll-mt-24">
          <div className="grid md:grid-cols-2">
            <div className="relative min-h-[24rem]">
              <img
                src="/looks/pex-store.jpg"
                alt="Folded knitwear and tailoring arranged on dark shelves"
                className="absolute inset-0 h-full w-full object-cover"
              />
            </div>
            <div className="flex flex-col justify-center px-6 py-16 md:px-16">
              <p className="text-xs tracking-widest text-stone uppercase">The house</p>
              <h2 className="mt-3 font-serif text-5xl md:text-6xl">Chosen to be worn</h2>
              <div className="mt-6 max-w-lg space-y-4 text-base leading-relaxed text-charcoal">
                <p>
                  ÉLVARÉ is a clothing brand founded by Mayank Chauhan. The first collection
                  brings together varsity and bomber jackets.
                </p>
                <p>
                  Images that are illustrations rather than photographs of the product are
                  labelled.
                </p>
              </div>
            </div>
          </div>
          <div className="mx-auto grid max-w-7xl gap-10 px-6 py-16 md:grid-cols-3 md:px-8">
            <Pillar title="Clear labelling" copy="Illustrative images are marked wherever they appear." />
            <Pillar title="Clear pricing" copy="Every jacket is listed in Indian rupees." />
            <Pillar title="Honest availability" copy="Unavailable sizes cannot be selected." />
          </div>
        </section>

        <section id="team" className="scroll-mt-24 border-t border-line px-4 py-20 md:px-8 md:py-28">
          <div className="mx-auto max-w-6xl">
            <h2 className="text-center font-serif text-5xl md:text-6xl">
              Meet the People Behind ÉLVARÉ
            </h2>
            <div className="mt-12 grid border border-line md:grid-cols-5">
              <Person className="bg-paper md:col-span-3" person={founder}>
                <p className="mt-4 text-sm">
                  Contact Mayank for Website Creation &amp; Development Enquiries.
                </p>
              </Person>
              <Person className="bg-ink text-inverse md:col-span-2" person={provider}>
                <p className="mt-4 text-sm">For orders and customer support.</p>
              </Person>
            </div>
          </div>
        </section>

        <section id="contact" className="border-t border-line bg-paper px-6 py-20 md:py-28">
          <div className="mx-auto max-w-xl text-center">
            <p className="text-xs tracking-widest text-stone uppercase">Customer support</p>
            <h2 className="mt-3 font-serif text-5xl">Contact us</h2>
            <p className="mt-4 text-base text-charcoal">
              For orders, delivery, returns and product questions, contact {provider.name}.
            </p>
            <div className="mt-4">
              <ContactLines person={provider} />
            </div>
            <a
              href="/contact"
              className="mt-6 inline-flex min-h-12 items-center bg-ink px-8 text-xs tracking-widest text-inverse uppercase"
            >
              All contact details
            </a>
          </div>
        </section>
      </main>

      <footer className="bg-charcoal text-inverse">
        <div className="mx-auto grid max-w-7xl gap-12 px-6 py-16 md:grid-cols-4 md:px-8">
          <div>
            <p className="font-serif text-3xl tracking-widest">ÉLVARÉ</p>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-sand">
              Beyond the ordinary. Varsity and bomber jackets.
            </p>
          </div>
          <div>
            <p className="text-xs tracking-widest text-sand uppercase">The house</p>
            <ul className="mt-4 space-y-3 text-sm">
              <li>
                <button type="button" className="min-h-11" onClick={() => go("about")}>
                  Our story
                </button>
              </li>
              <li>
                <button type="button" className="min-h-11" onClick={() => go("collections")}>
                  Collections
                </button>
              </li>
              <li>
                <button type="button" className="min-h-11" onClick={() => go("new")}>
                  New arrivals
                </button>
              </li>
              <li>
                <button type="button" className="min-h-11" onClick={() => go("team")}>
                  Our people
                </button>
              </li>
            </ul>
          </div>
          <div>
            <p className="text-xs tracking-widest text-sand uppercase">Client care</p>
            <ul className="mt-4 space-y-3 text-sm">
              {[
                ["/contact", "Contact us"],
                ["/delivery", "Delivery"],
                ["/returns", "Refunds & returns"],
                ["/privacy", "Privacy"],
                ["/terms", "Terms"],
              ].map(([href, label]) => (
                <li key={href}>
                  <a className="inline-block min-h-11 py-2" href={href}>
                    {label}
                  </a>
                </li>
              ))}
              <li>
                <button type="button" className="min-h-11" onClick={() => setCare("size")}>
                  Size guide
                </button>
              </li>
            </ul>
          </div>
          <div>
            <p className="text-xs tracking-widest text-sand uppercase">Follow</p>
            <a
              href={INSTAGRAM}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-block min-h-11 text-sm underline-offset-4 hover:underline"
            >
              Instagram
            </a>
          </div>
        </div>
        <div className="border-t border-white/10 px-6 py-6 text-xs text-sand md:px-8">
          <div className="mx-auto flex max-w-7xl flex-col gap-2 md:flex-row md:justify-between">
            <p>© {new Date().getFullYear()} ÉLVARÉ. All rights reserved.</p>
            <p>
              Website Designed &amp; Created by {founder.name}.{" "}
              <a className="underline" href="/contact">
                Contact Mayank for Website Creation &amp; Development Enquiries.
              </a>
            </p>
          </div>
        </div>
      </footer>

      {piece ? (
        <Overlay
          label="Piece details"
          onClose={() => setPiece(null)}
        >
          <div className="grid h-full overflow-y-auto md:grid-cols-2">
            <div className="flex min-w-0 flex-col bg-paper md:min-h-full md:justify-center">
              <img
                src={piece.images[shot]}
                alt={shot === 0 ? piece.alt : `${piece.name}, view ${shot + 1}`}
                className="h-[55vh] w-full object-contain md:h-[70vh]"
              />
              {isIllustration(piece.images[shot]) ? (
                <p className="bg-ink px-4 py-2 text-center text-xs text-inverse">
                  Illustrative image, not a photograph of the product
                </p>
              ) : null}
              <div className="flex flex-wrap justify-center gap-2 p-3" role="group" aria-label="Product photos">
                {piece.images.map((src, index) => (
                  <button
                    key={src}
                    type="button"
                    aria-label={`Show photo ${index + 1}`}
                    aria-pressed={shot === index}
                    onClick={() => setShot(index)}
                    className={`h-16 w-16 border ${shot === index ? "border-ink" : "border-line"}`}
                  >
                    <img src={src} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-col px-6 py-8 md:px-10 md:py-12">
              <p className="text-xs tracking-widest text-stone uppercase">
                {piece.audience} · {piece.category}
              </p>
              <h2 className="mt-3 font-serif text-4xl">{piece.name}</h2>
              <p className="mt-3 text-lg tabular-nums">{inr(piece.price)}</p>
                            <p className="mt-6 text-sm leading-relaxed text-charcoal">{piece.description}</p>
              {piece.note ? <p className="mt-3 text-sm text-stone">{piece.note}</p> : null}
              {piece.hold ? <p className="mt-3 text-sm">{piece.hold}</p> : null}
              <p className="mt-8 text-xs tracking-widest uppercase">Size</p>
              <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Choose a size">
                {piece.sizes.map((option) => (
                  <button
                    key={option}
                    type="button"
                    disabled={!canOrder(piece, option)}
                    title={canOrder(piece, option) ? undefined : "Unavailable"}
                    aria-pressed={size === option}
                    onClick={() => {
                      setSize(option);
                      setSizeHint(false);
                    }}
                    className={`grid h-11 w-12 place-items-center border text-sm disabled:opacity-40 ${
                      size === option ? "border-ink bg-ink text-inverse" : "border-line"
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>
              {sizeHint ? (
                <p className="mt-3 text-sm text-charcoal" role="alert">
                  Choose a size before adding to the bag.
                </p>
              ) : null}
              <button
                type="button"
                onClick={addPiece}
                disabled={availability(piece) !== "available"}
                className="mt-8 min-h-12 bg-ink text-xs tracking-widest text-inverse uppercase disabled:opacity-50"
              >
                {availability(piece) === "held"
                  ? "Pending verification"
                  : availability(piece) === "available"
                    ? "Add to bag"
                    : "Sold out"}
              </button>
              <p className="mt-4 text-xs leading-relaxed text-stone">{SIZES_NOTE}</p>
            </div>
          </div>
        </Overlay>
      ) : null}

      {bagOpen ? (
        <Overlay
          label="Shopping bag"
          align="end"
          onClose={() => setBagOpen(false)}
        >
          <div className="flex h-full flex-col">
            <div className="flex items-center justify-between border-b border-line px-6 py-5">
              <h2 className="font-serif text-3xl">
                {phase === "checkout" ? "Checkout" : "Your bag"}
              </h2>
              <button
                type="button"
                className="grid h-11 w-11 place-items-center"
                aria-label="Close bag"
                onClick={() => setBagOpen(false)}
              >
                <X className="size-5" />
              </button>
            </div>

            {phase === "checkout" ? (
              <form className="flex flex-1 flex-col overflow-y-auto px-6 py-6" onSubmit={placeOrder}>
                {(
                  [
                    ["name", "Name", "name", "text"],
                    ["email", "Email", "email", "email"],
                    ["phone", "Mobile number (10 digits)", "tel-national", "tel"],
                    ["address", "Delivery address", "street-address", "text"],
                    ["city", "City", "address-level2", "text"],
                    ["state", "State", "address-level1", "text"],
                    ["pincode", "PIN code", "postal-code", "text"],
                  ] as const
                ).map(([field, label, auto, type]) => (
                  <label key={field} className="mb-4 block text-xs tracking-widest uppercase">
                    {label}
                    <input
                      id={`buyer-${field}`}
                      type={type}
                      required
                      autoComplete={auto}
                      value={buyer[field]}
                      onChange={(event) => setBuyer({ ...buyer, [field]: event.target.value })}
                      className="mt-1 block min-h-11 w-full border-b border-line bg-transparent text-base tracking-normal normal-case outline-none focus:border-ink"
                    />
                  </label>
                ))}
                <div className="border border-line bg-paper px-4 py-3 text-sm" role="status">
                  <p className="flex justify-between">
                    <span>Items</span>
                    <span>{inr(subtotal)}</span>
                  </p>
                  <p className="mt-1 flex justify-between gap-4">
                    <span>Delivery</span>
                    <span data-testid="delivery-fee">
                      {isRohtakCity(buyer.city, buyer.pincode)
                        ? "FREE"
                        : buyer.city && buyer.pincode.length === 6
                          ? "₹200–₹300 estimate"
                          : "Enter city and PIN"}
                    </span>
                  </p>
                  <p className="mt-2 text-xs text-stone">
                    Free in Rohtak City. Elsewhere we confirm the exact charge before you pay. No
                    money is taken at this step.
                  </p>
                </div>
                {formError ? (
                  <p className="mt-4 text-sm" role="alert">
                    {formError}
                  </p>
                ) : null}
                <button
                  type="submit"
                  disabled={placing || detailed.length === 0}
                  className="mt-6 min-h-12 shrink-0 bg-ink text-xs tracking-widest text-inverse uppercase disabled:opacity-50"
                >
                  {placing ? "Placing order…" : "Continue to order summary"}
                </button>
                <button type="button" className="mt-3 min-h-11 text-sm" onClick={() => setPhase("bag")}>
                  Back to bag
                </button>
              </form>
            ) : (
              <div className="flex min-h-0 flex-1 flex-col">
                <div className="flex-1 overflow-y-auto px-6 py-4">
                  {detailed.length === 0 ? (
                    <div className="py-16 text-center">
                      <p className="font-serif text-3xl">Your bag is empty.</p>
                      <button
                        type="button"
                        className="mt-6 min-h-11 text-xs tracking-widest uppercase"
                        onClick={() => {
                          setBagOpen(false);
                          go("collections");
                        }}
                      >
                        Shop the collection
                      </button>
                    </div>
                  ) : (
                    <ul className="divide-y divide-line">
                      {detailed.map((line) => (
                        <li key={`${line.id}-${line.size}`} className="flex gap-4 py-5">
                          <img
                            src={line.product.images[0]}
                            alt=""
                            className="h-28 w-20 object-cover"
                          />
                          <div className="flex flex-1 flex-col">
                            <div className="flex items-start justify-between gap-3">
                              <p className="font-serif text-xl">{line.product.name}</p>
                              <p className="text-sm tabular-nums">{inr(line.product.price * line.qty)}</p>
                            </div>
                            <p className="mt-1 text-xs tracking-widest text-stone uppercase">
                              Size {line.size}
                            </p>
                            <div className="mt-3 flex items-center justify-between">
                              <div className="flex items-center border border-line">
                                <button
                                  type="button"
                                  className="grid h-11 w-11 place-items-center"
                                  aria-label={`Decrease ${line.product.name}`}
                                  onClick={() => setQty(line.id, line.size, line.qty - 1)}
                                >
                                  <Minus className="size-3" />
                                </button>
                                <span className="w-6 text-center text-sm tabular-nums">{line.qty}</span>
                                <button
                                  type="button"
                                  className="grid h-11 w-11 place-items-center"
                                  aria-label={`Increase ${line.product.name}`}
                                  disabled={line.qty >= maxQty(line.product, line.size)}
                                  onClick={() => setQty(line.id, line.size, line.qty + 1)}
                                >
                                  <Plus className="size-3" />
                                </button>
                              </div>
                              <button
                                type="button"
                                className="text-xs tracking-widest uppercase"
                                onClick={() => remove(line.id, line.size)}
                              >
                                Remove
                              </button>
                            </div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                {detailed.length > 0 ? (
                  <div className="border-t border-line px-6 py-5">
                    <div className="flex items-baseline justify-between">
                      <span className="text-sm">Subtotal</span>
                      <span className="text-lg tabular-nums">{inr(subtotal)}</span>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-stone">
                      Delivery is free in Rohtak City; an estimated ₹200–₹300 elsewhere.
                    </p>
                    {store?.ordering ? (
                      <button
                        type="button"
                        className="mt-4 min-h-12 w-full bg-ink text-xs tracking-widest text-inverse uppercase"
                        onClick={() => {
                          setFormError("");
                          setPhase("checkout");
                        }}
                      >
                        Checkout
                      </button>
                    ) : (
                      <p className="mt-4 text-sm">
                        Online ordering is not active yet. <a className="underline" href="/contact">Contact us</a>{" "}
                        to order.
                      </p>
                    )}
                  </div>
                ) : null}
              </div>
            )}
          </div>
        </Overlay>
      ) : null}

      {care ? (
        <Overlay label="Client care" onClose={() => setCare(null)}>
          <div className="mx-auto max-w-lg px-6 py-16">
            <p className="text-xs tracking-widest text-stone uppercase">Client care</p>
            <h2 className="mt-2 font-serif text-3xl">Size guide</h2>
            <p className="mt-4 text-sm leading-relaxed text-charcoal">{SIZES_NOTE}</p>
            <button
              type="button"
              className="mt-8 min-h-11 text-xs tracking-widest uppercase"
              onClick={() => setCare(null)}
            >
              Close
            </button>
          </div>
        </Overlay>
      ) : null}
    </div>
  );
}

function NavLink({
  label,
  onClick,
  tone,
}: {
  label: string;
  onClick: () => void;
  tone: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`min-h-11 text-xs tracking-widest uppercase ${tone}`}
    >
      {label}
    </button>
  );
}

function SectionHead({ kicker, title, copy }: { kicker: string; title: string; copy: string }) {
  return (
    <div className="max-w-2xl">
      <p className="text-xs tracking-widest text-stone uppercase">{kicker}</p>
      <h2 className="mt-3 font-serif text-5xl md:text-6xl">{title}</h2>
      <p className="mt-4 text-base leading-relaxed text-charcoal">{copy}</p>
    </div>
  );
}

function Person({
  person,
  className,
  children,
}: {
  person: typeof provider;
  className: string;
  children: React.ReactNode;
}) {
  return (
    <article className={`flex flex-col items-center px-6 py-12 text-center md:py-16 ${className}`}>
      <h3 className="font-serif text-4xl">{person.name}</h3>
      <p className="mt-2 text-sm">{person.role}</p>
      {children}
      <div className="mt-4">
        <ContactLines person={person} />
      </div>
    </article>
  );
}

function Pillar({ title, copy }: { title: string; copy: string }) {
  return (
    <div className="border-t border-line pt-6">
      <h3 className="font-serif text-3xl">{title}</h3>
      <p className="mt-3 text-sm leading-relaxed text-charcoal">{copy}</p>
    </div>
  );
}

function FilterChip({
  label,
  pressed,
  onClick,
}: {
  label: string;
  pressed: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={`min-h-11 px-4 text-xs tracking-widest uppercase ${
        pressed ? "bg-ink text-inverse" : "border border-line text-charcoal"
      }`}
    >
      {label}
    </button>
  );
}

function ProductCard({ product, onOpen }: { product: Product; onOpen: () => void }) {
  return (
    <article className="group">
      <button type="button" onClick={onOpen} className="block w-full text-left">
        <div className="relative aspect-[3/4] overflow-hidden bg-paper">
          <img
            src={product.images[0]}
            alt={product.alt}
            loading="lazy"
            className="h-full w-full object-cover transition duration-700 ease-out group-hover:scale-105"
          />
          {isIllustration(product.images[0]) ? (
            <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-ink/85 px-2 py-1 text-center text-xs text-inverse">
              Illustrative image
            </span>
          ) : null}
          {product.newest ? (
            <span className="absolute top-3 left-3 bg-ivory/90 px-2 py-1 text-xs tracking-widest text-ink">
              NEW
            </span>
          ) : null}
        </div>
        <div className="mt-4">
          <h3 className="font-serif text-xl leading-tight md:text-2xl">{product.name}</h3>
          <p className="mt-1 text-sm tabular-nums text-stone">{inr(product.price)}</p>
        </div>
        <p className="mt-1 text-xs tracking-widest text-stone uppercase">
          {availability(product) === "held"
            ? "Pending verification"
            : availability(product) === "sold-out"
              ? "Sold out"
              : "M · L · XL"}
        </p>
      </button>
      <button
        type="button"
        onClick={onOpen}
        className="mt-3 min-h-11 text-xs tracking-widest uppercase underline-offset-4 hover:underline"
      >
        View details
      </button>
    </article>
  );
}

function Overlay({
  children,
  label,
  onClose,
  align = "stretch",
}: {
  children: ReactNode;
  label: string;
  onClose: () => void;
  align?: "stretch" | "end";
}) {
  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="presentation">
      <button
        type="button"
        aria-label="Close"
        className="absolute inset-0 bg-ink/40"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className={`relative flex h-full w-full flex-col overflow-hidden bg-ivory shadow-lift ${
          align === "end" ? "max-w-md" : "max-w-5xl"
        }`}
      >
        {align === "stretch" ? (
          <button
            type="button"
            className="absolute top-4 right-4 z-10 grid h-11 w-11 place-items-center bg-ivory/90"
            aria-label="Close"
            onClick={onClose}
          >
            <X className="size-5" />
          </button>
        ) : null}
        {children}
      </div>
    </div>
  );
}
