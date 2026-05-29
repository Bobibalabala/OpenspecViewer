import { useMemo } from 'react';
import { parseTasks, getOverallProgress } from '../lib/task-parser';
import { ProgressBar } from './ProgressBar';
import { TaskCard } from './TaskCard';

interface Props {
  content: string;
}

export function TaskView({ content }: Props) {
  const groups = useMemo(() => parseTasks(content), [content]);
  const progress = useMemo(() => getOverallProgress(groups), [groups]);

  if (groups.length === 0) {
    return (
      <div className="text-gray-400 dark:text-gray-500 text-sm text-center py-8">
        No tasks found in this file
      </div>
    );
  }

  return (
    <div>
      <div className="mb-4 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
        <div className="flex items-center justify-between mb-1">
          <span className="text-sm font-semibold text-gray-700 dark:text-gray-200">
            Overall Progress
          </span>
          <span className="text-xs text-gray-500 dark:text-gray-400">
            {progress.done} of {progress.total} tasks complete
          </span>
        </div>
        <ProgressBar done={progress.done} total={progress.total} />
      </div>

      {groups.map((group, idx) => (
        <TaskCard
          key={idx}
          title={group.title}
          tasks={group.tasks}
          total={group.total}
          done={group.done}
        />
      ))}
    </div>
  );
}
