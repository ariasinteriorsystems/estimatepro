import { formatCurrency, formatDate } from "@/lib/utils";
import type { Estimate, LineItem, Profile } from "@/lib/types";

export function ProposalPreview({
  estimate,
  lineItems,
  profile,
  total,
}: {
  estimate: Estimate;
  lineItems: LineItem[];
  profile: Profile | null;
  total: number;
}) {
  return (
    <div className="rounded-lg border bg-white p-8 shadow-sm">
      <div className="flex items-start justify-between border-b pb-6">
        <div>
          {profile?.logo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={profile.logo_url}
              alt="Logo"
              className="mb-3 h-12 w-12 rounded object-contain"
            />
          ) : (
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded bg-primary/10 text-primary">
              <span className="text-lg font-bold">
                {(profile?.company_name || "Y")[0]}
              </span>
            </div>
          )}
          <h2 className="text-xl font-bold">
            {profile?.company_name || "Your Company"}
          </h2>
          {profile?.address && (
            <p className="text-sm text-muted-foreground">{profile.address}</p>
          )}
          {profile?.email && (
            <p className="text-sm text-muted-foreground">{profile.email}</p>
          )}
          {profile?.phone && (
            <p className="text-sm text-muted-foreground">{profile.phone}</p>
          )}
        </div>
        <div className="text-right">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            Proposal
          </p>
          <h1 className="mt-1 text-2xl font-bold">{estimate.project_name}</h1>
          <p className="text-sm text-muted-foreground">
            Date: {formatDate(estimate.updated_at)}
          </p>
          <p className="text-sm text-muted-foreground">
            Ref: {estimate.id.slice(0, 8).toUpperCase()}
          </p>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-6">
        <div>
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            Prepared for
          </p>
          <p className="mt-1 font-medium">{estimate.client_name || "—"}</p>
          {estimate.client_email && (
            <p className="text-sm text-muted-foreground">
              {estimate.client_email}
            </p>
          )}
          {estimate.client_phone && (
            <p className="text-sm text-muted-foreground">
              {estimate.client_phone}
            </p>
          )}
          {estimate.client_address && (
            <p className="text-sm text-muted-foreground">
              {estimate.client_address}
            </p>
          )}
        </div>
        <div>
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            Project
          </p>
          <p className="mt-1 font-medium">{estimate.project_name}</p>
        </div>
      </div>

      <div className="mt-8 overflow-hidden rounded-md border">
        <table className="w-full text-sm">
          <thead className="bg-muted/60">
            <tr className="text-left">
              <th className="px-3 py-2 font-medium">Trade</th>
              <th className="px-3 py-2 font-medium">Description</th>
              <th className="px-3 py-2 text-right font-medium">Qty</th>
              <th className="px-3 py-2 text-right font-medium">Unit</th>
              <th className="px-3 py-2 text-right font-medium">Unit price</th>
              <th className="px-3 py-2 text-right font-medium">Total</th>
            </tr>
          </thead>
          <tbody>
            {lineItems.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-3 py-4 text-center text-muted-foreground"
                >
                  No line items yet.
                </td>
              </tr>
            ) : (
              lineItems.map((item) => (
                <tr key={item.id} className="border-t">
                  <td className="px-3 py-2">{item.trade}</td>
                  <td className="px-3 py-2">{item.description}</td>
                  <td className="px-3 py-2 text-right tabular-nums">
                    {item.quantity}
                  </td>
                  <td className="px-3 py-2 text-right">{item.unit}</td>
                  <td className="px-3 py-2 text-right tabular-nums">
                    {formatCurrency(Number(item.unit_price))}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">
                    {formatCurrency(
                      Number(item.quantity) * Number(item.unit_price)
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
          <tfoot>
            <tr className="border-t bg-muted/40">
              <td colSpan={5} className="px-3 py-3 text-right font-semibold">
                Grand total
              </td>
              <td className="px-3 py-3 text-right text-base font-bold tabular-nums">
                {formatCurrency(total)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      {estimate.terms && (
        <div className="mt-8">
          <h3 className="text-sm font-semibold">Terms & conditions</h3>
          <p className="mt-2 whitespace-pre-line text-sm text-muted-foreground">
            {estimate.terms}
          </p>
        </div>
      )}
    </div>
  );
}
