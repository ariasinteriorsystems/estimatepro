"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  Loader2,
  Save,
  Share2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { createClient } from "@/lib/supabase/client";
import type { Estimate, LineItem, Profile } from "@/lib/types";
import { ProposalPDF } from "@/components/proposal-pdf";
import { ProposalPreview } from "@/components/proposal-preview";

const PDFDownloadLink = dynamic(
  () => import("@react-pdf/renderer").then((mod) => mod.PDFDownloadLink),
  { ssr: false, loading: () => <PDFButtonPlaceholder /> }
);

function PDFButtonPlaceholder() {
  return (
    <Button variant="outline" disabled className="gap-2">
      <Loader2 className="h-4 w-4 animate-spin" />
      Preparing PDF…
    </Button>
  );
}

const DEFAULT_TERMS = `This proposal is valid for 30 days from the date issued. A 30% deposit is due upon acceptance to schedule work. Remaining balance is due according to the agreed payment schedule. All work will be performed in accordance with applicable building codes. Any changes to the scope of work will be documented and may affect the total price.`;

export function ProposalClient({
  estimate,
  lineItems,
  profile,
}: {
  estimate: Estimate;
  lineItems: LineItem[];
  profile: Profile | null;
}) {
  const router = useRouter();
  const [companyName, setCompanyName] = useState(
    profile?.company_name || ""
  );
  const [companyEmail, setCompanyEmail] = useState(profile?.email || "");
  const [companyPhone, setCompanyPhone] = useState(profile?.phone || "");
  const [companyAddress, setCompanyAddress] = useState(
    profile?.address || ""
  );
  const [terms, setTerms] = useState(estimate.terms || DEFAULT_TERMS);
  const [savingTerms, setSavingTerms] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const total = useMemo(
    () =>
      lineItems.reduce(
        (sum, item) => sum + Number(item.quantity) * Number(item.unit_price),
        0
      ),
    [lineItems]
  );

  const previewProfile: Profile | null = profile
    ? {
        ...profile,
        company_name: companyName || profile.company_name,
        email: companyEmail || profile.email,
        phone: companyPhone || profile.phone,
        address: companyAddress || profile.address,
      }
    : {
        id: estimate.user_id,
        company_name: companyName,
        email: companyEmail,
        phone: companyPhone,
        address: companyAddress,
        logo_url: null,
        created_at: new Date().toISOString(),
      };

  const previewEstimate: Estimate = { ...estimate, terms };

  const shareUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/p/${estimate.share_token}`
      : `/p/${estimate.share_token}`;

  async function saveProfile() {
    setError(null);
    setSavingProfile(true);
    const supabase = createClient();
    const { error } = await supabase
      .from("profiles")
      .upsert({
        id: estimate.user_id,
        company_name: companyName || null,
        email: companyEmail || null,
        phone: companyPhone || null,
        address: companyAddress || null,
      });
    if (error) setError(error.message);
    setSavingProfile(false);
    router.refresh();
  }

  async function saveTerms() {
    setError(null);
    setSavingTerms(true);
    const supabase = createClient();
    const { error } = await supabase
      .from("estimates")
      .update({ terms, updated_at: new Date().toISOString() })
      .eq("id", estimate.id);
    if (error) setError(error.message);
    setSavingTerms(false);
    router.refresh();
  }

  async function shareLink() {
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    const supabase = createClient();
    if (estimate.status === "draft") {
      await supabase
        .from("estimates")
        .update({ status: "sent", updated_at: new Date().toISOString() })
        .eq("id", estimate.id);
      router.refresh();
    }
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="container max-w-6xl py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Button asChild variant="ghost" size="sm" className="gap-2">
          <Link href={`/estimate/${estimate.id}`}>
            <ArrowLeft className="h-4 w-4" />
            Back to estimate
          </Link>
        </Button>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary" className="capitalize">
            {estimate.status}
          </Badge>
          <Button
            type="button"
            variant="outline"
            className="gap-2"
            onClick={shareLink}
          >
            {copied ? (
              <Check className="h-4 w-4" />
            ) : (
              <Share2 className="h-4 w-4" />
            )}
            {copied ? "Link copied" : "Share Link"}
          </Button>
          <PDFDownloadLink
            document={
              <ProposalPDF
                estimate={previewEstimate}
                lineItems={lineItems}
                profile={previewProfile}
              />
            }
            fileName={`proposal-${estimate.project_name
              .replace(/\s+/g, "-")
              .toLowerCase()}.pdf`}
          >
            {({ loading }) => (
              <Button className="gap-2" disabled={loading}>
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Download className="h-4 w-4" />
                )}
                Download PDF
              </Button>
            )}
          </PDFDownloadLink>
        </div>
      </div>

      {error && (
        <p className="mb-4 rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Your company</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-2">
                <Label>Company name</Label>
                <Input
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Acme Construction"
                />
              </div>
              <div className="space-y-2">
                <Label>Email</Label>
                <Input
                  type="email"
                  value={companyEmail}
                  onChange={(e) => setCompanyEmail(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>Phone</Label>
                <Input
                  value={companyPhone}
                  onChange={(e) => setCompanyPhone(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>Address</Label>
                <Input
                  value={companyAddress}
                  onChange={(e) => setCompanyAddress(e.target.value)}
                />
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={saveProfile}
                disabled={savingProfile}
                className="gap-2"
              >
                {savingProfile ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Save company info
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Terms & conditions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Textarea
                rows={8}
                value={terms}
                onChange={(e) => setTerms(e.target.value)}
              />
              <Button
                size="sm"
                variant="outline"
                onClick={saveTerms}
                disabled={savingTerms}
                className="gap-2"
              >
                {savingTerms ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Save terms
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Share link</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex gap-2">
                <Input readOnly value={shareUrl} className="font-mono text-xs" />
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  onClick={shareLink}
                >
                  {copied ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Anyone with this link can view and accept the proposal.
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-2">
          <ProposalPreview
            estimate={previewEstimate}
            lineItems={lineItems}
            profile={previewProfile}
            total={total}
          />
        </div>
      </div>
    </div>
  );
}
