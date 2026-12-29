const VALUED = /^(INPUT|TEXTAREA|SELECT)$/;

const keyOf = (node: ChildNode, i: number) =>
  `${node.nodeName}:${(node as Element).getAttribute?.("data-key") ?? i}`;

function attributes(old: Element, next: Element) {
  const skip = (name: string) => name === "open";
  for (const { name } of [...old.attributes])
    if (!skip(name) && !next.hasAttribute(name)) old.removeAttribute(name);
  for (const { name, value } of [...next.attributes])
    if (!skip(name) && old.getAttribute(name) !== value) old.setAttribute(name, value);
}

export function morph(old: Element, next: Element): void {
  const before = new Map([...old.childNodes].map((node, i) => [keyOf(node, i), node]));
  [...next.childNodes].forEach((fresh, i) => {
    const key = keyOf(fresh, i);
    const found = before.get(key);
    before.delete(key);
    const here = found ?? fresh;
    if (old.childNodes[i] !== here) old.insertBefore(here, old.childNodes[i] ?? null);
    if (!found) return;
    if (found.nodeType !== 1) {
      if (found.textContent !== fresh.textContent) found.textContent = fresh.textContent;
      return;
    }
    const element = found as HTMLInputElement;
    attributes(element, fresh as Element);
    if (element.nodeName !== "TEXTAREA") morph(element, fresh as Element);
    const value = (fresh as HTMLInputElement).value;
    if (VALUED.test(element.nodeName) && element.value !== value) element.value = value;
  });
  for (const gone of before.values()) gone.remove();
}
