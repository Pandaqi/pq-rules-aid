/**
 * Numbered steps: sibling lines that start with `1.`, `2.`, `3.` happen in that
 * order. They become a chain, so nothing downstream needs to know about lists.
 */

export interface StepLine {
  text: string;
  parent: StepLine | null;
  step?: number;
}

const NUMBERED = /^([1-9]\d?)\.\s+(\S.*)$/;

export interface StepChain<T> {
  previous: T;
  next: T;
}

/**
 * Strip the numbers and hang each step under the one before it. Only a run
 * that starts at 1 and has a 2 counts, so "3. Era" stays ordinary text.
 */
export function chainSteps<T extends StepLine>(lines: T[]): StepChain<T>[] {
  const siblings = new Map<StepLine | null, T[]>();
  for (const line of lines) {
    const list = siblings.get(line.parent) ?? [];
    list.push(line);
    siblings.set(line.parent, list);
  }

  const chains: StepChain<T>[] = [];
  for (const group of siblings.values()) {
    let run: { line: T; text: string }[] = [];
    const close = (): void => {
      if (run.length > 1) {
        run.forEach(({ line, text }, index) => {
          line.text = text;
          line.step = index + 1;
          if (index) {
            line.parent = run[index - 1].line;
            chains.push({ previous: run[index - 1].line, next: line });
          }
        });
      }
      run = [];
    };
    for (const line of group) {
      const match = NUMBERED.exec(line.text);
      const number = match ? Number(match[1]) : 0;
      if (number !== run.length + 1) close();
      if (match && number === run.length + 1) run.push({ line, text: match[2] });
    }
    close();
  }
  return chains;
}

/**
 * The lines inside one step that lead nowhere else. After any of them the
 * reader carries on with the next step.
 */
export function openEnds<T extends StepLine & { links: unknown[] }>(
  lines: T[],
  chain: StepChain<T>,
): T[] {
  const inside = (line: T): boolean => {
    for (let up = line.parent; up; up = up.parent) {
      if (up === chain.next) return false;
      if (up === chain.previous) return true;
    }
    return false;
  };
  const parents = new Set<StepLine>();
  for (const line of lines) if (line.parent) parents.add(line.parent);
  return lines.filter(
    (line) => line !== chain.next && inside(line) && !parents.has(line) && !line.links.length,
  );
}
