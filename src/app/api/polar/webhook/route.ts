import { NextRequest, NextResponse } from "next/server";
import { webhooks } from "@polar-sh/sdk/2026-10";
import { FieldValue } from "firebase-admin/firestore";
import { getAdminDb } from "@/lib/firebaseAdmin";
import { getPlanById } from "@/lib/plans";

function resolveCredits(
  productId: string | null | undefined,
  metadataPlanId: unknown
): { planId: string; credits: number } | null {
  if (productId) {
    if (productId === process.env.POLAR_PRODUCT_ID_STARTER) {
      return { planId: "starter", credits: 25 };
    }
    if (productId === process.env.POLAR_PRODUCT_ID_POPULAR) {
      return { planId: "popular", credits: 50 };
    }
    if (productId === process.env.POLAR_PRODUCT_ID_BEST) {
      return { planId: "best", credits: 100 };
    }
  }

  if (typeof metadataPlanId === "string") {
    const plan = getPlanById(metadataPlanId);
    if (plan) {
      return { planId: plan.id, credits: plan.credits };
    }
  }

  return null;
}

export async function POST(req: NextRequest) {
  const webhookSecret = process.env.POLAR_WEBHOOK_SECRET;
  if (!webhookSecret) {
    console.error("POLAR_WEBHOOK_SECRET is not set");
    return NextResponse.json(
      { error: "Webhook secret not configured" },
      { status: 500 }
    );
  }

  const rawBody = await req.text();
  const headersObj: Record<string, string> = {};
  req.headers.forEach((value, key) => {
    headersObj[key] = value;
  });

  let event: Awaited<ReturnType<typeof webhooks.validateEvent>>;
  try {
    event = await webhooks.validateEvent(rawBody, headersObj, webhookSecret);
  } catch (error) {
    if (error instanceof webhooks.PolarWebhookVerificationError) {
      console.warn("Invalid Polar webhook signature");
      return NextResponse.json({ error: "Invalid signature" }, { status: 403 });
    }
    console.error("Polar webhook parse error:", error);
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  if (event.type === "order.paid") {
    const order = event.data;
    const metadata = (order.metadata ?? {}) as Record<string, unknown>;

    const firebaseUid =
      (typeof metadata.firebaseUid === "string" && metadata.firebaseUid) ||
      order.customer?.external_id ||
      null;

    const resolved = resolveCredits(order.product_id, metadata.planId);

    if (!firebaseUid || !resolved) {
      console.error("Missing firebaseUid or unrecognized plan in order.paid", {
        orderId: order.id,
        firebaseUid,
        productId: order.product_id,
        metadata,
      });
      return NextResponse.json({ received: true, skipped: true });
    }

    const db = getAdminDb();
    const orderRef = db.collection("polar_orders").doc(order.id);
    const userRef = db.collection("users").doc(firebaseUid);

    await db.runTransaction(async (tx) => {
      const existingOrder = await tx.get(orderRef);
      if (existingOrder.exists) {
        return; // Already processed — idempotent
      }

      tx.set(orderRef, {
        uid: firebaseUid,
        planId: resolved.planId,
        creditsAdded: resolved.credits,
        productId: order.product_id ?? null,
        totalAmount: order.total_amount,
        currency: order.currency,
        email: order.customer?.email ?? null,
        createdAt: FieldValue.serverTimestamp(),
      });

      tx.set(
        userRef,
        {
          ...(order.customer?.email ? { email: order.customer.email } : {}),
          generations: FieldValue.increment(resolved.credits),
        },
        { merge: true }
      );
    });
  }

  return NextResponse.json({ received: true });
}
