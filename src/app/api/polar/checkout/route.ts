import { NextRequest, NextResponse } from "next/server";
import { createPolar } from "@polar-sh/sdk/2026-10";
import { getAdminAuth } from "@/lib/firebaseAdmin";
import { getPlanById, type PlanId } from "@/lib/plans";

function getProductIdForPlan(planId: PlanId): string | undefined {
  switch (planId) {
    case "starter":
      return process.env.POLAR_PRODUCT_ID_STARTER;
    case "popular":
      return process.env.POLAR_PRODUCT_ID_POPULAR;
    case "best":
      return process.env.POLAR_PRODUCT_ID_BEST;
  }
}

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get("authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const idToken = authHeader.slice("Bearer ".length).trim();
    const decoded = await getAdminAuth().verifyIdToken(idToken);

    const body = (await req.json()) as { planId?: string };
    const plan = getPlanById(body.planId);
    if (!plan) {
      return NextResponse.json(
        { error: "Invalid plan selected" },
        { status: 400 }
      );
    }

    const accessToken = process.env.POLAR_ACCESS_TOKEN;
    const productId = getProductIdForPlan(plan.id);

    if (!accessToken || !productId) {
      return NextResponse.json(
        {
          error:
            "Polar checkout is not configured yet. Add POLAR_ACCESS_TOKEN and POLAR_PRODUCT_ID_* to .env.local.",
        },
        { status: 500 }
      );
    }

    const polar = createPolar({
      accessToken,
      environment:
        process.env.POLAR_ENV === "sandbox" ? "sandbox" : "production",
    });

    const origin =
      process.env.NEXT_PUBLIC_APP_URL ||
      req.nextUrl.origin ||
      "http://localhost:3000";

    const checkout = await polar.checkouts.create({
      products: [productId],
      external_customer_id: decoded.uid,
      customer_email: decoded.email || undefined,
      metadata: {
        firebaseUid: decoded.uid,
        planId: plan.id,
        creditsToAdd: String(plan.credits),
      },
      success_url: `${origin}/?checkout=success&plan=${plan.id}`,
      return_url: `${origin}/#plans`,
    });

    return NextResponse.json({ checkoutUrl: checkout.url });
  } catch (error) {
    console.error("Polar checkout error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to create checkout";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
