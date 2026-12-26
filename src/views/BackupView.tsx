import { useState } from 'react';
import { makeBackup, restoreFullBackup } from '../data/backup';
import { Fold, useFolds } from '../components/Folds';
import { PicturesSection } from './PicturesSection';
import { SyncSection } from './SyncSection';
import { useStudy } from '../useStudy';

const LAST = 'gateos-last-backup';
const readLast = () => { try { return localStorage.getItem(LAST); } catch { return null; } };

export function BackupView() {
  const { db, log, reload, sync } = useStudy();
  const [last, setLast] = useState(readLast);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const folds = useFolds('backup', (id) => id === 'sync');
  const answers = log.filter((e) => e.kind === 'answer').length;

  const run = async (job: () => Promise<string>) => {
    setBusy(true);
    setMessage('');
    try { setMessage(await job()); } catch (e) { setMessage(e instanceof Error ? e.message : 'That did not work.'); }
    setBusy(false);
  };
  const save = () => run(async () => {
    const now = new Date(), file = new Blob([JSON.stringify(await makeBackup(db!))], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(file);
    link.download = `gateos-backup-${now.toLocaleDateString('en-CA')}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
    try { localStorage.setItem(LAST, now.toISOString()); } catch { /* only the date is lost */ }
    setLast(now.toISOString());
    return 'Your backup is in your downloads. Keep a copy outside this computer.';
  });
  const restore = (file: File) => run(async () => {
    let content: unknown;
    try { content = JSON.parse(await file.text()); } catch { throw new Error('This is not a GateOS backup file. Nothing was changed.'); }
    const { added } = await restoreFullBackup(db!, content);
    await reload();
    return `Restored. ${added} new ${added === 1 ? 'entry was' : 'entries were'} added to your study log, and nothing was removed.`;
  });
  return (
    <main className="page">
      <h1>Backup and sync</h1>
      <p className="big">{sync.repo ? 'Your answers sync between your devices. Save a backup once a week as well.' : 'Your answers are kept only in this browser. Save a backup every day you study.'}</p>
      <p>{answers} {answers === 1 ? 'answer' : 'answers'} saved here. Last backup: {last ? new Date(last).toLocaleString('en-IN', { dateStyle: 'long', timeStyle: 'short' }) : 'never'}.</p>
      <div className="row">
        <button className="btn go" disabled={busy || !db} onClick={() => void save()}>Save a backup</button>
        <label className={`btn ${busy || !db ? 'off' : ''}`}>Restore a backup
          <input type="file" accept="application/json,.json" className="hidden-input" disabled={busy || !db}
            onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void restore(f); }} />
        </label>
      </div>
      <p role="status">{message}</p>
      <Fold id="sync" folds={folds} title={<h2>Phone and laptop</h2>} side={<span className={`chip ${sync.problem ? 'missed' : 'done'}`}>{sync.problem ? 'Needs a look' : sync.repo ? 'Connected' : 'Not connected'}</span>}><div className="fold-body"><SyncSection /></div></Fold>
      <Fold id="pictures" folds={folds} title={<h2>Your original pictures</h2>}><div className="fold-body"><PicturesSection /></div></Fold>
      <Fold id="restore" folds={folds} title={<h2>What restoring does</h2>}><div className="fold-body">
        <p>It only adds. Answers from the file join the ones already here. Backups from your first GateOS app work too.</p>
      </div></Fold>
      <Fold id="first" folds={folds} title={<h2>Your first GateOS records</h2>}><div className="fold-body">
        <p>The questions and notes you saved before are untouched. They are part of every backup, but they don't sync.</p>
        <a href="./?old">Open them</a>
      </div></Fold>
    </main>
  );
}
