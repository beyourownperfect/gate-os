import { useState } from 'react';
import { SYNC_REPO } from '../data/sync';
import { useStudy } from '../useStudy';

const NEW_REPO = `https://github.com/new?name=${SYNC_REPO}&visibility=private&description=My+GateOS+study+log`;
const NEW_KEY = 'https://github.com/settings/personal-access-tokens/new?name=GateOS+sync&description=Keeps+my+study+log+in+sync&expires_in=90&contents=write';

export function SyncSection() {
  const { sync } = useStudy();
  const [key, setKey] = useState('');
  if (sync.repo) {
    return (
      <section>
        <h2>Phone and laptop</h2>
        <p>This device is connected to your private repository <a href={`https://github.com/${sync.repo}`} target="_blank" rel="noreferrer">{sync.repo}</a>. It syncs by itself when you open the app, answer something or come back to it.</p>
        <p role="status">{sync.busy ? 'Syncing…' : sync.problem || (sync.lastAt ? `In sync at ${sync.lastAt.toLocaleTimeString('en-IN', { timeStyle: 'short' })}.` : '')}</p>
        <div className="row">
          <button className="btn go" disabled={sync.busy} onClick={sync.now}>Sync now</button>
          <button className="btn" onClick={sync.leave}>Disconnect this device</button>
        </div>
        <p className="soft">Disconnecting removes only the key. Your answers stay here and in the repository.</p>
      </section>
    );
  }
  return (
    <section>
      <h2>Use it on your phone and laptop</h2>
      <p>Your progress can sync through a private repository in your own GitHub account. Only you can see it.</p>
      <ol>
        <li><a href={NEW_REPO} target="_blank" rel="noreferrer">Create the private repository</a>. The name is filled in, so press Create.</li>
        <li><a href={NEW_KEY} target="_blank" rel="noreferrer">Make a key</a>. Choose "Only select repositories", pick {SYNC_REPO}, and press Generate. It works for 90 days.</li>
        <li>Paste the key below. Never send it to anyone.</li>
        <li>On your other device, open this page and repeat steps 2 and 3.</li>
      </ol>
      <form className="sync-form" onSubmit={(e) => { e.preventDefault(); void sync.join(key).then(() => setKey('')); }}>
        <label>Your key
          <input type="password" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} placeholder="github_pat_…" />
        </label>
        <button className="btn go" disabled={sync.busy || !key.trim()}>{sync.busy ? 'Connecting…' : 'Connect this device'}</button>
      </form>
      {sync.problem && <p role="alert"><strong>{sync.problem}</strong></p>}
    </section>
  );
}
