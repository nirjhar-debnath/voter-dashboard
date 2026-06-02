import { GoogleGenAI, Type } from "@google/genai";
import type { Voter } from "./types";

export const DEFAULT_MODEL = "gemini-2.5-flash";

export const PROMPT =
  "This is one page of an Indian electoral roll (voter list) printed in Hindi. " +
  "Each voter entry is in its own box and contains a serial number, an EPIC/voter ID, " +
  "the voter's name, a relation (Father's Name / Husband's Name / Mother's Name) with the " +
  "relative's name, a house number, age, and gender. " +
  "Extract every voter entry on this page. Preserve the original Hindi (Devanagari) text exactly " +
  "for the *_hi fields, and provide an accurate Roman/English transliteration for the *_en fields. " +
  "Map relation labels: पिता=Father, पति=Husband, माता=Mother, otherwise Other. " +
  "Map gender: पुरुष=Male, महिला/स्त्री=Female, अन्य=Other. " +
  "If a field is missing or unreadable, use an empty string. Do not invent data. " +
  "Return only the structured JSON.";

const schema = {
  type: Type.OBJECT,
  properties: {
    voters: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          serial_no: { type: Type.STRING },
          voter_id: { type: Type.STRING },
          name_hi: { type: Type.STRING },
          name_en: { type: Type.STRING },
          relation_type: { type: Type.STRING },
          relative_name_hi: { type: Type.STRING },
          relative_name_en: { type: Type.STRING },
          house_no: { type: Type.STRING },
          age: { type: Type.STRING },
          gender: { type: Type.STRING },
        },
        required: [
          "serial_no", "voter_id", "name_hi", "name_en", "relation_type",
          "relative_name_hi", "relative_name_en", "house_no", "age", "gender",
        ],
        propertyOrdering: [
          "serial_no", "voter_id", "name_hi", "name_en", "relation_type",
          "relative_name_hi", "relative_name_en", "house_no", "age", "gender",
        ],
      },
    },
  },
  required: ["voters"],
};

const META_PROMPT =
  "These are the header/cover pages of an Indian electoral roll printed in Hindi. " +
  "Extract all available location and identification metadata as JSON with keys: " +
  "state, district, assembly_constituency_no, assembly_constituency_name, " +
  "parliamentary_constituency_name, part_no, polling_station_name, polling_station_address, " +
  "village_or_town, panchayat, tehsil, block, post_office, police_station, pincode, " +
  "revision_year, total_electors, and sections (array of area/mohalla names). " +
  "Give English transliteration for all names. Use an empty string for any missing field. " +
  "Return only the JSON object.";

export type RollMeta = Record<string, string | string[]>;

export async function extractMetadata(
  keys: string[],
  model: string,
  coverPagesB64: string[],
  maxRetries = 4
): Promise<RollMeta> {
  if (keys.length === 0) throw new Error("No GEMINI_API_KEY configured");
  let lastErr: unknown;
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    const key = keys[attempt % keys.length];
    try {
      const ai = new GoogleGenAI({ apiKey: key });
      const resp = await ai.models.generateContent({
        model,
        contents: [
          ...coverPagesB64.map((data) => ({ inlineData: { mimeType: "application/pdf", data } })),
          { text: META_PROMPT },
        ],
        config: { responseMimeType: "application/json", temperature: 0 },
      });
      return JSON.parse(resp.text ?? "{}");
    } catch (e) {
      lastErr = e;
      await sleep(1500 * (attempt + 1));
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(String(lastErr));
}

export function getApiKeys(): string[] {
  const raw = process.env.GEMINI_API_KEY ?? "";
  return raw.split(",").map((k) => k.trim()).filter(Boolean);
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function extractPage(
  keys: string[],
  model: string,
  base64Pdf: string,
  maxRetries = 4
): Promise<Voter[]> {
  if (keys.length === 0) throw new Error("No GEMINI_API_KEY configured");
  let lastErr: unknown;
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    const key = keys[attempt % keys.length];
    try {
      const ai = new GoogleGenAI({ apiKey: key });
      const resp = await ai.models.generateContent({
        model,
        contents: [
          { inlineData: { mimeType: "application/pdf", data: base64Pdf } },
          { text: PROMPT },
        ],
        config: {
          responseMimeType: "application/json",
          responseSchema: schema,
          temperature: 0,
        },
      });
      const text = resp.text ?? "{}";
      const data = JSON.parse(text);
      return Array.isArray(data.voters) ? data.voters : [];
    } catch (e) {
      lastErr = e;
      await sleep(1500 * (attempt + 1));
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(String(lastErr));
}
