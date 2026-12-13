import type { Diagnostic, DiagnosticCode, NodeId } from "../model/types";

/**
 * A diagnostic is data: a stable code, its parameters and a source position.
 * The message belongs to the interface language and is built at display time.
 */
export function createDiagnostic(
  code: DiagnosticCode,
  line: number,
  column: number,
  params?: Record<string, string | number>,
  nodeId?: NodeId,
): Diagnostic {
  const diagnostic: Diagnostic = {
    severity: code.startsWith("E_") ? "error" : "warning",
    code,
    line,
    column,
  };
  if (params) diagnostic.params = params;
  if (nodeId) diagnostic.nodeId = nodeId;
  return diagnostic;
}

export function pushDiagnostic(
  list: Diagnostic[],
  code: DiagnosticCode,
  line: number,
  column: number,
  params?: Record<string, string | number>,
  nodeId?: NodeId,
): void {
  list.push(createDiagnostic(code, line, column, params, nodeId));
}
