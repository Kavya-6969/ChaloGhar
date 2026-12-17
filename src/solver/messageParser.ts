import { Guest } from '../types/convoy';

export interface ParsedGuestDraft {
  name: string;
  familyGroup: string;
  dropStop: string;
  luggageSize: number;
  needsFrontSeat: boolean;
  avoidGuestNames: string[];
}

export interface ParseResult {
  guests: ParsedGuestDraft[];
  usedGemini: boolean;
  fallbackNote?: string;
}

const STOP_ALIASES: Array<{ pattern: RegExp; stop: string }> = [
  { pattern: /\b(hotel\s+taj|taj\s+hotel|taj)\b/i, stop: 'Hotel Taj' },
  { pattern: /\b(grand\s+palace|palace)\b/i, stop: 'Grand Palace' },
  {
    pattern: /\b(railway\s+station|train\s+station|station|railway)\b/i,
    stop: 'Railway Station',
  },
  { pattern: /\b(airport|terminal|flight)\b/i, stop: 'Airport' },
];

const NUMBER_WORDS: Record<string, number> = {
  zero: 0,
  no: 0,
  none: 0,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
};

function toTitleCase(str: string): string {
  return str
    .trim()
    .split(/\s+/)
    .map((word) =>
      word.length > 0
        ? word.charAt(0).toUpperCase() + word.slice(1)
        : word
    )
    .join(' ');
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function extractAvoidNamesFromLine(
  line: string,
  existingGuests: Guest[]
): string[] {
  const avoidTrigger =
    /(?:keep\s+(?:them|him|her|away)?\s*away\s+from|avoid|not\s+with|feud\s+with|separate\s+from|don'?t\s+put\s+(?:them|him|her)?\s*with|no\s+car\s+with)\s+([^.;\n]+)/i;
  const match = avoidTrigger.exec(line);
  if (!match) return [];

  const segment = match[1].trim();
  const matchedNames: string[] = [];

  for (const g of existingGuests) {
    const fullLower = g.name.toLowerCase();
    const parts = fullLower.split(/\s+/);
    const lastPart = parts[parts.length - 1];
    if (
      segment.toLowerCase().includes(fullLower) ||
      (lastPart &&
        lastPart.length >= 3 &&
        new RegExp(`\\b${escapeRegExp(lastPart)}\\b`, 'i').test(segment))
    ) {
      if (!matchedNames.includes(g.name)) {
        matchedNames.push(g.name);
      }
    }
  }

  return matchedNames;
}

function extractLuggage(line: string): number {
  const digitMatch =
    /(?:\+|with|and)?\s*(\d+)\s*(?:bags?|suitcases?|luggages?|trolleys?|pieces?)\b/i.exec(
      line
    );
  if (digitMatch) {
    return Math.max(0, Math.min(10, Number(digitMatch[1])));
  }

  const wordMatch =
    /\b(zero|no|none|one|two|three|four|five|six|seven|eight|nine|ten)\s+(?:bags?|suitcases?|luggages?|trolleys?)\b/i.exec(
      line
    );
  if (wordMatch) {
    return NUMBER_WORDS[wordMatch[1].toLowerCase()] ?? 0;
  }

  return 0;
}

function extractDropStop(line: string, existingStops: string[]): string {
  // Check custom / existing stops first (longest match first)
  const sortedStops = [...existingStops].sort((a, b) => b.length - a.length);
  for (const stop of sortedStops) {
    if (stop && line.toLowerCase().includes(stop.toLowerCase())) {
      return stop;
    }
  }

  for (const { pattern, stop } of STOP_ALIASES) {
    if (pattern.test(line)) {
      return stop;
    }
  }

  const customDestMatch =
    /(?:going\s+to|heading\s+to|drop\s+(?:at|off\s+at)?|to)\s+([A-Za-z0-9\s'&-]{2,40}?)(?:,|\.|;|\bneeds\b|\bkeep\b|\bavoid\b|\bwith\b|\+|$)/i.exec(
      line
    );
  if (customDestMatch) {
    const candidate = toTitleCase(customDestMatch[1]);
    if (candidate.length >= 2) return candidate;
  }

  return 'Hotel Taj';
}

function extractFamilyGroup(
  line: string,
  existingGuests: Guest[]
): string {
  const knownFamilies = Array.from(
    new Set([
      'Sharma',
      'Verma',
      'Patel',
      'Mehta',
      ...existingGuests.map((g) => g.familyGroup),
    ])
  );

  for (const family of knownFamilies) {
    const escaped = escapeRegExp(family);
    if (new RegExp(`\\b${escaped}\\b`, 'i').test(line)) {
      return family;
    }
  }

  const explicitFamilyMatch =
    /\b([A-Za-z]+)\s+family\b/i.exec(line) ||
    /\bfrom\s+([A-Za-z]+)\s+side\b/i.exec(line);
  if (explicitFamilyMatch) {
    return toTitleCase(explicitFamilyMatch[1]);
  }

  return 'Sharma';
}

function extractName(line: string, existingStops: string[]): string {
  // Remove avoid clause first so avoided person's name isn't confused
  let cleaned = line
    .replace(
      /(?:keep\s+(?:them|him|her|away)?\s*away\s+from|avoid|not\s+with|feud\s+with|separate\s+from|don'?t\s+put\s+(?:them|him|her)?\s*with|no\s+car\s+with)\s+[^.;\n]+/gi,
      ''
    )
    .replace(
      /^(?:hi|hello|hey|please\s+add|pls\s+add|adding|add|new\s+guest|guest:?|can\s+we\s+add|need\s+ride\s+for)\s+/i,
      ''
    );

  // Strip known stop names (with optional leading to/at/for) so stops aren't folded into guest names
  const sortedStops = [...existingStops]
    .filter((s) => s.trim().length > 0)
    .sort((a, b) => b.length - a.length);
  for (const stop of sortedStops) {
    cleaned = cleaned.replace(
      new RegExp(`\\b(?:(?:going|heading|drop(?:\\s+off)?|to|at|for)\\s+)*${escapeRegExp(stop)}\\b`, 'gi'),
      ''
    );
  }

  // Trim at common metadata delimiters
  const cutMatch =
    /^(.+?)(?=\s*(?:\+|,|\(|\bwith\s+\d|\b\d+\s*(?:bags?|suitcases?|luggages?|trolleys?|pieces?)\b|\b(?:zero|no|none|one|two|three|four|five|six|seven|eight|nine|ten)\s+(?:bags?|suitcases?|luggages?|trolleys?)\b|\bgoing\s+to\b|\bheading\s+to\b|\bdrop\b|\bneeds?\b|\bfrom\s+[A-Za-z]+\s+(?:family|side)\b|\b(?:to|at|for)\s+(?:hotel|grand|railway|airport|station|palace|terminal)\b|$))/i.exec(
      cleaned.trim()
    );

  let rawName = (cutMatch ? cutMatch[1] : cleaned).trim();
  rawName = rawName.replace(/^[•\-*\d.)\s]+/, '').replace(/[,:;-]+$/, '').trim();

  if (!rawName || rawName.length < 2) {
    return 'Family Guest';
  }
  return toTitleCase(rawName);
}

export function parseMessageLocal(
  rawText: string,
  existingGuests: Guest[],
  existingStops: string[]
): ParsedGuestDraft[] {
  const lines = rawText
    .split(/\n+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length === 0) return [];

  return lines.map((line) => {
    const needsFrontSeat =
      /\b(front\s*seat|elder|elderly|senior|dadi|nani|nana|nanaji|dada|dadaji|wheelchair|knee|arthritis|old)\b/i.test(
        line
      );

    return {
      name: extractName(line, existingStops),
      familyGroup: extractFamilyGroup(line, existingGuests),
      dropStop: extractDropStop(line, existingStops),
      luggageSize: extractLuggage(line),
      needsFrontSeat,
      avoidGuestNames: extractAvoidNamesFromLine(line, existingGuests),
    };
  });
}

export async function parseWhatsAppMessage(
  rawText: string,
  apiKey: string,
  existingGuests: Guest[],
  existingStops: string[]
): Promise<ParseResult> {
  const trimmedKey = apiKey.trim();
  if (!trimmedKey) {
    return {
      guests: parseMessageLocal(rawText, existingGuests, existingStops),
      usedGemini: false,
    };
  }

  const existingNames = existingGuests.map((g) => g.name).join(', ');
  const knownStops = existingStops.join(', ');

  const prompt = `You are a structured extraction helper for an all-season family gathering & festive convoy app.
Extract all new guests or family members mentioned in the WhatsApp message below.

Existing guests in the convoy (match avoidGuestNames against these exact names when possible): ${existingNames}
Existing drop stops (reuse exact stop name if it matches, otherwise keep custom stop name): ${knownStops}

Return ONLY valid JSON matching this exact shape:
{
  "guests": [
    {
      "name": "string",
      "familyGroup": "string (e.g. Sharma, Verma, Patel, Mehta, or custom family)",
      "dropStop": "string (e.g. Hotel Taj, Grand Palace, Railway Station, Airport, or custom stop)",
      "luggageSize": number (integer 0 to 10, default 0 if unmentioned),
      "needsFrontSeat": boolean (true for elders, front seat requests, wheelchair, knee pain, dadi/nana/dadaji),
      "avoidGuestNames": ["exact names of guests to keep separate from"]
    }
  ]
}

WhatsApp Message:
"""
${rawText}
"""`;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
        trimmedKey
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.1,
            responseMimeType: 'application/json',
          },
        }),
      }
    );

    if (!response.ok) {
      throw new Error(`Gemini API returned ${response.status}`);
    }

    const data = await response.json();
    const rawJson = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawJson) {
      throw new Error('Empty response from Gemini');
    }

    const parsed = JSON.parse(rawJson);
    const list = Array.isArray(parsed?.guests)
      ? parsed.guests
      : Array.isArray(parsed)
      ? parsed
      : [parsed];

    const sanitized: ParsedGuestDraft[] = list
      .filter((item: unknown) => item && typeof item === 'object')
      .map((item: Record<string, unknown>) => ({
        name:
          typeof item.name === 'string' && item.name.trim()
            ? item.name.trim()
            : 'Family Guest',
        familyGroup:
          typeof item.familyGroup === 'string' && item.familyGroup.trim()
            ? item.familyGroup.trim()
            : 'Sharma',
        dropStop:
          typeof item.dropStop === 'string' && item.dropStop.trim()
            ? item.dropStop.trim()
            : 'Hotel Taj',
        luggageSize: Math.max(
          0,
          Math.min(10, Math.round(Number(item.luggageSize) || 0))
        ),
        needsFrontSeat: Boolean(item.needsFrontSeat),
        avoidGuestNames: Array.isArray(item.avoidGuestNames)
          ? item.avoidGuestNames.filter(
              (n): n is string => typeof n === 'string' && n.trim().length > 0
            )
          : [],
      }));

    if (sanitized.length === 0) {
      throw new Error('No guests found in response');
    }

    return {
      guests: sanitized,
      usedGemini: true,
    };
  } catch (err) {
    const reason =
      err instanceof Error ? err.message : 'Gemini request failed';
    return {
      guests: parseMessageLocal(rawText, existingGuests, existingStops),
      usedGemini: false,
      fallbackNote: `Gemini unavailable (${reason}) — parsed locally in Demo Mode.`,
    };
  }
}

export function resolveAvoidGuestIds(
  avoidGuestNames: string[],
  existingGuests: Guest[]
): string[] {
  const ids: string[] = [];
  for (const rawName of avoidGuestNames) {
    const lower = rawName.trim().toLowerCase();
    if (!lower) continue;
    const match = existingGuests.find(
      (g) =>
        g.name.toLowerCase() === lower ||
        g.name.toLowerCase().includes(lower) ||
        lower.includes(g.name.toLowerCase())
    );
    if (match && !ids.includes(match.id)) {
      ids.push(match.id);
    }
  }
  return ids;
}
