export interface Task {
  id: string;
  text: string;
  done: boolean;
  children: Task[];
}

export interface TaskGroup {
  title: string;
  tasks: Task[];
  total: number;
  done: number;
}

export function parseTasks(markdown: string): TaskGroup[] {
  const lines = markdown.split('\n');
  const groups: TaskGroup[] = [];
  let currentGroup: TaskGroup | null = null;
  let taskStack: { task: Task; indent: number }[] = [];

  for (const line of lines) {
    const headingMatch = line.match(/^##\s+(.+)/);
    if (headingMatch) {
      if (currentGroup) {
        groups.push(currentGroup);
      }
      currentGroup = {
        title: headingMatch[1].trim(),
        tasks: [],
        total: 0,
        done: 0,
      };
      taskStack = [];
      continue;
    }

    if (!currentGroup) continue;

    const taskMatch = line.match(/^(\s*)[-*]\s+\[(\s|x)\]\s+(.+)/);
    if (taskMatch) {
      const indent = taskMatch[1].length;
      const done = taskMatch[2] === 'x';
      const text = taskMatch[3].trim();

      const task: Task = {
        id: `${groups.length}-${currentGroup.tasks.length}`,
        text,
        done,
        children: [],
      };

      while (taskStack.length > 0 && taskStack[taskStack.length - 1].indent >= indent) {
        taskStack.pop();
      }

      if (taskStack.length === 0) {
        currentGroup.tasks.push(task);
      } else {
        taskStack[taskStack.length - 1].task.children.push(task);
      }

      taskStack.push({ task, indent });
      currentGroup.total++;
      if (done) currentGroup.done++;
    }
  }

  if (currentGroup) {
    groups.push(currentGroup);
  }

  return groups;
}

export function getOverallProgress(groups: TaskGroup[]): { total: number; done: number } {
  let total = 0;
  let done = 0;
  for (const g of groups) {
    total += g.total;
    done += g.done;
  }
  return { total, done };
}
