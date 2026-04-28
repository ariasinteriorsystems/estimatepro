"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  FileText,
  Loader2,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { createClient } from "@/lib/supabase/client";
import { cn, formatCurrency } from "@/lib/utils";
import type { Estimate, LineItem } from "@/lib/types";
import { PlansChat } from "@/components/plans-chat";

type EditableLineItem = Omit<LineItem, "id" | "estimate_id"> & {
  id: string;
  estimate_id: string;
  isNew?: boolean;
};

function uid() {
  return Math.random().toString(36).slice(2);
}

function emptyRow(estimateId: string, sortOrder: number): EditableLineItem {
  return {
    id: `tmp-${uid()}`,
    estimate_id: estimateId,
    trade: "",
    description: "",
    quantity: 1,
    unit: "ea",
    unit_price: 0,
    sort_order: sortOrder,
    isNew: true,
  };
}

export function EstimateEditor({
  estimate,
  initialLineItems,
}: {
  estimate: Estimate;
  initialLineItems: LineItem[];
}) {
  const router = useRouter();
  const [projectName, setProjectName] = useState(estimate.project_name);
  const [clientName, setClientName] = useState(estimate.client_name ?? "");
  const [clientEmail, setClientEmail] = useState(estimate.client_email ?? "");
  const [clientPhone, setClientPhone] = useState(estimate.client_phone ?? "");
  const [clientAddress, setClientAddress] = useState(
    estimate.client_address ?? ""
  );
  const [items, setItems] = useState<EditableLineItem[]>(
    initialLineItems.length > 0
      ? initialLineItems.map((i) => ({ ...i }))
      : [emptyRow(estimate.id, 0)]
  );
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);

  const total = useMemo(
    () =>
      items.reduce(
        (sum, item) => sum + Number(item.quantity) * Number(item.unit_price),
        0
      ),
    [items]
  );

  function updateItem(id: string, patch: Partial<EditableLineItem>) {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  }

  function addRow() {
    setItems((prev) => [...prev, emptyRow(estimate.id, prev.length)]);
  }

  function removeRow(id: string) {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }

  async function save() {
    setError(null);
    setSaving(true);
    const supabase = createClient();

    const { error: updateError } = await supabase
      .from("estimates")
      .update({
        project_name: projectName || "Untitled Project",
        client_name: clientName || null,
        client_email: clientEmail || null,
        client_phone: clientPhone || null,
        client_address: clientAddress || null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", estimate.id);

    if (updateError) {
      setError(updateError.message);
      setSaving(false);
      return;
    }

    // Replace all line items: simplest approach for an MVP editor.
    await supabase.from("line_items").delete().eq("estimate_id", estimate.id);

    const rows = items
      .filter(
        (i) =>
          i.trade.trim() ||
          i.description.trim() ||
          Number(i.quantity) !== 0 ||
          Number(i.unit_price) !== 0
      )
      .map((i, idx) => ({
        estimate_id: estimate.id,
        trade: i.trade,
        description: i.description,
        quantity: Number(i.quantity) || 0,
        unit: i.unit,
        unit_price: Number(i.unit_price) || 0,
        sort_order: idx,
      }));

    if (rows.length > 0) {
      const { error: insertError } = await supabase
        .from("line_items")
        .insert(rows);
      if (insertError) {
        setError(insertError.message);
        setSaving(false);
        return;
      }
    }

    setSaving(false);
    setSavedAt(new Date());
    router.refresh();
  }

  return (
    <div className="container max-w-6xl py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Button asChild variant="ghost" size="sm" className="gap-2">
          <Link href="/dashboard">
            <ArrowLeft className="h-4 w-4" />
            Back to dashboard
          </Link>
        </Button>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary" className="capitalize">
            {estimate.status}
          </Badge>
          <Button onClick={save} disabled={saving} className="gap-2">
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            Save draft
          </Button>
          <Button asChild variant="outline" className="gap-2">
            <Link href={`/estimate/${estimate.id}/proposal`}>
              <FileText className="h-4 w-4" />
              Proposal
            </Link>
          </Button>
        </div>
      </div>

      {savedAt && (
        <p className="mb-4 inline-flex items-center gap-2 rounded-md bg-emerald-50 px-3 py-1.5 text-sm text-emerald-700">
          <CheckCircle2 className="h-4 w-4" />
          Saved at {savedAt.toLocaleTimeString()}
        </p>
      )}
      {error && (
        <p className="mb-4 rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-lg">Project & Client</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="project">Project name</Label>
              <Input
                id="project"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cname">Client name</Label>
              <Input
                id="cname"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="John Smith"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cemail">Client email</Label>
              <Input
                id="cemail"
                type="email"
                value={clientEmail}
                onChange={(e) => setClientEmail(e.target.value)}
                placeholder="client@email.com"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cphone">Client phone</Label>
              <Input
                id="cphone"
                value={clientPhone}
                onChange={(e) => setClientPhone(e.target.value)}
                placeholder="(555) 555-5555"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="caddr">Project address</Label>
              <Input
                id="caddr"
                value={clientAddress}
                onChange={(e) => setClientAddress(e.target.value)}
                placeholder="123 Main St, City, ST"
              />
            </div>

            {((typeof estimate.plan_urls === "string" ? JSON.parse(estimate.plan_urls || "[]") : estimate.plan_urls) || []).length > 0 && (
              <div className="space-y-2 pt-2">
                <Label>Uploaded plans</Label>
                <ul className="space-y-1">
                  {((typeof estimate.plan_urls === "string" ? JSON.parse(estimate.plan_urls || "[]") : estimate.plan_urls) || []).map((url: string) => (
                    <li key={url}>
                      <a
                        href={url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 text-sm text-primary hover:underline"
                      >
                        <FileText className="h-4 w-4" />
                        {url.split("/").pop()}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">Line items</CardTitle>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addRow}
                className="gap-2"
              >
                <Plus className="h-4 w-4" />
                Add row
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[140px]">Trade</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead className="w-[80px]">Qty</TableHead>
                  <TableHead className="w-[80px]">Unit</TableHead>
                  <TableHead className="w-[120px]">Unit price</TableHead>
                  <TableHead className="w-[120px] text-right">Total</TableHead>
                  <TableHead className="w-[40px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item) => {
                  const lineTotal =
                    Number(item.quantity) * Number(item.unit_price);
                  return (
                    <TableRow key={item.id}>
                      <TableCell>
                        <Input
                          value={item.trade}
                          onChange={(e) =>
                            updateItem(item.id, { trade: e.target.value })
                          }
                          placeholder="Trade"
                          className="h-9"
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          value={item.description}
                          onChange={(e) =>
                            updateItem(item.id, {
                              description: e.target.value,
                            })
                          }
                          placeholder="Description"
                          className="h-9"
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          value={item.quantity}
                          onChange={(e) =>
                            updateItem(item.id, {
                              quantity: e.target.value === "" ? 0 : Number(e.target.value),
                            })
                          }
                          className="h-9"
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          value={item.unit}
                          onChange={(e) =>
                            updateItem(item.id, { unit: e.target.value })
                          }
                          className="h-9"
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          value={item.unit_price}
                          onChange={(e) =>
                            updateItem(item.id, {
                              unit_price:
                                e.target.value === "" ? 0 : Number(e.target.value),
                            })
                          }
                          className="h-9"
                        />
                      </TableCell>
                      <TableCell
                        className={cn(
                          "text-right font-medium tabular-nums",
                          lineTotal === 0 && "text-muted-foreground"
                        )}
                      >
                        {formatCurrency(lineTotal)}
                      </TableCell>
                      <TableCell>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => removeRow(item.id)}
                          disabled={items.length === 1}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TableCell colSpan={5} className="text-right text-base">
                    Grand total
                  </TableCell>
                  <TableCell className="text-right text-base font-bold tabular-nums">
                    {formatCurrency(total)}
                  </TableCell>
                  <TableCell />
                </TableRow>
              </TableFooter>
            </Table>
          </CardContent>
        </Card>
      </div>

      <PlansChat planUrls={typeof estimate.plan_urls === "string" ? JSON.parse(estimate.plan_urls || "[]") : (estimate.plan_urls || [])} />
    </div>
  );
}
