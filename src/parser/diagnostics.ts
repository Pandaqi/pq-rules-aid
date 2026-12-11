import type { Diagnostic, DiagnosticCode, NodeId } from "../model/types";
import { en } from "../i18n/messages/en";
import { formatMessage } from "../i18n/format";

export function createDiagnostic(
  code: DiagnosticCode,
  line: number,
  column: number,
  params?: Record<string, string | number>,
  nodeId?: NodeId,
): Diagnostic {
  const template = en.codes[code] ?? code;
  const diagnostic: Diagnostic = {
    severity: code.startsWith("E_") ? "error" : "warning",
    code,
    message: formatMessage(template, params),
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
