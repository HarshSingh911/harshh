import React, { useState, useEffect, useRef } from 'react';
import {
  Sparkles,
  X,
  Send,
  RotateCcw,
  ExternalLink,
  AlertCircle,
} from 'lucide-react';
import { BookingCategory, CityOption } from '../data/travelData';
import { SmileAnimeCompanion, SmileCharacterState } from './SmileAnimeCompanion';
import { GroundingSource, isSafeHttpUrl } from '../utils/smileChatUtils';

export interface SmileSuggestedSearch {
  category: BookingCategory | 'international-planner';
  fromCity: string;
  fromCode: string;
  toCity: string;
  toCode: string;
  departureDate?: string;
  travellers?: number;
  actionLabel?: string;
}

export interface SmileMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  groundingSources?: GroundingSource[];
  isError?: boolean;
}

interface SmileAIAssistantProps {
  activeCategory: BookingCategory;
  fromCity: CityOption;
  toCity: CityOption;
  departureDate: string;
  travellers: number;
  currency: string;
  onHandoffSearch: (searchData: SmileSuggestedSearch) => void;
  onNotify: (title: string, detail: string, type?: 'success' | 'info') => void;
}

export const SmileAIAssistant: React.FC<SmileAIAssistantProps> = ({
  onNotify,
}) => {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [inputMessage, setInputMessage] = useState<string>('');
  const [isTyping, setIsTyping] = useState<boolean>(false);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [manualCharacterState, setManualCharacterState] = useState<SmileCharacterState | undefined>(
    undefined
  );
  const [messages, setMessages] = useState<SmileMessage[]>([]);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      const timer = setTimeout(() => inputRef.current?.focus(), 180);
      return () => clearTimeout(timer);
    }
  }, [isOpen, messages, isTyping]);

  const handleSendMessage = async (textToSend?: string) => {
    const query = (textToSend ?? inputMessage).trim();
    if (!query || isTyping) return;

    const userMsg: SmileMessage = {
      id: `usr-${Date.now()}`,
      sender: 'user',
      text: query,
    };

    // Exclude error bubbles from conversation history sent to Gemini
    const conversationHistory = messages
      .filter((m) => !m.isError)
      .slice(-16)
      .map((m) => ({
        sender: m.sender,
        text: m.text,
      }));

    setMessages((prev) => [...prev, userMsg]);
    setInputMessage('');
    setIsTyping(true);
    setIsSpeaking(false);
    setManualCharacterState(undefined);

    try {
      const response = await fetch('/api/smile/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: query,
          conversationHistory,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok || typeof data.reply !== 'string' || !data.reply.trim()) {
        throw new Error(
          typeof data.error === 'string' && data.error.trim()
            ? data.error.trim()
            : 'Unable to get a response right now. Please try again.'
        );
      }

      const safeSources: GroundingSource[] = Array.isArray(data.groundingSources)
        ? data.groundingSources.filter(
            (s: any) => s && typeof s.title === 'string' && isSafeHttpUrl(s.uri)
          )
        : [];

      const assistantMsg: SmileMessage = {
        id: `ast-${Date.now()}`,
        sender: 'assistant',
        text: data.reply.trim(),
        groundingSources: safeSources,
      };

      setMessages((prev) => [...prev, assistantMsg]);
      setIsSpeaking(true);
      setTimeout(() => setIsSpeaking(false), 2600);
    } catch (err: any) {
      const errorMessage =
        typeof err?.message === 'string' && err.message.trim()
          ? err.message.trim()
          : 'Unable to connect right now. Please try again.';

      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender: 'assistant',
          text: errorMessage,
          isError: true,
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleClearChat = () => {
    setMessages([]);
    setInputMessage('');
    setIsSpeaking(false);
    setManualCharacterState('happy');
    setTimeout(() => setManualCharacterState(undefined), 1500);
    onNotify('New Chat', 'Conversation cleared.', 'info');
  };

  const formatInline = (text: string) => {
    const tokenRegex = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
    const parts = text.split(tokenRegex);

    return parts.map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
        return (
          <strong key={i} className="font-semibold text-slate-900">
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
        return (
          <em key={i} className="italic text-slate-700">
            {part.slice(1, -1)}
          </em>
        );
      }
      if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
        return (
          <code
            key={i}
            className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[12px] text-slate-800"
          >
            {part.slice(1, -1)}
          </code>
        );
      }
      const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch) {
        const [, label, href] = linkMatch;
        if (isSafeHttpUrl(href)) {
          return (
            <a
              key={i}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#1a73e8] underline underline-offset-2 hover:text-[#1557b0]"
            >
              {label}
            </a>
          );
        }
        return label;
      }
      return part;
    });
  };

  const renderFormattedText = (raw: string) => {
    const lines = raw.split('\n');
    return (
      <div className="space-y-1.5 text-[13.5px] leading-relaxed text-slate-800">
        {lines.map((line, idx) => {
          const trimmed = line.trim();
          if (!trimmed) {
            return <div key={idx} className="h-1" />;
          }

          if (trimmed.startsWith('### ')) {
            return (
              <h4 key={idx} className="font-semibold text-slate-900 text-[14px] pt-1">
                {formatInline(trimmed.slice(4))}
              </h4>
            );
          }
          if (trimmed.startsWith('## ')) {
            return (
              <h3 key={idx} className="font-semibold text-slate-900 text-[15px] pt-1">
                {formatInline(trimmed.slice(3))}
              </h3>
            );
          }
          if (trimmed.startsWith('# ')) {
            return (
              <h3 key={idx} className="font-semibold text-slate-900 text-[15px] pt-1">
                {formatInline(trimmed.slice(2))}
              </h3>
            );
          }

          if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
            return (
              <div key={idx} className="flex items-start gap-2 pl-1">
                <span className="text-slate-400 font-bold leading-relaxed select-none">•</span>
                <span className="flex-1">{formatInline(trimmed.slice(2))}</span>
              </div>
            );
          }

          const numberedMatch = trimmed.match(/^(\d+\.)\s+(.+)$/);
          if (numberedMatch) {
            return (
              <div key={idx} className="flex items-start gap-2 pl-1">
                <span className="text-slate-500 font-medium tabular-nums shrink-0">
                  {numberedMatch[1]}
                </span>
                <span className="flex-1">{formatInline(numberedMatch[2])}</span>
              </div>
            );
          }

          return <p key={idx}>{formatInline(trimmed)}</p>;
        })}
      </div>
    );
  };

  return (
    <>
      {/* Bottom-left Floating Launcher */}
      <div className="fixed bottom-4 left-4 sm:bottom-6 sm:left-6 z-50 flex items-start flex-col pointer-events-none select-none">
        {!isOpen && (
          <div className="pointer-events-auto relative flex flex-col items-center">
            <button
              type="button"
              onClick={() => setIsOpen(true)}
              aria-label="Open SMILE AI"
              title="Open SMILE AI"
              className="relative p-1 bg-transparent cursor-pointer group focus:outline-none drop-shadow-md"
            >
              <SmileAnimeCompanion
                size="launcher"
                isChatOpen={false}
                showSpeechBubble={false}
              />
            </button>
          </div>
        )}
      </div>

      {/* Google Gemini-style Chat Panel */}
      {isOpen && (
        <div
          role="dialog"
          aria-label="SMILE AI Chat"
          className="fixed inset-x-3 bottom-3 top-16 sm:inset-auto sm:left-6 sm:bottom-6 sm:top-auto z-50 sm:w-[410px] sm:h-[580px] max-h-[88vh] bg-white rounded-3xl shadow-[0_16px_48px_rgba(15,23,42,0.16)] border border-slate-200/90 flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        >
          {/* Clean Minimal Header */}
          <div className="bg-white px-4 py-3 flex items-center justify-between border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="relative w-9 h-9 shrink-0 flex items-center justify-center">
                <SmileAnimeCompanion
                  size="chat-header"
                  isThinking={isTyping}
                  isSpeaking={isSpeaking}
                  manualState={manualCharacterState}
                  isChatOpen={true}
                />
              </div>
              <div className="flex items-baseline gap-1.5">
                <h3 className="font-semibold text-[15px] text-slate-900 tracking-tight">
                  SMILE
                </h3>
                <span className="text-[11px] font-medium text-slate-400">
                  Gemini
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleClearChat}
                aria-label="New chat"
                title="New chat"
                className="p-2 rounded-full text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close chat"
                title="Close"
                className="p-2 rounded-full text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Scrollable Message Thread */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5 bg-white">
            {messages.length === 0 && !isTyping && (
              <div className="h-full flex flex-col items-center justify-center text-center px-6 select-none">
                <div className="w-10 h-10 rounded-full bg-[#e8f0fe] flex items-center justify-center mb-3">
                  <Sparkles className="w-5 h-5 text-[#1a73e8]" />
                </div>
                <p className="text-[15px] font-medium text-slate-800">
                  Ask anything
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Direct answers, nothing extra.
                </p>
              </div>
            )}

            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${
                  msg.sender === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                {msg.sender === 'user' ? (
                  <div className="max-w-[85%] rounded-2xl rounded-br-xs bg-[#f0f4f9] px-4 py-2.5 text-[13.5px] leading-relaxed text-slate-900">
                    <p className="whitespace-pre-wrap">{msg.text}</p>
                  </div>
                ) : msg.isError ? (
                  <div className="flex items-start gap-2.5 max-w-[92%] rounded-2xl bg-red-50 border border-red-200/80 px-3.5 py-2.5 text-xs text-red-700">
                    <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                    <p className="leading-relaxed">{msg.text}</p>
                  </div>
                ) : (
                  <div className="flex items-start gap-2.5 max-w-[95%]">
                    <div className="w-6 h-6 rounded-full bg-[#e8f0fe] flex items-center justify-center shrink-0 mt-0.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#1a73e8]" />
                    </div>
                    <div className="flex-1 min-w-0">
                      {renderFormattedText(msg.text)}

                      {msg.groundingSources && msg.groundingSources.length > 0 && (
                        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                          {msg.groundingSources.slice(0, 3).map((src, sIdx) => (
                            <a
                              key={sIdx}
                              href={src.uri}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={src.title}
                              className="inline-flex items-center gap-1 text-[11px] text-slate-600 hover:text-[#1a73e8] bg-slate-50 hover:bg-[#e8f0fe]/60 px-2 py-0.5 rounded-md border border-slate-200/80 transition-colors"
                            >
                              <span className="max-w-[140px] truncate">{src.title}</span>
                              <ExternalLink className="w-2.5 h-2.5 opacity-60 shrink-0" />
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}

            {isTyping && (
              <div className="flex items-center gap-2.5">
                <div className="w-6 h-6 rounded-full bg-[#e8f0fe] flex items-center justify-center shrink-0">
                  <Sparkles className="w-3.5 h-3.5 text-[#1a73e8] animate-pulse" />
                </div>
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#1a73e8] animate-bounce [animation-delay:-0.3s]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#1a73e8] animate-bounce [animation-delay:-0.15s]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#1a73e8] animate-bounce" />
                  <span className="ml-1">Thinking...</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Clean Google-style Input Composer */}
          <div className="p-3 bg-white border-t border-slate-100">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="flex items-center gap-2 rounded-full bg-[#f0f4f9] px-3.5 py-1.5 border border-transparent focus-within:border-[#1a73e8]/40 focus-within:bg-white focus-within:shadow-xs transition-all"
            >
              <input
                ref={inputRef}
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                placeholder="Ask SMILE"
                aria-label="Message SMILE AI"
                className="flex-1 bg-transparent text-slate-900 placeholder:text-slate-500 text-[13.5px] py-1.5 focus:outline-none"
              />

              <button
                type="submit"
                disabled={!inputMessage.trim() || isTyping}
                aria-label="Send message"
                className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors shrink-0 ${
                  inputMessage.trim() && !isTyping
                    ? 'bg-[#1a73e8] hover:bg-[#1557b0] text-white cursor-pointer'
                    : 'text-slate-400 cursor-not-allowed'
                }`}
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
