import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Estimate, LineItem, Profile } from "@/lib/types";
import { ProposalClient } from "./proposal-client";

export default async function ProposalPage({
  params,
}: {
  params: { id: string };
}) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    notFound();
  }

  const { data: estimate } = await supabase
    .from("estimates")
    .select("*")
    .eq("id", params.id)
    .single();
  if (!estimate) {
    notFound();
  }

  const { data: lineItems } = await supabase
    .from("line_items")
    .select("*")
    .eq("estimate_id", params.id)
    .order("sort_order", { ascending: true });

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  return (
    <ProposalClient
      estimate={estimate as Estimate}
      lineItems={(lineItems ?? []) as LineItem[]}
      profile={(profile ?? null) as Profile | null}
    />
  );
}
