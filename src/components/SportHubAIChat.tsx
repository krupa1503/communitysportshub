import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Maximize2,
  MessageSquare,
  Minus,
  RefreshCw,
  RotateCcw,
  Send,
  Sparkles,
  User as UserIcon,
  X,
} from 'lucide-react';
import { ChatMessage } from '../types';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useCurrency } from '../context/CurrencyContext';
import { buildRoleScopedAIContext } from '../utils/aiContextBuilder';

interface SportHubAIChatProps {
  mode?: 'floating' | 'embedded';
}

interface ExtendedChatMessage extends ChatMessage {
  isError?: boolean;
  retryPrompt?: string;
}

type RoleKey = 'admin' | 'staff' | 'user' | 'visitor';

const ROLE_SUGGESTIONS: Record<RoleKey, string[]> = {
  admin: [
    "Give me today's booking summary",
    'What is our collected revenue, expenses & net profit?',
    'Which sports facility is booked the most?',
    "Compare this month's bookings with last month's",
    'How much money is pending right now?',
    'Which facilities are available today?',
  ],
  staff: [
    "Show today's assigned ground bookings",
    'Check booking IDs & verification status',
    'Show facility availability & maintenance updates',
  ],
  user: [
    'Show my bookings and upcoming reservations',
    'Which facilities are available today?',
    'Explain cancellation policy and booking rules',
  ],
  visitor: [
    'Which facilities are available today?',
    'Show sports venues under ₹600/hr',
    'How do I book or cancel a slot?',
  ],
};

function buildWelcomeMessage(role: RoleKey, userName?: string): ExtendedChatMessage {
  const greetingName = userName ? ` ${userName.split(' ')[0]}` : '';
  const contentByRole: Record<RoleKey, string> = {
    admin: `Hello${greetingName}! I am SportsHub AI, connected to your live Community Sports Hub records. Ask me about today's bookings, revenue, pending payments, expenses, net profit, facility rankings, or monthly trends.`,
    staff: `Hello${greetingName}! I am SportsHub AI. Ask me about today's assigned ground bookings, booking ID verification status, court availability, or open maintenance reports.`,
    user: `Hello${greetingName}! I am SportsHub AI. Ask me about your upcoming reservations, booking status, available sports facilities today, hourly rates, or cancellation policies.`,
    visitor:
      'Hello! I am SportsHub AI. Ask me about available sports venues, hourly pricing, operating hours, or how to book and cancel slots.',
  };

  return {
    id: `welcome-${role}-${Date.now()}`,
    role: 'assistant',
    content: contentByRole[role],
    timestamp: new Date().toISOString(),
  };
}

function formatMessageTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

/**
 * Safely renders lightweight markdown (**bold** and bullet lines) as React nodes
 * without ever using innerHTML / dangerouslySetInnerHTML.
 */
function renderInlineBold(text: string, keyPrefix: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={`${keyPrefix}-b-${idx}`} className="font-semibold text-neutral-950">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={`${keyPrefix}-t-${idx}`}>{part}</React.Fragment>;
  });
}

function FormattedAssistantText({ content }: { content: string }) {
  const lines = content.split('\n');
  return (
    <div className="space-y-1.5 break-words">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={`sp-${idx}`} className="h-1" />;
        }
        const bulletMatch = trimmed.match(/^[-*•]\s+(.*)$/);
        if (bulletMatch) {
          return (
            <div key={`li-${idx}`} className="flex items-start gap-2 pl-1">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-forest-700" />
              <span className="flex-1">{renderInlineBold(bulletMatch[1], `li-${idx}`)}</span>
            </div>
          );
        }
        return <p key={`p-${idx}`}>{renderInlineBold(trimmed, `p-${idx}`)}</p>;
      })}
    </div>
  );
}

export function SportHubAIChat({ mode = 'floating' }: SportHubAIChatProps) {
  const { user } = useAuth();
  const { language } = useLanguage();
  const { currency } = useCurrency();

  const role: RoleKey = user?.role ?? 'visitor';
  const sessionKey = `${user?.userId ?? 'visitor'}:${role}`;

  const [windowState, setWindowState] = useState<'closed' | 'minimized' | 'open'>(
    mode === 'embedded' ? 'open' : 'closed'
  );
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ExtendedChatMessage[]>(() => [
    buildWelcomeMessage(role, user?.fullName),
  ]);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const prevSessionKeyRef = useRef<string>(sessionKey);

  // Reset conversation whenever the active user/role changes to prevent cross-role data leakage
  useEffect(() => {
    if (prevSessionKeyRef.current !== sessionKey) {
      prevSessionKeyRef.current = sessionKey;
      setMessages([buildWelcomeMessage(role, user?.fullName)]);
      setInput('');
      setLoading(false);
    }
  }, [sessionKey, role, user?.fullName]);

  // Auto-scroll to the latest message or typing indicator
  useEffect(() => {
    if (windowState === 'open' || mode === 'embedded') {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, loading, windowState, mode]);

  // Focus input when opened on desktop
  useEffect(() => {
    if (windowState === 'open' && mode === 'floating' && window.innerWidth >= 640) {
      const timer = window.setTimeout(() => inputRef.current?.focus(), 120);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [windowState, mode]);

  // Lock background page scroll when nearly full-screen mobile drawer is open
  useEffect(() => {
    if (mode !== 'floating' || windowState !== 'open') return undefined;
    const isMobile = window.innerWidth < 640;
    if (!isMobile) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [mode, windowState]);

  const suggestions = useMemo(() => ROLE_SUGGESTIONS[role], [role]);

  const handleNewConversation = () => {
    if (loading) return;
    setMessages([buildWelcomeMessage(role, user?.fullName)]);
    setInput('');
    inputRef.current?.focus();
  };

  const sendMessage = async (textToSend: string, options?: { isRetry?: boolean }) => {
    const clean = textToSend.trim();
    if (!clean || loading) return;

    const baseMessages = options?.isRetry
      ? messages.filter((m) => !m.isError)
      : messages;

    const userMsg: ExtendedChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: clean,
      timestamp: new Date().toISOString(),
    };

    const nextMessages = options?.isRetry ? baseMessages : [...baseMessages, userMsg];
    setMessages(nextMessages);
    if (!options?.isRetry) {
      setInput('');
    }
    setLoading(true);

    try {
      const liveContext = await buildRoleScopedAIContext(user, currency);

      // Send clean prior turns (excluding initial static welcome and error notices)
      const historyPayload = nextMessages
        .filter((m) => !m.id.startsWith('welcome-') && !m.isError)
        .slice(-12)
        .map((m) => ({ role: m.role, content: m.content }));

      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: clean,
          history: historyPayload,
          context: liveContext,
          language,
          userRole: role,
        }),
      });

      let data: { reply?: string; error?: string } = {};
      try {
        data = (await res.json()) as { reply?: string; error?: string };
      } catch {
        data = { error: 'Received an unexpected response from the server.' };
      }

      if (!res.ok || !data.reply) {
        throw new Error(
          data.error ||
            'SportsHub AI could not generate a response right now. Please try again in a moment.'
        );
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: data.reply!,
          timestamp: new Date().toISOString(),
        },
      ]);
    } catch (err) {
      const friendlyMsg =
        err instanceof Error && err.message.trim()
          ? err.message
          : 'Unable to reach SportsHub AI right now. Please check your connection and try again.';
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          content: friendlyMsg,
          timestamp: new Date().toISOString(),
          isError: true,
          retryPrompt: clean,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const roleBadgeLabel =
    role === 'admin'
      ? 'Admin Live Data'
      : role === 'staff'
        ? 'Staff Operations'
        : role === 'user'
          ? 'My Account & Venues'
          : 'Public Venue Info';

  const userTurnCount = messages.filter((m) => m.role === 'user').length;

  const panelBody = (
    <div
      role="dialog"
      aria-label="SportsHub AI – Your Smart Sports Manager"
      className={`bg-white border border-forest-900/20 overflow-hidden flex flex-col ${
        mode === 'embedded'
          ? 'w-full h-[580px] sm:h-[620px] rounded-2xl shadow-sm'
          : 'w-[calc(100vw-1rem)] h-[calc(100dvh-1rem)] sm:w-[440px] md:w-[460px] sm:h-[620px] sm:max-h-[calc(100vh-3rem)] rounded-2xl shadow-2xl'
      }`}
    >
      {/* Header */}
      <div className="px-4 py-3.5 bg-charcoal-950 text-white border-b border-lime-accent/25 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-forest-900 border border-lime-accent/50 flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5 text-lime-accent" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-base sm:text-lg font-bold tracking-wide text-white leading-tight truncate">
              SportsHub AI – Your Smart Sports Manager
            </h2>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="inline-block w-2 h-2 rounded-full bg-lime-accent shrink-0" />
              <p className="text-[11px] font-medium text-lime-accent/95 truncate">
                {roleBadgeLabel}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={handleNewConversation}
            disabled={loading}
            title="Start new conversation"
            aria-label="Start new conversation"
            className="inline-flex items-center gap-1.5 min-h-[36px] px-2.5 py-1.5 rounded-lg bg-forest-900/80 hover:bg-forest-800 text-lime-accent border border-lime-accent/30 text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">New Chat</span>
          </button>

          {mode === 'floating' && (
            <>
              <button
                type="button"
                onClick={() => setWindowState('minimized')}
                title="Minimize chat"
                aria-label="Minimize SportsHub AI chat"
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-neutral-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setWindowState('closed')}
                title="Close chat"
                aria-label="Close SportsHub AI chat"
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-neutral-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Messages area */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 bg-neutral-50">
        {messages.map((m) => {
          const isUser = m.role === 'user';
          return (
            <div
              key={m.id}
              className={`flex items-end gap-2.5 ${isUser ? 'justify-end' : 'justify-start'}`}
            >
              {!isUser && (
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mb-1 ${
                    m.isError
                      ? 'bg-amber-100 border border-amber-300 text-amber-800'
                      : 'bg-charcoal-950 border border-lime-accent/40 text-lime-accent'
                  }`}
                >
                  {m.isError ? (
                    <AlertCircle className="w-4 h-4" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                </div>
              )}

              <div
                className={`max-w-[85%] sm:max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-xs ${
                  isUser
                    ? 'bg-forest-900 text-white rounded-br-sm'
                    : m.isError
                      ? 'bg-amber-50 border border-amber-300 text-amber-950 rounded-bl-sm'
                      : 'bg-white border border-neutral-200 text-neutral-800 rounded-bl-sm'
                }`}
              >
                <div className="flex items-center justify-between gap-3 mb-1">
                  <span
                    className={`text-[10px] font-bold uppercase tracking-wider ${
                      isUser
                        ? 'text-lime-accent'
                        : m.isError
                          ? 'text-amber-800'
                          : 'text-forest-800'
                    }`}
                  >
                    {isUser ? 'You' : m.isError ? 'Connection Notice' : 'SportsHub AI'}
                  </span>
                  <span
                    className={`text-[10px] ${
                      isUser ? 'text-white/70' : 'text-neutral-400'
                    }`}
                  >
                    {formatMessageTime(m.timestamp)}
                  </span>
                </div>

                {isUser ? (
                  <p className="whitespace-pre-wrap break-words">{m.content}</p>
                ) : (
                  <FormattedAssistantText content={m.content} />
                )}

                {m.isError && m.retryPrompt && (
                  <button
                    type="button"
                    onClick={() => void sendMessage(m.retryPrompt!, { isRetry: true })}
                    disabled={loading}
                    className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-charcoal-950 text-lime-accent text-xs font-semibold hover:bg-forest-900 transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Retry
                  </button>
                )}
              </div>

              {isUser && (
                <div className="w-7 h-7 rounded-lg bg-forest-100 border border-forest-200 text-forest-900 flex items-center justify-center shrink-0 mb-1">
                  <UserIcon className="w-3.5 h-3.5" />
                </div>
              )}
            </div>
          );
        })}

        {loading && (
          <div className="flex items-end gap-2.5 justify-start" aria-live="polite">
            <div className="w-7 h-7 rounded-lg bg-charcoal-950 border border-lime-accent/40 text-lime-accent flex items-center justify-center shrink-0 mb-1">
              <Sparkles className="w-3.5 h-3.5 animate-pulse" />
            </div>
            <div className="bg-white border border-neutral-200 rounded-2xl rounded-bl-sm px-4 py-3 shadow-xs">
              <div className="flex items-center gap-2">
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-forest-800 animate-bounce [animation-delay:0ms]" />
                  <span className="w-2 h-2 rounded-full bg-forest-700 animate-bounce [animation-delay:150ms]" />
                  <span className="w-2 h-2 rounded-full bg-lime-hover animate-bounce [animation-delay:300ms]" />
                </span>
                <span className="text-xs font-medium text-neutral-600">
                  SportsHub AI is analyzing live data...
                </span>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Role-aware Quick Prompts (horizontally scrollable so mobile stays clean & spacious) */}
      <div className="px-3.5 py-2.5 bg-white border-t border-neutral-200 shrink-0">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {suggestions.map((q) => (
            <button
              key={q}
              type="button"
              disabled={loading}
              onClick={() => void sendMessage(q)}
              className="shrink-0 text-xs font-medium px-3 py-2 rounded-lg bg-forest-50 text-forest-900 border border-forest-200 hover:bg-forest-100 hover:border-forest-700/40 transition-colors disabled:opacity-50 cursor-pointer"
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      {/* Input Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendMessage(input);
        }}
        className="p-3 sm:p-3.5 bg-charcoal-950 border-t border-white/10 flex items-center gap-2.5 shrink-0"
      >
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          enterKeyHint="send"
          autoComplete="off"
          placeholder="Ask SportsHub AI anything about bookings, venues..."
          aria-label="Type your message to SportsHub AI"
          className="flex-1 min-h-[46px] px-4 py-2.5 text-sm bg-charcoal-900 text-white placeholder:text-neutral-400 border border-white/15 rounded-xl focus:outline-none focus:ring-2 focus:ring-lime-accent focus:border-lime-accent"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          aria-label="Send message"
          className="min-w-[46px] min-h-[46px] px-4 bg-lime-accent text-charcoal-950 font-bold rounded-xl hover:bg-lime-hover disabled:opacity-45 disabled:hover:bg-lime-accent transition-colors flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
        >
          <Send className="w-4 h-4" />
          <span className="hidden sm:inline text-sm">Send</span>
        </button>
      </form>
    </div>
  );

  if (mode === 'embedded') {
    return panelBody;
  }

  // Open floating state (nearly full-screen on mobile, well-sized bottom-right panel on desktop)
  if (windowState === 'open') {
    return (
      <>
        <div
          className="no-print fixed inset-0 bg-black/50 backdrop-blur-[2px] z-40 sm:hidden"
          onClick={() => setWindowState('minimized')}
          aria-hidden="true"
        />
        <div className="no-print fixed inset-2 sm:inset-auto sm:bottom-6 sm:right-6 z-50 flex items-end justify-end">
          {panelBody}
        </div>
      </>
    );
  }

  // Minimized floating bar state (preserves active conversation cleanly)
  if (windowState === 'minimized') {
    return (
      <div className="no-print fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50">
        <div className="flex items-center gap-2 pl-4 pr-2 py-2.5 rounded-2xl bg-charcoal-950 text-white border-2 border-lime-accent/70 shadow-2xl">
          <button
            type="button"
            onClick={() => setWindowState('open')}
            className="flex items-center gap-2.5 text-left cursor-pointer"
          >
            <div className="w-8 h-8 rounded-lg bg-forest-900 border border-lime-accent/50 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-lime-accent" />
            </div>
            <div>
              <p className="text-sm font-bold leading-tight text-white">SportsHub AI</p>
              <p className="text-[11px] text-lime-accent">
                {userTurnCount > 0 ? `${userTurnCount} message${userTurnCount === 1 ? '' : 's'} • Tap to resume` : 'Minimized • Tap to open'}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setWindowState('open')}
            title="Expand chat"
            aria-label="Expand SportsHub AI chat"
            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-lime-accent hover:bg-white/10 transition-colors cursor-pointer"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setWindowState('closed')}
            title="Close chat"
            aria-label="Close SportsHub AI chat"
            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-neutral-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  // Closed floating launcher button — large, unmistakable, and super easy to tap on mobile & desktop
  return (
    <div className="no-print fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50">
      <button
        type="button"
        onClick={() => setWindowState('open')}
        aria-label="Open SportsHub AI – Your Smart Sports Manager"
        className="group inline-flex items-center gap-3 min-h-[56px] pl-3.5 pr-5 py-3 rounded-full bg-charcoal-950 text-white border-2 border-lime-accent shadow-[0_10px_30px_rgba(0,0,0,0.45)] hover:bg-forest-900 active:scale-[0.98] transition-all cursor-pointer"
      >
        <span className="relative w-9 h-9 rounded-full bg-forest-900 border border-lime-accent/60 flex items-center justify-center shrink-0">
          <MessageSquare className="w-5 h-5 text-lime-accent" />
          <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-lime-accent ring-2 ring-charcoal-950" />
        </span>
        <span className="flex flex-col items-start leading-tight">
          <span className="text-sm font-extrabold tracking-wide text-white">SPORTSHUB AI</span>
          <span className="text-[11px] font-medium text-lime-accent">Smart Sports Manager</span>
        </span>
      </button>
    </div>
  );
}
