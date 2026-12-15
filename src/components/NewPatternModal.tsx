import React, { useState } from 'react';
import { X } from 'lucide-react';
import { PatternRecord, validatePatternRecord } from '../uprp/types';

interface NewPatternModalProps {
  isOpen: boolean;
  nextSuggestedNumber: number;
  existingIds: string[];
  onClose: () => void;
  onCreate: (record: PatternRecord) => void;
}

export const NewPatternModal: React.FC<NewPatternModalProps> = ({
  isOpen,
  nextSuggestedNumber,
  existingIds,
  onClose,
  onCreate,
}) => {
  const defaultId = `UPRP-${String(nextSuggestedNumber).padStart(3, '0')}`;
  const [id, setId] = useState(defaultId);
  const [name, setName] = useState('');
  const [version, setVersion] = useState('1.0.0');
  const [domains, setDomains] = useState('Biological, Physical');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (existingIds.includes(id.trim())) {
      setError(`Pattern identifier '${id.trim()}' already exists in the registry.`);
      return;
    }
    try {
      const record = validatePatternRecord({
        id: id.trim(),
        name: name.trim(),
        version: version.trim() || '1.0.0',
        description: description.trim(),
        domain_classifications: domains
          .split(',')
          .map((d) => d.trim())
          .filter(Boolean),
        relationships: [],
      });
      onCreate(record);
      setName('');
      setDescription('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Validation failed');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-pattern-title"
    >
      <div className="w-full max-w-lg rounded-lg border border-slate-200 bg-white p-6 shadow-lg">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h2 id="new-pattern-title" className="text-base font-semibold text-slate-900">
            Register New Pattern
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded p-1 text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {error && (
            <p className="rounded border border-rose-200 bg-rose-50 px-3 py-2 font-mono text-xs text-rose-800">
              {error}
            </p>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Pattern ID (must start with UPRP-)
              </label>
              <input
                type="text"
                required
                value={id}
                onChange={(e) => setId(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Version</label>
              <input
                type="text"
                value={version}
                onChange={(e) => setVersion(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Common Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Lévy Flight Foraging"
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              Domain Classifications (comma-separated)
            </label>
            <input
              type="text"
              value={domains}
              onChange={(e) => setDomains(e.target.value)}
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Description</label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Mechanistic summary and cross-domain scope..."
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-md bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 cursor-pointer"
            >
              Save Pattern
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
