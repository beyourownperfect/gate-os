import React from 'react';
import type { NavView } from '../types/models';

interface LayoutProps {
  activeView: NavView;
  pageLabel: string;
  isDark: boolean;
  onToggleTheme: () => void;
  onNavigate: (view: NavView) => void;
  onAddQuestion: () => void;
  storageError: string | null;
  onDismissError: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{ view: Exclude<NavView, 'settings'>; label: string; icon: string }> = [
  { view: 'today', label: 'Today', icon: '⌂' },
  { view: 'topics', label: 'Topics', icon: '▧' },
  { view: 'questions', label: 'Questions', icon: '▤' },
  { view: 'mistakes', label: 'Mistakes', icon: '!' },
];

export function Layout({
  activeView,
  pageLabel,
  isDark,
  onToggleTheme,
  onNavigate,
  onAddQuestion,
  storageError,
  onDismissError,
  children,
}: LayoutProps) {
  return (
    <div className="app-shell">
      <header className="top-nav-bar">
        <a
          className="brand"
          href="#topics"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('topics');
          }}
        >
          <span className="brand-mark" aria-hidden="true">
            G
          </span>
          <span className="brand-text">GATE OS</span>
        </a>

        <nav className="top-tabs" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.view}
              type="button"
              className={`top-tab ${activeView === item.view ? 'active' : ''}`}
              aria-current={activeView === item.view ? 'page' : undefined}
              onClick={() => onNavigate(item.view)}
            >
              <span className="nav-icon" aria-hidden="true">
                {item.icon}
              </span>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="top-bar-actions">
          <button
            type="button"
            className="btn btn-primary btn-small top-add-btn"
            onClick={onAddQuestion}
          >
            + Add
          </button>
          <button
            type="button"
            className="icon-btn"
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            title={isDark ? 'Light mode' : 'Dark mode'}
            onClick={onToggleTheme}
          >
            {isDark ? '☀' : '☾'}
          </button>
          <button
            type="button"
            className={`icon-btn ${activeView === 'settings' ? 'active' : ''}`}
            aria-label={`Settings (${pageLabel})`}
            aria-current={activeView === 'settings' ? 'page' : undefined}
            onClick={() => onNavigate('settings')}
          >
            ⚙
          </button>
        </div>
      </header>

      <main className="content">
        <p className="helper">
          These are your first GateOS records. <a href="./">Back to your roadmap</a>
        </p>
        {storageError && (
          <div className="error-banner" role="alert">
            <span>{storageError}</span>
            <button
              type="button"
              className="btn btn-small btn-secondary"
              onClick={onDismissError}
            >
              Dismiss
            </button>
          </div>
        )}
        {children}
      </main>

      <nav className="bottom-nav" aria-label="Mobile navigation">
        {NAV_ITEMS.map((item) => (
          <button
            key={item.view}
            type="button"
            className={`bottom-nav-item ${activeView === item.view ? 'active' : ''}`}
            aria-current={activeView === item.view ? 'page' : undefined}
            onClick={() => onNavigate(item.view)}
          >
            <span className="nav-icon" aria-hidden="true">
              {item.icon}
            </span>
            <span>{item.label}</span>
          </button>
        ))}
        <button
          type="button"
          className="bottom-nav-item add-nav"
          onClick={onAddQuestion}
        >
          <span className="nav-icon" aria-hidden="true">
            +
          </span>
          <span>Add</span>
        </button>
      </nav>
    </div>
  );
}
