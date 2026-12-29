export interface History {
  past: string[];
  future: string[];
}

const LIMIT = 200;

export const emptyHistory = (): History => ({ past: [], future: [] });

export function push(log: History, text: string): void {
  log.past.push(text);
  if (log.past.length > LIMIT) log.past.shift();
  log.future = [];
}

export function step(log: History, current: string, back: boolean): string | undefined {
  const [from, to] = back ? [log.past, log.future] : [log.future, log.past];
  const found = from.pop();
  if (found !== undefined) to.push(current);
  return found;
}
