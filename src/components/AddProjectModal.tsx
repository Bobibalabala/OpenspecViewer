import { useState, useRef, useEffect } from 'react';

interface Props {
  show: boolean;
  onClose: () => void;
  onSubmit: (path: string) => Promise<void>;
}

export function AddProjectModal({ show, onClose, onSubmit }: Props) {
  const [path, setPath] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (show) {
      setPath('');
      setError(null);
      setLoading(false);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [show]);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (show) window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [show, onClose]);

  if (!show) return null;

  const handleSubmit = async () => {
    const trimmed = path.trim();
    if (!trimmed) {
      setError('Please enter a project path');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await onSubmit(trimmed);
      onClose();
    } catch (e: any) {
      setError(e.message || 'Failed to add project');
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSubmit();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm transition-opacity"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-[420px] p-5 mx-4">
        <h2 className="text-base font-semibold text-gray-800 dark:text-gray-100 mb-4">Add Project</h2>

        <div className="mb-4">
          <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
            Project Path
          </label>
          <input
            ref={inputRef}
            type="text"
            value={path}
            onChange={(e) => {
              setPath(e.target.value);
              setError(null);
            }}
            onKeyDown={handleKeyDown}
            placeholder="~/my-project/openspec"
            className="w-full px-3 py-2 text-sm border dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent"
          />
          <p className="text-[11px] text-gray-400 dark:text-gray-500 mt-1">
            Point to a directory containing openspec/ folder, or the openspec/ folder itself.
          </p>
        </div>

        {error && (
          <div className="mb-3 py-1.5 px-2.5 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded text-xs text-red-600 dark:text-red-400">
            {error}
          </div>
        )}

        <div className="flex justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-1.5 text-sm border dark:border-gray-600 dark:text-gray-300 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-600"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="px-4 py-1.5 text-sm bg-blue-500 text-white rounded-md hover:bg-blue-600 disabled:opacity-50 inline-flex items-center gap-1.5"
          >
            {loading && (
              <span className="inline-block w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
            )}
            {loading ? 'Adding...' : 'Add'}
          </button>
        </div>
      </div>
    </div>
  );
}
