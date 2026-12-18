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
}

export async function parseWhatsAppMessage(
  rawText: string,
  existingGuests: Guest[],
  existingStops: string[]
): Promise<ParseResult> {
  const response = await fetch('/api/parse-message', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: rawText,
      existingGuestNames: existingGuests.map((g) => g.name),
      existingStops,
    }),
  });

  const payload = (await response.json().catch(() => ({}))) as {
    guests?: unknown;
    usedGemini?: boolean;
    error?: string;
  };

  if (!response.ok) {
    throw new Error(
      payload?.error || `Failed to parse message (status ${response.status}).`
    );
  }

  const list = Array.isArray(payload?.guests) ? payload.guests : [];
  const sanitized: ParsedGuestDraft[] = list
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
    .map((item) => ({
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
    throw new Error('Could not find any guest details in that message.');
  }

  return {
    guests: sanitized,
    usedGemini: Boolean(payload?.usedGemini ?? true),
  };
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
