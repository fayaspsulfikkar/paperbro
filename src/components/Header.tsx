import { AnimatePresence, motion } from 'motion/react';
import {
  BookmarkPlus,
  Download,
  History,
  Moon,
  MoreHorizontal,
  RotateCcw,
  Sun,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { ThemeMode } from '../lib/types';
import { Logo } from './Logo';

interface HeaderProps {
  theme: ThemeMode;
  historyCount: number;
  onToggleTheme: () => void;
  onOpenHistory: () => void;
  onOpenSave: () => void;
  onOpenExport: () => void;
  onOpenReset: () => void;
}

export function Header({
  theme,
  historyCount,
  onToggleTheme,
  onOpenHistory,
  onOpenSave,
  onOpenExport,
  onOpenReset,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  const run = (fn: () => void) => {
    setMenuOpen(false);
    fn();
  };

  return (
    <header className="no-print relative z-30">
      <div className="mx-auto flex h-14 max-w-[980px] items-center justify-between px-5 sm:px-8">
        <a
          href="#top"
          className="inline-flex items-center gap-2 text-[var(--fg)] no-underline"
        >
          <Logo size={20} />
          <span className="text-[14.5px] font-semibold tracking-[-0.02em]">Gradient</span>
        </a>

        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            aria-label="More options"
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-[var(--fg-muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--fg)]"
          >
            <MoreHorizontal className="h-[18px] w-[18px]" strokeWidth={1.8} />
          </button>

          <AnimatePresence>
            {menuOpen && (
              <motion.div
                role="menu"
                initial={{ opacity: 0, y: -4, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.97 }}
                transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                className="absolute right-0 mt-1.5 w-52 overflow-hidden rounded-xl border p-1.5 shadow-xl"
                style={{
                  backgroundColor: 'var(--surface)',
                  borderColor: 'var(--border-strong)',
                }}
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => run(onOpenHistory)}
                  className="flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-left text-[13px] text-[var(--fg)] transition-colors hover:bg-[var(--surface-2)]"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <History className="h-3.5 w-3.5 text-[var(--fg-muted)]" />
                    History
                  </span>
                  {historyCount > 0 && (
                    <span className="font-mono-tabular text-[11px] text-[var(--fg-subtle)]">
                      {historyCount}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => run(onOpenSave)}
                  className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] text-[var(--fg)] transition-colors hover:bg-[var(--surface-2)]"
                >
                  <BookmarkPlus className="h-3.5 w-3.5 text-[var(--fg-muted)]" />
                  Save calculation
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => run(onOpenExport)}
                  className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] text-[var(--fg)] transition-colors hover:bg-[var(--surface-2)]"
                >
                  <Download className="h-3.5 w-3.5 text-[var(--fg-muted)]" />
                  Export report
                </button>

                <div
                  className="my-1 border-t"
                  style={{ borderColor: 'var(--border)' }}
                />

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => run(onToggleTheme)}
                  className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] text-[var(--fg)] transition-colors hover:bg-[var(--surface-2)]"
                >
                  {theme === 'dark' ? (
                    <>
                      <Sun className="h-3.5 w-3.5 text-[var(--fg-muted)]" />
                      Light theme
                    </>
                  ) : (
                    <>
                      <Moon className="h-3.5 w-3.5 text-[var(--fg-muted)]" />
                      Dark theme
                    </>
                  )}
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => run(onOpenReset)}
                  className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] text-[var(--fg-muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--error)]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset calculator
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}
