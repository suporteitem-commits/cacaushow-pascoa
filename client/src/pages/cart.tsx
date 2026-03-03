import { useState, useEffect } from "react";
import { Link } from "wouter";
import {
  Search, ShoppingCart, Minus, Plus, X, Truck, Shield,
  QrCode, Check, ArrowLeft, ChevronDown, ChevronUp, Package, MapPin,
  Clock, Copy, Zap, Star
} from "lucide-react";

const DEFAULT_PRODUCT = {
  name: "Ovo de Páscoa laCreme ao Leite 348g",
  image: "https://cacaushowstore.com/wp-content/uploads/2026/02/lacrem.png",
  price: 49.99,
  originalPrice: 89.99,
};

function getCartProduct() {
  try {
    const raw = localStorage.getItem("cartProduct");
    if (raw) return JSON.parse(raw) as typeof DEFAULT_PRODUCT;
  } catch {}
  return DEFAULT_PRODUCT;
}

const SHIPPING_OPTIONS = [
  { id: "free",    label: "Frete Grátis",   desc: "Entrega em até 7 dias úteis",  price: 0     },
  { id: "express", label: "Frete Expresso", desc: "Entrega em até 2 dias úteis",  price: 12.54 },
] as const;

type ShippingId = "free" | "express";

const navLinks = [
  "Início","Biscoitos","Bolo de Páscoa","Cestas e Presentes",
  "Chocolates de Páscoa","Ovo de Páscoa","LifeStyle","Pelúcia de Páscoa","Tabletes e Barras",
];

const STATES = ["AC","AL","AM","AP","BA","CE","DF","ES","GO","MA","MG","MS","MT","PA","PB","PE","PI","PR","RJ","RN","RO","RR","RS","SC","SE","SP","TO"];

const inputClass = "w-full border border-gray-300 rounded-lg px-3 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0071DC]/30 focus:border-[#0071DC] transition-colors bg-white";
const labelClass = "block text-xs font-semibold text-gray-700 mb-1.5";

const PIX_KEY = "pagamentos@cacaushow.com.br";
const TIMER_SECONDS = 15 * 60; // 15 minutes

function generateTxId() {
  return "PIX" + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 6).toUpperCase();
}

function formatTimer(secs: number) {
  const m = Math.floor(secs / 60).toString().padStart(2, "0");
  const s = (secs % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

function getUtmParams() {
  const p = new URLSearchParams(window.location.search);
  const result: Record<string, string> = {};
  for (const key of ["utm_source","utm_medium","utm_campaign","utm_content","utm_term","src","sck"]) {
    const val = p.get(key) ?? localStorage.getItem(key) ?? "";
    if (val) result[key] = val;
  }
  return result;
}

export default function CartPage() {
  useEffect(() => { window.scrollTo(0, 0); }, []);

  // Persist UTM params from URL to localStorage so they survive navigation
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    for (const key of ["utm_source","utm_medium","utm_campaign","utm_content","utm_term","src","sck"]) {
      const val = p.get(key);
      if (val) localStorage.setItem(key, val);
    }
  }, []);

  const [product] = useState(getCartProduct);

  const [qty, setQty] = useState(() => {
    const saved = parseInt(localStorage.getItem("cartQty") || "1", 10);
    return saved > 0 ? saved : 1;
  });

  useEffect(() => {
    localStorage.setItem("cartQty", String(qty));
  }, [qty]);

  const [coupon, setCoupon] = useState("");
  const [couponApplied, setCouponApplied] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [step, setStep] = useState<"cart" | "pix" | "success">("cart");
  const [shippingId, setShippingId] = useState<ShippingId>("free");
  const [pixCopied, setPixCopied] = useState(false);
  const [qrCopied, setQrCopied] = useState(false);
  const [txId] = useState(generateTxId);
  const [timer, setTimer] = useState(TIMER_SECONDS);
  const [pixLoading, setPixLoading] = useState(false);
  const [pixError, setPixError] = useState<string | null>(null);
  const [pixData, setPixData] = useState<{ qrCodeImage?: string; copyPaste?: string; id?: string } | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [form, setForm] = useState({
    fullName: "", cpf: "", email: "", cep: "", address: "", number: "",
    complement: "", neighborhood: "", city: "", state: "", phone: "",
  });

  // 3x2 promo logic
  const promoActive = qty >= 3;
  const originalSubtotal = product.price * qty;
  const subtotal = promoActive ? product.price * (qty - 1) : originalSubtotal;
  const promoSaving = promoActive ? product.price : 0;
  const couponDiscount = couponApplied ? 5 : 0;
  const shipping = SHIPPING_OPTIONS.find(s => s.id === shippingId)!;
  const total = subtotal + shipping.price - couponDiscount;

  // PIX payload (simplified Copia e Cola)
  const pixPayload = `00020126580014BR.GOV.BCB.PIX0136${PIX_KEY}5204000053039865406${total.toFixed(2)}5802BR5924CACAU SHOW LOJA VIRTUAL6009SAO PAULO62070503${txId}6304`;

  // Countdown timer (only active on pix step)
  useEffect(() => {
    if (step !== "pix") return;
    if (timer <= 0) return;
    const id = setInterval(() => setTimer(t => t - 1), 1000);
    return () => clearInterval(id);
  }, [step, timer]);

  const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm(f => ({ ...f, [e.target.name]: e.target.value }));
  };

  const handleApplyCoupon = () => {
    if (coupon.trim()) setCouponApplied(true);
  };

  const handleFinalize = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailError(null);

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    if (!emailRegex.test(form.email)) {
      setEmailError("Digite um e-mail válido (ex: nome@email.com)");
      const el = document.querySelector('[name="email"]') as HTMLElement;
      el?.focus();
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    setPixLoading(true);
    setPixError(null);
    setPixData(null);
    setStep("pix");
    setTimer(TIMER_SECONDS);
    window.scrollTo({ top: 0, behavior: "smooth" });

    try {
      const amountNum = parseFloat(total.toFixed(2));
      console.log("[PIX] Enviando valor (reais):", amountNum);

      const response = await fetch("/api/criar-pix", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: amountNum,
          customer: {
            name: form.fullName,
            email: form.email,
            phone: form.phone.replace(/\D/g, ""),
            document: {
              type: "cpf",
              number: form.cpf.replace(/\D/g, ""),
            },
          },
          item: {
            title: product.name,
            quantity: qty,
            unitPrice: parseFloat(product.price.toFixed(2)),
            tangible: true,
          },
          trackingParameters: getUtmParams(),
        }),
      });

      const data = await response.json() as any;
      console.log("[PIX] Resposta completa da API:", JSON.stringify(data));

      if (!response.ok) {
        let msg = "Erro ao gerar PIX";
        if (typeof data?.error === "string") msg = data.error;
        else if (typeof data?.message === "string") msg = data.message;
        else if (data) msg = JSON.stringify(data);
        throw new Error(msg);
      }

      const pix = data.pix ?? {};
      console.log("[PIX] Objeto pix extraído:", JSON.stringify(pix));
      console.log("[PIX] Transaction ID:", data.id);
      console.log("[PIX] Status:", data.status);

      // KorePay PIX response: data.pix.qrcode (the EMV/copia-e-cola string)
      // No QR image provided; generate from qrcode string via qrserver.com
      const copyPasteCode = pix.qrcode ?? pix.emv ?? pix.copyPaste ?? pix.copy_paste ?? null;
      setPixData({
        qrCodeImage: null,
        copyPaste: copyPasteCode,
        id: String(data.id ?? txId),
      });
    } catch (err: any) {
      const msg = typeof err?.message === "string" ? err.message : JSON.stringify(err);
      console.error("[PIX] Erro:", msg);
      setPixError(msg || "Erro ao gerar PIX. Tente novamente.");
    } finally {
      setPixLoading(false);
    }
  };

  const handleCopyPix = () => {
    navigator.clipboard.writeText(PIX_KEY).then(() => {
      setPixCopied(true);
      setTimeout(() => setPixCopied(false), 2500);
    });
  };

  const handleCopyQr = () => {
    const code = pixData?.copyPaste ?? pixPayload;
    navigator.clipboard.writeText(code).then(() => {
      setQrCopied(true);
      setTimeout(() => setQrCopied(false), 2500);
    });
  };

  const qrUrl = pixData?.qrCodeImage
    ? pixData.qrCodeImage
    : `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(pixData?.copyPaste ?? pixPayload)}`;
  const timerExpired = timer <= 0;
  const timerDanger = timer <= 120;

  const Header = () => (
    <>
      <div style={{ backgroundColor: "#c0142f" }} className="text-white text-center text-sm py-2 px-4 font-medium">
        A maior Páscoa do Brasil é na Cacau Show!
      </div>
      <div className="hidden md:block bg-[#1a1a1a] text-white">
        <div className="max-w-7xl mx-auto px-4 flex items-center justify-between py-1.5 text-xs">
          <div className="flex items-center gap-6">
            <a href="#" className="hover:text-gray-300">Quem Somos</a>
            <a href="#" className="hover:text-gray-300">Perguntas Frequentes</a>
            <a href="#" className="hover:text-gray-300">Fale Conosco</a>
          </div>
          <div className="flex items-center gap-6">
            <a href="#" className="hover:text-gray-300">Minha Conta</a>
            <a href="#" className="hover:text-gray-300">Rastrear Pedido</a>
          </div>
        </div>
      </div>
      <div style={{ backgroundColor: "#3d1208" }}>
        <div className="max-w-7xl mx-auto px-3 sm:px-4 py-2.5 flex items-center gap-3">
          <Link href="/" className="flex-shrink-0">
            <img src="/logo_cacau_show.svg" alt="Cacau Show" className="h-9 sm:h-[46px] w-auto" />
          </Link>
          <div className="flex flex-1 mx-1 sm:mx-2">
            <input type="text" placeholder="Buscar produtos..." className="flex-1 text-sm px-3 sm:px-4 bg-white text-gray-800 focus:outline-none rounded-l-md" style={{ height: 40 }} />
            <button className="text-white px-3 sm:px-4 flex items-center rounded-r-md" style={{ backgroundColor: "#0071DC", height: 40 }}>
              <Search size={18} />
            </button>
          </div>
          <Link href="/cart" className="relative flex flex-col items-center text-white/80 hover:text-white text-xs gap-0.5 flex-shrink-0">
            <ShoppingCart size={22} />
            <span className="absolute -top-1 right-0 bg-[#0071DC] text-white text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center">{qty}</span>
            <span className="hidden xl:block mt-0.5">Carrinho</span>
          </Link>
        </div>
      </div>
      <div className="bg-[#3d1208] border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4">
          <div className="hidden lg:flex items-center gap-0">
            {navLinks.map(link => (
              <a key={link} href="#" className={`px-3 py-2.5 text-xs font-medium whitespace-nowrap transition-colors ${link === "Ovo de Páscoa" ? "text-[#0071DC]" : "text-white/85 hover:text-white"}`}>{link}</a>
            ))}
            <a href="#" className="ml-auto px-3 py-2.5 text-xs font-bold text-[#E8486E] whitespace-nowrap">Ofertas do Dia</a>
          </div>
          <div className="lg:hidden flex items-center justify-between py-2">
            <span className="text-white text-sm font-medium">Menu</span>
            <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="text-white">
              {mobileMenuOpen ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
            </button>
          </div>
        </div>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-[#f5f5f5]" style={{ fontFamily: "Outfit, sans-serif" }}>
      <Header />

      <div className="max-w-7xl mx-auto px-4 py-8">
        <nav className="flex items-center gap-1.5 text-xs text-gray-500 mb-6">
          <Link href="/" className="hover:text-[#0071DC] transition-colors">Início</Link>
          <span>/</span>
          <span className="text-gray-800 font-medium">Carrinho</span>
        </nav>

        {/* ─── SUCCESS ─── */}
        {step === "success" && (
          <div className="max-w-lg mx-auto text-center py-16">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-green-100 rounded-full mb-6">
              <Check size={40} className="text-green-500" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2" data-testid="text-order-success">Pedido Confirmado!</h1>
            <p className="text-gray-500 mb-6 text-sm">Pagamento PIX recebido. Seu pedido está sendo preparado.</p>
            <div className="bg-green-50 border border-green-100 rounded-xl p-5 mb-6 text-left space-y-2 text-sm text-gray-700">
              <p className="font-semibold text-gray-900 mb-3 flex items-center gap-2"><Package size={16} className="text-green-500" /> Resumo do Pedido</p>
              <div className="flex justify-between"><span>{product.name} × {qty}</span><span>R$ {subtotal.toFixed(2).replace(".", ",")}</span></div>
              {promoActive && <div className="flex justify-between text-green-600"><span>🎁 Promo Leve 3 Pague 2</span><span>- R$ {promoSaving.toFixed(2).replace(".", ",")}</span></div>}
              {couponApplied && <div className="flex justify-between text-green-600"><span>Cupom</span><span>- R$ 5,00</span></div>}
              <div className="flex justify-between text-gray-500"><span>Frete: {shipping.label}</span><span>{shipping.price === 0 ? "Grátis" : `R$ ${shipping.price.toFixed(2).replace(".", ",")}`}</span></div>
              <div className="flex justify-between font-bold text-gray-900 pt-2 border-t border-green-100 text-base"><span>Total Pago</span><span>R$ {total.toFixed(2).replace(".", ",")}</span></div>
            </div>
            <Link href="/" className="inline-flex items-center gap-2 bg-[#0071DC] text-white px-6 py-3 rounded-xl font-semibold text-sm hover:bg-blue-700 transition-colors" data-testid="button-continue-shopping">
              <ArrowLeft size={16} /> Continuar Comprando
            </Link>
          </div>
        )}

        {/* ─── PIX PAYMENT ─── */}
        {step === "pix" && (
          <div className="max-w-lg mx-auto">
            {/* Timer bar */}
            <div className={`rounded-xl p-4 mb-5 flex items-center gap-3 ${timerExpired ? "bg-red-50 border border-red-200" : timerDanger ? "bg-orange-50 border border-orange-200" : "bg-blue-50 border border-blue-100"}`}>
              <Clock size={20} className={timerExpired ? "text-red-500" : timerDanger ? "text-orange-500" : "text-[#0071DC]"} />
              <div className="flex-1">
                <p className={`text-sm font-semibold ${timerExpired ? "text-red-700" : timerDanger ? "text-orange-700" : "text-blue-800"}`}>
                  {timerExpired ? "Tempo expirado — gere um novo QR Code" : "Tempo para pagamento"}
                </p>
                {!timerExpired && <p className="text-xs text-gray-500">Conclua o pagamento antes que o código expire</p>}
              </div>
              {!timerExpired && (
                <span className={`text-2xl font-mono font-bold tabular-nums ${timerDanger ? "text-orange-600" : "text-[#0071DC]"}`} data-testid="text-pix-timer">
                  {formatTimer(timer)}
                </span>
              )}
            </div>

            <div className="bg-white rounded-xl shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-100 flex items-center gap-2">
                <QrCode size={20} className="text-[#32bcad]" />
                <h2 className="text-base font-bold text-gray-900">Pagamento via PIX</h2>
                <span className="ml-auto text-xs font-medium bg-green-50 text-green-700 px-2 py-1 rounded-full flex items-center gap-1">
                  <Zap size={11} /> Instantâneo
                </span>
              </div>

              <div className="px-6 py-6 flex flex-col items-center">
                {/* Transaction ID */}
                <p className="text-xs text-gray-400 mb-4">
                  ID da transação:{" "}
                  <span className="font-mono font-medium text-gray-600" data-testid="text-tx-id">
                    {pixData?.id ?? txId}
                  </span>
                </p>

                {/* Loading state */}
                {pixLoading && (
                  <div className="flex flex-col items-center gap-3 py-10 w-full">
                    <div className="relative w-14 h-14">
                      <div className="absolute inset-0 rounded-full border-4 border-gray-100" />
                      <div className="absolute inset-0 rounded-full border-4 border-[#32bcad] border-t-transparent animate-spin" />
                    </div>
                    <p className="text-sm text-gray-500">Gerando QR Code PIX...</p>
                  </div>
                )}

                {/* Error state */}
                {pixError && !pixLoading && (
                  <div className="w-full mb-4 bg-red-50 border border-red-200 rounded-xl px-4 py-4 text-center">
                    <p className="text-sm font-semibold text-red-700 mb-1">Erro ao gerar PIX</p>
                    <p className="text-xs text-red-500">{pixError}</p>
                    <button
                      onClick={() => { setStep("cart"); window.scrollTo(0, 0); }}
                      className="mt-3 text-xs text-[#0071DC] underline"
                    >
                      Voltar ao carrinho
                    </button>
                  </div>
                )}

                {/* QR Code */}
                {!pixLoading && !pixError && (
                  <div className="border-4 border-[#32bcad] rounded-2xl p-3 mb-4 bg-white shadow-md w-full max-w-[260px]">
                    <img
                      src={qrUrl}
                      alt="QR Code PIX"
                      className="block w-full h-auto"
                      data-testid="img-qr-code"
                    />
                  </div>
                )}

                {/* Status */}
                {!pixLoading && !pixError && (
                  <div className="flex items-center gap-2 mb-4">
                    <span className="w-2 h-2 rounded-full bg-yellow-400 animate-pulse" />
                    <span className="text-sm font-medium text-gray-600" data-testid="text-pix-status">Aguardando pagamento...</span>
                  </div>
                )}

                {/* Amount */}
                <div className="bg-gray-50 rounded-xl px-6 py-3 mb-5 text-center w-full">
                  <p className="text-xs text-gray-500 mb-1">Valor a pagar</p>
                  <p className="text-3xl font-bold text-gray-900" data-testid="text-pix-amount">R$ {total.toFixed(2).replace(".", ",")}</p>
                  {promoActive && <p className="text-xs text-green-600 mt-1">🎁 Inclui desconto Leve 3 Pague 2</p>}
                </div>

                {/* Copia e Cola + Actions */}
                {!pixLoading && (
                  <>
                    <div className="w-full mb-5">
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Código Copia e Cola</p>
                      <div className="flex flex-col gap-2">
                        <input
                          readOnly
                          value={pixData?.copyPaste ?? pixPayload}
                          className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-3 text-xs font-mono text-gray-700 focus:outline-none cursor-pointer truncate"
                          onClick={e => (e.target as HTMLInputElement).select()}
                          data-testid="input-pix-code"
                        />
                        <button
                          type="button"
                          onClick={handleCopyQr}
                          className={`w-full flex items-center justify-center gap-2 py-3.5 rounded-xl text-sm font-bold transition-all ${qrCopied ? "bg-green-500 text-white" : "bg-[#32bcad] text-white hover:bg-[#2aa89a] active:scale-[0.98]"}`}
                          data-testid="button-copy-pix-code"
                        >
                          {qrCopied ? <><Check size={16} /> Código Copiado!</> : <><Copy size={16} /> Copiar Código PIX</>}
                        </button>
                      </div>
                    </div>

                    {/* How to pay */}
                    <div className="w-full bg-blue-50 border border-blue-100 rounded-xl px-4 py-3 mb-5 text-sm text-blue-800">
                      <p className="font-bold mb-2">Como pagar:</p>
                      <ol className="list-decimal list-inside space-y-1.5 text-blue-700">
                        <li>Abra o app do seu banco</li>
                        <li>Acesse a área PIX e escolha "Ler QR Code"</li>
                        <li>Escaneie o código acima ou cole o código copia e cola</li>
                        <li>Confirme o valor e finalize o pagamento</li>
                      </ol>
                    </div>

                    <button
                      onClick={() => { setStep("success"); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                      className="w-full bg-green-600 text-white py-4 rounded-xl font-bold text-base hover:bg-green-700 active:scale-[0.98] transition-all flex items-center justify-center gap-2 shadow-md hover:shadow-lg"
                      data-testid="button-confirm-payment"
                    >
                      <Check size={20} /> Já realizei o pagamento
                    </button>

                    <button
                      type="button"
                      onClick={() => { setStep("cart"); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                      className="mt-4 w-full py-3 text-sm font-medium text-gray-500 hover:text-gray-700 border border-gray-200 rounded-xl transition-colors"
                    >
                      ← Voltar ao carrinho
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ─── CART + CHECKOUT ─── */}
        {step === "cart" && (
          <form id="checkout-form" onSubmit={handleFinalize}>
            <div className="flex flex-col lg:flex-row gap-6 items-start pb-28 lg:pb-0">

              {/* LEFT COLUMN */}
              <div className="flex-1 space-y-5">

                {/* 1. Cart Items */}
                <div className="bg-white rounded-xl shadow-sm overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                    <h1 className="text-lg font-bold text-gray-900" data-testid="step-cart">Meu Carrinho</h1>
                    <Link href="/" className="text-sm text-[#0071DC] hover:underline flex items-center gap-1" data-testid="link-continue-shopping">
                      <ArrowLeft size={14} /> Continuar comprando
                    </Link>
                  </div>

                  {/* 🔥 PROMO BANNER */}
                  <div className="mx-4 mt-4 bg-gradient-to-r from-amber-400 to-yellow-300 rounded-xl px-4 py-3 flex items-center gap-3 border border-yellow-400 shadow-sm">
                    <span className="text-2xl flex-shrink-0">🔥</span>
                    <div className="flex-1">
                      <p className="text-sm font-extrabold text-amber-900">PROMOÇÃO ESPECIAL: LEVE 3 PAGUE 2!</p>
                      <p className="text-xs text-amber-800 mt-0.5">Adicione 3 unidades e ganhe 1 grátis automaticamente</p>
                    </div>
                    <span className="text-2xl flex-shrink-0">🔥</span>
                  </div>

                  {/* Table Header */}
                  <div className="hidden md:grid grid-cols-12 gap-4 px-6 py-3 bg-gray-50 border-b border-gray-100 text-xs font-semibold text-gray-500 uppercase tracking-wide mt-4">
                    <div className="col-span-5">Produto</div>
                    <div className="col-span-2 text-center">Preço Unit.</div>
                    <div className="col-span-3 text-center">Quantidade</div>
                    <div className="col-span-2 text-right">Subtotal</div>
                  </div>

                  {/* Item Row */}
                  <div className="px-6 py-5 border-b border-gray-100">
                    <div className="flex flex-col md:grid md:grid-cols-12 md:gap-4 md:items-center gap-4">
                      <div className="col-span-5 flex items-center gap-3">
                        <button type="button" className="text-gray-400 hover:text-red-500 transition-colors flex-shrink-0" data-testid="button-remove-item">
                          <X size={18} />
                        </button>
                        <div className="relative w-16 h-16 flex-shrink-0 bg-gray-50 rounded-lg flex items-center justify-center border border-gray-100">
                          <img src={product.image} alt={product.name} className="w-14 h-14 object-contain" />
                          {/* Mais vendido badge */}
                          <span className="absolute -top-2 -right-2 bg-[#E8486E] text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full flex items-center gap-0.5 whitespace-nowrap shadow">
                            <Star size={8} className="fill-white" /> TOP
                          </span>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-800 leading-tight" data-testid="text-cart-product-name">{product.name}</p>
                          <p className="text-xs text-green-600 font-medium mt-0.5">Em Estoque</p>
                          {promoActive && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700 bg-amber-100 px-1.5 py-0.5 rounded-full mt-1">
                              🎁 Leve {qty} Pague {qty - 1}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Unit price */}
                      <div className="col-span-2 md:text-center">
                        <span className="text-xs text-gray-500 md:hidden">Preço: </span>
                        <span className="text-sm font-semibold text-gray-800" data-testid="text-cart-price">R$ {product.price.toFixed(2).replace(".", ",")}</span>
                      </div>

                      {/* Quantity */}
                      <div className="col-span-3 flex md:justify-center">
                        <div className="flex items-center border border-gray-300 rounded-lg overflow-hidden">
                          <button type="button" onClick={() => setQty(Math.max(1, qty - 1))} className="px-3 py-2 text-gray-500 hover:bg-gray-100 transition-colors" data-testid="button-cart-qty-minus"><Minus size={14} /></button>
                          <span className="px-3 py-2 text-sm font-semibold min-w-[2.5rem] text-center border-x border-gray-300" data-testid="text-cart-qty">{qty}</span>
                          <button type="button" onClick={() => setQty(qty + 1)} className="px-3 py-2 text-gray-500 hover:bg-gray-100 transition-colors" data-testid="button-cart-qty-plus"><Plus size={14} /></button>
                        </div>
                      </div>

                      {/* Subtotal */}
                      <div className="col-span-2 md:text-right">
                        <span className="text-xs text-gray-500 md:hidden">Subtotal: </span>
                        {promoActive ? (
                          <div>
                            <p className="text-xs text-gray-400 line-through">R$ {originalSubtotal.toFixed(2).replace(".", ",")}</p>
                            <p className="text-sm font-bold text-green-600" data-testid="text-cart-subtotal">R$ {subtotal.toFixed(2).replace(".", ",")}</p>
                          </div>
                        ) : (
                          <span className="text-sm font-bold text-gray-900" data-testid="text-cart-subtotal">R$ {subtotal.toFixed(2).replace(".", ",")}</span>
                        )}
                      </div>
                    </div>

                    {/* Promo savings row */}
                    {promoActive && (
                      <div className="mt-4 bg-green-50 border border-green-200 rounded-lg px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-green-700">🎁 Promoção Leve 3 Pague 2 aplicada!</p>
                          <div className="text-xs text-gray-600 mt-0.5 space-y-0.5">
                            <p>De: <span className="line-through text-gray-400">R$ {originalSubtotal.toFixed(2).replace(".", ",")}</span></p>
                            <p>Por: <span className="font-bold text-green-700">R$ {subtotal.toFixed(2).replace(".", ",")}</span></p>
                          </div>
                        </div>
                        <div className="bg-green-600 text-white text-xs font-bold px-4 py-2 rounded-lg text-center">
                          Você economiza<br />
                          <span className="text-base font-extrabold">R$ {promoSaving.toFixed(2).replace(".", ",")}</span>
                        </div>
                      </div>
                    )}

                    {/* Nudge to get promo */}
                    {!promoActive && qty === 2 && (
                      <div className="mt-3 bg-amber-50 border border-amber-200 rounded-lg px-4 py-2.5 text-xs text-amber-800 flex items-center gap-2">
                        <span>⚡</span>
                        <span><strong>Adicione mais 1 unidade</strong> e ganhe 1 grátis! (Leve 3, Pague 2)</span>
                      </div>
                    )}
                  </div>

                  {/* Coupon */}
                  <div className="px-6 py-4 flex flex-col sm:flex-row items-start sm:items-center gap-3">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        placeholder="Código de cupom"
                        value={coupon}
                        onChange={e => setCoupon(e.target.value)}
                        className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#0071DC] w-44"
                        data-testid="input-coupon"
                      />
                      <button type="button" onClick={handleApplyCoupon} className="bg-gray-800 text-white px-4 py-2 rounded-lg text-sm hover:bg-gray-700 transition-colors whitespace-nowrap" data-testid="button-apply-coupon">
                        Aplicar cupom
                      </button>
                    </div>
                    {couponApplied && (
                      <span className="text-xs text-green-600 font-medium flex items-center gap-1" data-testid="text-coupon-applied">
                        <Check size={12} /> Desconto de R$ 5,00 aplicado!
                      </span>
                    )}
                  </div>
                </div>

                {/* 2. Dados para Entrega */}
                <div className="bg-white rounded-xl shadow-sm overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-100 flex items-center gap-2">
                    <MapPin size={18} className="text-[#0071DC]" />
                    <h2 className="text-base font-bold text-gray-900">📦 Dados para Entrega</h2>
                  </div>
                  <div className="px-6 py-5 space-y-4">
                    <div>
                      <label className={labelClass}>Nome Completo <span className="text-red-500">*</span></label>
                      <input required name="fullName" value={form.fullName} onChange={handleFormChange} className={inputClass} placeholder="Digite seu nome completo" data-testid="input-full-name" />
                    </div>
                    <div>
                      <label className={labelClass}>E-mail <span className="text-red-500">*</span></label>
                      <input
                        required
                        type="email"
                        name="email"
                        value={form.email}
                        onChange={e => { setEmailError(null); handleFormChange(e); }}
                        className={`${inputClass} ${emailError ? "border-red-400 focus:border-red-400 focus:ring-red-200" : ""}`}
                        placeholder="seu@email.com.br"
                        inputMode="email"
                        autoComplete="email"
                        data-testid="input-email"
                      />
                      {emailError && (
                        <p className="mt-1 text-xs text-red-600 flex items-center gap-1" data-testid="text-email-error">
                          ⚠️ {emailError}
                        </p>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className={labelClass}>CPF <span className="text-red-500">*</span></label>
                        <input required name="cpf" value={form.cpf} onChange={handleFormChange} className={inputClass} placeholder="000.000.000-00" inputMode="numeric" data-testid="input-cpf" />
                      </div>
                      <div>
                        <label className={labelClass}>Telefone <span className="text-red-500">*</span></label>
                        <input required name="phone" value={form.phone} onChange={handleFormChange} className={inputClass} placeholder="(00) 00000-0000" inputMode="tel" autoComplete="tel" data-testid="input-phone" />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className={labelClass}>CEP <span className="text-red-500">*</span></label>
                        <input required name="cep" value={form.cep} onChange={handleFormChange} className={inputClass} placeholder="00000-000" inputMode="numeric" data-testid="input-checkout-cep" />
                      </div>
                      <div className="sm:col-span-2">
                        <label className={labelClass}>Endereço <span className="text-red-500">*</span></label>
                        <input required name="address" value={form.address} onChange={handleFormChange} className={inputClass} placeholder="Rua, Avenida..." data-testid="input-address" />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className={labelClass}>Número <span className="text-red-500">*</span></label>
                        <input required name="number" value={form.number} onChange={handleFormChange} className={inputClass} placeholder="Nº" inputMode="numeric" data-testid="input-number" />
                      </div>
                      <div>
                        <label className={labelClass}>Complemento</label>
                        <input name="complement" value={form.complement} onChange={handleFormChange} className={inputClass} placeholder="Apto, Bloco..." data-testid="input-complement" />
                      </div>
                      <div>
                        <label className={labelClass}>Bairro <span className="text-red-500">*</span></label>
                        <input required name="neighborhood" value={form.neighborhood} onChange={handleFormChange} className={inputClass} placeholder="Bairro" data-testid="input-neighborhood" />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className={labelClass}>Cidade <span className="text-red-500">*</span></label>
                        <input required name="city" value={form.city} onChange={handleFormChange} className={inputClass} placeholder="Cidade" data-testid="input-city" />
                      </div>
                      <div>
                        <label className={labelClass}>Estado <span className="text-red-500">*</span></label>
                        <select required name="state" value={form.state} onChange={handleFormChange} className={inputClass} data-testid="select-state">
                          <option value="">Selecione o estado...</option>
                          {STATES.map(s => <option key={s} value={s}>{s}</option>)}
                        </select>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 3. Opções de Frete */}
                <div className="bg-white rounded-xl shadow-sm overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-100 flex items-center gap-2">
                    <Truck size={18} className="text-[#0071DC]" />
                    <h2 className="text-base font-bold text-gray-900">🚚 Opções de Frete</h2>
                  </div>
                  <div className="px-6 py-4 space-y-3">
                    {SHIPPING_OPTIONS.map(opt => (
                      <label
                        key={opt.id}
                        className={`flex items-center justify-between gap-4 p-4 rounded-xl border-2 cursor-pointer transition-all ${shippingId === opt.id ? "border-[#0071DC] bg-blue-50" : "border-gray-200 bg-white hover:border-gray-300"}`}
                        data-testid={`label-shipping-${opt.id}`}
                      >
                        <div className="flex items-center gap-3">
                          <input type="radio" name="shipping" value={opt.id} checked={shippingId === opt.id} onChange={() => setShippingId(opt.id)} className="accent-[#0071DC] w-4 h-4" data-testid={`radio-shipping-${opt.id}`} />
                          <div>
                            <p className={`text-sm font-semibold ${shippingId === opt.id ? "text-[#0071DC]" : "text-gray-800"}`}>{opt.label}</p>
                            <p className="text-xs text-gray-500">{opt.desc}</p>
                          </div>
                        </div>
                        <span className={`text-sm font-bold whitespace-nowrap ${opt.price === 0 ? "text-green-600" : "text-gray-800"}`}>
                          {opt.price === 0 ? "Grátis" : `R$ ${opt.price.toFixed(2).replace(".", ",")}`}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* 4. Forma de Pagamento */}
                <div className="bg-white rounded-xl shadow-sm overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-100 flex items-center gap-2">
                    <QrCode size={18} className="text-[#32bcad]" />
                    <h2 className="text-base font-bold text-gray-900">💳 Forma de Pagamento</h2>
                  </div>
                  <div className="px-6 py-5" data-testid="section-pix">
                    <label className="flex items-center gap-3 p-4 rounded-xl border-2 border-[#32bcad] bg-[#f0fdfb] cursor-pointer mb-4">
                      <input type="radio" name="payment" defaultChecked className="accent-[#32bcad] w-4 h-4" data-testid="radio-payment-pix" />
                      <img src="https://logospng.org/download/pix/logo-pix-icone-256.png" alt="PIX" className="h-6 w-6 object-contain" onError={e => (e.target as HTMLImageElement).style.display = "none"} />
                      <div>
                        <p className="text-sm font-semibold text-gray-800">PIX</p>
                        <p className="text-xs text-gray-500">Aprovação imediata</p>
                      </div>
                      <span className="ml-auto text-xs font-medium text-green-600 bg-green-50 px-2 py-1 rounded-full flex items-center gap-1">
                        <Check size={11} /> Instantâneo
                      </span>
                    </label>
                    <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 text-xs text-gray-600">
                      <p className="font-semibold text-gray-700 mb-1">Como funciona:</p>
                      <p>Após clicar em <strong>"Finalizar Compra"</strong>, um QR Code PIX será gerado automaticamente com o valor exato do pedido. Você terá <strong>15 minutos</strong> para realizar o pagamento.</p>
                    </div>
                  </div>
                </div>

              </div>

              {/* RIGHT COLUMN — Order Summary */}
              <div className="lg:w-80 xl:w-96 flex-shrink-0 lg:sticky lg:top-4">
                <div className="bg-white rounded-xl shadow-sm overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-100">
                    <h2 className="text-base font-bold text-gray-900">Totais do carrinho</h2>
                  </div>
                  <div className="px-6 py-4 space-y-2.5 text-sm border-b border-gray-100">
                    <div className="flex justify-between text-gray-600">
                      <span>Subtotal ({qty} item{qty !== 1 ? "s" : ""})</span>
                      <span className="font-medium" data-testid="text-summary-subtotal">
                        {promoActive
                          ? <><s className="text-gray-400 mr-1">R$ {originalSubtotal.toFixed(2).replace(".", ",")}</s><span className="text-green-600">R$ {subtotal.toFixed(2).replace(".", ",")}</span></>
                          : `R$ ${subtotal.toFixed(2).replace(".", ",")}`
                        }
                      </span>
                    </div>
                    {promoActive && (
                      <div className="flex justify-between text-green-600 text-xs">
                        <span>🎁 Promo Leve 3 Pague 2</span>
                        <span className="font-medium">- R$ {promoSaving.toFixed(2).replace(".", ",")}</span>
                      </div>
                    )}
                    {couponApplied && (
                      <div className="flex justify-between text-green-600">
                        <span>Cupom de desconto</span>
                        <span className="font-medium">- R$ 5,00</span>
                      </div>
                    )}
                    <div className="flex justify-between text-gray-600">
                      <span>Frete</span>
                      <span className={`font-medium ${shipping.price === 0 ? "text-green-600" : "text-gray-800"}`}>
                        {shipping.price === 0 ? "Grátis" : `R$ ${shipping.price.toFixed(2).replace(".", ",")}`}
                      </span>
                    </div>
                  </div>
                  <div className="px-6 py-4 border-b border-gray-100">
                    <div className="flex justify-between font-bold text-gray-900 text-xl">
                      <span>Total</span>
                      <span data-testid="text-summary-total">R$ {total.toFixed(2).replace(".", ",")}</span>
                    </div>
                    <p className="text-xs text-gray-400 mt-1">Via PIX — aprovação imediata</p>
                  </div>

                  {/* Product preview */}
                  <div className="px-6 py-4 border-b border-gray-100 flex items-center gap-3">
                    <div className="w-12 h-12 bg-gray-50 rounded-lg flex items-center justify-center flex-shrink-0 border border-gray-100">
                      <img src={product.image} alt={product.name} className="w-10 h-10 object-contain" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-gray-800 leading-tight line-clamp-2">{product.name}</p>
                      <p className="text-xs text-gray-500 mt-0.5">Qtd: {qty}</p>
                    </div>
                    <span className="text-sm font-bold text-gray-900 flex-shrink-0">R$ {subtotal.toFixed(2).replace(".", ",")}</span>
                  </div>

                  {/* Finalize */}
                  <div className="px-6 py-5 space-y-3">
                    <button
                      type="submit"
                      className="w-full bg-[#0071DC] text-white py-4 rounded-xl font-bold text-base hover:bg-blue-700 active:scale-[0.98] transition-all flex items-center justify-center gap-2 shadow-lg hover:shadow-xl"
                      data-testid="button-finalize"
                    >
                      <QrCode size={18} /> Finalizar Compra — Gerar PIX
                    </button>
                    <div className="flex items-center justify-center gap-1.5 text-xs text-gray-400">
                      <Shield size={12} /> <span>Compra 100% segura</span>
                    </div>
                    <div className="flex items-center justify-center gap-2 pt-1">
                      <img src="https://logospng.org/download/pix/logo-pix-icone-256.png" alt="Pix" className="h-5 object-contain opacity-50" onError={e => (e.target as HTMLImageElement).style.display = "none"} />
                      <img src="https://upload.wikimedia.org/wikipedia/commons/thumb/2/2a/Mastercard-logo.svg/800px-Mastercard-logo.svg.png" alt="Mastercard" className="h-4 object-contain opacity-50" />
                    </div>
                  </div>
                </div>
              </div>

            </div>

            {/* ─── MOBILE STICKY BOTTOM BAR ─── */}
            <div className="fixed bottom-0 left-0 right-0 z-50 lg:hidden bg-white border-t-2 border-gray-200 shadow-2xl px-4 pt-3 pb-4" data-testid="mobile-sticky-checkout">
              <div className="flex items-center justify-between mb-2.5">
                <div>
                  <p className="text-xs text-gray-500">Total do pedido</p>
                  <p className="text-xl font-bold text-gray-900" data-testid="text-mobile-total">R$ {total.toFixed(2).replace(".", ",")}</p>
                </div>
                {promoActive && (
                  <span className="text-xs font-bold text-green-700 bg-green-100 px-2.5 py-1 rounded-full">🎁 Promo Ativa!</span>
                )}
              </div>
              <button
                form="checkout-form"
                type="submit"
                className="w-full bg-[#0071DC] text-white py-4 rounded-xl font-bold text-base flex items-center justify-center gap-2 shadow-lg active:scale-[0.98] transition-all"
                data-testid="button-finalize-mobile"
              >
                <QrCode size={20} /> Finalizar Compra — Gerar PIX
              </button>
            </div>

          </form>
        )}
      </div>

      {/* Footer */}
      <footer className="bg-[#1a1a1a] text-white mt-16">
        <div className="max-w-7xl mx-auto px-4 py-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <img src="/logo_cacau_show.svg" alt="Cacau Show" style={{ height: 36, width: "auto" }} />
            <p className="text-sm text-gray-400">© 2026 Cacau Show. Todos os direitos reservados.</p>
            <div className="flex items-center gap-2 text-xs text-gray-500">
              <Shield size={12} /> Compra Segura
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
