import { useState, useMemo, useEffect, useRef } from 'react';
import MarkdownIt from 'markdown-it';
import hljs from 'highlight.js';
import { TaskView } from './TaskView';
import { TranslateButton } from './TranslateButton';
import { highlightBDD } from '../lib/bdd-highlight';

const md = new MarkdownIt({
  html: true,
  linkify: true,
  typographer: true,
  highlight: (str: string, lang: string) => {
    if (lang && hljs.getLanguage(lang)) {
      try {
        return hljs.highlight(str, { language: lang }).value;
      } catch {}
    }
    return '';
  },
});

interface Props {
  selectedChange: { name: string; files: string[]; date?: string; specs: string[] } | null;
  selectedSpec: { name: string; changeName?: string } | null;
  selectedFile: string;
  fileContent: string;
  onFileChange: (file: string) => void;
}

export function ContentPanel({
  selectedChange,
  selectedSpec,
  selectedFile,
  fileContent,
  onFileChange,
}: Props) {
  const [viewMode, setViewMode] = useState<'markdown' | 'tasks'>('markdown');
  const translationCache = useRef<Map<string, string>>(new Map());
  const [translation, setTranslation] = useState<string | null>(null);
  const [translating, setTranslating] = useState(false);

  const cacheKey = useMemo(() => {
    if (selectedChange) return `change:${selectedChange.name}:${selectedFile}`;
    if (selectedSpec) return `spec:${selectedSpec.name}`;
    return null;
  }, [selectedChange, selectedSpec, selectedFile]);

  // Restore cached translation when selection changes
  useEffect(() => {
    if (cacheKey) {
      const cached = translationCache.current.get(cacheKey);
      setTranslation(cached ?? null);
    } else {
      setTranslation(null);
    }
  }, [cacheKey]);

  const title = selectedChange
    ? selectedChange.name.replace(/^\d{4}-\d{2}-\d{2}-/, '')
    : selectedSpec
    ? selectedSpec.name
    : '';

  const specFiles = (selectedChange?.specs || []).map(s => `spec:${s}`);
  const tabs = [...(selectedChange?.files || []), ...specFiles];
  const actualTab = tabs.includes(selectedFile) ? selectedFile : tabs[0] || '';
  const isTaskFile = actualTab === 'tasks.md';

  const renderedHtml = useMemo(() => {
    if (!fileContent) return '';
    return highlightBDD(md.render(fileContent));
  }, [fileContent]);

  if (!selectedChange && !selectedSpec) {
    return (
      <div className="flex-1 flex items-center justify-center text-gray-400">
        <div className="text-center">
          <div className="text-4xl mb-2">📂</div>
          <div className="text-sm">Select a change or spec from the sidebar</div>
        </div>
      </div>
    );
  }

  const handleTranslation = (text: string) => {
    if (cacheKey) translationCache.current.set(cacheKey, text);
    setTranslation(text);
    setTranslating(false);
  };

  const handleHideTranslation = () => {
    if (cacheKey) translationCache.current.delete(cacheKey);
    setTranslation(null);
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <div className="flex items-center justify-between px-3 py-1.5 border-b dark:border-gray-700 bg-white dark:bg-gray-900 flex-shrink-0">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-200">{title}</h2>
          {selectedChange?.date && (
            <span className="text-xs text-gray-400 dark:text-gray-500">{selectedChange.date}</span>
          )}
        </div>
        <div className="flex items-center gap-1">
          {isTaskFile && (
            <button
              onClick={() => setViewMode(viewMode === 'tasks' ? 'markdown' : 'tasks')}
              className="px-2 py-0.5 text-xs border dark:border-gray-600 rounded hover:bg-gray-100 dark:hover:bg-gray-700 dark:text-gray-300"
            >
              {viewMode === 'tasks' ? 'Raw MD' : 'Task View'}
            </button>
          )}
          <TranslateButton
            content={fileContent}
            onStart={() => {
              setTranslating(true);
              setTranslation(null);
              if (cacheKey) translationCache.current.delete(cacheKey);
            }}
            onTranslation={(text) => {
              handleTranslation(text);
            }}
          />
        </div>
      </div>

      {selectedChange && tabs.length > 1 && (
        <div className="flex gap-0 px-2 pt-1.5 bg-white dark:bg-gray-900 flex-shrink-0">
          {tabs.map(tab => (
            <button
              key={tab}
              onClick={() => {
                onFileChange(tab);
                setViewMode(tab === 'tasks.md' ? 'tasks' : 'markdown');
              }}
              className={`px-3 py-1 text-xs rounded-t border-b-0 ${
                actualTab === tab
                  ? 'bg-gray-50 dark:bg-gray-800 border dark:border-gray-600 font-medium text-gray-700 dark:text-gray-200'
                  : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
              }`}
            >
              {tab.startsWith('spec:') ? tab.replace('spec:', '') : tab.replace('.md', '')}
            </button>
          ))}
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-4 bg-white dark:bg-gray-900">
        {isTaskFile && viewMode === 'tasks' ? (
          <TaskView content={fileContent} />
        ) : (
          <div
            className="markdown-body"
            dangerouslySetInnerHTML={{ __html: renderedHtml }}
          />
        )}

        {/* Skeleton loading */}
        {translating && (
          <div className="mt-4 p-3 border-t-2 border-blue-200 dark:border-blue-800 bg-blue-50/50 dark:bg-blue-900/20 rounded animate-pulse">
            <div className="h-3 bg-blue-100 dark:bg-blue-800 rounded w-24 mb-3" />
            <div className="space-y-2">
              <div className="h-2 bg-blue-100 dark:bg-blue-800 rounded w-full" />
              <div className="h-2 bg-blue-100 dark:bg-blue-800 rounded w-11/12" />
              <div className="h-2 bg-blue-100 dark:bg-blue-800 rounded w-3/4" />
            </div>
          </div>
        )}

        {/* Translation result with fade-in transition */}
        <div
          className={`mt-4 transition-all duration-300 ease-out ${
            translation && !translating
              ? 'opacity-100 translate-y-0'
              : 'opacity-0 -translate-y-2 pointer-events-none hidden'
          }`}
        >
          {translation && (
            <div className="p-3 border-t-2 border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-900/20 rounded">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-blue-700 dark:text-blue-300">Translation</span>
                <button
                  onClick={handleHideTranslation}
                  className="text-xs text-blue-500 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300"
                >
                  Hide
                </button>
              </div>
              <div
                className="markdown-body text-sm dark:text-gray-200"
                dangerouslySetInnerHTML={{ __html: highlightBDD(md.render(translation)) }}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
