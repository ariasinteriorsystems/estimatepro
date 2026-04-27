import Link from "next/link";
import { HardHat } from "lucide-react";
import { cn } from "@/lib/utils";

export function SiteLogo({
  className,
  href = "/",
}: {
  className?: string;
  href?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "flex items-center gap-2 text-lg font-semibold tracking-tight",
        className
      )}
    >
      <span className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
        <HardHat className="h-4 w-4" />
      </span>
      <span>EstimatePro</span>
    </Link>
  );
}
