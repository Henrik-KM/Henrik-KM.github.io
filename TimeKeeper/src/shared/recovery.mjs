export function profileFacts(profile) {
  if (
    !Array.isArray(profile?.projects) ||
    !Array.isArray(profile?.entries) ||
    [...profile.entries, ...profile.projects].some(
      (item) => !item || typeof item !== 'object' || Array.isArray(item)
    )
  )
    throw new Error('Invalid data format. No data replaced.');
  const dates = profile.entries
    .map((e) => Date.parse(e.startTime))
    .filter(Number.isFinite)
    .sort((a, b) => a - b);
  const day = (ms) => new Date(ms).toLocaleDateString();
  const range = dates.length
    ? day(dates[0]) + ' – ' + day(dates.at(-1))
    : 'no recorded dates';
  return [
    profile.projects.length + ' projects',
    profile.entries.length + ' entries',
    profile.entries.filter((e) => e.isRunning).length + ' running',
    (profile.workouts?.entries?.length || 0) + ' workouts',
    (profile.groceries?.length || 0) + ' purchase or plan records',
    (profile.wealthHistory?.length || 0) + ' wealth snapshots',
    range,
    'revision ' + (Number(profile.backupRevision) || 0)
  ].join(' · ');
}

export function replacementPreview(current, incoming) {
  const before = profileFacts(current),
    after = profileFacts(incoming);
  const ids = new Set(incoming.entries.map((e) => e.id));
  const outgoing = current.entries.filter((e) => !ids.has(e.id));
  const lostTimers = outgoing.filter((e) => e.isRunning).length;
  return (
    'On this device\n' +
    before +
    '\n\nSelected copy\n' +
    after +
    '\n\n' +
    outgoing.length +
    ' current entries absent from the selected copy' +
    (lostTimers ? ' including ' + lostTimers + ' running timers' : '') +
    '. Replaces all sections, including finances and workouts. A recovery copy will be kept on this device.'
  );
}

export function preservesRecords(current, incoming) {
  if (incoming.pendingRestoreReview) return false;
  // Initialising a blank device can advance its save clock before its first restore.
  if (
    !current.entries.length &&
    !current.projects.length &&
    !current.wealthHistory?.length &&
    !current.groceries?.length &&
    !current.monthlyRecurringPayments?.length &&
    !current.workouts?.entries?.length
  )
    return true;
  const latestTimers = new Set(
    incoming.entries.filter((row) => row.isRunning).map((row) => row.id)
  );
  if (current.entries.some((row) => row.isRunning && !latestTimers.has(row.id)))
    return false;
  const workouts = new Set(
    (incoming.workouts?.entries || []).map((row) => row.id ?? row.timestamp)
  );
  if (
    current.workouts?.entries?.some(
      (row) => !workouts.has(row.id ?? row.timestamp)
    )
  )
    return false;
  if (Date.parse(current.updatedAt) > Date.parse(incoming.updatedAt))
    return false;
  for (const key of [
    'entries',
    'projects',
    'wealthHistory',
    'groceries',
    'monthlyRecurringPayments'
  ]) {
    const ids = new Set((incoming[key] || []).map((row) => row.id ?? row.date));
    if ((current[key] || []).some((row) => !ids.has(row.id ?? row.date)))
      return false;
  }
  return (
    (Number(incoming.backupRevision) || 0) >=
    (Number(current.backupRevision) || 0)
  );
}

export function isZeroCreditImport(entry) {
  return (
    ['codex', 'claude', 'antigravity'].includes(entry.source) &&
    entry.duration === 0 &&
    entry.focusFactor === 0 &&
    entry.manualFactor === 0 &&
    !entry.isRunning
  );
}
