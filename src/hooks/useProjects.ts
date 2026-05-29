import { useState, useEffect, useCallback } from 'react';
import { fetchProjects, addProject as apiAddProject, removeProject as apiRemoveProject, Project } from '../lib/api';

export type { Project };

const STORAGE_KEY = 'openspec-viewer-active-project';

function loadActiveId(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch { return null; }
}

function saveActiveId(id: string | null) {
  try {
    if (id) localStorage.setItem(STORAGE_KEY, id);
    else localStorage.removeItem(STORAGE_KEY);
  } catch {}
}

export function useProjects() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const list = await fetchProjects();
        setProjects(list);
        const activeId = loadActiveId();
        if (activeId && list.find(p => p.id === activeId)) {
          setActiveProjectId(activeId);
        } else if (list.length > 0) {
          setActiveProjectId(list[0].id);
        }
      } catch {}
      setLoaded(true);
    })();
  }, []);

  const addProject = useCallback(async (path: string) => {
    const project = await apiAddProject(path);
    setProjects(prev => [...prev, project]);
    setActiveProjectId(project.id);
    saveActiveId(project.id);
  }, []);

  const removeProject = useCallback(async (id: string) => {
    await apiRemoveProject(id);
    setProjects(prev => {
      const updated = prev.filter(p => p.id !== id);
      if (activeProjectId === id) {
        const newId = updated[0]?.id ?? null;
        setActiveProjectId(newId);
        saveActiveId(newId);
      }
      return updated;
    });
  }, [activeProjectId]);

  const setActiveProject = useCallback((id: string) => {
    setActiveProjectId(id);
    saveActiveId(id);
  }, []);

  return {
    projects,
    activeProjectId,
    loaded,
    addProject,
    removeProject,
    setActiveProject,
  };
}
