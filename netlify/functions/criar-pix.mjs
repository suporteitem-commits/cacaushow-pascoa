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

  const publicKey = process.env.KOREPAY_PUBLIC_KEY;
  const secretKey = process.env.KOREPAY_SECRET_KEY;
  const utmifyToken = process.env.UTMIFY_API_TOKEN;

  console.log("[PIX] Iniciando criação de transação PIX");
  console.log("[PIX] Chaves configuradas:", { public: !!publicKey, secret: !!secretKey });

  if (!publicKey || !secretKey) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: "Chaves KorePay não configuradas" }),
    };
  }

  let body;
  try {
    body = JSON.parse(event.body || "{}");
  } catch {
    return { statusCode: 400, body: JSON.stringify({ error: "JSON inválido" }) };
  }

  const { amount, customer, item, trackingParameters } = body;
  console.log("[PIX] Valor recebido (reais):", amount, typeof amount);

  if (!amount || typeof amount !== "number" || amount <= 0) {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: `Valor inválido: ${amount}` }),
    };
  }

  const amountInCents = Math.round(amount * 100);
  const unitPriceInCents = item?.unitPrice
    ? Math.round(item.unitPrice * 100)
    : amountInCents;

  const auth = Buffer.from(`${publicKey}:${secretKey}`).toString("base64");

  const host = event.headers.host || event.headers["x-forwarded-host"] || "";
  const proto = event.headers["x-forwarded-proto"] || "https";
  const postbackUrl = `${proto}://${host}/api/pix-webhook`;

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
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(korePayload),
    });

    const data = await response.json();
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

      console.log("[UTMify] Enviando waiting_payment:", orderId);
      await sendUtmifyOrder({ ...utmifyBase, status: "waiting_payment", approvedDate: null }, utmifyToken);

      console.log("[UTMify] Enviando paid:", orderId);
      await sendUtmifyOrder({ ...utmifyBase, status: "paid", approvedDate: nowIso }, utmifyToken);
    }

    return {
      statusCode: response.status,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    };
  } catch (err) {
    console.error("[PIX] Erro ao chamar KorePay:", err);
    return {
      statusCode: 502,
      body: JSON.stringify({ error: "Erro ao conectar com KorePay", detail: err.message }),
    };
  }
};
