async function sendUtmifyOrder(payload, token) {
  if (!token) return;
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
  } catch (err) {
    console.error("[UTMify] Erro ao notificar:", err.message);
  }
}

export const handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: JSON.stringify({ error: "Method Not Allowed" }) };
  }

  const utmifyToken = process.env.UTMIFY_API_TOKEN;

  let body;
  try {
    body = JSON.parse(event.body || "{}");
  } catch {
    return { statusCode: 400, body: JSON.stringify({ error: "JSON inválido" }) };
  }

  console.log("[Webhook] Recebido do KorePay:", JSON.stringify(body, null, 2));

  const txData = body?.data ?? body;
  const status = txData?.status ?? "";
  const orderId = String(txData?.id ?? "");

  if (status === "paid" || status === "approved") {
    const customer = txData?.customer ?? {};
    const items = txData?.items ?? [];
    const amountInCents = txData?.amount ?? 0;
    const feeInCents = txData?.fee?.estimatedFee ?? 0;
    const netInCents = txData?.fee?.netAmount ?? amountInCents;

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
      products: items.map((it) => ({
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
    await sendUtmifyOrder(utmifyPayload, utmifyToken);
  } else {
    console.log("[Webhook] Status não requer ação UTMify:", status);
  }

  return {
    statusCode: 200,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ received: true }),
  };
};
