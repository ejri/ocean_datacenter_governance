/**
 * @deprecated Prefer regulatoryCatalog.REGULATORY_ROWS + Regulations page.
 * Legacy card shape for any remaining imports.
 */
import { REGULATORY_ROWS } from "./regulatoryCatalog";

export default REGULATORY_ROWS.map((r) => ({
  id: r.id,
  jurisdiction: r.jurisdictionLabel,
  law: r.instrument,
  citation: r.citations.length > 140 ? `${r.citations.slice(0, 137)}…` : r.citations,
  keyProvision: r.provisionSummary,
  enforceability: r.type === "BINDING" ? "Legally binding" : "Advisory guideline",
  gap: r.gap,
  sourceUrl: r.sourceUrl,
  thresholds: r.thresholds,
}));
