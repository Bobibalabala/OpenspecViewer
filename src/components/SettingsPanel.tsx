import { useSettings } from '../hooks/useSettings';
import { useState, useCallback } from 'react';
import { fetchLogs, ModelProfile } from '../lib/api';

interface Props {
  onClose?: () => void;
}

function newProfile(): ModelProfile {
  return {
    id: crypto.randomUUID(),
    name: '',
    baseUrl: '',
    apiKey: '',
    model: '',
  };
}

export function SettingsPanel({ onClose }: Props) {
  const { settings, updateSettings, testConnection } = useSettings();
  const [testResult, setTestResult] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);
  const [showLogs, setShowLogs] = useState(false);
  const [logs, setLogs] = useState('');
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showApiKey, setShowApiKey] = useState<string | null>(null);

  const profiles = settings.profiles || [];
  const activeProfileId = settings.activeProfileId || '';

  const saveProfiles = useCallback((next: ModelProfile[]) => {
    updateSettings({ profiles: next });
  }, [updateSettings]);

  const handleProfileChange = useCallback((id: string, field: keyof ModelProfile, value: string) => {
    const next = profiles.map(p =>
      p.id === id ? { ...p, [field]: value } : p
    );
    saveProfiles(next);
  }, [profiles, saveProfiles]);

  const handleAddProfile = useCallback(() => {
    const profile = newProfile();
    const next = [...profiles, profile];
    saveProfiles(next);
    if (!activeProfileId) {
      updateSettings({ activeProfileId: profile.id });
    }
  }, [profiles, activeProfileId, saveProfiles, updateSettings]);

  const handleDeleteProfile = useCallback((id: string) => {
    const next = profiles.filter(p => p.id !== id);
    saveProfiles(next);
    if (activeProfileId === id) {
      updateSettings({ activeProfileId: next[0]?.id || '' });
    }
  }, [profiles, activeProfileId, saveProfiles, updateSettings]);

  const handleSetActive = useCallback((id: string) => {
    updateSettings({ activeProfileId: id });
  }, [updateSettings]);

  const handleSave = (key: string, value: string | number) => {
    updateSettings({ [key]: value });
  };

  const handleTestConnection = async () => {
    if (profiles.length === 0) {
      setTestResult('Please add a model profile first');
      return;
    }
    setTesting(true);
    setTestResult(null);
    try {
      const result = await testConnection();
      setTestResult(result);
    } catch (e) {
      setTestResult(`Connection failed: ${e}`);
    }
    setTesting(false);
  };

  const handleViewLogs = async () => {
    setShowLogs(true);
    setLoadingLogs(true);
    try {
      const content = await fetchLogs();
      setLogs(content || 'No logs yet');
    } catch {
      setLogs('Failed to load logs');
    }
    setLoadingLogs(false);
  };

  return (
    <div className="absolute inset-0 bg-white dark:bg-gray-900 z-50 flex flex-col">
      <div className="flex items-center justify-between px-4 py-3 border-b dark:border-gray-700">
        <h1 className="text-lg font-semibold dark:text-gray-100">Settings</h1>
        {onClose && (
          <button
            onClick={onClose}
            className="px-3 py-1 text-sm border dark:border-gray-600 rounded hover:bg-gray-100 dark:hover:bg-gray-700 dark:text-gray-300"
          >
            ← Back
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-4 grid grid-cols-2 gap-4 auto-rows-min">
        <section className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4">
          <h2 className="text-sm font-semibold mb-3 dark:text-gray-200">LLM Configuration</h2>

          {profiles.length === 0 && (
            <p className="text-xs text-gray-400 dark:text-gray-500 mb-3">No model profiles configured yet.</p>
          )}

          <div className="flex flex-col gap-3">
            {profiles.map((profile) => {
              const isActive = profile.id === activeProfileId;
              const isExpanded = expandedId === profile.id;
              const isShowKey = showApiKey === profile.id;

              return (
                <div
                  key={profile.id}
                  className={`bg-white dark:bg-gray-800 border rounded-lg transition-all ${
                    isActive ? 'border-blue-300 dark:border-blue-500 ring-1 ring-blue-200 dark:ring-blue-500/30' : 'border-gray-200 dark:border-gray-700'
                  } ${isExpanded ? 'shadow-sm' : ''}`}
                >
                  {/* Collapsed header */}
                  <div
                    className="flex items-center justify-between p-3 cursor-pointer hover:bg-gray-50/50 dark:hover:bg-gray-700/50 rounded-lg"
                    onClick={() => setExpandedId(isExpanded ? null : profile.id)}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-medium truncate dark:text-gray-200">
                          {profile.name || '(unnamed)'}
                        </span>
                        {isActive && (
                          <span className="text-[10px] bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-300 px-1.5 py-0.5 rounded-full font-medium flex-shrink-0">
                            Active
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-gray-400 dark:text-gray-500 truncate mt-0.5">
                        {profile.model || 'No model set'}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 ml-2 flex-shrink-0" onClick={e => e.stopPropagation()}>
                      {!isActive && profiles.length > 1 && (
                        <button
                          onClick={() => handleSetActive(profile.id)}
                          className="text-[10px] text-gray-400 dark:text-gray-500 hover:text-blue-500 dark:hover:text-blue-400 px-1"
                        >
                          Set active
                        </button>
                      )}
                      <button
                        onClick={() => handleDeleteProfile(profile.id)}
                        className="text-gray-300 dark:text-gray-500 hover:text-red-500 dark:hover:text-red-400 transition-colors p-0.5"
                        title="Delete profile"
                      >
                        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                          <path d="M4 4.5v7M7 4.5v7M10 4.5v7" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                          <path d="M2.5 4.5h9M9.5 4.5l-.5-2H5l-.5 2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                        </svg>
                      </button>
                      <svg width="12" height="12" viewBox="0 0 12 12" fill="none"
                        className={`text-gray-300 dark:text-gray-500 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                      >
                        <path d="M4 4.5L6 6.5L8 4.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                      </svg>
                    </div>
                  </div>

                  {/* Expanded edit form */}
                  {isExpanded && (
                    <div className="px-3 pb-3 space-y-2 border-t border-gray-100 dark:border-gray-700 pt-3">
                      <div>
                        <label className="block text-[10px] text-gray-400 dark:text-gray-400 mb-0.5">Name</label>
                        <input
                          type="text"
                          value={profile.name}
                          onChange={(e) => handleProfileChange(profile.id, 'name', e.target.value)}
                          placeholder="Profile name"
                          className="w-full px-2 py-1 text-xs border dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200 rounded"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-gray-400 dark:text-gray-400 mb-0.5">Base URL</label>
                        <input
                          type="text"
                          value={profile.baseUrl}
                          onChange={(e) => handleProfileChange(profile.id, 'baseUrl', e.target.value)}
                          placeholder="https://api.openai.com/v1"
                          className="w-full px-2 py-1 text-xs border dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200 rounded"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-gray-400 dark:text-gray-400 mb-0.5">API Key</label>
                        <div className="relative">
                          <input
                            type={isShowKey ? 'text' : 'password'}
                            value={profile.apiKey}
                            onChange={(e) => handleProfileChange(profile.id, 'apiKey', e.target.value)}
                            placeholder="sk-..."
                            className="w-full px-2 py-1 text-xs border dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200 rounded pr-8"
                          />
                          <button
                            onClick={() => setShowApiKey(isShowKey ? null : profile.id)}
                            className="absolute right-1 top-1/2 -translate-y-1/2 text-[10px] text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 px-1"
                            title={isShowKey ? 'Hide' : 'Show'}
                          >
                            {isShowKey ? 'Hide' : 'Show'}
                          </button>
                        </div>
                      </div>
                      <div>
                        <label className="block text-[10px] text-gray-400 dark:text-gray-400 mb-0.5">Model</label>
                        <input
                          type="text"
                          value={profile.model}
                          onChange={(e) => handleProfileChange(profile.id, 'model', e.target.value)}
                          placeholder="gpt-4o"
                          className="w-full px-2 py-1 text-xs border dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200 rounded"
                        />
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <button
            onClick={handleAddProfile}
            className="mt-3 px-3 py-1.5 text-xs border border-dashed dark:border-gray-600 rounded hover:border-blue-400 dark:hover:border-blue-400 hover:text-blue-500 dark:hover:text-blue-400 dark:text-gray-400 transition-colors w-full"
          >
            + Add Profile
          </button>

          <div className="flex items-center gap-2 mt-3">
            <button
              onClick={handleTestConnection}
              disabled={testing}
              className="px-3 py-1 text-xs bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50"
            >
              {testing ? 'Testing...' : 'Test Connection'}
            </button>
            {testResult && <span className="text-xs text-gray-600 dark:text-gray-300">{testResult}</span>}
          </div>
        </section>

        <section className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4">
          <h2 className="text-sm font-semibold mb-3 dark:text-gray-200">Translation</h2>
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium mb-1 dark:text-gray-300">Source Language</label>
              <select
                value={settings.sourceLang}
                onChange={(e) => handleSave('sourceLang', e.target.value)}
                className="w-full px-2 py-1.5 text-sm border dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200 rounded"
              >
                <option value="auto">Auto Detect</option>
                <option value="en">English</option>
                <option value="zh">Chinese</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1 dark:text-gray-300">Target Language</label>
              <select
                value={settings.targetLang}
                onChange={(e) => handleSave('targetLang', e.target.value)}
                className="w-full px-2 py-1.5 text-sm border dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200 rounded"
              >
                <option value="zh">Chinese</option>
                <option value="en">English</option>
              </select>
            </div>
          </div>
        </section>

        <section className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4">
          <h2 className="text-sm font-semibold mb-3 dark:text-gray-200">Logs</h2>
          {!showLogs ? (
            <button
              onClick={handleViewLogs}
              className="px-3 py-1.5 text-xs border dark:border-gray-600 dark:text-gray-300 rounded hover:bg-gray-100 dark:hover:bg-gray-700"
            >
              View Logs
            </button>
          ) : (
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-gray-500 dark:text-gray-400">Application Logs</span>
                <button
                  onClick={() => setShowLogs(false)}
                  className="text-xs text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300"
                >
                  Hide
                </button>
              </div>
              <div className="bg-white dark:bg-gray-900 border dark:border-gray-600 rounded p-3 max-h-80 overflow-auto">
                {loadingLogs ? (
                  <div className="text-xs text-gray-400 dark:text-gray-500 text-center py-4">Loading...</div>
                ) : (
                  <pre className="text-[11px] font-mono text-gray-700 dark:text-gray-300 whitespace-pre-wrap break-all">
                    {logs}
                  </pre>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
