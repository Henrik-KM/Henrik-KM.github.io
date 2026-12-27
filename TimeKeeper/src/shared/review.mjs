import { formatLocalDateString } from './runtime-helpers.mjs';
import { getEntrySource } from '../features/time-usage/core.mjs';

export function priorDayTotals(entries, source, now = new Date()) {
  const today = formatLocalDateString(now);
  const sums = new Map();
  for (const row of entries) {
    if (row.isRunning || getEntrySource(row) !== source) continue;
    const start = new Date(row.startTime);
    if (!Number.isFinite(+start)) continue;
    const date = formatLocalDateString(start);
    if (date >= today) continue;
    const key = JSON.stringify([source, date, row.projectId]);
    sums.set(key, (sums.get(key) || 0) + (Number(row.duration) || 0));
  }
  return sums;
}

export function recordChanges(profile, before, source, now = new Date()) {
  const after = priorDayTotals(profile.entries, source, now);
  const changed = new Set([...before.keys(), ...after.keys()]);
  const updates = [];
  for (const key of changed) {
    const initial = before.get(key) || 0,
      current = after.get(key) || 0;
    if (initial === current) continue;
    const [, date, projectId] = JSON.parse(key);
    updates.push({ key, source, date, projectId, initial, current });
  }
  if (!updates.length) return;
  const recent = Array.isArray(profile.importReview)
    ? profile.importReview
    : [];
  const keys = new Set(updates.map((row) => row.key));
  profile.importReview = [
    ...updates.sort((a, b) => b.date.localeCompare(a.date)),
    ...recent.filter((row) => !keys.has(row.key))
  ].slice(0, 200);
}
