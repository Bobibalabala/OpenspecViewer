import { useState, useEffect, useRef, useCallback } from 'react';
import { Project } from './useProjects';
import { fetchTree, fetchFile, watchProject, OpenSpecTree, ChangeNode, SpecNode } from '../lib/api';

interface SelectedChange {
  name: string;
  isArchived: boolean;
  files: string[];
  specs: string[];
  date?: string;
}

interface SelectedSpec {
  name: string;
  changeName?: string;
}

export function useFileSystem(
  projects: Project[],
  activeProjectId: string | null,
  loaded: boolean
) {
  const [tree, setTree] = useState<OpenSpecTree | null>(null);
  const [selectedChange, setSelectedChange] = useState<SelectedChange | null>(null);
  const [selectedSpec, setSelectedSpec] = useState<SelectedSpec | null>(null);
  const [selectedFile, setSelectedFile] = useState<string>('proposal.md');
  const [fileContent, setFileContent] = useState<string>('');
  const [pendingUpdate, setPendingUpdate] = useState(false);
  const eventSourceRef = useRef<EventSource | null>(null);

  const selectedChangeRef = useRef(selectedChange);
  const selectedSpecRef = useRef(selectedSpec);
  const selectedFileRef = useRef(selectedFile);
  useEffect(() => { selectedChangeRef.current = selectedChange; }, [selectedChange]);
  useEffect(() => { selectedSpecRef.current = selectedSpec; }, [selectedSpec]);
  useEffect(() => { selectedFileRef.current = selectedFile; }, [selectedFile]);

  const buildFilePath = useCallback((change: SelectedChange | null, spec: SelectedSpec | null, file: string): string | null => {
    if (spec) {
      if (spec.changeName && change) {
        if (change.isArchived) {
          return `changes/archive/${change.name}/specs/${spec.name}/spec.md`;
        }
        return `changes/${change.name}/specs/${spec.name}/spec.md`;
      }
      return `specs/${spec.name}/spec.md`;
    }
    if (change) {
      if (file.startsWith('spec:')) {
        const specName = file.replace('spec:', '');
        if (change.isArchived) {
          return `changes/archive/${change.name}/specs/${specName}/spec.md`;
        }
        return `changes/${change.name}/specs/${specName}/spec.md`;
      }
      if (change.isArchived) {
        return `changes/archive/${change.name}/${file}`;
      }
      return `changes/${change.name}/${file}`;
    }
    return null;
  }, []);

  const readCurrentFile = useCallback(async () => {
    if (!activeProjectId) return;

    const filePath = buildFilePath(
      selectedChangeRef.current,
      selectedSpecRef.current,
      selectedFileRef.current
    );
    if (!filePath) return;

    const content = await fetchFile(activeProjectId, filePath);
    setFileContent(content);
  }, [activeProjectId, buildFilePath]);

  const refreshTree = useCallback(async () => {
    if (!activeProjectId) return;

    const parsed = await fetchTree(activeProjectId);
    setTree(parsed);

    if (!selectedChangeRef.current && !selectedSpecRef.current) {
      const firstChange = parsed.activeChanges[0] || parsed.archivedChanges[0];
      if (firstChange) {
        setSelectedChange({
          name: firstChange.name,
          isArchived: firstChange.isArchived,
          files: firstChange.files,
          specs: firstChange.specs,
          date: firstChange.date,
        });
        setSelectedFile(firstChange.files[0] || 'proposal.md');
      }
    }
  }, [activeProjectId]);

  const refresh = useCallback(async () => {
    setPendingUpdate(false);
    await refreshTree();
    await readCurrentFile();
  }, [refreshTree, readCurrentFile]);

  // SSE watch
  useEffect(() => {
    if (!activeProjectId) return;

    // Close old connection
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
    }

    const es = watchProject(activeProjectId, (data) => {
      if (data.event === 'modified' || data.event === 'created' || data.event === 'deleted') {
        const currentPath = buildFilePath(
          selectedChangeRef.current,
          selectedSpecRef.current,
          selectedFileRef.current
        );
        if (data.relativePath && currentPath && data.relativePath === currentPath) {
          readCurrentFile();
          return;
        }
        setPendingUpdate(true);
      }
    });
    eventSourceRef.current = es;

    return () => {
      es.close();
      eventSourceRef.current = null;
    };
  }, [activeProjectId, refresh]);

  // Initial load
  useEffect(() => {
    if (loaded && activeProjectId) {
      setSelectedChange(null);
      setSelectedSpec(null);
      setFileContent('');
      refresh();
    }
  }, [loaded, activeProjectId]);

  // Re-read when selection changes
  useEffect(() => {
    if (activeProjectId) {
      readCurrentFile();
    }
  }, [selectedChange, selectedSpec, selectedFile, activeProjectId]);

  const selectChange = useCallback((name: string, isArchived: boolean) => {
    if (tree) {
      const list = isArchived ? tree.archivedChanges : tree.activeChanges;
      const found = list.find(c => c.name === name);
      if (found) {
        setSelectedSpec(null);
        setSelectedChange({ name, isArchived, files: found.files, specs: found.specs, date: found.date });
        setSelectedFile(found.files[0] || 'proposal.md');
      }
    }
  }, [tree]);

  const selectSpec = useCallback((name: string, changeName?: string) => {
    setSelectedChange(null);
    setSelectedSpec({ name, changeName });
    setSelectedFile('');
  }, []);

  return {
    tree,
    selectedChange,
    selectedSpec,
    selectedFile,
    fileContent,
    pendingUpdate,
    needPermission: false,
    grantPermission: undefined,
    refresh,
    selectChange,
    selectSpec,
    setSelectedFile,
  };
}
