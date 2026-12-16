import { describe, expect, test } from "bun:test";
import { VoiceSpeaker, speechLocale } from "../../../src/interact/voice";

function fakeWindow() {
  const spoken: { text: string; lang: string; rate: number }[] = [];
  let cancelled = 0;
  const view = {
    speechSynthesis: {
      speak(utterance: { text: string; lang: string; rate: number }) {
        spoken.push(utterance);
      },
      cancel() {
        cancelled += 1;
      },
    },
    SpeechSynthesisUtterance: class {
      text: string;
      lang = "";
      rate = 1;
      constructor(text = "") {
        this.text = text;
      }
    },
  };
  return { view, spoken, cancelled: () => cancelled };
}

describe("voice callouts", () => {
  test("speech locale maps the shipped codes to BCP 47 tags", () => {
    expect(speechLocale("de")).toBe("de-DE");
    expect(speechLocale("ja-JP")).toBe("ja-JP");
    expect(speechLocale("unknown")).toBe("unknown");
  });

  test("does nothing when speech is missing or disabled", () => {
    const missing = new VoiceSpeaker({});
    expect(missing.available).toBe(false);
    expect(missing.speak("Start")).toBe(false);

    const fake = fakeWindow();
    const voice = new VoiceSpeaker(fake.view);
    expect(voice.speak("Start")).toBe(false);
    voice.setEnabled(true);
    expect(voice.speak("  Start\n  Next  ")).toBe(true);
    expect(fake.spoken).toEqual([{ text: "Start Next", lang: "en-US", rate: 1 }]);
  });

  test("uses the selected locale and cancels on disable and destroy", () => {
    const fake = fakeWindow();
    const voice = new VoiceSpeaker(fake.view);
    voice.setEnabled(true);
    voice.setLocale("nl");
    voice.speak("Wat wil je doen?");
    expect(fake.spoken.at(-1)?.lang).toBe("nl-NL");
    expect(fake.cancelled()).toBeGreaterThan(0);
    voice.setEnabled(false);
    const before = fake.cancelled();
    voice.speak("Silence");
    expect(fake.spoken).toHaveLength(1);
    voice.setEnabled(true);
    voice.destroy();
    expect(voice.isEnabled).toBe(false);
    expect(fake.cancelled()).toBeGreaterThan(before);
  });
});
