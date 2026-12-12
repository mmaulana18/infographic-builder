import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '1mb' }));

const ALLOWED_TEMPLATES = [
  'pinwheel',
  'tiered-stack',
  'timeline',
  'roadmap',
  'funnel',
  'steps',
  'bento',
  'quadrant',
  'bar-chart',
  'line-chart',
  'proportion-chart',
  'versus',
] as const;

const ALLOWED_ICONS = [
  'target',
  'rocket',
  'layers',
  'chart',
  'zap',
  'shield',
  'users',
  'compass',
  'sparkles',
  'check',
  'clock',
  'award',
  'globe',
  'cpu',
  'database',
  'trending',
  'flag',
  'lightbulb',
  'heart',
  'lock',
  'star',
  'briefcase',
  'send',
  'puzzle',
] as const;

app.post('/api/ai/extract', async (req, res) => {
  try {
    const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    if (!rawText || rawText.length < 10) {
      return res.status(400).json({
        error: 'Please enter at least 10 characters of notes, paragraphs, or data to analyze.',
      });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY is not configured in Settings > Secrets.',
      });
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Analyze the following text and convert it into clean, editorial, infographic-ready English structured data:\n\n"""\n${rawText.slice(0, 6000)}\n"""`,
      config: {
        systemInstruction:
          'You are a senior Information Designer. Extract a crisp English title (max 7 words), subtitle (max 14 words), short uppercase context badge (2-3 words), concise source note, key takeaway (max 10 words), and structured infographic data. Recommend the 3 best template IDs from the allowed list with a 1-sentence reason each. Always populate points (3-8 items); if metrics or numbers exist also populate series (3-8 rows) with unit; if comparative content exists also populate versus (3-6 rows). Keep each item title <= 5 words and description <= 18 words.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            subtitle: { type: Type.STRING },
            contextBadge: { type: Type.STRING },
            sourceNote: { type: Type.STRING },
            takeaway: { type: Type.STRING },
            primarySchema: {
              type: Type.STRING,
              description: 'One of: points, series, versus',
            },
            recommendedTemplates: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  templateId: {
                    type: Type.STRING,
                    description: `One of valid IDs: ${ALLOWED_TEMPLATES.join(', ')}`,
                  },
                  reason: { type: Type.STRING },
                },
                required: ['templateId', 'reason'],
              },
            },
            points: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  badge: { type: Type.STRING },
                  icon: {
                    type: Type.STRING,
                    description: `One of: ${ALLOWED_ICONS.join(', ')}`,
                  },
                  title: { type: Type.STRING },
                  desc: { type: Type.STRING },
                },
                required: ['badge', 'icon', 'title', 'desc'],
              },
            },
            seriesUnit: { type: Type.STRING },
            series: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  label: { type: Type.STRING },
                  value: { type: Type.NUMBER },
                },
                required: ['label', 'value'],
              },
            },
            versus: {
              type: Type.OBJECT,
              properties: {
                leftTitle: { type: Type.STRING },
                leftTag: { type: Type.STRING },
                rightTitle: { type: Type.STRING },
                rightTag: { type: Type.STRING },
                rows: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      aspect: { type: Type.STRING },
                      leftText: { type: Type.STRING },
                      rightText: { type: Type.STRING },
                    },
                    required: ['aspect', 'leftText', 'rightText'],
                  },
                },
              },
            },
          },
          required: ['title', 'subtitle', 'contextBadge', 'takeaway', 'recommendedTemplates', 'points'],
        },
      },
    });

    const jsonText = (response.text ?? '{}').trim();
    const parsed = JSON.parse(jsonText);

    const recs = Array.isArray(parsed.recommendedTemplates)
      ? parsed.recommendedTemplates
          .filter((r: { templateId?: string }) =>
            ALLOWED_TEMPLATES.includes(r?.templateId as (typeof ALLOWED_TEMPLATES)[number])
          )
          .slice(0, 3)
      : [];

    if (recs.length === 0) {
      recs.push(
        { templateId: 'pinwheel', reason: 'Ideal for visualizing core strategic pillars radially.' },
        { templateId: 'bento', reason: 'Clean modular cards for highlighting key takeaways.' },
        { templateId: 'timeline', reason: 'Clear left-to-right milestone reading flow.' }
      );
    }

    const sanitizedPoints = (Array.isArray(parsed.points) ? parsed.points : [])
      .slice(0, 10)
      .map((p: { badge?: string; icon?: string; title?: string; desc?: string }, idx: number) => ({
        id: `ai-pt-${Date.now()}-${idx}`,
        badge: String(p.badge || String(idx + 1).padStart(2, '0')).slice(0, 6),
        icon: ALLOWED_ICONS.includes(p.icon as (typeof ALLOWED_ICONS)[number])
          ? p.icon
          : ALLOWED_ICONS[idx % ALLOWED_ICONS.length],
        title: String(p.title || `Point ${idx + 1}`),
        desc: String(p.desc || ''),
      }));

    const sanitizedSeries = (Array.isArray(parsed.series) ? parsed.series : [])
      .slice(0, 10)
      .map((s: { label?: string; value?: number }, idx: number) => ({
        id: `ai-sr-${Date.now()}-${idx}`,
        label: String(s.label || `Item ${idx + 1}`),
        value: Number.isFinite(Number(s.value)) ? Number(s.value) : 0,
      }));

    const sanitizedVersus = parsed.versus?.rows?.length
      ? {
          leftTitle: String(parsed.versus.leftTitle || 'Option A'),
          leftTag: String(parsed.versus.leftTag || 'BEFORE'),
          rightTitle: String(parsed.versus.rightTitle || 'Option B'),
          rightTag: String(parsed.versus.rightTag || 'AFTER'),
          centerBadge: 'VS',
          rows: parsed.versus.rows
            .slice(0, 8)
            .map((r: { aspect?: string; leftText?: string; rightText?: string }, idx: number) => ({
              id: `ai-vs-${Date.now()}-${idx}`,
              aspect: String(r.aspect || `Criteria ${idx + 1}`),
              leftText: String(r.leftText || ''),
              rightText: String(r.rightText || ''),
            })),
        }
      : null;

    return res.json({
      title: String(parsed.title || 'Infographic Summary'),
      subtitle: String(parsed.subtitle || ''),
      contextBadge: String(parsed.contextBadge || 'SUMMARY').toUpperCase().slice(0, 20),
      sourceNote: String(parsed.sourceNote || ''),
      takeaway: String(parsed.takeaway || ''),
      recommendedTemplates: recs,
      points: sanitizedPoints,
      seriesUnit: String(parsed.seriesUnit || '%').slice(0, 8),
      series: sanitizedSeries,
      versus: sanitizedVersus,
    });
  } catch (err: unknown) {
    console.error('AI extract error:', err);
    const message =
      err instanceof Error ? err.message : 'Failed to extract structured data via Gemini API.';
    return res.status(500).json({ error: message });
  }
});

async function startServer() {
  const PORT = Number(process.env.PORT) || 3000;

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Infographic Builder Studio running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
