import { useState } from 'react';
import { Task } from '../lib/task-parser';
import { ProgressBar } from './ProgressBar';

interface Props {
  title: string;
  tasks: Task[];
  total: number;
  done: number;
}

export function TaskCard({ title, tasks, total, done }: Props) {
  const [expanded, setExpanded] = useState(true);

  return (
    <div className="border dark:border-gray-700 rounded-lg mb-3 overflow-hidden">
      <div
        onClick={() => setExpanded(!expanded)}
        className="flex items-center gap-2 px-3 py-2 bg-gray-50 dark:bg-gray-800 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 select-none"
      >
        <span className="text-xs dark:text-gray-400">{expanded ? '▼' : '▶'}</span>
        <span className="text-sm font-medium text-gray-700 dark:text-gray-200 flex-1">{title}</span>
        <div className="w-[120px]">
          <ProgressBar done={done} total={total} size="sm" />
        </div>
      </div>

      {expanded && (
        <div className="px-3 py-2 dark:bg-gray-900">
          {tasks.map(task => (
            <TaskItem key={task.id} task={task} depth={0} />
          ))}
        </div>
      )}
    </div>
  );
}

function TaskItem({ task, depth }: { task: Task; depth: number }) {
  return (
    <div>
      <div
        className={`flex items-start gap-2 py-0.5 ${
          task.done ? 'task-done' : 'task-pending'
        }`}
        style={{ paddingLeft: depth * 16 }}
      >
        <span className="flex-shrink-0 mt-0.5">
          {task.done ? (
            <span className="text-green-500 text-xs">✅</span>
          ) : (
            <span className="text-gray-300 dark:text-gray-600 text-xs">○</span>
          )}
        </span>
        <span className="text-xs dark:text-gray-300">
          {task.text}
        </span>
      </div>
      {task.children.map(child => (
        <TaskItem key={child.id} task={child} depth={depth + 1} />
      ))}
    </div>
  );
}
