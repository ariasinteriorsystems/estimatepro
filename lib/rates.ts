export interface Rate {
  trade: string;
  unit: string;
  unit_price: number;
  description: string;
}

export const DEFAULT_RATES: Record<string, Rate> = {
  demolition: {
    trade: "Demolition",
    unit: "sq ft",
    unit_price: 5,
    description: "Demolition and debris removal",
  },
  framing: {
    trade: "Framing",
    unit: "sq ft",
    unit_price: 12,
    description: "Wood framing labor and material",
  },
  electrical: {
    trade: "Electrical",
    unit: "point",
    unit_price: 150,
    description: "Electrical rough and finish per point (outlet/switch/fixture)",
  },
  plumbing: {
    trade: "Plumbing",
    unit: "fixture",
    unit_price: 200,
    description: "Plumbing rough and finish per fixture",
  },
  drywall: {
    trade: "Drywall",
    unit: "sq ft",
    unit_price: 4,
    description: "Drywall hang, tape, and finish",
  },
  painting: {
    trade: "Painting",
    unit: "sq ft",
    unit_price: 3,
    description: "Interior painting, two coats",
  },
  flooring: {
    trade: "Flooring",
    unit: "sq ft",
    unit_price: 8,
    description: "Flooring material and labor",
  },
  tile: {
    trade: "Tile",
    unit: "sq ft",
    unit_price: 15,
    description: "Tile installation, material and labor",
  },
  cabinets: {
    trade: "Cabinets",
    unit: "lf",
    unit_price: 300,
    description: "Cabinetry per linear foot",
  },
  countertops: {
    trade: "Countertops",
    unit: "sq ft",
    unit_price: 75,
    description: "Countertops material and install",
  },
};

export type RateKey = keyof typeof DEFAULT_RATES;

export interface SuggestedLineItem {
  trade: string;
  description: string;
  quantity: number;
  unit: string;
  unit_price: number;
  rate_key?: RateKey | string;
}

export interface ExtractedQuantity {
  rate_key: string;
  quantity: number;
  description?: string;
}

export function applyRates(
  extracted: ExtractedQuantity[],
  overrides: Partial<Record<string, Partial<Rate>>> = {}
): SuggestedLineItem[] {
  const result: SuggestedLineItem[] = [];
  for (const item of extracted) {
    const base = DEFAULT_RATES[item.rate_key];
    if (!base) continue;
    const override = overrides[item.rate_key] ?? {};
    result.push({
      trade: override.trade ?? base.trade,
      description: item.description ?? override.description ?? base.description,
      quantity: item.quantity,
      unit: override.unit ?? base.unit,
      unit_price: override.unit_price ?? base.unit_price,
      rate_key: item.rate_key,
    });
  }
  return result;
}
