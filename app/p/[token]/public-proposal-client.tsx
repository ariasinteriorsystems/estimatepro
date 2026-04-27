"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { Check, CheckCircle2, Download, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { createClient } from "@/lib/supabase/client";
import { ProposalPreview } from "@/components/proposal-preview";
import { ProposalPDF } from "@/components/proposal-pdf";
import { SiteLogo } from "@/components/site-logo";
import type { Estimate, LineItem, Profile } from "@/lib/types";

const PDFDownloadLink = dynamic(
  () => import("@react-pdf/renderer").then((mod) => mod.PDFDownloadLink),
  {
    ssr: false,
    loading: () => (
      <Button variant="outline" disabled className="gap-2">
        <Loader2 className="h-4 w-4 animate-spin" />
        Preparing PDF…
      </Button>
    ),
  }
);

export function PublicProposalClient({
  estimate: initialEstimate,
  lineItems,
  profile,
  shareToken,
}: {
  estimate: Estimate;
  lineItems: LineItem[];
  profile: Profile | null;
  shareToken: string;
}) {
  const [estimate, setEstimate] = useState(initialEstimate);
  const [accepting, setAccepting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const total = useMemo(
    () =>
      lineItems.reduce(
        (sum, item) => sum + Number(item.quantity) * Number(item.unit_price),
        0
      ),
    [lineItems]
  );

  async function accept() {
    setError(null);
    setAccepting(true);
    const supabase = createClient();
    const { data, error } = await supabase.rpc("accept_public_proposal", {
      p_share_token: shareToken,
    });
    if (error) {
      setError(error.message);
      setAccepting(false);
      return;
    }
    if (data) {
      setEstimate({ ...estimate, status: "accepted" });
    }
    setAccepting(false);
  }

  const isAccepted = estimate.status === "accepted";

  return (
    <div className="min-h-screen bg-muted/30">
      <header className="border-b bg-background">
        <div className="container flex h-16 items-center justify-between">
          <SiteLogo />
          <Badge
            variant={isAccepted ? "success" : "secondary"}
            className="capitalize"
          >
            {estimate.status}
          </Badge>
        </div>
      </header>

      <main className="container max-w-4xl py-10">
        {isAccepted && (
          <Card className="mb-6 border-emerald-200 bg-emerald-50">
            <CardContent className="flex items-center gap-3 py-4 text-emerald-800">
              <CheckCircle2 className="h-5 w-5" />
              <div>
                <p className="font-semibold">Proposal accepted</p>
                <p className="text-sm">
                  Thank you! The contractor has been notified.
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        <ProposalPreview
          estimate={estimate}
          lineItems={lineItems}
          profile={profile}
          total={total}
        />

        {error && (
          <p className="mt-4 rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
          <PDFDownloadLink
            document={
              <ProposalPDF
                estimate={estimate}
                lineItems={lineItems}
                profile={profile}
              />
            }
            fileName={`proposal-${estimate.project_name
              .replace(/\s+/g, "-")
              .toLowerCase()}.pdf`}
          >
            {({ loading }) => (
              <Button variant="outline" className="gap-2" disabled={loading}>
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Download className="h-4 w-4" />
                )}
                Download PDF
              </Button>
            )}
          </PDFDownloadLink>
          <Button
            size="lg"
            onClick={accept}
            disabled={isAccepted || accepting}
            className="gap-2"
          >
            {accepting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Check className="h-4 w-4" />
            )}
            {isAccepted ? "Accepted" : "Accept Proposal"}
          </Button>
        </div>
      </main>
    </div>
  );
}
