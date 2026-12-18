import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { verifyBulkEpinSignature } from "@/lib/suppliers/bulkepin";
import { syncBulkEpinStatusByExternalId } from "@/lib/suppliers/router";

export async function POST(request: Request) {
  if (!(process.env.BULKEPIN_WEBHOOK_SECRET || "").trim()) {
    return NextResponse.json(
      { ok: false, error: "Webhook secret is not configured" },
      { status: 503 }
    );
  }

  const rawBody = await request.text();
  const signature = request.headers.get("x-bulkepin-signature");
  if (!verifyBulkEpinSignature(rawBody, signature)) {
    return NextResponse.json(
      { ok: false, error: "Invalid webhook signature" },
      { status: 401 }
    );
  }

  let payload: {
    event?: string;
    event_id?: string;
    data?: {
      order?: {
        id?: string;
        status?: string;
      };
    };
  };

  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json(
      { ok: false, error: "Malformed JSON body" },
      { status: 400 }
    );
  }

  const eventName = String(payload?.event || "").trim();
  if (eventName === "webhook.test") {
    return NextResponse.json({ ok: true, received: "webhook.test" });
  }

  const supplierOrderId = String(payload?.data?.order?.id || "").trim();
  if (!supplierOrderId) {
    return NextResponse.json({ ok: true, ignored: true });
  }

  const syncRes = await syncBulkEpinStatusByExternalId(supplierOrderId);
  if (!syncRes.ok) {
    return NextResponse.json(
      { ok: false, error: syncRes.error || "Sync failed" },
      { status: 500 }
    );
  }

  revalidatePath("/");
  revalidatePath("/orders");
  revalidatePath("/wallet");
  revalidatePath("/admin");

  return NextResponse.json({
    ok: true,
    found: syncRes.found,
    status: syncRes.status ?? null,
  });
}
