import Link from "next/link";
import {
  ArrowRight,
  Calculator,
  FileText,
  Hammer,
  ShieldCheck,
  Sparkles,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { SiteLogo } from "@/components/site-logo";

const features = [
  {
    icon: Upload,
    title: "Upload your plans",
    description:
      "Drop in PDFs or images of your blueprints — we keep everything organized per project.",
  },
  {
    icon: Sparkles,
    title: "AI-assisted takeoffs",
    description:
      "Jumpstart your estimate with smart line-item suggestions you can edit and refine.",
  },
  {
    icon: Calculator,
    title: "Live cost calculator",
    description:
      "Add quantities, units, and prices. Subtotals and grand totals update instantly.",
  },
  {
    icon: FileText,
    title: "Branded proposals",
    description:
      "One click turns your estimate into a polished proposal with your company branding.",
  },
  {
    icon: ShieldCheck,
    title: "Client e-acceptance",
    description:
      "Share a secure link. Clients can view and accept the proposal — no account required.",
  },
  {
    icon: Hammer,
    title: "Built for the trades",
    description:
      "Designed for GCs, remodelers, and specialty contractors who hate spreadsheets.",
  },
];

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-background to-muted/40">
      <header className="border-b bg-background/80 backdrop-blur">
        <div className="container flex h-16 items-center justify-between">
          <SiteLogo />
          <nav className="flex items-center gap-2">
            <Button asChild variant="ghost">
              <Link href="/login">Log in</Link>
            </Button>
            <Button asChild>
              <Link href="/signup">Get Started</Link>
            </Button>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <section className="container py-20 lg:py-28">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border bg-background px-3 py-1 text-xs font-medium text-muted-foreground">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              Estimates and proposals, finally simple
            </span>
            <h1 className="mt-6 text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
              Win more bids with{" "}
              <span className="bg-gradient-to-r from-primary to-blue-600 bg-clip-text text-transparent">
                professional estimates
              </span>
            </h1>
            <p className="mt-6 text-lg text-muted-foreground">
              EstimatePro helps construction contractors build accurate
              estimates and beautiful client proposals in minutes — not days.
              Stop juggling spreadsheets and start sending proposals that close.
            </p>
            <div className="mt-10 flex items-center justify-center gap-4">
              <Button asChild size="lg" className="gap-2">
                <Link href="/signup">
                  Get Started Free
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/login">I already have an account</Link>
              </Button>
            </div>
            <p className="mt-4 text-sm text-muted-foreground">
              No credit card required. Set up in under 60 seconds.
            </p>
          </div>
        </section>

        <section className="container pb-24">
          <div className="mx-auto mb-12 max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Everything you need from takeoff to acceptance
            </h2>
            <p className="mt-4 text-muted-foreground">
              A modern toolkit replacing the patchwork of PDFs, spreadsheets,
              and email threads you use today.
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <div
                key={feature.title}
                className="rounded-xl border bg-card p-6 shadow-sm transition hover:shadow-md"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <feature.icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-lg font-semibold">{feature.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="border-y bg-muted/40 py-16">
          <div className="container text-center">
            <h2 className="text-3xl font-bold tracking-tight">
              Ready to build your next estimate?
            </h2>
            <p className="mt-3 text-muted-foreground">
              Create your account and send your first proposal today.
            </p>
            <Button asChild size="lg" className="mt-8 gap-2">
              <Link href="/signup">
                Start free
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </section>
      </main>

      <footer className="border-t bg-background">
        <div className="container flex flex-col items-center justify-between gap-4 py-8 text-sm text-muted-foreground sm:flex-row">
          <SiteLogo className="text-base" />
          <p>© {new Date().getFullYear()} EstimatePro. All rights reserved.</p>
          <div className="flex gap-4">
            <Link href="/login" className="hover:text-foreground">
              Log in
            </Link>
            <Link href="/signup" className="hover:text-foreground">
              Sign up
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
