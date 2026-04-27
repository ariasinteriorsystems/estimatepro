import Link from "next/link";
import { FileText, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";
import type { Estimate, EstimateStatus } from "@/lib/types";

const statusVariant: Record<
  EstimateStatus,
  "secondary" | "default" | "success" | "destructive"
> = {
  draft: "secondary",
  sent: "default",
  accepted: "success",
  rejected: "destructive",
};

export default async function DashboardPage() {
  const supabase = createClient();
  const { data: estimates } = await supabase
    .from("estimates")
    .select("*")
    .order("updated_at", { ascending: false });

  const list = (estimates ?? []) as Estimate[];

  return (
    <div className="container py-10">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Estimates</h1>
          <p className="text-muted-foreground">
            All your projects and proposals in one place.
          </p>
        </div>
        <Button asChild className="gap-2">
          <Link href="/estimate/new">
            <Plus className="h-4 w-4" />
            New Estimate
          </Link>
        </Button>
      </div>

      {list.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((estimate) => (
            <Link key={estimate.id} href={`/estimate/${estimate.id}`}>
              <Card className="h-full transition hover:border-primary/40 hover:shadow-md">
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="line-clamp-2 text-lg">
                      {estimate.project_name}
                    </CardTitle>
                    <Badge variant={statusVariant[estimate.status]}>
                      {estimate.status}
                    </Badge>
                  </div>
                  <CardDescription>
                    {estimate.client_name || "No client yet"}
                  </CardDescription>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">
                  Updated {formatDate(estimate.updated_at)}
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function EmptyState() {
  return (
    <Card className="border-dashed">
      <CardContent className="flex flex-col items-center justify-center py-16 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
          <FileText className="h-6 w-6 text-muted-foreground" />
        </div>
        <h3 className="mt-4 text-lg font-semibold">No estimates yet</h3>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">
          Create your first estimate to start building professional proposals
          for your clients.
        </p>
        <Button asChild className="mt-6 gap-2">
          <Link href="/estimate/new">
            <Plus className="h-4 w-4" />
            New Estimate
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}
