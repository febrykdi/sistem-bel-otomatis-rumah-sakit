import 'dotenv/config';
import express from 'express';
import path from 'path';
import { GoogleGenAI } from '@google/genai';

const PORT = Number(process.env.PORT) || 3000;
const ALLOWED_VOICES = new Set(['Kore', 'Zephyr', 'Charon', 'Puck', 'Fenrir']);
const MALE_VOICES = new Set(['Charon', 'Puck', 'Fenrir']);

const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const audioCache = new Map<string, string>();
const MAX_CACHE_ENTRIES = 64;

function getSpeechStyle(
  urgency: string,
  voiceName: string
): string {
  const genderHint = MALE_VOICES.has(voiceName) ? 'male' : 'female';

  if (urgency === 'critical') {
    return `Calm, authoritative, crisp Indonesian ${genderHint} hospital emergency coordinator speaking clearly without panic`;
  }
  if (urgency === 'high') {
    return `Attentive, natural, composed Indonesian ${genderHint} charge nurse speaking clearly with focused urgency`;
  }
  return `Warm, natural, friendly Indonesian ${genderHint} hospital announcer speaking smoothly like a real human at a nurse station`;
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.post('/api/tts', async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({
          error: 'GEMINI_API_KEY belum dikonfigurasi pada server.',
        });
      }

      const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
      if (!rawText) {
        return res.status(400).json({ error: 'Teks pengumuman tidak boleh kosong.' });
      }
      if (rawText.length > 1000) {
        return res.status(400).json({ error: 'Teks pengumuman terlalu panjang (maks 1000 karakter).' });
      }

      const requestedVoice =
        typeof req.body?.voiceName === 'string' && ALLOWED_VOICES.has(req.body.voiceName)
          ? req.body.voiceName
          : 'Kore';

      const urgency =
        req.body?.urgency === 'critical' || req.body?.urgency === 'high'
          ? req.body.urgency
          : 'normal';

      const style = getSpeechStyle(urgency, requestedVoice);
      const cacheKey = `${requestedVoice}:${urgency}:${rawText}`;

      const cached = audioCache.get(cacheKey);
      if (cached) {
        return res.json({
          audioBase64: cached,
          mimeType: 'audio/wav',
          cached: true,
        });
      }

      const response = await ttsAi.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: rawText,
                speechMetadata: {
                  style,
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: requestedVoice,
              },
            },
          },
        },
      });

      const base64Audio =
        response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

      if (!base64Audio) {
        return res.status(502).json({
          error: 'Server suara tidak mengembalikan data audio.',
        });
      }

      if (audioCache.size >= MAX_CACHE_ENTRIES) {
        const firstKey = audioCache.keys().next().value;
        if (firstKey) audioCache.delete(firstKey);
      }
      audioCache.set(cacheKey, base64Audio);

      return res.json({
        audioBase64: base64Audio,
        mimeType: 'audio/wav',
        cached: false,
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Gagal menghasilkan audio suara.';
      console.error('[TTS Error]', message);
      return res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MediCall ID server running on http://0.0.0.0:${PORT}`);
  });
}

void createServer();
