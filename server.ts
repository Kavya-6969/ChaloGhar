import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface ParsedGuestDraft {
  name: string;
  familyGroup: string;
  dropStop: string;
  luggageSize: number;
  needsFrontSeat: boolean;
  avoidGuestNames: string[];
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    });
  });

  app.post('/api/parse-message', async (req, res) => {
    const body = (req.body ?? {}) as {
      message?: unknown;
      existingGuestNames?: unknown;
      existingStops?: unknown;
    };

    const rawText = typeof body.message === 'string' ? body.message.trim() : '';
    if (!rawText) {
      res.status(400).json({ error: 'Please provide a WhatsApp message to parse.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured on the server.',
      });
      return;
    }

    const existingGuestNames = Array.isArray(body.existingGuestNames)
      ? body.existingGuestNames
          .filter((name): name is string => typeof name === 'string' && name.trim().length > 0)
          .slice(0, 100)
      : [];

    const existingStops = Array.isArray(body.existingStops)
      ? body.existingStops
          .filter((stop): stop is string => typeof stop === 'string' && stop.trim().length > 0)
          .slice(0, 50)
      : [];

    const prompt = `You are a structured extraction helper for an all-season family gathering & festive convoy app.
Extract all new guests or family members mentioned in the WhatsApp message below.

Existing guests in the convoy (match avoidGuestNames against these exact names when possible): ${existingGuestNames.join(', ')}
Existing drop stops (reuse exact stop name if it matches, otherwise keep custom stop name): ${existingStops.join(', ')}

Rules:
- Extract every new guest or family member mentioned in the message.
- familyGroup: e.g. Sharma, Verma, Patel, Mehta, or custom family name (default "Sharma" if unspecified).
- dropStop: reuse an existing drop stop name if it matches, otherwise keep custom stop name (default "Hotel Taj" if unspecified).
- luggageSize: integer from 0 to 10 (default 0 if unmentioned).
- needsFrontSeat: true for elders, front seat requests, wheelchair, knee pain, dadi/nana/dadaji/dada/nani.
- avoidGuestNames: array of exact names from existing guests or other guests in the message to keep separate from.

WhatsApp Message:
"""
${rawText}
"""`;

    const responseFormat = {
      type: 'text' as const,
      mime_type: 'application/json' as const,
      schema: {
        type: 'object',
        properties: {
          guests: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                familyGroup: { type: 'string' },
                dropStop: { type: 'string' },
                luggageSize: { type: 'integer' },
                needsFrontSeat: { type: 'boolean' },
                avoidGuestNames: {
                  type: 'array',
                  items: { type: 'string' },
                },
              },
              required: [
                'name',
                'familyGroup',
                'dropStop',
                'luggageSize',
                'needsFrontSeat',
                'avoidGuestNames',
              ],
            },
          },
        },
        required: ['guests'],
      },
    };

    try {
      const callModel = async (
        model: 'gemini-4-hydrogen' | 'gemini-3.5-flash-lite'
      ) => {
        return ai.interactions.create({
          model,
          input: prompt,
          store: false,
          ...(model === 'gemini-4-hydrogen'
            ? { generation_config: { thinking_level: 'low' as const } }
            : {}),
          response_format: responseFormat,
        });
      };

      const sleep = (ms: number) =>
        new Promise((resolve) => setTimeout(resolve, ms));

      const isTransientError = (err: unknown): boolean => {
        const msg = err instanceof Error ? err.message : String(err);
        return /\b(429|500|502|503|504)\b|high demand|temporarily|unavailable/i.test(
          msg
        );
      };

      let interaction;
      try {
        interaction = await callModel('gemini-4-hydrogen');
      } catch (firstErr) {
        if (!isTransientError(firstErr)) {
          throw firstErr;
        }
        await sleep(800);
        try {
          interaction = await callModel('gemini-4-hydrogen');
        } catch (secondErr) {
          if (!isTransientError(secondErr)) {
            throw secondErr;
          }
          interaction = await callModel('gemini-3.5-flash-lite');
        }
      }

      const rawJson = interaction.output_text?.trim();
      if (!rawJson) {
        res.status(502).json({ error: 'Empty response returned by Gemini.' });
        return;
      }

      const parsed = JSON.parse(rawJson) as { guests?: unknown } | unknown[];
      const list = Array.isArray((parsed as { guests?: unknown })?.guests)
        ? (parsed as { guests: unknown[] }).guests
        : Array.isArray(parsed)
        ? parsed
        : [parsed];

      const sanitized: ParsedGuestDraft[] = list
        .filter(
          (item): item is Record<string, unknown> =>
            Boolean(item) && typeof item === 'object'
        )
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
        res
          .status(422)
          .json({ error: 'Could not extract any guest details from that message.' });
        return;
      }

      res.json({
        guests: sanitized,
        usedGemini: true,
      });
    } catch (err) {
      console.error('Gemini parse-message error:', err);
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'Failed to parse WhatsApp message with Gemini.';
      res.status(502).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`ChaloGhar server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
