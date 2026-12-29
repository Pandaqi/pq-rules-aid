export interface ThemeSource
{
    readonly texts: readonly string[];
    readonly folders: readonly string[];
    readonly files: readonly string[];
}

export interface PlayTheme
{
    readonly source: ThemeSource;
    readonly url?: (path:string) => string;
}

export interface Dressed
{
    readonly css: string;
    readonly attributes: Readonly<Record<string,string>>;
    readonly sheets: readonly string[];
    readonly things: readonly string[];
}

export function dress(source:ThemeSource|null, url:(path:string) => string, selector:string): Dressed;
export function problems(source:ThemeSource|null): readonly unknown[];
export function readTheme(value:string, read:(path:string) => Promise<string|null>, root?:string): Promise<ThemeSource|null>;
export function loadTheme(value:string, base:string, read:(path:string) => Promise<string|null>): Promise<PlayTheme|null>;
export function wearOn(root:Element, prefix:string, dress:(selector:string) => Dressed): () => void;
export const STAMP: string;
