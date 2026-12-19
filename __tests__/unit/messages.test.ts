import { describe, expect, it } from "vitest";
import en from "@/i18n/messages/en.json";
import id from "@/i18n/messages/id.json";

/** Every message as "path.to.key" → text. */
function flatten(messages: object, prefix = ""): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(messages).flatMap(([key, value]) =>
      typeof value === "object" && value !== null
        ? Object.entries(flatten(value, `${prefix}${key}.`))
        : [[`${prefix}${key}`, value]],
    ),
  );
}

describe("message files", () => {
  const english = flatten(en);
  const indonesian = flatten(id);

  it("have the same keys in English and Indonesian", () => {
    expect(Object.keys(indonesian).sort()).toEqual(Object.keys(english).sort());
  });

  it("have no empty strings", () => {
    for (const [key, text] of Object.entries({ ...english, ...indonesian })) {
      expect(typeof text === "string" && text.trim().length > 0, key).toBe(
        true,
      );
    }
  });

  it("use the same placeholders in both languages", () => {
    const placeholders = (text: unknown) =>
      [...String(text).matchAll(/\{(\w+)/g)].map((m) => m[1]).sort();
    for (const key of Object.keys(english)) {
      expect(placeholders(indonesian[key]), key).toEqual(
        placeholders(english[key]),
      );
    }
  });
});
