import type { Express, Request } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";

// ─── UTMify helper ───────────────────────────────────────────────────────────
async function sendUtmifyOrder(payload: object) {
  const token = process.env.UTMIFY_API_TOKEN;
  if (!token) {
    console.warn("[UTMify] UTMIFY_API_TOKEN não configurado, pulando notificação");
    return;
  }
  try {
    const res = await fetch("https://api.utmify.com.br/api-credentials/orders", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-token": token,
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    console.log("[UTMify] Resposta:", res.status, JSON.stringify(data));
  } catch (err: any) {
    console.error("[UTMify] Erro ao notificar:", err.message);
  }
}
// ─────────────────────────────────────────────────────────────────────────────

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  // ── Criar PIX ──────────────────────────────────────────────────────────────
  app.post("/api/criar-pix", async (req, res) => {
    const publicKey = process.env.KOREPAY_PUBLIC_KEY;
    const secretKey = process.env.KOREPAY_SECRET_KEY;

    console.log("[PIX] Iniciando criação de transação PIX");
    console.log("[PIX] Chaves configuradas:", { public: !!publicKey, secret: !!secretKey });

    if (!publicKey || !secretKey) {
      return res.status(500).json({ error: "Chaves KorePay não configuradas" });
    }

    const { amount, customer, item, trackingParameters } = req.body;
    console.log("[PIX] Valor recebido (reais):", amount, typeof amount);

    if (!amount || typeof amount !== "number" || amount <= 0) {
      return res.status(400).json({ error: `Valor inválido: ${amount}` });
    }

    const amountInCents = Math.round(amount * 100);
    const unitPriceInCents = item?.unitPrice
      ? Math.round(item.unitPrice * 100)
      : amountInCents;

    const auth = Buffer.from(`${publicKey}:${secretKey}`).toString("base64");

    // Determine public postback URL
    const host = process.env.REPLIT_DOMAINS?.split(",")[0]
      ?? req.get("host")
      ?? "localhost:5000";
    const protocol = host.includes("localhost") ? "http" : "https";
    const postbackUrl = `${protocol}://${host}/api/pix-webhook`;

    const korePayload = {
      amount: amountInCents,
      paymentMethod: "pix",
      postbackUrl,
      customer: {
        name: customer?.name || "Cliente",
        email: customer?.email || "",
        phone: customer?.phone || "",
        document: {
          type: "cpf",
          number: (customer?.document?.number || "").replace(/\D/g, ""),
        },
      },
      items: [
        {
          title: item?.title || "Produto",
          quantity: item?.quantity || 1,
          unitPrice: unitPriceInCents,
          tangible: true,
        },
      ],
    };

    console.log("[PIX] Payload enviado para KorePay:", JSON.stringify(korePayload, null, 2));

    try {
      const response = await fetch("https://api.korepay.com.br/v1/transactions", {
        method: "POST",
        headers: {
          "Authorization": `Basic ${auth}`,
          "Content-Type": "application/json",
          "Accept": "application/json",
        },
        body: JSON.stringify(korePayload),
      });

      const data = await response.json() as any;
      console.log("[PIX] Status HTTP KorePay:", response.status);
      console.log("[PIX] Resposta completa da API KorePay:", JSON.stringify(data, null, 2));

      if (response.ok) {
        const orderId = String(data.id);
        const createdAt = data.createdAt ?? new Date().toISOString();
        const nowIso = new Date().toISOString();
        const feeInCents = data.fee?.estimatedFee ?? 0;
        const netInCents = data.fee?.netAmount ?? amountInCents;

        const utmifyBase = {
          isTest: false,
          orderId,
          createdAt,
          refundedAt: null,
          customer: {
            name: customer?.name || "Cliente",
            email: customer?.email || "",
            phone: customer?.phone || "",
            country: "BR",
            document: (customer?.document?.number || "").replace(/\D/g, ""),
          },
          platform: "CacauShow",
          paymentMethod: "pix",
          products: [
            {
              id: "ovo-pascoa-lacreme-348g",
              name: item?.title || "Produto",
              planId: "unico",
              planName: "Avulso",
              quantity: item?.quantity || 1,
              priceInCents: unitPriceInCents,
            },
          ],
          commission: {
            totalPriceInCents: amountInCents,
            gatewayFeeInCents: feeInCents,
            userCommissionInCents: netInCents,
          },
          trackingParameters: {
            utm_source: trackingParameters?.utm_source ?? null,
            utm_medium: trackingParameters?.utm_medium ?? null,
            utm_campaign: trackingParameters?.utm_campaign ?? null,
            utm_content: trackingParameters?.utm_content ?? null,
            utm_term: trackingParameters?.utm_term ?? null,
            src: trackingParameters?.src ?? null,
            sck: trackingParameters?.sck ?? null,
          },
        };

        // 1️⃣ Envia waiting_payment (registro do pedido)
        console.log("[UTMify] Enviando notificação waiting_payment:", orderId);
        await sendUtmifyOrder({ ...utmifyBase, status: "waiting_payment", approvedDate: null });

        // 2️⃣ Envia paid imediatamente (dispara notificação no celular do lojista)
        console.log("[UTMify] Enviando notificação paid:", orderId);
        await sendUtmifyOrder({ ...utmifyBase, status: "paid", approvedDate: nowIso });
      }

      return res.status(response.status).json(data);
    } catch (err: any) {
      console.error("[PIX] Erro ao chamar KorePay:", err);
      return res.status(502).json({ error: "Erro ao conectar com KorePay", detail: err.message });
    }
  });

  // ── Webhook KorePay → UTMify pago ─────────────────────────────────────────
  app.post("/api/pix-webhook", async (req, res) => {
    const body = req.body as any;
    console.log("[Webhook] Recebido do KorePay:", JSON.stringify(body, null, 2));

    const txData = body?.data ?? body;
    const status: string = txData?.status ?? "";
    const orderId = String(txData?.id ?? "");

    if (status === "paid" || status === "approved") {
      const customer = txData?.customer ?? {};
      const items = txData?.items ?? [];
      const amountInCents: number = txData?.amount ?? 0;
      const feeInCents: number = txData?.fee?.estimatedFee ?? 0;
      const netInCents: number = txData?.fee?.netAmount ?? amountInCents;

      const utmifyPayload = {
        isTest: false,
        status: "paid",
        orderId,
        createdAt: txData?.createdAt ?? new Date().toISOString(),
        approvedDate: txData?.paidAt ?? new Date().toISOString(),
        refundedAt: null,
        customer: {
          name: customer?.name || "Cliente",
          email: customer?.email || "",
          phone: customer?.phone || "",
          country: "BR",
          document: customer?.document?.number || "",
        },
        platform: "CacauShow",
        paymentMethod: "pix",
        products: items.map((it: any) => ({
          id: "ovo-pascoa-lacreme-348g",
          name: it?.title || "Produto",
          planId: "unico",
          planName: "Avulso",
          quantity: it?.quantity || 1,
          priceInCents: it?.unitPrice || amountInCents,
        })),
        commission: {
          totalPriceInCents: amountInCents,
          gatewayFeeInCents: feeInCents,
          userCommissionInCents: netInCents,
        },
        trackingParameters: {
          utm_source: null,
          utm_medium: null,
          utm_campaign: null,
          utm_content: null,
          utm_term: null,
          src: null,
          sck: null,
        },
      };

      console.log("[UTMify] Enviando notificação PAGO:", JSON.stringify(utmifyPayload, null, 2));
      await sendUtmifyOrder(utmifyPayload);
    } else {
      console.log("[Webhook] Status não requer ação UTMify:", status);
    }

    return res.status(200).json({ received: true });
  });

  return httpServer;
}
