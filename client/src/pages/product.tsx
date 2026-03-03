import { useState, useRef, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { ChevronRight, ChevronDown, ChevronUp, Search, ShoppingCart, Heart, RefreshCw, Minus, Plus, Truck, Shield, ArrowLeftRight, Lock, Share2, Facebook, Twitter, Mail, ZoomIn, User, Package, Phone, ChevronLeft, X, Check } from "lucide-react";

const productImages = [
  "https://cacaushowstore.com/wp-content/uploads/2026/02/lacrem.png",
  "https://cacaushowstore.com/wp-content/uploads/2026/02/Screen-Shot-02-28-26-at-12.35-PM-001.png",
];

const MAIN_PRODUCT = {
  name: "Ovo de Páscoa laCreme ao Leite 348g",
  image: "https://cacaushowstore.com/wp-content/uploads/2026/02/lacrem.png",
  price: 49.99,
  originalPrice: 89.99,
};

const relatedProducts = [
  {
    id: 1,
    name: "Ovo de Páscoa Clássicos ao Leite Trufa 280g",
    image: "https://cacaushowstore.com/wp-content/uploads/2026/03/Screen-Shot-02-28-26-at-10.39-PM.png",
    originalPrice: "R$ 79,99",
    price: "R$ 43,99",
    priceNum: 43.99,
    originalPriceNum: 79.99,
    discount: 46,
  },
  {
    id: 2,
    name: "Ovo de Páscoa Dreams Brigadeiro 400g",
    image: "https://cacaushowstore.com/wp-content/uploads/2026/03/Screen-Shot-03-01-26-at-02.56-PM.png",
    originalPrice: "R$ 119,99",
    price: "R$ 79,99",
    priceNum: 79.99,
    originalPriceNum: 119.99,
    discount: 34,
  },
  {
    id: 3,
    name: "Ovo de Páscoa laCreme ao Leite Zero Lactose 180g",
    image: "https://cacaushowstore.com/wp-content/uploads/2026/03/Screen-Shot-03-01-26-at-03.57-PM.png",
    originalPrice: "R$ 84,99",
    price: "R$ 48,99",
    priceNum: 48.99,
    originalPriceNum: 84.99,
    discount: 43,
  },
  {
    id: 4,
    name: "Ovo de Páscoa Dreams Dubai Pistache 400g",
    image: "https://cacaushowstore.com/wp-content/uploads/2026/02/Screen-Shot-02-28-26-at-12.57-PM.png",
    originalPrice: "R$ 149,99",
    price: "R$ 99,99",
    priceNum: 99.99,
    originalPriceNum: 149.99,
    discount: 34,
  },
];

const navLinks = [
  "Início",
  "Biscoitos",
  "Bolo de Páscoa",
  "Cestas e Presentes",
  "Chocolates de Páscoa",
  "Ovo de Páscoa",
  "LifeStyle",
  "Pelúcia de Páscoa",
  "Tabletes e Barras",
];

export default function ProductPage() {
  useEffect(() => { window.scrollTo(0, 0); }, []);

  // Persist UTM params from URL to localStorage so they survive navigation to cart
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    for (const key of ["utm_source","utm_medium","utm_campaign","utm_content","utm_term","src","sck"]) {
      const val = p.get(key);
      if (val) localStorage.setItem(key, val);
    }
  }, []);

  const [, navigate] = useLocation();
  const navScrollRef = useRef<HTMLDivElement>(null);

  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [cep, setCep] = useState("");
  const [showInstallments, setShowInstallments] = useState(false);
  const [activeTab, setActiveTab] = useState("descricao");
  const [showCookie, setShowCookie] = useState(true);
  const [wishlist, setWishlist] = useState(false);
  const [wishlistHeader, setWishlistHeader] = useState(false);
  const [cartAdded, setCartAdded] = useState(false);
  const [cartCount, setCartCount] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showZoom, setShowZoom] = useState(false);
  const [shippingResult, setShippingResult] = useState<null | { free: string; express: string }>(null);
  const [relatedWishlist, setRelatedWishlist] = useState<Set<number>>(new Set());
  const [relatedCartAdded, setRelatedCartAdded] = useState<Set<number>>(new Set());
  const [toast, setToast] = useState<string | null>(null);
  const [loadingBuyNow, setLoadingBuyNow] = useState(false);

  const handleBuyNow = () => {
    localStorage.setItem("cartQty", String(quantity));
    localStorage.setItem("cartProduct", JSON.stringify(MAIN_PRODUCT));
    setLoadingBuyNow(true);
    setTimeout(() => {
      setLoadingBuyNow(false);
      navigate("/cart");
    }, 2800);
  };

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  };

  const handleAddToCart = () => {
    const prev = parseInt(localStorage.getItem("cartQty") || "0", 10);
    localStorage.setItem("cartQty", String(prev + quantity));
    localStorage.setItem("cartProduct", JSON.stringify(MAIN_PRODUCT));
    setCartAdded(true);
    setCartCount(c => c + quantity);
    showToast(`${quantity}x produto adicionado ao carrinho!`);
    setTimeout(() => setCartAdded(false), 2000);
  };

  const handleNavScroll = (dir: "prev" | "next") => {
    if (navScrollRef.current) {
      navScrollRef.current.scrollBy({ left: dir === "next" ? 200 : -200, behavior: "smooth" });
    }
  };

  const handleCalculateShipping = () => {
    if (!cep.trim()) return;
    setShippingResult({ free: "Frete Grátis — 7 dias úteis", express: "Frete Expresso R$ 12,54 — 2 dias úteis" });
  };

  const handleShare = (platform: "facebook" | "twitter" | "email") => {
    const url = encodeURIComponent(window.location.href);
    const text = encodeURIComponent("Ovo de Páscoa laCreme ao Leite 348g — Cacau Show");
    if (platform === "facebook") window.open(`https://www.facebook.com/sharer/sharer.php?u=${url}`, "_blank");
    else if (platform === "twitter") window.open(`https://twitter.com/intent/tweet?url=${url}&text=${text}`, "_blank");
    else window.open(`mailto:?subject=${text}&body=${url}`);
  };

  const saveRelatedProduct = (id: number) => {
    const rp = relatedProducts.find(p => p.id === id);
    if (rp) {
      localStorage.setItem("cartProduct", JSON.stringify({
        name: rp.name,
        image: rp.image,
        price: rp.priceNum,
        originalPrice: rp.originalPriceNum,
      }));
      localStorage.setItem("cartQty", "1");
    }
  };

  const handleRelatedAddToCart = (id: number) => {
    saveRelatedProduct(id);
    setRelatedCartAdded(s => new Set(s).add(id));
    setCartCount(c => c + 1);
    showToast("Produto adicionado ao carrinho!");
    setTimeout(() => setRelatedCartAdded(s => { const n = new Set(s); n.delete(id); return n; }), 2000);
  };

  const handleRelatedBuyNow = (id: number) => {
    saveRelatedProduct(id);
    setLoadingBuyNow(true);
    setTimeout(() => {
      setLoadingBuyNow(false);
      navigate("/cart");
    }, 2800);
  };

  const handleRelatedWishlist = (id: number) => {
    setRelatedWishlist(s => {
      const n = new Set(s);
      if (n.has(id)) { n.delete(id); showToast("Removido da lista de desejos"); }
      else { n.add(id); showToast("Adicionado à lista de desejos!"); }
      return n;
    });
  };

  return (
    <div className="min-h-screen bg-white font-sans" style={{ fontFamily: "Outfit, sans-serif" }}>
      {/* Top Announcement Banner */}
      <div className="bg-[#c0142f] text-white text-center text-sm py-2 px-4 font-medium tracking-wide">
        A maior Páscoa do Brasil é na Cacau Show!
      </div>

      {/* Second Top Bar */}
      <div className="bg-[#1a1a1a] text-white">
        <div className="max-w-7xl mx-auto px-4 flex items-center justify-between py-2 text-xs">
          <div className="flex items-center gap-6">
            <a href="#" className="hover:text-gray-300 transition-colors">Quem Somos</a>
            <a href="#" className="hover:text-gray-300 transition-colors">Perguntas Frequentes</a>
            <a href="#" className="hover:text-gray-300 transition-colors">Fale Conosco</a>
          </div>
          <div className="hidden md:flex items-center gap-6">
            <a href="#" className="hover:text-gray-300 transition-colors flex items-center gap-1">
              <User size={12} /> Minha Conta
            </a>
            <a href="#" className="hover:text-gray-300 transition-colors flex items-center gap-1">
              <Package size={12} /> Rastrear Pedido
            </a>
            <a href="#" className="hover:text-gray-300 transition-colors flex items-center gap-1">
              <Phone size={12} /> atendimento@cacaushowstore.com
            </a>
          </div>
        </div>
      </div>

      {/* Main Header — fundo marrom-chocolate igual ao original */}
      <div style={{ backgroundColor: "#3d1208" }}>
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center gap-4">

          {/* Logo SVG branco local */}
          <Link href="/" className="flex-shrink-0" data-testid="link-logo">
            <img
              src="/logo_cacau_show.svg"
              alt="Cacau Show"
              style={{ height: 46, width: "auto" }}
            />
          </Link>

          {/* Entrega Expressa */}
          <div className="hidden xl:flex flex-col ml-2 text-xs border-l border-white/20 pl-4">
            <span className="font-bold text-white text-sm">Entrega Expressa</span>
            <span className="text-white/70">Seu pedido entregue em até 48 horas</span>
          </div>

          {/* Search Bar */}
          <div className="flex flex-1 mx-2">
            <select
              className="border-0 rounded-l-md px-3 text-sm bg-white text-gray-800 focus:outline-none cursor-pointer font-medium"
              style={{ height: 44 }}
              data-testid="select-search-category"
            >
              <option>Todos</option>
              <option>Chocolates</option>
              <option>Ovos de Páscoa</option>
              <option>Cestas</option>
              <option>Biscoitos</option>
            </select>
            {/* small divider */}
            <div style={{ width: 1, backgroundColor: "#d1d5db" }} />
            <input
              type="text"
              placeholder="Pesquise tudo na loja..."
              className="flex-1 border-0 px-4 text-sm focus:outline-none text-gray-800"
              style={{ height: 44 }}
              data-testid="input-search"
            />
            <button
              className="bg-[#0071DC] text-white px-5 rounded-r-md flex items-center justify-center flex-shrink-0 hover:bg-blue-700 transition-colors"
              style={{ height: 44 }}
              data-testid="button-search"
            >
              <Search size={20} />
            </button>
          </div>

          {/* Right Icons */}
          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              onClick={() => { setWishlistHeader(w => !w); showToast(wishlistHeader ? "Removido da lista de desejos" : "Adicionado à lista de desejos!"); }}
              className={`flex flex-col items-center justify-center transition-colors gap-0.5 ${wishlistHeader ? "text-[#E8486E]" : "text-white/80 hover:text-white"}`}
              data-testid="button-wishlist-header"
              title="Lista de Desejos"
            >
              <Heart size={20} strokeWidth={1.8} className={wishlistHeader ? "fill-[#E8486E]" : ""} />
              <span className="text-[10px] hidden xl:block">Lista de Desejos</span>
            </button>
            <button
              onClick={() => showToast("Nenhum pedido anterior encontrado.")}
              className="flex flex-col items-center justify-center text-white/80 hover:text-white transition-colors gap-0.5"
              data-testid="button-reorder"
              title="Reordenar"
            >
              <RefreshCw size={20} strokeWidth={1.8} />
              <span className="text-[10px] hidden xl:block">Reordenar</span>
            </button>
            <Link
              href="/cart"
              className="relative flex flex-col items-center justify-center text-white/80 hover:text-white transition-colors gap-0.5"
              data-testid="button-cart-header"
              title="Carrinho"
            >
              <ShoppingCart size={22} strokeWidth={1.8} />
              <span className="absolute -top-0.5 right-0 bg-[#0071DC] text-white text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center leading-none">
                {cartCount}
              </span>
              <span className="text-[10px] hidden xl:block mt-0.5">Carrinho</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Navigation Menu */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-40 shadow-sm">
        <div className="max-w-7xl mx-auto px-0">
          {/* Desktop nav */}
          <div className="hidden lg:flex items-center relative">
            <div
              ref={navScrollRef}
              className="flex items-center overflow-x-auto"
              style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
            >
              {navLinks.map((link, i) => (
                <a
                  key={link}
                  href="#"
                  className={`flex-shrink-0 whitespace-nowrap px-4 py-3 text-sm font-medium transition-colors flex items-center gap-0.5 ${
                    link === "Ovo de Páscoa"
                      ? "text-[#0071DC]"
                      : "text-gray-800 hover:text-[#0071DC]"
                  }`}
                  data-testid={`link-nav-${i}`}
                >
                  {link}
                  {link === "Ovo de Páscoa" && <ChevronDown size={13} className="mt-0.5" />}
                </a>
              ))}
            </div>
            {/* Scroll hint arrows */}
            <div className="flex items-center border-l border-gray-200 px-1">
              <button onClick={() => handleNavScroll("prev")} className="p-1.5 text-gray-400 hover:text-gray-700" data-testid="button-nav-prev">
                <ChevronLeft size={16} />
              </button>
              <button onClick={() => handleNavScroll("next")} className="p-1.5 text-gray-400 hover:text-gray-700" data-testid="button-nav-next">
                <ChevronRight size={16} />
              </button>
            </div>
            {/* Ofertas do Dia */}
            <a
              href="#"
              className="flex-shrink-0 flex items-center gap-0.5 px-4 py-3 text-sm font-bold text-[#E8486E] whitespace-nowrap hover:opacity-80 transition-opacity"
              data-testid="link-ofertas"
            >
              Ofertas do Dia <ChevronDown size={13} className="mt-0.5" />
            </a>
          </div>

          {/* Mobile menu button */}
          <div className="lg:hidden flex items-center justify-between px-4">
            <button
              className="py-3 text-gray-700 flex items-center gap-1 text-sm font-medium"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              data-testid="button-mobile-menu"
            >
              {mobileMenuOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
              Menu
            </button>
            <a href="#" className="text-sm font-bold text-[#E8486E] flex items-center gap-0.5" data-testid="link-ofertas-mobile">
              Ofertas do Dia <ChevronDown size={13} />
            </a>
          </div>

          {/* Mobile nav */}
          {mobileMenuOpen && (
            <div className="lg:hidden border-t border-gray-100 py-2">
              {[...navLinks, "Ofertas do Dia"].map((link, i) => (
                <a
                  key={link}
                  href="#"
                  className="block px-4 py-2.5 text-sm text-gray-700 hover:text-[#0071DC] border-b border-gray-50 last:border-b-0"
                  data-testid={`link-mobile-nav-${i}`}
                >
                  {link}
                </a>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Breadcrumb */}
      <div className="bg-gray-50 border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 py-2 flex items-center gap-1 text-xs text-gray-500">
          <a href="#" className="hover:text-[#0071DC] transition-colors">Início</a>
          <ChevronRight size={12} />
          <a href="#" className="hover:text-[#0071DC] transition-colors">Ovo de Páscoa</a>
          <ChevronRight size={12} />
          <span className="text-gray-700 font-medium">Ovo de Páscoa laCreme ao Leite 348g</span>
        </div>
      </div>

      {/* Product Section */}
      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Left: Images */}
          <div className="lg:w-[45%]">
            {/* Main Image */}
            <div className="relative bg-gray-50 rounded-md flex items-center justify-center" style={{ minHeight: 480 }}>
              {/* Discount Badge */}
              <div className="absolute top-3 left-3 bg-[#2b8a3e] text-white text-xs font-bold px-2 py-1 rounded z-10" data-testid="badge-discount">
                45%
              </div>
              {/* Zoom Icon */}
              <button onClick={() => setShowZoom(true)} className="absolute top-3 right-3 text-gray-400 hover:text-gray-600 z-10" data-testid="button-zoom">
                <ZoomIn size={20} />
              </button>
              <img
                src={productImages[selectedImage]}
                alt="Ovo de Páscoa laCreme ao Leite 348g"
                className="max-h-96 max-w-full object-contain p-4"
                data-testid="img-product-main"
              />
            </div>
            {/* Thumbnails */}
            <div className="flex gap-2 mt-3">
              {productImages.map((img, i) => (
                <button
                  key={i}
                  onClick={() => setSelectedImage(i)}
                  className={`border-2 rounded-md overflow-hidden w-16 h-16 flex-shrink-0 flex items-center justify-center bg-gray-50 transition-all ${
                    selectedImage === i ? "border-[#0071DC]" : "border-gray-200 hover:border-gray-400"
                  }`}
                  data-testid={`button-thumbnail-${i}`}
                >
                  <img src={img} alt={`Thumbnail ${i + 1}`} className="w-full h-full object-contain p-1" />
                </button>
              ))}
            </div>
          </div>

          {/* Right: Product Info */}
          <div className="lg:w-[55%]">
            {/* Category */}
            <div className="flex gap-2 mb-2">
              <a href="#" className="text-[#0071DC] text-sm font-medium hover:underline" data-testid="link-category">Ovo de Páscoa</a>
            </div>

            {/* Title */}
            <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 mb-3 leading-tight" data-testid="text-product-title">
              Ovo de Páscoa laCreme ao Leite 348g
            </h1>

            {/* Prices */}
            <div className="mb-3">
              <span className="text-gray-400 line-through text-base mr-2" data-testid="text-original-price">R$ 89,99</span>
              <span className="text-2xl font-bold text-gray-900" data-testid="text-price">R$ 49,99</span>
            </div>

            {/* Installment */}
            <div className="flex items-center gap-2 text-sm text-gray-600 mb-1">
              <svg className="w-4 h-4 text-gray-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>
              Em até <span className="font-semibold">1x de R$ 49,99</span> sem juros
            </div>

            {/* In Stock */}
            <div className="text-sm text-[#2b8a3e] font-medium mb-4" data-testid="text-stock">Em Estoque</div>

            {/* Description */}
            <p className="text-sm text-gray-700 mb-4 leading-relaxed" data-testid="text-description">
              Aproveite o <strong>chocolate ao leite laCreme</strong> com sua textura cremosa e bombons irresistíveis. Ideal para tornar a <strong>Páscoa</strong> ainda mais especial.
            </p>

            {/* Installment Details Accordion */}
            <div className="border border-gray-200 rounded-md mb-5">
              <button
                className="w-full flex items-center justify-between px-4 py-3 text-sm font-medium text-gray-800 hover:bg-gray-50 transition-colors"
                onClick={() => setShowInstallments(!showInstallments)}
                data-testid="button-installments"
              >
                <span>Detalhes do parcelamento</span>
                <ChevronDown size={16} className={`transition-transform ${showInstallments ? "rotate-180" : ""}`} />
              </button>
              {showInstallments && (
                <div className="border-t border-gray-200 px-4 py-3">
                  <h4 className="font-semibold text-sm mb-2">Parcelas:</h4>
                  <table className="w-full text-sm">
                    <tbody>
                      <tr className="border-b border-gray-100">
                        <td className="py-2 text-gray-700">1x de R$ 49,99 sem juros</td>
                        <td className="py-2 text-right font-semibold">R$ 49,99</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Quantity + Add to Cart */}
            <div className="flex flex-wrap items-center gap-3 mb-4">
              {/* Quantity */}
              <div className="flex items-center border border-gray-300 rounded-md overflow-hidden">
                <button
                  className="px-3 py-2 text-gray-600 hover:bg-gray-100 transition-colors"
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  data-testid="button-quantity-minus"
                >
                  <Minus size={16} />
                </button>
                <span className="px-4 py-2 text-sm font-semibold min-w-[2rem] text-center" data-testid="text-quantity">{quantity}</span>
                <button
                  className="px-3 py-2 text-gray-600 hover:bg-gray-100 transition-colors"
                  onClick={() => setQuantity(quantity + 1)}
                  data-testid="button-quantity-plus"
                >
                  <Plus size={16} />
                </button>
              </div>

              {/* Add to Cart */}
              <button
                onClick={handleAddToCart}
                className="flex-1 bg-[#0071DC] text-white py-2.5 px-6 rounded-md text-sm font-semibold hover:bg-blue-700 transition-colors"
                data-testid="button-add-to-cart"
              >
                {cartAdded ? "Adicionado!" : "Adicionar ao carrinho"}
              </button>

              {/* Buy Now */}
              <button
                type="button"
                onClick={handleBuyNow}
                className="flex-1 border-2 border-gray-800 text-gray-800 py-2.5 px-6 rounded-md text-sm font-semibold hover:bg-gray-800 hover:text-white transition-colors text-center"
                data-testid="button-buy-now"
              >
                Compre Agora
              </button>
            </div>

            {/* Shipping */}
            <div className="bg-gray-50 border border-gray-200 rounded-md p-4 mb-4">
              <p className="text-sm font-semibold text-gray-800 mb-2">Formas de envio disponíveis:</p>
              <ul className="text-sm text-gray-700">
                <li className="flex items-center gap-2">
                  <Truck size={14} className="text-[#0071DC] flex-shrink-0" />
                  Frete Expresso em até 48 horas: <span className="font-semibold">R$ 9,99</span>
                </li>
              </ul>
            </div>

            {/* CEP Calculator */}
            <div className="mb-5">
              <div className="border border-gray-200 rounded-md p-3">
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    placeholder="Digite seu CEP"
                    value={cep}
                    onChange={(e) => setCep(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleCalculateShipping()}
                    className="flex-1 border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-[#0071DC]"
                    data-testid="input-cep"
                  />
                  <button
                    onClick={handleCalculateShipping}
                    className="bg-gray-800 text-white px-4 py-2 rounded-md text-sm hover:bg-gray-700 transition-colors whitespace-nowrap"
                    data-testid="button-calculate-shipping"
                  >
                    Calcular Frete
                  </button>
                </div>
                {shippingResult && (
                  <div className="space-y-1.5 mt-2 pt-2 border-t border-gray-100">
                    <div className="flex items-center justify-between text-sm">
                      <span className="flex items-center gap-1.5 text-gray-700"><Truck size={13} className="text-[#0071DC]" /> {shippingResult.free}</span>
                      <span className="font-semibold text-green-600">Grátis</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="flex items-center gap-1.5 text-gray-700"><Truck size={13} className="text-[#0071DC]" /> {shippingResult.express}</span>
                      <span className="font-semibold text-gray-800">R$ 12,54</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Wishlist / Compare */}
            <div className="flex items-center gap-4 mb-5 text-sm text-gray-600">
              <button
                onClick={() => setWishlist(!wishlist)}
                className={`flex items-center gap-1.5 hover:text-[#E8486E] transition-colors ${wishlist ? "text-[#E8486E]" : ""}`}
                data-testid="button-wishlist"
              >
                <Heart size={16} className={wishlist ? "fill-[#E8486E]" : ""} />
                Adicionar à Lista do Desejo
              </button>
              <button onClick={() => showToast("Produto adicionado para comparação!")} className="flex items-center gap-1.5 hover:text-[#0071DC] transition-colors" data-testid="button-compare">
                <ArrowLeftRight size={16} />
                Comparar
              </button>
            </div>

            {/* Brand */}
            <div className="text-sm text-gray-600 mb-5">
              <span className="font-medium">Marca: </span>
              <a href="#" className="text-[#0071DC] hover:underline">Cacau Show</a>
            </div>

            {/* Badges Row */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
              {[
                { icon: <Truck size={20} />, label: "Frete Expresso em até 48 horas" },
                { icon: <Shield size={20} />, label: "Qualidade Garantida" },
                { icon: <ArrowLeftRight size={20} />, label: "Trocas ou Devoluções sem custo" },
                { icon: <Lock size={20} />, label: "Compra segura" },
              ].map((item, i) => (
                <div key={i} className="flex flex-col items-center text-center gap-1.5 p-3 bg-gray-50 rounded-md border border-gray-100">
                  <span className="text-[#0071DC]">{item.icon}</span>
                  <span className="text-xs text-gray-600 leading-tight">{item.label}</span>
                </div>
              ))}
            </div>

            {/* Share */}
            <div className="flex items-center gap-3 text-sm text-gray-600">
              <span className="flex items-center gap-1"><Share2 size={14} /> Compartilhe este produto:</span>
              <button onClick={() => handleShare("facebook")} className="text-blue-600 hover:text-blue-700 transition-colors" data-testid="button-share-facebook">
                <Facebook size={18} />
              </button>
              <button onClick={() => handleShare("twitter")} className="text-sky-500 hover:text-sky-600 transition-colors" data-testid="button-share-twitter">
                <Twitter size={18} />
              </button>
              <button onClick={() => handleShare("email")} className="text-red-500 hover:text-red-600 transition-colors" data-testid="button-share-email">
                <Mail size={18} />
              </button>
            </div>
          </div>
        </div>

        {/* Tabs: Description */}
        <div className="mt-12">
          <div className="border-b border-gray-200 mb-6">
            <div className="flex gap-0">
              <button
                onClick={() => setActiveTab("descricao")}
                className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === "descricao"
                    ? "border-[#0071DC] text-[#0071DC]"
                    : "border-transparent text-gray-600 hover:text-gray-800"
                }`}
                data-testid="button-tab-description"
              >
                Descrição
              </button>
            </div>
          </div>

          {activeTab === "descricao" && (
            <div className="prose max-w-none text-gray-700 text-sm leading-relaxed" data-testid="section-description">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Ovo de Páscoa laCreme ao Leite 348g</h2>
              <h3 className="text-base font-semibold text-gray-800 mb-3">Experimente o Ovo de Páscoa laCreme ao Leite 348g da Cacau Show</h3>
              <p className="mb-4">
                O <strong>Ovo de Páscoa laCreme ao Leite</strong> é a escolha ideal para quem ama o chocolate ao leite mais cremoso. Da linha exclusiva <strong>laCreme</strong>, ele acompanha 4 bombons de chocolate ao leite <strong>laCreme</strong>, oferecendo uma experiência única de sabor e textura.
              </p>
              <h3 className="text-base font-semibold text-gray-800 mb-3">Sabor inigualável</h3>
              <p className="mb-4">
                O chocolate ao leite <strong>laCreme</strong> é conhecido pela sua cremosidade e sabor equilibrado, garantindo um momento irresistível a cada mordida. Os bombons complementam essa experiência com um toque extra de sofisticação e prazer.
              </p>
              <h3 className="text-base font-semibold text-gray-800 mb-3">Detalhes</h3>
              <ul className="list-none space-y-1 mb-4">
                <li>• Ovo de chocolate ao leite da linha exclusiva <strong>laCreme</strong>.</li>
                <li>• Acompanha 4 bombons de chocolate ao leite <strong>laCreme</strong>.</li>
                <li>• Embalagem elegante, perfeita para presentear ou saborear.</li>
              </ul>
              <h3 className="text-base font-semibold text-gray-800 mb-3">Por que escolher o Ovo de Páscoa laCreme ao Leite 348g?</h3>
              <p>
                Com sua cremosidade incomparável e o sabor inconfundível do chocolate ao leite <strong>laCreme</strong>, este ovo é a opção perfeita para celebrar a <strong>Páscoa</strong> com requinte e muito sabor. Ideal para quem valoriza momentos especiais e quer surpreender com um presente encantador.
              </p>
            </div>
          )}
        </div>

        {/* Related Products */}
        <div className="mt-12">
          <h2 className="text-xl font-bold text-gray-900 mb-6" data-testid="text-related-title">Produtos relacionados</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {relatedProducts.map((product) => (
              <div key={product.id} className="group border border-gray-200 rounded-md overflow-hidden hover:shadow-md transition-shadow" data-testid={`card-product-${product.id}`}>
                <div className="relative bg-gray-50">
                  <span className="absolute top-2 left-2 bg-[#2b8a3e] text-white text-xs font-bold px-1.5 py-0.5 rounded z-10">
                    {product.discount}%
                  </span>
                  <div className="p-2 flex items-center justify-center" style={{ height: 180 }}>
                    <img
                      src={product.image}
                      alt={product.name}
                      className="max-h-full max-w-full object-contain"
                    />
                  </div>
                  <button
                    onClick={() => handleRelatedWishlist(product.id)}
                    className={`absolute top-2 right-2 transition-colors opacity-0 group-hover:opacity-100 ${relatedWishlist.has(product.id) ? "text-[#E8486E] opacity-100" : "text-gray-400 hover:text-[#E8486E]"}`}
                    data-testid={`button-wishlist-product-${product.id}`}
                  >
                    <Heart size={16} className={relatedWishlist.has(product.id) ? "fill-[#E8486E]" : ""} />
                  </button>
                </div>
                <div className="p-3">
                  <h3 className="text-xs font-medium text-gray-800 mb-2 leading-tight line-clamp-2" data-testid={`text-product-name-${product.id}`}>
                    {product.name}
                  </h3>
                  <div className="mb-1">
                    <span className="text-gray-400 line-through text-xs mr-1">{product.originalPrice}</span>
                    <span className="text-sm font-bold text-gray-900" data-testid={`text-product-price-${product.id}`}>{product.price}</span>
                  </div>
                  <p className="text-xs text-gray-500 mb-3">Em até 1x de {product.price} sem juros</p>
                  <div className="flex flex-col gap-1.5">
                    <button
                      onClick={() => handleRelatedBuyNow(product.id)}
                      className="w-full py-1.5 rounded text-xs font-bold bg-gray-900 text-white hover:bg-gray-700 active:scale-[0.98] transition-all"
                      data-testid={`button-buy-now-product-${product.id}`}
                    >
                      Compre Agora
                    </button>
                    <button
                      onClick={() => handleRelatedAddToCart(product.id)}
                      className={`w-full py-1.5 rounded text-xs font-semibold transition-colors ${relatedCartAdded.has(product.id) ? "bg-green-600 text-white" : "bg-[#0071DC] text-white hover:bg-blue-700"}`}
                      data-testid={`button-add-cart-product-${product.id}`}
                    >
                      {relatedCartAdded.has(product.id) ? "✓ Adicionado!" : "Adicionar ao carrinho"}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-[#1a1a1a] text-white mt-16">
        <div className="max-w-7xl mx-auto px-4 py-10">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div>
              <a href="#" className="inline-block mb-4">
                <img
                  src="/logo_cacau_show.svg"
                  alt="Cacau Show"
                  style={{ height: 40, width: "auto" }}
                />
              </a>
              <p className="text-sm text-gray-400 leading-relaxed">
                A maior Páscoa do Brasil é na Cacau Show!
              </p>
            </div>
            <div>
              <h3 className="font-bold text-sm mb-3 text-gray-200">Menu Principal</h3>
              <ul className="space-y-1.5">
                {["Início", "Biscoitos", "Bolo de Páscoa", "Cestas e Presentes", "Chocolates de Páscoa"].map((item) => (
                  <li key={item}>
                    <a href="#" className="text-sm text-gray-400 hover:text-white transition-colors">{item}</a>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="font-bold text-sm mb-3 text-gray-200">Segundo Menu</h3>
              <ul className="space-y-1.5">
                {["Quem Somos", "Perguntas Frequentes", "Fale Conosco", "Política de Privacidade", "Rastrear Pedido"].map((item) => (
                  <li key={item}>
                    <a href="#" className="text-sm text-gray-400 hover:text-white transition-colors">{item}</a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-700 mt-8 pt-6 text-center text-xs text-gray-500">
            © 2026 Cacau Show. Todos os direitos reservados.
          </div>
        </div>
      </footer>

      {/* Cookie Notice */}
      {showCookie && (
        <div className="fixed bottom-4 left-4 z-50 bg-white border border-gray-200 rounded-xl shadow-lg p-5 max-w-xs">
          <div className="flex items-start gap-3">
            <div className="text-2xl flex-shrink-0">🍪</div>
            <div>
              <p className="text-xs text-gray-700 leading-relaxed mb-3">
                Aviso de Cookies: Utilizamos cookies para melhorar a sua navegação. Para mais informações consulte:{" "}
                <a href="#" className="text-[#0071DC] hover:underline">Política de Privacidade</a>.
              </p>
              <button
                onClick={() => setShowCookie(false)}
                className="bg-[#0071DC] text-white px-4 py-1.5 rounded-md text-sm font-medium hover:bg-blue-700 transition-colors"
                data-testid="button-accept-cookies"
              >
                Aceitar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-4 right-4 z-[60] flex items-center gap-2 bg-gray-900 text-white text-sm font-medium px-4 py-3 rounded-xl shadow-xl animate-fade-in" data-testid="toast-message">
          <Check size={16} className="text-green-400 flex-shrink-0" />
          {toast}
        </div>
      )}

      {/* Buy Now Loading Overlay */}
      {loadingBuyNow && (
        <div className="fixed inset-0 z-[80] flex flex-col items-center justify-center gap-8" style={{ backgroundColor: "#3d1208" }} data-testid="overlay-loading-buy-now">
          <img src="/logo_cacau_show.svg" alt="Cacau Show" style={{ height: 56, width: "auto" }} />
          <div className="flex flex-col items-center gap-4">
            <div className="relative w-14 h-14">
              <div className="absolute inset-0 rounded-full border-4 border-white/20" />
              <div className="absolute inset-0 rounded-full border-4 border-white border-t-transparent animate-spin" />
            </div>
            <p className="text-base font-semibold text-white">Preparando seu pedido...</p>
            <p className="text-sm text-white/60">Aguarde um momento</p>
          </div>
        </div>
      )}

      {/* Zoom Lightbox */}
      {showZoom && (
        <div
          className="fixed inset-0 z-[70] bg-black/80 flex items-center justify-center p-4"
          onClick={() => setShowZoom(false)}
          data-testid="modal-zoom"
        >
          <div className="relative max-w-3xl w-full" onClick={e => e.stopPropagation()}>
            <button
              onClick={() => setShowZoom(false)}
              className="absolute -top-10 right-0 text-white hover:text-gray-300 transition-colors"
              data-testid="button-close-zoom"
            >
              <X size={28} />
            </button>
            <img
              src={productImages[selectedImage]}
              alt="Ovo de Páscoa laCreme ao Leite 348g"
              className="w-full object-contain rounded-lg max-h-[80vh]"
            />
            {productImages.length > 1 && (
              <div className="flex justify-center gap-2 mt-4">
                {productImages.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setSelectedImage(i)}
                    className={`w-2.5 h-2.5 rounded-full transition-colors ${selectedImage === i ? "bg-white" : "bg-white/40"}`}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
