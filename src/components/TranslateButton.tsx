import { useState, useRef, useEffect } from 'react';
import { translateMarkdown, detectLanguage } from '../lib/llm';
import { useSettings } from '../hooks/useSettings';

interface Props {
  content: string;
  onTranslation: (text: string) => void;
  onStart?: () => void;
}

export function TranslateButton({ content, onTranslation, onStart }: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { settings, updateSettings } = useSettings();

  const profiles = settings.profiles || [];
  const activeProfileId = settings.activeProfileId || '';
  const activeProfile = profiles.find(p => p.id === activeProfileId);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    if (dropdownOpen) {
      document.addEventListener('mousedown', handler);
    }
    return () => document.removeEventListener('mousedown', handler);
  }, [dropdownOpen]);

  const handleTranslate = async () => {
    if (!content.trim()) return;
    setLoading(true);
    setError(null);
    onStart?.();

    try {
      const lang = detectLanguage(content);
      const targetLang = lang === 'zh' ? 'en' : 'zh';

      const [result] = await Promise.all([
        translateMarkdown(content, lang, targetLang, activeProfileId),
        new Promise(resolve => setTimeout(resolve, 600)),
      ]);
      onTranslation(result);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const lang = detectLanguage(content);
  const label = lang === 'zh' ? 'EN' : '中';
  const loadingLabel = lang === 'zh' ? '...' : '翻译中...';

  return (
    <div className="flex items-center gap-1">
      <style>{`
        @keyframes btn-spin {
          to { transform: rotate(360deg); }
        }
        @keyframes btn-dot-pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.3; }
        }
      `}</style>

      {/* Model selector dropdown */}
      {profiles.length > 0 && (
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setDropdownOpen(!dropdownOpen)}
            disabled={loading}
            className="px-1.5 py-0.5 text-[10px] border dark:border-gray-600 dark:text-gray-300 rounded hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-0.5 max-w-[100px] truncate disabled:opacity-40"
            title={activeProfile?.name || 'Select model'}
          >
            <span className="truncate">{activeProfile?.name || 'Select'}</span>
            <svg width="8" height="8" viewBox="0 0 8 8" fill="none"
              style={{ transform: dropdownOpen ? 'rotate(180deg)' : 'none' }}
            >
              <path d="M2 3L4 5L6 3" stroke="currentColor" strokeWidth="1" strokeLinecap="round"/>
            </svg>
          </button>
          {dropdownOpen && (
            <div className="absolute top-full left-0 mt-1 bg-white dark:bg-gray-800 border dark:border-gray-700 rounded shadow-lg z-20 min-w-[140px] max-w-[200px]">
              {profiles.map(p => (
                <button
                  key={p.id}
                  onClick={() => {
                    updateSettings({ activeProfileId: p.id });
                    setDropdownOpen(false);
                  }}
                  className={`block w-full text-left px-3 py-1.5 text-xs hover:bg-gray-50 dark:hover:bg-gray-700 truncate ${
                    p.id === activeProfileId ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 font-medium' : 'text-gray-700 dark:text-gray-200'
                  }`}
                >
                  {p.name || '(unnamed)'}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <button
        onClick={handleTranslate}
        disabled={loading || !content.trim() || profiles.length === 0}
        className="px-2 py-0.5 text-xs border dark:border-gray-600 dark:text-gray-300 rounded hover:bg-gray-100 dark:hover:bg-gray-700 inline-flex items-center gap-1.5 justify-center transition-all disabled:opacity-40"
        style={loading ? {
          cursor: 'wait',
          backgroundColor: '#eff6ff',
          borderColor: '#93c5fd',
          minWidth: '72px',
        } : undefined}
        title={
          profiles.length === 0
            ? 'Please configure a model profile in Settings'
            : lang === 'zh' ? 'Translate to English' : '翻译为中文'
        }
      >
        {loading ? (
          <span className="flex items-center gap-1.5">
            <svg
              width="14"
              height="14"
              viewBox="0 0 14 14"
              fill="none"
              style={{ animation: 'btn-spin 0.8s linear infinite' }}
            >
              <circle
                cx="7"
                cy="7"
                r="5.5"
                stroke="#3b82f6"
                strokeWidth="2"
                strokeLinecap="round"
                strokeDasharray="28"
                strokeDashoffset="8"
              />
            </svg>
            <span className="text-[11px] font-medium text-blue-600">{loadingLabel}</span>
          </span>
        ) : (
          label
        )}
      </button>
      {error && (
        <span className="text-[10px] text-red-500 max-w-[150px] truncate" title={error}>
          {error}
        </span>
      )}
    </div>
  );
}
