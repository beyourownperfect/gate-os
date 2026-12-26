import type { Step } from '../../domain/topic';
import type { Draft } from '../../data/place';

// After a miss: which idea broke down, and why. Both are saved when you continue.
export function WhyMissed({ ideas, draft, setDraft }: { ideas: Step[]; draft: Draft; setDraft: (d: Partial<Draft>) => void }) {
  return (
    <section>
      <h3>Which explanation broke down?</h3>
      <div className="options">
        {ideas.map((x) => (
          <button key={x.id} className={`btn ${draft.brokeAt === x.id ? 'picked' : ''}`} aria-pressed={draft.brokeAt === x.id} onClick={() => setDraft({ brokeAt: x.id })}>{x.q}</button>
        ))}
      </div>
      <label>Why did I get it wrong? Type it, or paste your analysis.
        <textarea id="why" rows={3} value={draft.why ?? ''} onChange={(e) => setDraft({ why: e.target.value })} />
      </label>
    </section>
  );
}
