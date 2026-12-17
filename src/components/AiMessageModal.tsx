import { useEffect, useState } from 'react';
import {
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  MessageSquareText,
  Sparkles,
  X,
} from 'lucide-react';

const SAMPLE_MESSAGE =
  'Adding Chacha Harish + 2 bags going to Hotel Taj, needs front seat, keep away from Uncle Ramesh';

const STORAGE_KEY = 'chaloghar_gemini_api_key';

interface AiMessageModalProps {
  isOpen: boolean;
  onClose: () => void;
  onParseAndAdd: (message: string, apiKey: string) => Promise<void>;
}

export function AiMessageModal({
  isOpen,
  onClose,
  onParseAndAdd,
}: AiMessageModalProps) {
  const [message, setMessage] = useState('');
  const [apiKey, setApiKey] = useState<string>(() => {
    try {
      return window.localStorage.getItem(STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [showKey, setShowKey] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setIsParsing(false);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isParsing) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isParsing, onClose]);

  const handleApiKeyChange = (val: string) => {
    setApiKey(val);
    try {
      if (val.trim()) {
        window.localStorage.setItem(STORAGE_KEY, val.trim());
      } else {
        window.localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // Ignore storage restrictions
    }
  };

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = message.trim();
    if (!trimmed) {
      setError('Please paste or type a WhatsApp message to parse.');
      return;
    }

    setError(null);
    setIsParsing(true);
    try {
      await onParseAndAdd(trimmed, apiKey.trim());
      setMessage('');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not parse message. Please try again.'
      );
    } finally {
      setIsParsing(false);
    }
  };

  const hasApiKey = apiKey.trim().length > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A1F1A]/40 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-parser-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isParsing) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-3xl border border-[#EADFD5] bg-[#FFFFFF] text-[#2A1F1A] shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#EADFD5] px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#FCEEE3] text-[#C86420]">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="ai-parser-modal-title"
                className="text-base font-bold text-[#2A1F1A]"
              >
                AI WhatsApp Message Parser
              </h2>
              <p className="text-xs text-[#786A5F]">
                Paste messy family messages to extract guests and auto-assign cars.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isParsing}
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-full p-1.5 text-[#786A5F] hover:bg-[#FCEEE3] hover:text-[#2A1F1A] cursor-pointer disabled:opacity-50 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-5 py-4 space-y-4">
          {error && (
            <div className="rounded-2xl border border-[#B84A39]/30 bg-[#FBEAE8] px-3 py-2 text-xs font-medium text-[#B84A39]">
              {error}
            </div>
          )}

          {/* WhatsApp Message Textarea */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="whatsapp-message-input"
                className="flex items-center gap-1.5 text-xs font-semibold text-[#2A1F1A]"
              >
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-[#FCEEE3] text-[#C86420]">
                  <MessageSquareText className="h-3 w-3" />
                </span>
                Family / Group WhatsApp Message
              </label>
              <button
                type="button"
                onClick={() => setMessage(SAMPLE_MESSAGE)}
                className="rounded-full px-2 py-0.5 text-[11px] font-semibold text-[#C86420] underline underline-offset-2 hover:bg-[#FCEEE3] cursor-pointer"
              >
                Load Example
              </button>
            </div>
            <textarea
              id="whatsapp-message-input"
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={SAMPLE_MESSAGE}
              autoFocus
              className="w-full rounded-2xl border border-[#EADFD5] bg-[#FAF4EE] px-3.5 py-2.5 text-sm text-[#2A1F1A] placeholder:text-[#786A5F] focus:border-[#C86420] focus:bg-[#FFFFFF] focus:outline-none focus:ring-1 focus:ring-[#C86420]"
            />
            <p className="mt-1 text-[11px] text-[#786A5F]">
              Tip: Paste one guest or multiple lines (supports bag counts, drop stops, front-seat/elder keywords, and avoid/feud names).
            </p>
          </div>

          {/* Optional Gemini API Key */}
          <div className="rounded-2xl border border-[#EADFD5] bg-[#FAF4EE] p-3">
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="gemini-api-key-input"
                className="flex items-center gap-1.5 text-xs font-semibold text-[#2A1F1A]"
              >
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-[#FCEEE3] text-[#C86420]">
                  <KeyRound className="h-3 w-3" />
                </span>
                Gemini API Key (Optional)
              </label>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  hasApiKey
                    ? 'bg-[#FCEEE3] text-[#9A4712]'
                    : 'border border-[#EADFD5] bg-[#FFFFFF] text-[#786A5F]'
                }`}
              >
                {hasApiKey ? 'Gemini 2.5 Flash Active' : 'Smart Local Demo Mode'}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <input
                id="gemini-api-key-input"
                type={showKey ? 'text' : 'password'}
                value={apiKey}
                onChange={(e) => handleApiKeyChange(e.target.value)}
                placeholder="Leave blank for instant Demo Mode, or paste AIza... key"
                autoComplete="off"
                className="w-full rounded-xl border border-[#EADFD5] bg-[#FFFFFF] px-3 py-1.5 font-mono text-xs text-[#2A1F1A] placeholder:text-[#786A5F] focus:border-[#C86420] focus:outline-none focus:ring-1 focus:ring-[#C86420]"
              />
              <button
                type="button"
                onClick={() => setShowKey((prev) => !prev)}
                aria-label={showKey ? 'Hide API key' : 'Show API key'}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#EADFD5] bg-[#FFFFFF] text-[#786A5F] hover:border-[#C86420] hover:bg-[#FCEEE3] hover:text-[#2A1F1A] cursor-pointer transition-colors"
              >
                {showKey ? (
                  <EyeOff className="h-3.5 w-3.5" />
                ) : (
                  <Eye className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
            <p className="mt-1.5 text-[11px] text-[#786A5F]">
              Stored only in your browser&apos;s localStorage. Never sent anywhere except Google Gemini when provided.
            </p>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-2 border-t border-[#EADFD5] pt-4">
            <button
              type="button"
              disabled={isParsing}
              onClick={onClose}
              className="rounded-full border border-[#EADFD5] bg-[#FFFFFF] px-4 py-2 text-xs font-semibold text-[#2A1F1A] hover:border-[#C86420] hover:bg-[#FCEEE3] cursor-pointer disabled:opacity-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isParsing}
              className="inline-flex items-center gap-2 rounded-full bg-[#C86420] px-4 py-2 text-xs font-bold text-[#FFFFFF] shadow-sm hover:-translate-y-0.5 hover:bg-[#B05315] cursor-pointer disabled:opacity-60 transition-all duration-200"
            >
              {isParsing ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#FFFFFF]" />
                  Parsing...
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5 text-[#FFFFFF]" />
                  Parse &amp; Auto-Add Guest
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
