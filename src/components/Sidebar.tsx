import { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import { OpenSpecTree } from '../lib/api';

interface Props {
  tree: OpenSpecTree | null;
  selectedChange: { name: string; isArchived: boolean } | null;
  selectedSpec: { name: string; changeName?: string } | null;
  onSelectChange: (name: string, isArchived: boolean) => void;
  onSelectSpec: (name: string, changeName?: string) => void;
}

const MIN_WIDTH = 200;
const MAX_WIDTH = 500;
const DEFAULT_WIDTH = 280;

export function Sidebar({
  tree,
  selectedChange,
  selectedSpec,
  onSelectChange,
  onSelectSpec,
}: Props) {
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    active: true,
    archive: false,
    specs: false,
  });
  const [search, setSearch] = useState('');
  const [width, setWidth] = useState(() => {
    const saved = localStorage.getItem('sidebar-width');
    return saved ? Number(saved) : DEFAULT_WIDTH;
  });
  const dragging = useRef(false);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    dragging.current = true;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';

    const startX = e.clientX;
    const startWidth = width;

    const onMove = (ev: MouseEvent) => {
      const delta = ev.clientX - startX;
      const next = Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, startWidth + delta));
      setWidth(next);
    };

    const onUp = () => {
      dragging.current = false;
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      localStorage.setItem('sidebar-width', String(width));
    };

    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  }, [width]);

  // Persist on width change after drag ends
  useEffect(() => {
    if (!dragging.current) {
      localStorage.setItem('sidebar-width', String(width));
    }
  }, [width]);

  const filtered = useMemo(() => {
    if (!tree) return null;
    if (!search) return tree;
    const term = search.toLowerCase();
    return {
      activeChanges: tree.activeChanges.filter(c => c.name.toLowerCase().includes(term)),
      archivedChanges: tree.archivedChanges.filter(c => c.name.toLowerCase().includes(term)),
      specs: tree.specs.filter(s => s.name.toLowerCase().includes(term)),
    };
  }, [tree, search]);

  if (!tree) return null;
  if (!filtered) return null;

  const toggleSection = (key: string) => {
    setExpandedSections(prev => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div
      className="border-r dark:border-gray-700 flex flex-col bg-gray-50 dark:bg-gray-800 flex-shrink-0 relative"
      style={{ width }}
    >
      <div className="p-2">
        <input
          type="text"
          placeholder="Search changes & specs..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full px-2 py-1.5 text-xs border dark:border-gray-600 rounded bg-white dark:bg-gray-700 dark:text-gray-200 dark:placeholder-gray-400"
        />
      </div>

      <div className="flex-1 overflow-y-auto">
        <SectionHeader
          label={`Active Changes (${filtered.activeChanges.length})`}
          expanded={expandedSections.active}
          onToggle={() => toggleSection('active')}
        />
        {expandedSections.active &&
          filtered.activeChanges.map(c => (
            <TreeNode
              key={c.name}
              label={c.name}
              date={c.date}
              active={
                selectedChange?.name === c.name && !selectedChange?.isArchived
              }
              onClick={() => onSelectChange(c.name, false)}
            />
          ))}

        <SectionHeader
          label={`Archive (${filtered.archivedChanges.length})`}
          expanded={expandedSections.archive}
          onToggle={() => toggleSection('archive')}
        />
        {expandedSections.archive &&
          filtered.archivedChanges.map(c => (
            <TreeNode
              key={c.name}
              label={c.name}
              date={c.date}
              archived
              active={
                selectedChange?.name === c.name && selectedChange?.isArchived
              }
              onClick={() => onSelectChange(c.name, true)}
            />
          ))}

        <SectionHeader
          label={`Specs (${filtered.specs.length})`}
          expanded={expandedSections.specs}
          onToggle={() => toggleSection('specs')}
        />
        {expandedSections.specs &&
          filtered.specs.map(s => (
            <TreeNode
              key={s.name}
              label={s.name}
              active={selectedSpec?.name === s.name && !selectedSpec?.changeName}
              onClick={() => onSelectSpec(s.name)}
            />
          ))}
      </div>

      {/* Resize handle */}
      <div
        onMouseDown={handleMouseDown}
        className="absolute top-0 right-0 w-1 h-full cursor-col-resize hover:bg-blue-400/40 transition-colors z-10"
      />
    </div>
  );
}

function SectionHeader({
  label,
  expanded,
  onToggle,
}: {
  label: string;
  expanded: boolean;
  onToggle: () => void;
}) {
  return (
    <div
      onClick={onToggle}
      className="flex items-center gap-1 px-2 py-1.5 text-xs font-semibold text-gray-500 dark:text-gray-400 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 select-none"
    >
      <span className="text-[10px]">{expanded ? '▼' : '▶'}</span>
      {label}
    </div>
  );
}

type ChangeType = 'feat' | 'fix' | 'hotfix' | 'chore' | 'docs' | 'refactor' | null;

const TYPE_STYLES: Record<string, string> = {
  feat:     'bg-blue-100 text-blue-700',
  fix:      'bg-amber-100 text-amber-700',
  hotfix:   'bg-red-100 text-red-700',
  chore:    'bg-gray-100 text-gray-600',
  docs:     'bg-emerald-100 text-emerald-700',
  refactor: 'bg-purple-100 text-purple-700',
};

function parseChangeType(name: string): ChangeType {
  const cleaned = name.replace(/^\d{4}-\d{2}-\d{2}-/, '');
  const match = cleaned.match(/^(feat|fix|hotfix|chore|docs|refactor)-/);
  return match ? (match[1] as ChangeType) : null;
}

function TreeNode({
  label,
  date,
  active,
  archived,
  onClick,
}: {
  label: string;
  date?: string;
  active?: boolean;
  archived?: boolean;
  onClick: () => void;
}) {
  const changeType = parseChangeType(label);

  return (
    <div
      onClick={onClick}
      className={`flex items-center gap-1 px-4 py-1 text-xs cursor-pointer truncate ${
        active
          ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 font-medium'
          : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
      } ${archived ? 'opacity-70' : ''}`}
      title={label}
    >
      {changeType && (
        <span className={`text-[9px] font-semibold px-1 py-px rounded uppercase flex-shrink-0 ${TYPE_STYLES[changeType]}`}>
          {changeType}
        </span>
      )}
      <span className="truncate flex-1">{label.replace(/^\d{4}-\d{2}-\d{2}-/, '')}</span>
      {date && (
        <span className="text-[10px] text-gray-400 flex-shrink-0">{date}</span>
      )}
    </div>
  );
}
