interface Props {
  done: number;
  total: number;
  size?: 'sm' | 'md';
}

export function ProgressBar({ done, total, size = 'md' }: Props) {
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  const height = size === 'sm' ? 'h-1.5' : 'h-2.5';
  const textSize = size === 'sm' ? 'text-[10px]' : 'text-xs';

  const color = pct === 100
    ? 'bg-green-500'
    : pct > 50
    ? 'bg-blue-500'
    : pct > 0
    ? 'bg-yellow-500'
    : 'bg-gray-300 dark:bg-gray-600';

  return (
    <div className="flex items-center gap-2">
      <div className={`flex-1 ${height} bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden`}>
        <div
          className={`${height} ${color} rounded-full transition-all duration-300`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className={`${textSize} text-gray-500 dark:text-gray-400 font-medium min-w-[60px] text-right`}>
        {done}/{total} ({pct}%)
      </span>
    </div>
  );
}
