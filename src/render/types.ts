import type { Direction } from "../model/types";
import type { NodeBox, TextStyle } from "../layout/contract";
import type { Messages } from "../i18n/types";

export interface RenderOptions {
  /** Accessible name and <title>. Defaults to meta.title or the UI label. */
  title?: string;
  description?: string;
  /** Default true. */
  showStart?: boolean;
  /**
   * Custom shape path data by shape name. The path is drawn in node-local
   * coordinates: (0,0) is the top-left corner of the box.
   */
  shapes?: Record<string, (box: NodeBox) => string>;
  /** Custom icon tokens, drawn on the 24×24 grid. A token can also be an image URL. */
  icons?: Record<string, string | string[]>;
  theme?: string;
  messages?: Partial<Messages>;
  /** Test and iframe hook. Defaults to globalThis.document. */
  document?: Document;
  /** Must match the text style that the layout measured with. */
  textStyle?: TextStyle;
  mediaGap?: number;
  /** Corner radius for rounded shapes, before CSS overrides it. */
  radius?: number;
  /** Kinds the preset knows. Other kinds get pq-node--custom. */
  kinds?: string[];
  direction?: Direction;
}

export interface Metrics {
  style: TextStyle;
  mediaGap: number;
  radius: number;
  icons: Record<string, string[]>;
}
