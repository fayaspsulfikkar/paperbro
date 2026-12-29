import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUpRight,
  BookmarkPlus,
  Check,
  Copy,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type { SavedCalculation } from '../lib/types';
import { calculateModuleContribution, calculateRequiredPaper } from '../lib/calculator';
import { formatRequiredMark } from '../lib/precision';
import { getActiveTargetAggregate, getCategoryLabel } from '../lib/rules';

interface HistoryDrawerProps {
  open: boolean;
  focusSaveForm?: boolean;
  onClose: () => void;
  history: SavedCalculation[];
  profiles: string[];
  activeProfile: string;
  onAddProfile: (name: string) => void;
  onSaveCurrent: (name: string, profile: string) => void;
  onRestore: (entry: SavedCalculation) => void;
  onRename: (id: string, name: string) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
}

export function HistoryDrawer({
  open,
  focusSaveForm = false,
  onClose,
  history,
  profiles,
  activeProfile,
  onAddProfile,
  onSaveCurrent,
  onRestore,
  onRename,
  onDuplicate,
  onDelete,
}: HistoryDrawerProps) {
  const [selectedFilter, setSelectedFilter] = useState<string>('ALL');
  const [saveName, setSaveName] = useState('');
  const [saveProfile, setSaveProfile] = useState(activeProfile);
  const [newProfileName, setNewProfileName] = useState('');
  const [addingProfile, setAddingProfile] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [justSaved, setJustSaved] = useState(false);

  useEffect(() => {
    setSaveProfile(activeProfile);
  }, [activeProfile, open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const filtered =
    selectedFilter === 'ALL'
      ? history
      : history.filter((item) => item.profile === selectedFilter);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const label = saveName.trim() || `Saved ${new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`;
    onSaveCurrent(label, saveProfile);
    setSaveName('');
    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 1600);
  };

  const handleCreateProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newProfileName.trim();
    if (!clean) return;
    onAddProfile(clean);
    setSaveProfile(clean);
    setSelectedFilter(clean);
    setNewProfileName('');
    setAddingProfile(false);
  };

  const commitRename = (id: string) => {
    if (editingName.trim()) {
      onRename(id, editingName.trim());
    }
    setEditingId(null);
    setEditingName('');
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex justify-end no-print"
          role="dialog"
          aria-modal="true"
          aria-labelledby="history-drawer-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
            onClick={onClose}
          />
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 flex h-full w-full max-w-md flex-col border-l"
            style={{
              backgroundColor: 'var(--bg)',
              borderColor: 'var(--border-strong)',
            }}
          >
            {/* Header */}
            <div
              className="flex items-center justify-between border-b px-6 py-4"
              style={{ borderColor: 'var(--border)' }}
            >
              <div>
                <h2
                  id="history-drawer-title"
                  className="text-[15px] font-semibold tracking-[-0.015em] text-[var(--fg)]"
                >
                  Saved calculations
                </h2>
                <p className="text-[11.5px] text-[var(--fg-subtle)]">
                  Stored locally in your browser. No sign-in required.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close history"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[var(--fg-muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--fg)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
              {/* Save current form */}
              <form
                onSubmit={handleSave}
                className="space-y-3 rounded-xl border p-4"
                style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
              >
                <div className="text-[12.5px] font-medium text-[var(--fg)]">
                  Save current calculation
                </div>
                <input
                  type="text"
                  autoFocus={focusSaveForm}
                  value={saveName}
                  onChange={(e) => setSaveName(e.target.value)}
                  placeholder="e.g. Semester 4 — Algorithms"
                  aria-label="Calculation name"
                  className="h-10 w-full rounded-lg border bg-[var(--surface-2)] px-3 text-[13px] text-[var(--fg)] placeholder:text-[var(--fg-subtle)] focus:border-[var(--accent)] focus:outline-none"
                  style={{ borderColor: 'var(--border)' }}
                />
                <div className="flex items-center gap-2">
                  <select
                    value={saveProfile}
                    onChange={(e) => setSaveProfile(e.target.value)}
                    aria-label="Paper profile"
                    className="h-10 flex-1 cursor-pointer rounded-lg border bg-[var(--surface-2)] px-3 text-[12.5px] text-[var(--fg)]"
                    style={{ borderColor: 'var(--border)' }}
                  >
                    {profiles.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-3.5 text-[13px] font-medium text-white transition-opacity hover:opacity-90"
                    style={{ backgroundColor: 'var(--accent)' }}
                  >
                    {justSaved ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        <span>Saved</span>
                      </>
                    ) : (
                      <>
                        <BookmarkPlus className="h-3.5 w-3.5" />
                        <span>Save</span>
                      </>
                    )}
                  </button>
                </div>
              </form>

              {/* Paper profiles filter */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11.5px] font-medium uppercase tracking-[0.06em] text-[var(--fg-subtle)]">
                    Paper profiles
                  </span>
                  <button
                    type="button"
                    onClick={() => setAddingProfile((v) => !v)}
                    className="inline-flex cursor-pointer items-center gap-1 text-[11.5px] font-medium text-[var(--fg-muted)] hover:text-[var(--fg)]"
                  >
                    <Plus className="h-3 w-3" />
                    New profile
                  </button>
                </div>

                {addingProfile && (
                  <form onSubmit={handleCreateProfile} className="flex gap-2">
                    <input
                      type="text"
                      value={newProfileName}
                      onChange={(e) => setNewProfileName(e.target.value)}
                      placeholder="Profile name (e.g. DBMS)"
                      aria-label="New profile name"
                      className="h-9 flex-1 rounded-lg border bg-[var(--surface-2)] px-2.5 text-[12.5px] text-[var(--fg)]"
                      style={{ borderColor: 'var(--border)' }}
                    />
                    <button
                      type="submit"
                      className="h-9 cursor-pointer rounded-lg border px-3 text-[12px] font-medium text-[var(--fg)] hover:bg-[var(--surface-2)]"
                      style={{ borderColor: 'var(--border-strong)' }}
                    >
                      Add
                    </button>
                  </form>
                )}

                <div className="flex flex-wrap gap-1.5">
                  {['ALL', ...profiles].map((p) => {
                    const active = selectedFilter === p;
                    return (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setSelectedFilter(p)}
                        className="cursor-pointer rounded-full border px-2.5 py-1 text-[11.5px] font-medium transition-colors"
                        style={{
                          borderColor: active ? 'var(--accent)' : 'var(--border)',
                          backgroundColor: active ? 'var(--accent-soft)' : 'var(--surface)',
                          color: active ? 'var(--fg)' : 'var(--fg-muted)',
                        }}
                      >
                        {p === 'ALL' ? 'All' : p}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Saved list */}
              <div className="space-y-2.5">
                {filtered.length === 0 ? (
                  <div
                    className="rounded-xl border border-dashed px-4 py-8 text-center text-[13px] text-[var(--fg-subtle)]"
                    style={{ borderColor: 'var(--border)' }}
                  >
                    No saved calculations yet. Save your current marks to compare subjects or
                    restore later.
                  </div>
                ) : (
                  filtered.map((item) => {
                    const target = getActiveTargetAggregate(
                      item.category,
                      item.customTargetPercent,
                      item.rules
                    );
                    const modSum = calculateModuleContribution({
                      inputMode: item.moduleInputMode,
                      directModuleAggregate: item.directModuleAggregate,
                      modules: item.modules,
                      numModules: item.numModules,
                      startModuleNumber: item.startModuleNumber,
                      predictionMode: item.predictionMode,
                      customPredictedAverage: item.customPredictedAverage,
                      moduleWeight: item.rules.moduleWeight,
                    });
                    const req = calculateRequiredPaper({
                      moduleContribution: modSum.projectedInternalContribution,
                      targetAggregate: target,
                      subjects: item.subjects,
                      rules: item.rules,
                      category: item.category,
                      isProjected: modSum.isProjected,
                    });

                    const isEditing = editingId === item.id;

                    return (
                      <div
                        key={item.id}
                        className="rounded-xl border p-3.5 transition-colors hover:border-[var(--border-strong)]"
                        style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            {isEditing ? (
                              <form
                                onSubmit={(e) => {
                                  e.preventDefault();
                                  commitRename(item.id);
                                }}
                                className="flex items-center gap-1.5"
                              >
                                <input
                                  type="text"
                                  autoFocus
                                  value={editingName}
                                  onChange={(e) => setEditingName(e.target.value)}
                                  onBlur={() => commitRename(item.id)}
                                  aria-label="Rename calculation"
                                  className="h-8 flex-1 rounded-md border bg-[var(--surface-2)] px-2 text-[13px] text-[var(--fg)]"
                                  style={{ borderColor: 'var(--accent)' }}
                                />
                              </form>
                            ) : (
                              <h3 className="truncate text-[13.5px] font-medium text-[var(--fg)]">
                                {item.name}
                              </h3>
                            )}
                            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11.5px] text-[var(--fg-subtle)]">
                              <span>{item.profile}</span>
                              <span>·</span>
                              <span>{getCategoryLabel(item.category)}</span>
                              <span>·</span>
                              <span>
                                {item.moduleInputMode === 'direct'
                                  ? `${item.directModuleAggregate || '—'}/${item.rules.moduleWeight}`
                                  : `${modSum.completedCount}/${modSum.totalModules} modules`}
                              </span>
                            </div>
                          </div>

                          <div className="shrink-0 text-right">
                            <span
                              className="font-mono-tabular text-[14px] font-semibold"
                              style={{ color: req.isImpossible ? 'var(--error)' : 'var(--fg)' }}
                            >
                              {!req.hasSufficientData
                                ? '—'
                                : req.isImpossible
                                  ? 'Impossible'
                                  : `${formatRequiredMark(req.roundedRequiredPaper ?? 0, item.rules.markingIncrement)}/${req.maxPaperMarks}`}
                            </span>
                            <div className="text-[10.5px] text-[var(--fg-subtle)]">
                              {new Date(item.updatedAt).toLocaleDateString(undefined, {
                                month: 'short',
                                day: 'numeric',
                              })}
                            </div>
                          </div>
                        </div>

                        <div
                          className="mt-3 flex items-center justify-between gap-2 border-t pt-2.5"
                          style={{ borderColor: 'var(--border)' }}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              onRestore(item);
                              onClose();
                            }}
                            className="inline-flex cursor-pointer items-center gap-1 text-[12px] font-medium text-[var(--fg)] hover:text-[var(--accent)]"
                          >
                            <span>Load</span>
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </button>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(item.id);
                                setEditingName(item.name);
                              }}
                              aria-label={`Rename ${item.name}`}
                              title="Rename"
                              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-[var(--fg-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--fg)]"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDuplicate(item.id)}
                              aria-label={`Duplicate ${item.name}`}
                              title="Duplicate"
                              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-[var(--fg-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--fg)]"
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDelete(item.id)}
                              aria-label={`Delete ${item.name}`}
                              title="Delete"
                              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-[var(--fg-muted)] hover:bg-[var(--error-soft)] hover:text-[var(--error)]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
