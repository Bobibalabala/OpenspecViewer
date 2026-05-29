export interface Project {
  id: string;
  name: string;
  path: string;
  effective_path: string;
}

export interface ChangeNode {
  name: string;
  date?: string;
  schema?: string;
  isArchived: boolean;
  files: string[];
  specs: string[];
}

export interface SpecNode {
  name: string;
}

export interface OpenSpecTree {
  activeChanges: ChangeNode[];
  archivedChanges: ChangeNode[];
  specs: SpecNode[];
}

export interface TaskGroup {
  title: string;
  tasks: Task[];
  total: number;
  done: number;
}

export interface Task {
  id: string;
  text: string;
  done: boolean;
  children: Task[];
}

export interface ModelProfile {
  id: string;
  name: string;
  baseUrl: string;
  apiKey: string;
  model: string;
}

export interface Settings {
  profiles: ModelProfile[];
  activeProfileId: string;
  pollingInterval: number;
  sourceLang: string;
  targetLang: string;
}

// Project APIs
export async function fetchProjects(): Promise<Project[]> {
  const res = await fetch('/api/projects');
  if (!res.ok) throw new Error('Failed to fetch projects');
  return res.json();
}

export async function addProject(path: string): Promise<Project> {
  const res = await fetch('/api/projects', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ path }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to add project' }));
    throw new Error(err.detail);
  }
  return res.json();
}

export async function removeProject(id: string): Promise<void> {
  const res = await fetch(`/api/projects/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Failed to remove project');
}

// File APIs
export async function fetchTree(projectId: string): Promise<OpenSpecTree> {
  const res = await fetch(`/api/projects/${projectId}/tree`);
  if (!res.ok) throw new Error('Failed to fetch tree');
  return res.json();
}

export async function fetchFile(projectId: string, path: string): Promise<string> {
  const res = await fetch(`/api/projects/${projectId}/file?path=${encodeURIComponent(path)}`);
  if (!res.ok) {
    if (res.status === 404) return '(file not found)';
    throw new Error('Failed to fetch file');
  }
  const data = await res.json();
  return data.content;
}

export async function fetchTasks(projectId: string, path: string): Promise<{ groups: TaskGroup[]; total: number; done: number }> {
  const res = await fetch(`/api/projects/${projectId}/tasks?path=${encodeURIComponent(path)}`);
  if (!res.ok) throw new Error('Failed to fetch tasks');
  return res.json();
}

// Settings APIs
export async function fetchSettings(): Promise<Settings> {
  const res = await fetch('/api/settings');
  if (!res.ok) throw new Error('Failed to fetch settings');
  return res.json();
}

export async function updateSettings(partial: Partial<Settings>): Promise<Settings> {
  const res = await fetch('/api/settings', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(partial),
  });
  if (!res.ok) throw new Error('Failed to update settings');
  return res.json();
}

export async function testConnection(): Promise<string> {
  try {
    const res = await fetch('/api/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        content: 'Hello',
        sourceLang: 'en',
        targetLang: 'zh',
      }),
    });
    if (res.ok) return 'Connection successful';
    const err = await res.json().catch(() => ({ detail: 'Unknown error' }));
    return `LLM API error: ${err.detail}`;
  } catch (e: any) {
    return `Connection failed: ${e.message}`;
  }
}

export async function fetchLogs(): Promise<string> {
  const res = await fetch('/api/logs');
  if (!res.ok) return '';
  const data = await res.json();
  return data.logs;
}

// SSE watch
export function watchProject(projectId: string, onEvent: (data: any) => void): EventSource {
  const es = new EventSource(`/api/projects/${projectId}/watch`);
  es.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data);
      onEvent(data);
    } catch {}
  };
  es.onerror = () => {
    // EventSource auto-reconnects
  };
  return es;
}
