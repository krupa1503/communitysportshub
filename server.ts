import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

type AllowedRole = 'admin' | 'staff' | 'user' | 'visitor';
type AllowedLanguage = 'en' | 'kn' | 'hi';

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function normalizeRole(value: unknown): AllowedRole {
  if (value === 'admin' || value === 'staff' || value === 'user') return value;
  return 'visitor';
}

function normalizeLanguage(value: unknown): AllowedLanguage {
  if (value === 'kn' || value === 'hi') return value;
  return 'en';
}

/**
 * Enforce role-based data boundaries on the server so unauthorized roles
 * can never pass or inspect privileged operational/financial fields.
 */
function sanitizeContextForRole(rawContext: unknown, role: AllowedRole): Record<string, unknown> {
  if (!rawContext || typeof rawContext !== 'object' || Array.isArray(rawContext)) {
    return {};
  }
  const src = rawContext as Record<string, unknown>;
  const safe: Record<string, unknown> = {
    generatedAtISO: src.generatedAtISO,
    todayDate: src.todayDate,
    currency: src.currency,
    role,
    currentUser: src.currentUser ?? null,
    policies: src.policies,
    facilitiesSummary: src.facilitiesSummary,
  };

  if (role === 'admin') {
    safe.adminFinancials = src.adminFinancials;
    safe.adminMonthlyComparison = src.adminMonthlyComparison;
    safe.adminTodaySummary = src.adminTodaySummary;
    safe.adminAllBookings = src.adminAllBookings;
    safe.adminStaffAndUsersSummary = src.adminStaffAndUsersSummary;
    safe.maintenanceUpdates = src.maintenanceUpdates;
  } else if (role === 'staff') {
    safe.staffOperations = src.staffOperations;
    safe.maintenanceUpdates = src.maintenanceUpdates;
  } else if (role === 'user') {
    safe.myBookingsSummary = src.myBookingsSummary;
  }

  return safe;
}

function buildRoleGuardrail(role: AllowedRole): string {
  if (role === 'admin') {
    return [
      'ROLE PERMISSIONS (ADMIN):',
      '- You have full access to the live facility list, today’s bookings, all recorded bookings, financial summary (collected revenue, pending payments, refunds, recorded expenses, estimated net profit), month-over-month booking comparisons, staff/user counts, and maintenance reports provided in the Live Application Data JSON.',
      '- Always calculate and report exact numbers directly from the JSON data. Show formatted currency amounts cleanly.',
      '- If a metric has zero records (for example, no bookings in last month), state that clearly instead of guessing.',
    ].join('\n');
  }

  if (role === 'staff') {
    return [
      'ROLE PERMISSIONS (STAFF / GROUND MANAGER):',
      '- You can answer questions about today’s assigned ground bookings, booking ID verification and check-in/payment status, facility availability, and maintenance updates from the Live Application Data JSON.',
      '- STRICT PRIVACY: Staff do NOT have access to admin financial analytics (total complex revenue, expenses, or net profit). If asked for admin financial totals, politely explain that financial summaries are restricted to Admin accounts.',
    ].join('\n');
  }

  if (role === 'user') {
    return [
      'ROLE PERMISSIONS (SIGNED-IN USER / PLAYER):',
      '- You can ONLY share this user’s own bookings (from myBookingsSummary), public facility information (availability, pricing, hours, amenities), and booking/cancellation policies.',
      '- STRICT PRIVACY: NEVER disclose admin financial data (revenue, pending payments, expenses, net profit), complex-wide booking totals, staff logs, or any other user’s bookings. If asked, politely explain that this information is private or restricted to Admin/Staff.',
    ].join('\n');
  }

  return [
    'ROLE PERMISSIONS (GUEST VISITOR):',
    '- You can share public sports facility details (names, sports, pricing, hours, availability, amenities) and explain how to sign in, book slots, or cancel bookings.',
    '- STRICT PRIVACY: Do not share any private user bookings, staff logs, or admin financial figures. Invite the visitor to sign in to check their own bookings.',
  ].join('\n');
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function extractErrorDetails(err: unknown): { status: number; code: string; message: string } {
  const raw = err instanceof Error ? err.message : String(err ?? '');
  const numericStatus =
    typeof err === 'object' && err !== null && 'status' in err && typeof (err as { status?: unknown }).status === 'number'
      ? (err as { status: number }).status
      : 0;

  let parsedCode = '';
  let parsedStatus = numericStatus;
  let parsedMessage = raw;

  try {
    const parsed = JSON.parse(raw) as { error?: { code?: number; status?: string; message?: string } };
    if (parsed?.error) {
      parsedStatus = parsed.error.code || parsedStatus;
      parsedCode = parsed.error.status || '';
      parsedMessage = parsed.error.message || parsedMessage;
    }
  } catch {
    // raw string was not JSON
  }

  return { status: parsedStatus, code: parsedCode, message: parsedMessage };
}

function isRetryableGeminiError(details: { status: number; code: string; message: string }): boolean {
  const upper = `${details.code} ${details.message}`.toUpperCase();
  return (
    details.status === 503 ||
    details.status === 500 ||
    details.status === 502 ||
    details.status === 504 ||
    details.status === 429 ||
    upper.includes('UNAVAILABLE') ||
    upper.includes('HIGH DEMAND') ||
    upper.includes('DEADLINE_EXCEEDED') ||
    upper.includes('INTERNAL')
  );
}

function mapFriendlyGeminiError(err: unknown): { httpStatus: number; error: string } {
  const details = extractErrorDetails(err);
  const upper = `${details.code} ${details.message}`.toUpperCase();

  if (upper.includes('API_KEY_INVALID') || upper.includes('PERMISSION_DENIED') || details.status === 403) {
    return {
      httpStatus: 403,
      error:
        'SportsHub AI could not authenticate with Gemini. Please verify your GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (details.status === 429 || upper.includes('RESOURCE_EXHAUSTED') || upper.includes('QUOTA')) {
    return {
      httpStatus: 429,
      error:
        'SportsHub AI has temporarily reached its usage limit. Please wait a moment and try again, or check your API key plan in Settings > Secrets.',
    };
  }
  if (details.status === 503 || upper.includes('UNAVAILABLE') || upper.includes('HIGH DEMAND')) {
    return {
      httpStatus: 503,
      error:
        'SportsHub AI is experiencing temporary high demand right now. Please tap Retry in a few seconds.',
    };
  }
  return {
    httpStatus: 502,
    error: 'SportsHub AI could not generate a response right now. Please try again in a moment.',
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'community-sports-hub' });
  });

  app.post('/api/ai/chat', async (req, res) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const rawMessage = typeof body.message === 'string' ? body.message.trim() : '';
      if (!rawMessage) {
        return res.status(400).json({ error: 'Please enter a message before sending.' });
      }
      if (rawMessage.length > 2000) {
        return res.status(400).json({ error: 'Please keep your message under 2,000 characters.' });
      }

      const ai = createGeminiClient();
      if (!ai) {
        return res.status(503).json({
          error:
            'SportsHub AI is not connected to a Gemini API key yet. Please add GEMINI_API_KEY in Settings > Secrets.',
        });
      }

      const role = normalizeRole(body.userRole);
      const language = normalizeLanguage(body.language);
      const safeContext = sanitizeContextForRole(body.context, role);

      const langName =
        language === 'kn' ? 'Kannada' : language === 'hi' ? 'Hindi' : 'English';

      const systemInstruction = [
        'You are "SportsHub AI – Your Smart Sports Manager", the intelligent assistant built into Community Sports Hub.',
        `Respond clearly, accurately, and concisely in ${langName}. Use short paragraphs or crisp bullet points when listing bookings, facilities, or metrics.`,
        buildRoleGuardrail(role),
        'ACCURACY RULES:',
        '- Answer strictly using the Live Application Data JSON provided below. NEVER invent bookings, facilities, revenue, expenses, profit, or booking IDs.',
        '- If a specific booking ID, facility, or time period is not found in the Live Application Data, clearly state that no matching record was found.',
        '- Use exact numbers and currency strings from the Live Application Data.',
        `Live Application Data (JSON):\n${JSON.stringify(safeContext)}`,
      ].join('\n\n');

      // Build structured multi-turn contents array for accurate follow-up context
      const contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];
      if (Array.isArray(body.history)) {
        const recentHistory = body.history.slice(-12);
        for (const item of recentHistory) {
          if (!item || typeof item !== 'object') continue;
          const m = item as { role?: unknown; content?: unknown };
          const text = typeof m.content === 'string' ? m.content.trim().slice(0, 2000) : '';
          if (!text) continue;
          const turnRole: 'user' | 'model' = m.role === 'assistant' ? 'model' : 'user';
          // Avoid consecutive identical roles in Gemini turn history
          if (contents.length > 0 && contents[contents.length - 1].role === turnRole) {
            contents[contents.length - 1].parts[0].text += `\n${text}`;
          } else {
            contents.push({ role: turnRole, parts: [{ text }] });
          }
        }
      }

      // Ensure the latest user message is the final user turn
      const lastTurn = contents[contents.length - 1];
      if (!lastTurn || lastTurn.role !== 'user' || lastTurn.parts[0].text !== rawMessage) {
        if (lastTurn && lastTurn.role === 'user') {
          lastTurn.parts[0].text = `${lastTurn.parts[0].text}\n${rawMessage}`;
        } else {
          contents.push({ role: 'user', parts: [{ text: rawMessage }] });
        }
      }

      // Valid free-tier models from the Gemini SDK:
      // 1) Primary: gemini-4-hydrogen (fast LOW thinking for snappy chat)
      // 2) Fallback: gemini-3.5-flash-lite (if primary model hits transient 503 high demand)
      const attempts: Array<{
        model: string;
        config: {
          systemInstruction: string;
          thinkingConfig?: { thinkingLevel: ThinkingLevel };
        };
        delayMsBefore: number;
      }> = [
        {
          model: 'gemini-4-hydrogen',
          config: {
            systemInstruction,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
          delayMsBefore: 0,
        },
        {
          model: 'gemini-4-hydrogen',
          config: {
            systemInstruction,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
          delayMsBefore: 700,
        },
        {
          model: 'gemini-3.5-flash-lite',
          config: {
            systemInstruction,
          },
          delayMsBefore: 400,
        },
      ];

      let lastErr: unknown = null;
      for (const attempt of attempts) {
        if (attempt.delayMsBefore > 0) {
          await sleep(attempt.delayMsBefore);
        }
        try {
          const response = await ai.models.generateContent({
            model: attempt.model,
            contents,
            config: attempt.config,
          });
          const reply = response.text?.trim();
          if (reply) {
            return res.json({ reply });
          }
          lastErr = new Error('Empty response received from Gemini model.');
        } catch (err) {
          lastErr = err;
          const details = extractErrorDetails(err);
          if (!isRetryableGeminiError(details)) {
            break;
          }
        }
      }

      const mapped = mapFriendlyGeminiError(lastErr);
      return res.status(mapped.httpStatus).json({ error: mapped.error });
    } catch (err) {
      const mapped = mapFriendlyGeminiError(err);
      return res.status(mapped.httpStatus).json({ error: mapped.error });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Community Sports Hub server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
