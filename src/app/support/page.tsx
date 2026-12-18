import { createServerSupabaseClient } from "@/lib/supabase/server";
import { requireCustomerPage } from "@/lib/auth/guards";
import { SupportClient } from "@/components/support/SupportClient";
import type { SupportMessageRecord, SupportTicketRecord } from "@/types/store";

export default async function SupportPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string }>;
}) {
  const ctx = await requireCustomerPage("/support");
  const params = await searchParams;
  const supabase = await createServerSupabaseClient();

  const [ticketsRes, ordersRes] = await Promise.all([
    supabase
      .from("support_tickets")
      .select("*")
      .eq("user_id", ctx.user!.id)
      .order("updated_at", { ascending: false }),
    supabase
      .from("orders")
      .select("id, order_number, product_name_ar, product_name_en")
      .eq("user_id", ctx.user!.id)
      .order("created_at", { ascending: false })
      .limit(20),
  ]);

  const tickets: SupportTicketRecord[] = (ticketsRes.data ?? []).map((t) => ({
    id: t.id,
    ticket_code: t.ticket_code,
    user_id: t.user_id,
    order_id: t.order_id,
    subject: t.subject,
    category: t.category,
    status: t.status,
    created_at: t.created_at,
    updated_at: t.updated_at,
  }));

  const ticketIds = tickets.map((t) => t.id);
  const messagesByTicket: Record<string, SupportMessageRecord[]> = {};

  if (ticketIds.length > 0) {
    const { data: msgRows } = await supabase
      .from("support_messages")
      .select("*")
      .in("ticket_id", ticketIds)
      .order("created_at", { ascending: true });

    for (const m of msgRows ?? []) {
      const list = messagesByTicket[m.ticket_id] ?? [];
      list.push({
        id: m.id,
        ticket_id: m.ticket_id,
        sender_id: m.sender_id,
        sender_role: m.sender_role,
        message: m.message,
        created_at: m.created_at,
      });
      messagesByTicket[m.ticket_id] = list;
    }
  }

  return (
    <SupportClient
      tickets={tickets}
      messagesByTicket={messagesByTicket}
      ordersForSelect={ordersRes.data ?? []}
      defaultOrderId={params.order || ""}
    />
  );
}
