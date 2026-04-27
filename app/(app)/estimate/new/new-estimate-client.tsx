"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  FileImage,
  FileText,
  Loader2,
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
import { createClient } from "@/lib/supabase/client";

interface UploadedFile {
  name: string;
  url: string;
  path: string;
  contentType: string;
}

const MOCK_LINE_ITEMS = [
  {
    trade: "Site Work",
    description: "Site preparation, demolition, and debris removal",
    quantity: 1,
    unit: "ls",
    unit_price: 4500,
  },
  {
    trade: "Foundation",
    description: "Concrete footings and stem walls",
    quantity: 240,
    unit: "lf",
    unit_price: 85,
  },
  {
    trade: "Framing",
    description: "Lumber package and labor for first-floor framing",
    quantity: 1,
    unit: "ls",
    unit_price: 28000,
  },
  {
    trade: "Roofing",
    description: "Architectural shingles, underlayment, and flashing",
    quantity: 22,
    unit: "sq",
    unit_price: 525,
  },
  {
    trade: "Electrical",
    description: "Rough and finish electrical, including panel upgrade",
    quantity: 1,
    unit: "ls",
    unit_price: 12500,
  },
  {
    trade: "Plumbing",
    description: "Rough and finish plumbing for two bathrooms and kitchen",
    quantity: 1,
    unit: "ls",
    unit_price: 14800,
  },
];

export function NewEstimateClient() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [projectName, setProjectName] = useState("");
  const [uploads, setUploads] = useState<UploadedFile[]>([]);
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analyzed, setAnalyzed] = useState(false);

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
    setAnalyzing(true);
    await new Promise((r) => setTimeout(r, 1200));
    setAnalyzing(false);
    setAnalyzed(true);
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
        project_name: projectName || "Untitled Project",
        plan_urls: uploads.map((u) => u.url),
      })
      .select()
      .single();

    if (insertError || !estimate) {
      setError(insertError?.message || "Failed to create estimate.");
      setCreating(false);
      return;
    }

    if (analyzed) {
      const rows = MOCK_LINE_ITEMS.map((item, idx) => ({
        ...item,
        estimate_id: estimate.id,
        sort_order: idx,
      }));
      await supabase.from("line_items").insert(rows);
    }

    router.push(`/estimate/${estimate.id}`);
  }

  return (
    <div className="container max-w-3xl py-10">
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
              We&apos;ll seed your estimate with smart line-item suggestions you
              can edit.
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
            {analyzed && (
              <div className="rounded-md border border-emerald-200 bg-emerald-50 p-4">
                <p className="text-sm font-medium text-emerald-900">
                  Found {MOCK_LINE_ITEMS.length} suggested line items
                </p>
                <p className="mt-1 text-sm text-emerald-700">
                  We&apos;ll add these to your estimate so you can review and
                  adjust them.
                </p>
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
