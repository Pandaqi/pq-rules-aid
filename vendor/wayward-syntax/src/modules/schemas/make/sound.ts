import { keys } from "../../questions/keys.ts";
import { part, schema } from "../common.ts";

export const tune = schema(
  "tune",
  ".tune",
  { ...keys("number", "tempo", "Beats per minute"), ...keys("text", "key", "The key of the tune") },
  { "*": part("lines", {}, { many: true }) },
);

const track = {
  ...keys("text", "file track", "The * it works on"),
  ...keys("number", "volume", "How loud, from 0 to 1"),
  ...keys("list", "effects", "What is done to the sound"),
  ...keys("yesno", "on", "Whether the advice is used"),
};

export const song = schema("song", ".song", {}, { tracks: part("items", track) });

export const mix = schema("mix", ".mix", {}, { advice: part("items", track) });
