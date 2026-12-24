import React, { useRef, useState } from 'react';
import type { AppData, ThemeMode } from '../types/models';
import { DEFAULT_EXAM_DATE } from '../types/models';
import { formatShortDate } from '../domain/study';
import { Button } from '../components/ui/Button';
import { Chip } from '../components/ui/Chip';

interface SettingsViewProps {
  data: AppData;
  onUpdateExamDate: (examDate: string) => Promise<void>;
  onUpdateTheme: (theme: ThemeMode) => Promise<void>;
  onExportBackup: () => Promise<void>;
  onRestoreBackup: (file: File) => Promise<void>;
  onLoadSampleData: () => Promise<void>;
  onClearAllStudyData: () => Promise<void>;
}

export function SettingsView({
  data,
  onUpdateExamDate,
  onUpdateTheme,
  onExportBackup,
  onRestoreBackup,
  onLoadSampleData,
  onClearAllStudyData,
}: SettingsViewProps) {
  const settings = data.settings.find((s) => s.id === 'main');
  const currentTheme: ThemeMode = settings?.theme || 'system';
  const [examDate, setExamDate] = useState(settings?.examDate || DEFAULT_EXAM_DATE);
  const [busy, setBusy] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    try {
      await onRestoreBackup(file);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="page-head">
        <h1>Settings</h1>
      </div>

      <div className="settings-grid">
        <section className="panel">
          <h2>Appearance</h2>
          <p className="helper">Choose light paper, dark notebook, or follow your device setting.</p>
          <div className="chip-row" role="group" aria-label="Theme mode">
            {(['system', 'light', 'dark'] as ThemeMode[]).map((mode) => (
              <Chip
                key={mode}
                selected={currentTheme === mode}
                onClick={() => void onUpdateTheme(mode)}
              >
                {mode === 'system' ? 'System' : mode === 'light' ? 'Light' : 'Dark'}
              </Chip>
            ))}
          </div>
        </section>

        <section className="panel">
          <h2>GATE exam date</h2>
          <div className="form-group">
            <label htmlFor="exam-date-input">Paper date</label>
            <input
              id="exam-date-input"
              className="field"
              type="date"
              value={examDate}
              onChange={(e) => {
                const value = e.target.value;
                setExamDate(value);
                if (value) void onUpdateExamDate(value);
              }}
            />
          </div>
          <p className="helper">Saved automatically. Used for the Today countdown and review cap.</p>
        </section>

        <section className="panel">
          <h2>Backup & restore</h2>
          <p className="helper">
            All study records and screenshot attachments stay in this browser’s IndexedDB. Export a
            JSON archive regularly to keep a copy.
          </p>
          <p className="helper">
            Last backup:{' '}
            <b>{settings?.lastBackupAt ? formatShortDate(settings.lastBackupAt) : 'Not exported yet'}</b>
          </p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <Button
              variant="primary"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await onExportBackup();
                } finally {
                  setBusy(false);
                }
              }}
            >
              Export backup
            </Button>
            <Button disabled={busy} onClick={() => fileInputRef.current?.click()}>
              Restore backup
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              hidden
              onChange={handleFileChange}
            />
          </div>
        </section>

        <section className="panel">
          <h2>Review schedule</h2>
          <p className="helper">
            Questions: Wrong or Guess → 1 day; Shaky → 3 days; Solid → 7, 21, then 45 days.
          </p>
          <p className="helper">
            Concept notes: Incomplete or Fuzzy → 1 day; Partial → 3 days; Can teach it → 7, 21,
            then 45 days.
          </p>
        </section>

        <section className="panel">
          <h2>Sample data & reset</h2>
          <p className="helper">
            Load sample topics, notes, screenshots, mistakes, and recall cards to test every screen,
            or clear all study data to start fresh.
          </p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <Button
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await onLoadSampleData();
                } finally {
                  setBusy(false);
                }
              }}
            >
              Load sample data
            </Button>
            <Button
              variant="danger"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await onClearAllStudyData();
                } finally {
                  setBusy(false);
                }
              }}
            >
              Clear all study data
            </Button>
          </div>
        </section>
      </div>
    </>
  );
}
