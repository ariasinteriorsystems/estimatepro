import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Estimate, LineItem } from "@/lib/types";
import { EstimateEditor } from "./estimate-editor";

export default async function EstimatePage({
  params,
}: {
  params: { id: string };
}) {
  const supabase = createClient();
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

  return (
    <EstimateEditor
      estimate={estimate as Estimate}
      initialLineItems={(lineItems ?? []) as LineItem[]}
    />
  );
}
