import { useState } from 'react';
import type { AppData, ThemeMode } from '../types/models';
import { DEFAULT_EXAM_DATE } from '../types/models';
import { Chip } from '../components/ui/Chip';

interface SettingsViewProps {
  data: AppData;
  onUpdateExamDate: (examDate: string) => Promise<void>;
  onUpdateTheme: (theme: ThemeMode) => Promise<void>;
}

export function SettingsView({
  data,
  onUpdateExamDate,
  onUpdateTheme,
}: SettingsViewProps) {
  const settings = data.settings.find((s) => s.id === 'main');
  const currentTheme: ThemeMode = settings?.theme || 'system';
  const [examDate, setExamDate] = useState(settings?.examDate || DEFAULT_EXAM_DATE);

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
            One backup file now holds these records and your study sessions.{' '}
            <a href="./#/backup">Open backup and restore</a>
          </p>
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
      </div>
    </>
  );
}
