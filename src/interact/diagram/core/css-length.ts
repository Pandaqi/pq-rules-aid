/**
 * A theme token as a pixel number. Custom properties arrive as authored, so a
 * host that maps them to its own scale can hand us `rem` or `em` lengths.
 */
export function cssPixels(raw: string, em = 16): number | undefined {
  const value = parseFloat(raw);
  if (!Number.isFinite(value)) return undefined;
  const unit = raw.trim();
  if (unit.endsWith("rem")) return value * 16;
  if (unit.endsWith("em")) return value * em;
  return value;
}
