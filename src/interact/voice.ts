/** Small duck-typed wrapper around the Web Speech API. */

interface SpeechUtteranceLike {
  text: string;
  lang: string;
  rate: number;
}

interface SpeechSynthesisLike {
  speak(utterance: SpeechUtteranceLike): void;
  cancel(): void;
}

type SpeechUtteranceConstructor = new (text?: string) => SpeechUtteranceLike;

interface SpeechWindow {
  speechSynthesis?: SpeechSynthesisLike;
  SpeechSynthesisUtterance?: SpeechUtteranceConstructor;
}

const SPEECH_LOCALES: Record<string, string> = {
  en: "en-US",
  de: "de-DE",
  es: "es-ES",
  fr: "fr-FR",
  it: "it-IT",
  nl: "nl-NL",
  pt: "pt-PT",
  id: "id-ID",
  tr: "tr-TR",
  vi: "vi-VN",
  pl: "pl-PL",
  ja: "ja-JP",
  zh: "zh-CN",
  ko: "ko-KR",
};

/** A BCP 47 voice tag for a shipped interface code. */
export function speechLocale(locale: string): string {
  const code = locale.split("-")[0].toLowerCase();
  return SPEECH_LOCALES[code] ?? locale;
}

/**
 * Speaks one short line at a time. The wrapper never throws when speech is
 * missing, blocked by the browser, or cancelled by the reader.
 */
export class VoiceSpeaker {
  private readonly synth?: SpeechSynthesisLike;
  private readonly Utterance?: SpeechUtteranceConstructor;
  private enabled = false;
  private locale = "en";

  constructor(view?: unknown) {
    const source = (view ?? globalThis) as SpeechWindow;
    const synth = source?.speechSynthesis;
    const Utterance = source?.SpeechSynthesisUtterance;
    if (synth && typeof synth.speak === "function" && typeof synth.cancel === "function") {
      this.synth = synth;
    }
    if (typeof Utterance === "function") this.Utterance = Utterance;
  }

  get available(): boolean {
    return !!this.synth && !!this.Utterance;
  }

  get isEnabled(): boolean {
    return this.enabled;
  }

  setEnabled(enabled: boolean): void {
    const next = enabled === true;
    if (next === this.enabled) return;
    this.enabled = next;
    if (!next) this.stop();
  }

  setLocale(locale: string): void {
    this.locale = locale || "en";
  }

  /** Return true when an utterance was passed to the browser. */
  speak(text: string): boolean {
    if (!this.enabled || !this.available) return false;
    const clean = text.replace(/\s+/g, " ").trim();
    if (!clean) return false;
    try {
      this.synth!.cancel();
      const utterance = new this.Utterance!(clean);
      utterance.lang = speechLocale(this.locale);
      utterance.rate = 1;
      this.synth!.speak(utterance);
      return true;
    } catch {
      return false;
    }
  }

  stop(): void {
    try {
      this.synth?.cancel();
    } catch {
      // Speech can be blocked before a user gesture; that is never an error.
    }
  }

  destroy(): void {
    this.enabled = false;
    this.stop();
  }
}
