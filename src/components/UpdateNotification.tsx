interface Props {
  show: boolean;
  onRefresh: () => void;
}

export function UpdateNotification({ show, onRefresh }: Props) {
  return (
    <div
      className={`fixed top-12 left-1/2 -translate-x-1/2 z-50 transition-all duration-300 ease-out ${
        show
          ? 'opacity-100 translate-y-0'
          : 'opacity-0 -translate-y-3 pointer-events-none'
      }`}
    >
      <button
        onClick={onRefresh}
        className="flex items-center gap-2 px-4 py-2 bg-amber-50 dark:bg-amber-900/30 border border-amber-300 dark:border-amber-700 rounded-lg shadow-md hover:bg-amber-100 dark:hover:bg-amber-900/50 text-sm text-amber-800 dark:text-amber-200 whitespace-nowrap"
      >
        <span className="text-base">↻</span>
        <span>文件已更新，点击刷新</span>
      </button>
    </div>
  );
}
