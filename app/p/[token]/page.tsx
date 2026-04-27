import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Estimate, LineItem, Profile } from "@/lib/types";
import { PublicProposalClient } from "./public-proposal-client";

interface ProposalRpcResult {
  estimate: Estimate;
  profile: Profile | null;
  line_items: LineItem[];
}

export default async function PublicProposalPage({
  params,
}: {
  params: { token: string };
}) {
  const supabase = createClient();
  const { data, error } = await supabase.rpc("get_public_proposal", {
    p_share_token: params.token,
  });

  if (error || !data) {
    notFound();
  }

  const result = data as ProposalRpcResult;

  return (
    <PublicProposalClient
      estimate={result.estimate}
      lineItems={result.line_items ?? []}
      profile={result.profile}
      shareToken={params.token}
    />
  );
}
