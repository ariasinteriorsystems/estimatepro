"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  FileImage,
  FileText,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { createClient } from "@/lib/supabase/client";
import { formatCurrency } from "@/lib/utils";
import type { SuggestedLineItem } from "@/lib/rates";

interface UploadedFile {
  name: string;
  url: string;
  path: string;
  contentType: string;
}

interface AnalysisResult {
  project_type: string;
  rooms: string[];
  trades: string[];
  key_specs: string[];
  notes: string;
  suggested_line_items: SuggestedLineItem[];
}

export function NewEstimateClient() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [projectName, setProjectName] = useState("");
  const [uploads, setUploads] = useState<UploadedFile[]>([]);
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [editableItems, setEditableItems] = useState<SuggestedLineItem[]>([]);

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setError(null);
    setUploading(true);

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setError("You must be signed in to upload.");
      setUploading(false);
      return;
    }

    const next: UploadedFile[] = [];
    for (const file of Array.from(files)) {
      const path = `${user.id}/${Date.now()}-${file.name.replace(/[^\w.-]/g, "_")}`;
      const { error: uploadError } = await supabase.storage
        .from("plans")
        .upload(path, file, { contentType: file.type, upsert: false });
      if (uploadError) {
        setError(uploadError.message);
        setUploading(false);
        return;
      }
      const { data: pub } = supabase.storage.from("plans").getPublicUrl(path);
      next.push({
        name: file.name,
        url: pub.publicUrl,
        path,
        contentType: file.type,
      });
    }

    setUploads((prev) => [...prev, ...next]);
    setUploading(false);
  }

  async function removeUpload(file: UploadedFile) {
    const supabase = createClient();
    await supabase.storage.from("plans").remove([file.path]);
    setUploads((prev) => prev.filter((f) => f.path !== file.path));
  }

  async function analyzePlans() {
    setError(null);
    setAnalyzing(true);
    setAnalysis(null);
    setEditableItems([]);
    try {
      const res = await fetch("/api/analyze-plans", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ plan_urls: uploads.map((u) => u.url) }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to analyze plans.");
        return;
      }
      setAnalysis(data as AnalysisResult);
      setEditableItems(data.suggested_line_items ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to analyze plans.");
    } finally {
      setAnalyzing(false);
    }
  }

  function updateItem(idx: number, patch: Partial<SuggestedLineItem>) {
    setEditableItems((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, ...patch } : item))
    );
  }

  function removeItem(idx: number) {
    setEditableItems((prev) => prev.filter((_, i) => i !== idx));
  }

  function addItem() {
    setEditableItems((prev) => [
      ...prev,
      { trade: "", description: "", quantity: 1, unit: "ea", unit_price: 0 },
    ]);
  }

  async function createEstimate() {
    setError(null);
    setCreating(true);

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setError("You must be signed in.");
      setCreating(false);
      return;
    }

    const { data: estimate, error: insertError } = await supabase
      .from("estimates")
      .insert({
        user_id: user.id,
        project_name: projectName || analysis?.project_type || "Untitled Project",
        plan_urls: JSON.stringify(uploads.map((u) => u.url)),
      })
      .select()
      .single();

    if (insertError || !estimate) {
      setError(insertError?.message || "Failed to create estimate.");
      setCreating(false);
      return;
    }

    if (editableItems.length > 0) {
      const rows = editableItems.map((item, idx) => ({
        estimate_id: estimate.id,
        trade: item.trade,
        description: item.description,
        quantity: Number(item.quantity) || 0,
        unit: item.unit,
        unit_price: Number(item.unit_price) || 0,
        sort_order: idx,
      }));
      await supabase.from("line_items").insert(rows);
    }

    router.push(`/estimate/${estimate.id}`);
  }

  const total = editableItems.reduce(
    (sum, item) => sum + Number(item.quantity) * Number(item.unit_price),
    0
  );

  return (
    <div className="container max-w-4xl py-10">
      <Button asChild variant="ghost" size="sm" className="mb-4 gap-2">
        <Link href="/dashboard">
          <ArrowLeft className="h-4 w-4" />
          Back to dashboard
        </Link>
      </Button>

      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">New estimate</h1>
        <p className="text-muted-foreground">
          Upload your plans and we&apos;ll help you build the estimate.
        </p>
      </div>

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Project details</CardTitle>
            <CardDescription>Give your project a name.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <Label htmlFor="project-name">Project name</Label>
              <Input
                id="project-name"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                placeholder="e.g. Henderson kitchen remodel"
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Upload plans</CardTitle>
            <CardDescription>
              PDFs or images of blueprints, sketches, or scopes.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="flex w-full flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-input bg-muted/30 px-6 py-10 text-center transition hover:border-primary/50 hover:bg-muted/50 disabled:opacity-60"
            >
              {uploading ? (
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              ) : (
                <Upload className="h-6 w-6 text-muted-foreground" />
              )}
              <span className="text-sm font-medium">
                {uploading ? "Uploading…" : "Click to upload files"}
              </span>
              <span className="text-xs text-muted-foreground">
                PDF, PNG, or JPG up to 25MB each
              </span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="application/pdf,image/*"
              className="hidden"
              onChange={(e) => handleFiles(e.target.files)}
            />

            {uploads.length > 0 && (
              <ul className="space-y-2">
                {uploads.map((file) => (
                  <li
                    key={file.path}
                    className="flex items-center justify-between gap-3 rounded-md border bg-card p-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      {file.contentType.startsWith("image/") ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={file.url}
                          alt={file.name}
                          className="h-12 w-12 rounded object-cover"
                        />
                      ) : file.contentType === "application/pdf" ? (
                        <span className="flex h-12 w-12 items-center justify-center rounded bg-red-50 text-red-600">
                          <FileText className="h-6 w-6" />
                        </span>
                      ) : (
                        <span className="flex h-12 w-12 items-center justify-center rounded bg-muted">
                          <FileImage className="h-6 w-6 text-muted-foreground" />
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                          {file.name}
                        </p>
                        <a
                          href={file.url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs text-muted-foreground hover:text-primary"
                        >
                          Open preview
                        </a>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeUpload(file)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Analyze plans</CardTitle>
            <CardDescription>
              Claude reads your plans and seeds line-item suggestions using
              default LA County rates. Edit anything before creating the
              estimate.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button
              type="button"
              variant="outline"
              className="gap-2"
              onClick={analyzePlans}
              disabled={uploads.length === 0 || analyzing}
            >
              {analyzing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              {analyzing ? "Analyzing…" : "Analyze Plans"}
            </Button>

            {analysis && (
              <div className="space-y-4 rounded-md border bg-card p-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  {analysis.project_type && (
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                        Project type
                      </p>
                      <p className="text-sm">{analysis.project_type}</p>
                    </div>
                  )}
                  {analysis.rooms.length > 0 && (
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                        Rooms / areas
                      </p>
                      <p className="text-sm">{analysis.rooms.join(", ")}</p>
                    </div>
                  )}
                  {analysis.trades.length > 0 && (
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                        Trades
                      </p>
                      <p className="text-sm">{analysis.trades.join(", ")}</p>
                    </div>
                  )}
                  {analysis.key_specs.length > 0 && (
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                        Key specs
                      </p>
                      <ul className="list-disc pl-5 text-sm">
                        {analysis.key_specs.map((spec, i) => (
                          <li key={i}>{spec}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
                {analysis.notes && (
                  <p className="text-sm text-muted-foreground">
                    <span className="font-medium">Notes:</span> {analysis.notes}
                  </p>
                )}
              </div>
            )}

            {analysis && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium">
                    Suggested line items ({editableItems.length})
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addItem}
                    className="gap-2"
                  >
                    <Plus className="h-4 w-4" />
                    Add row
                  </Button>
                </div>
                {editableItems.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-[120px]">Trade</TableHead>
                        <TableHead>Description</TableHead>
                        <TableHead className="w-[80px]">Qty</TableHead>
                        <TableHead className="w-[80px]">Unit</TableHead>
                        <TableHead className="w-[100px]">Unit price</TableHead>
                        <TableHead className="w-[100px] text-right">
                          Total
                        </TableHead>
                        <TableHead className="w-[40px]" />
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {editableItems.map((item, idx) => {
                        const lineTotal =
                          Number(item.quantity) * Number(item.unit_price);
                        return (
                          <TableRow key={idx}>
                            <TableCell>
                              <Input
                                value={item.trade}
                                onChange={(e) =>
                                  updateItem(idx, { trade: e.target.value })
                                }
                                className="h-9"
                              />
                            </TableCell>
                            <TableCell>
                              <Input
                                value={item.description}
                                onChange={(e) =>
                                  updateItem(idx, {
                                    description: e.target.value,
                                  })
                                }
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
                                  updateItem(idx, {
                                    quantity:
                                      e.target.value === ""
                                        ? 0
                                        : Number(e.target.value),
                                  })
                                }
                                className="h-9"
                              />
                            </TableCell>
                            <TableCell>
                              <Input
                                value={item.unit}
                                onChange={(e) =>
                                  updateItem(idx, { unit: e.target.value })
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
                                  updateItem(idx, {
                                    unit_price:
                                      e.target.value === ""
                                        ? 0
                                        : Number(e.target.value),
                                  })
                                }
                                className="h-9"
                              />
                            </TableCell>
                            <TableCell className="text-right font-medium tabular-nums">
                              {formatCurrency(lineTotal)}
                            </TableCell>
                            <TableCell>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => removeItem(idx)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                ) : (
                  <p className="rounded-md border border-dashed p-4 text-sm text-muted-foreground">
                    Claude didn&apos;t extract any quantities it could price.
                    Add rows manually or skip ahead — you can edit everything
                    after creating the estimate.
                  </p>
                )}
                {editableItems.length > 0 && (
                  <div className="flex justify-end pr-12 text-sm">
                    <span className="font-medium">
                      Estimated total: {formatCurrency(total)}
                    </span>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {error && (
          <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        )}

        <div className="flex justify-end">
          <Button
            onClick={createEstimate}
            disabled={creating}
            size="lg"
            className="gap-2"
          >
            {creating && <Loader2 className="h-4 w-4 animate-spin" />}
            Create estimate
          </Button>
        </div>
      </div>
    </div>
  );
}
