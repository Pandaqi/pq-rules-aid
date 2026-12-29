import { resolveTheme, THINGS, toCss } from "../../../vendor/wayward-syntax/src/entries/theme.ts";
import { colourMap, declarations, lines, wearAttributes, wearCss } from "../../../vendor/wayward-syntax/src/entries/theme-web.ts";
import neutralFont from "../../../vendor/wayward-syntax/src/modules/theme/neutral/neutral-font.css" with { type: "text" };

export { loadTheme, readTheme, wearOn } from "../../../vendor/wayward-syntax/src/entries/theme-load.ts";

const TREE_LOOK = {
    tool: "rules-aid",
    wears: {
        title: "the heading of a panel",
        panel: "a step",
        button: "a toolbar button",
        choice: "a question",
        field: "a setting",
        picture: "a picture in a step",
        tip: "a notice",
        label: "the text on an arrow",
        bar: "the toolbar",
        line: "an arrow",
    },
};

const resolve = (source, display) => resolveTheme(source ? [...source.texts] : [], {
    look: TREE_LOOK,
    folders: source ? [...source.folders] : [],
    display,
});

export const problems = (source) => resolve(source, "light").problems;

const wearer = (root) => ({
    root,
    states: {},
    icons: {},
    cover: ".pq-no-cover",
    confetti: ".pq-no-confetti",
    base: "--w-surface:var(--pq-tree-panel-bg);--w-ink:var(--pq-tree-panel-ink);--w-line:var(--pq-tree-panel-border);--w-accent:var(--pq-tree-accent);--w-accent-ink:var(--pq-tree-on-accent);--w-good:var(--pq-tree-success);--w-heading:var(--pq-tree-font-heading);--w-title-margin:0",
});

const fontFaces = (theme, url) => toCss(theme, url).split("\n").filter((line) => line.startsWith("@font-face"));

export const dress = (source, url, selector) =>
{
    const light = resolve(source, "light");
    const dark = resolve(source, "dark");
    const contrast = resolve(source, "high-contrast");
    const print = resolve(source, "print");
    const root = selector;
    const inside = (ancestor) => `${ancestor} ${root}`;
    const colours = (theme) => lines(colourMap(theme, theme, url));
    const rules = [
        ...(source ? fontFaces(light, url) : [neutralFont]),
        `${root}{color-scheme:light dark;${lines(declarations(light, url))}${lines(colourMap(light, dark, url))}}`,
        `${inside(':root[data-display-mode="light"]')},${inside(".display-mode-light")}{color-scheme:light}`,
        `${inside(':root[data-display-mode="dark"]')},${inside(".display-mode-dark")}{color-scheme:dark}`,
        `${inside(".display-mode-contrast")}{${colours(contrast)}}`,
        wearCss(light, wearer(root), url),
        `@media print{${root},${inside(".display-mode-contrast")},${inside(".display-mode-dark")}{${colours(print)}color-scheme:light}}`,
    ];
    return {
        css: rules.filter(Boolean).join("\n"),
        attributes: { ...wearAttributes(light), "data-themed": "on" },
        sheets: light.css ? [url(light.css)] : [],
        things: THINGS,
    };
};
