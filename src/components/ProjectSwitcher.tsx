import { useState, useRef, useEffect } from 'react';

interface Props {
  projects: { id: string; name: string }[];
  activeProjectId: string | null;
  onAdd: () => void;
  onRemove: (id: string) => Promise<void>;
  onSelect: (id: string) => void;
}

export function ProjectSwitcher({
  projects,
  activeProjectId,
  onAdd,
  onRemove,
  onSelect,
}: Props) {
  const [open, setOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [removing, setRemoving] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const confirmRef = useRef<HTMLDivElement>(null);

  const activeProject = projects.find(p => p.id === activeProjectId);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
      if (
        confirmRef.current &&
        !confirmRef.current.contains(e.target as Node) &&
        ref.current &&
        !ref.current.contains(e.target as Node)
      ) {
        setConfirmOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const handleRemove = async () => {
    if (!activeProjectId) return;
    setRemoving(true);
    try {
      await onRemove(activeProjectId);
    } finally {
      setRemoving(false);
      setConfirmOpen(false);
    }
  };

  return (
    <div className="flex items-center gap-2 px-3 py-2 bg-gray-50/80 dark:bg-gray-800/80 rounded-lg border border-gray-200 dark:border-gray-700">
      <div ref={ref} className="relative flex-1 min-w-[200px]">
        <button
          onClick={() => { setOpen(!open); setConfirmOpen(false); }}
          className="w-full flex items-center justify-between pl-3 pr-2 py-1.5 text-sm bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md hover:border-gray-400 dark:hover:border-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent transition-shadow"
        >
          <span className={activeProject ? 'text-gray-700 dark:text-gray-200 truncate' : 'text-gray-400 dark:text-gray-500'}>
            {activeProject ? activeProject.name : (projects.length === 0 ? 'No projects' : 'Select project...')}
          </span>
          <span className={`text-[10px] text-gray-400 dark:text-gray-500 transition-transform ml-1 flex-shrink-0 ${open ? 'rotate-180' : ''}`}>
            ▼
          </span>
        </button>

        {open && (
          <div className="absolute top-full left-0 mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md shadow-lg z-50 max-h-60 overflow-y-auto min-w-[280px]">
            {projects.length === 0 ? (
              <div className="px-3 py-2 text-xs text-gray-400 dark:text-gray-500">No projects</div>
            ) : (
              projects.map(p => (
                <button
                  key={p.id}
                  onClick={() => {
                    onSelect(p.id);
                    setOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2 text-sm hover:bg-blue-50 dark:hover:bg-gray-700 transition-colors truncate ${
                    p.id === activeProjectId
                      ? 'text-blue-600 dark:text-blue-300 bg-blue-50/50 dark:bg-blue-900/20 font-medium'
                      : 'text-gray-700 dark:text-gray-200'
                  }`}
                >
                  {p.name}
                </button>
              ))
            )}
          </div>
        )}
      </div>

      <button
        onClick={() => { setConfirmOpen(false); onAdd(); }}
        className="flex-shrink-0 w-7 h-7 flex items-center justify-center text-sm text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800 rounded-md hover:bg-blue-100 dark:hover:bg-blue-900/50 hover:border-blue-300 dark:hover:border-blue-700 transition-colors"
        title="Add Project"
      >
        +
      </button>

      {activeProjectId && (
        <div className="relative" ref={confirmRef}>
          <button
            onClick={() => setConfirmOpen(!confirmOpen)}
            disabled={removing}
            className="flex-shrink-0 px-2 h-7 flex items-center justify-center text-xs rounded-md border text-gray-400 dark:text-gray-500 bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-600 hover:text-red-500 dark:hover:text-red-400 hover:border-red-200 dark:hover:border-red-800 hover:bg-red-50 dark:hover:bg-red-900/20 disabled:opacity-50 transition-colors"
            title="Remove Project"
          >
            {removing ? '...' : '×'}
          </button>

          {confirmOpen && (
            <div className="absolute right-0 top-full mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md shadow-lg z-50 p-3 min-w-[200px]">
              <p className="text-xs text-gray-600 dark:text-gray-300 mb-2">
                Remove <span className="font-medium text-gray-800 dark:text-gray-100">{activeProject?.name}</span>?
              </p>
              <div className="flex items-center justify-end gap-2">
                <button
                  onClick={() => setConfirmOpen(false)}
                  disabled={removing}
                  className="px-3 py-1 text-xs border dark:border-gray-600 dark:text-gray-300 rounded hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleRemove}
                  disabled={removing}
                  className="px-3 py-1 text-xs bg-red-500 text-white rounded hover:bg-red-600 disabled:opacity-50 transition-colors"
                >
                  {removing ? 'Removing...' : 'Delete'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
