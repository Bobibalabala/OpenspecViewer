import { useState, useEffect, useCallback } from 'react';
import { useProjects } from './hooks/useProjects';
import { useFileSystem } from './hooks/useFileSystem';
import { Sidebar } from './components/Sidebar';
import { ContentPanel } from './components/ContentPanel';
import { ProjectSwitcher } from './components/ProjectSwitcher';
import { SettingsPanel } from './components/SettingsPanel';
import { AddProjectModal } from './components/AddProjectModal';
import { UpdateNotification } from './components/UpdateNotification';
import { useTheme } from './hooks/useTheme';

export default function App() {
  const { projects, activeProjectId, loaded, addProject, removeProject, setActiveProject } = useProjects();
  const { dark, toggle: toggleTheme } = useTheme();
  const [showSettings, setShowSettings] = useState(false);

  const openSettings = useCallback(() => {
    if (showSettings) return;
    setShowSettings(true);
    window.history.pushState({ settingsOpen: true }, '');
  }, [showSettings]);

  const closeSettings = useCallback(() => {
    window.history.back();
    // Fallback if no history to go back to
    setTimeout(() => setShowSettings(false), 0);
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      if (showSettings) {
        setShowSettings(false);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [showSettings]);
  const [showAddModal, setShowAddModal] = useState(false);
  const {
    tree,
    selectedChange,
    selectedSpec,
    selectedFile,
    fileContent,
    pendingUpdate,
    needPermission,
    refresh,
    selectChange,
    selectSpec,
    setSelectedFile,
  } = useFileSystem(projects, activeProjectId, loaded);

  return (
    <div className="flex flex-col h-screen bg-white dark:bg-gray-900 relative">
      {/* Header */}
      <header className="flex items-center gap-2 px-3 py-2 border-b dark:border-gray-700 bg-gray-50 dark:bg-gray-800 flex-shrink-0">
        <ProjectSwitcher
          projects={projects}
          activeProjectId={activeProjectId}
          onAdd={() => setShowAddModal(true)}
          onRemove={removeProject}
          onSelect={setActiveProject}
        />
        <button
          onClick={toggleTheme}
          className="px-2 py-1.5 text-sm bg-white dark:bg-gray-700 border dark:border-gray-600 rounded hover:bg-gray-100 dark:hover:bg-gray-600 flex-shrink-0"
          title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {dark ? '☀' : '☾'}
        </button>
        <button
          onClick={openSettings}
          className="px-2.5 py-1.5 text-sm bg-white dark:bg-gray-700 border dark:border-gray-600 rounded hover:bg-gray-100 dark:hover:bg-gray-600 flex-shrink-0"
          title="Settings"
        >
          ⚙
        </button>
      </header>

      {/* Main Content */}
      <div className="flex flex-1 overflow-hidden">
        {!tree ? (
          <div className="flex-1 flex items-center justify-center text-gray-400 dark:text-gray-500 dark:bg-gray-900">
            <div className="text-center">
              <div className="text-4xl mb-2">📂</div>
              <div className="text-sm">Select a project to view OpenSpec content</div>
            </div>
          </div>
        ) : (
          <>
            <Sidebar
              tree={tree}
              selectedChange={selectedChange}
              selectedSpec={selectedSpec}
              onSelectChange={selectChange}
              onSelectSpec={selectSpec}
            />
            <ContentPanel
              selectedChange={selectedChange}
              selectedSpec={selectedSpec}
              selectedFile={selectedFile}
              fileContent={fileContent}
              onFileChange={setSelectedFile}
            />
          </>
        )}
      </div>

      {/* Update Notification */}
      <UpdateNotification
        show={pendingUpdate}
        onRefresh={refresh}
      />

      {/* Settings Overlay */}
      {showSettings && (
        <SettingsPanel onClose={closeSettings} />
      )}

      {/* Add Project Modal */}
      <AddProjectModal
        show={showAddModal}
        onClose={() => setShowAddModal(false)}
        onSubmit={async (path) => {
          await addProject(path);
        }}
      />
    </div>
  );
}
