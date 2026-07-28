export type StatusBrandContext = {
  source: "brand-kit-api" | "bundled-conversion-2026";
  sourceQuality: string;
  colors: {
    primary: string;
    charcoal: string;
    grey: string;
    white: string;
  };
  typography: string;
  warning: string | null;
};

const fallback: StatusBrandContext = {
  source: "bundled-conversion-2026",
  sourceQuality: "controlled_fallback",
  colors: {
    primary: "#D11438",
    charcoal: "#242426",
    grey: "#77777B",
    white: "#FFFFFF",
  },
  typography: "Roboto",
  warning: "Brand Kit API was unavailable; the controlled bundled Conversion 2026 brand assets were used.",
};

function readColor(tokens: unknown, names: string[], fallbackColor: string) {
  if (!tokens || typeof tokens !== "object") return fallbackColor;
  const record = tokens as Record<string, unknown>;
  for (const name of names) {
    const value = record[name];
    if (typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value)) return value.toUpperCase();
    if (value && typeof value === "object") {
      const nested = value as Record<string, unknown>;
      const candidate = nested.hex || nested.value;
      if (typeof candidate === "string" && /^#[0-9a-f]{6}$/i.test(candidate)) return candidate.toUpperCase();
    }
  }
  return fallbackColor;
}

export async function getStatusBrandContext(): Promise<StatusBrandContext> {
  const base = process.env.BRAND_KIT_API_BASE_URL;
  const secret = process.env.BRAND_KIT_API_SECRET;
  if (!base || !secret) return fallback;

  try {
    const response = await fetch(new URL("/api/brand/guidelines", base).toString(), {
      headers: { Authorization: `Bearer ${secret}` },
      cache: "no-store",
      signal: AbortSignal.timeout(6_000),
    });
    if (!response.ok) throw new Error(`Brand Kit returned HTTP ${response.status}`);
    const body = await response.json() as {
      sourceQuality?: string;
      colorTokens?: unknown;
      typography?: unknown;
    };
    return {
      source: "brand-kit-api",
      sourceQuality: body.sourceQuality || "canonical_brand_standards",
      colors: {
        primary: readColor(body.colorTokens, ["conversion_red", "primary", "red"], fallback.colors.primary),
        charcoal: readColor(body.colorTokens, ["charcoal", "black", "dark"], fallback.colors.charcoal),
        grey: readColor(body.colorTokens, ["grey", "gray", "neutral"], fallback.colors.grey),
        white: readColor(body.colorTokens, ["white", "background"], fallback.colors.white),
      },
      typography: typeof body.typography === "string" && body.typography.trim()
        ? body.typography
        : "Roboto",
      warning: null,
    };
  } catch (error) {
    return {
      ...fallback,
      warning: `Brand Kit API could not be reached (${error instanceof Error ? error.message : "unknown error"}); the controlled bundled Conversion 2026 brand assets were used.`,
    };
  }
}
