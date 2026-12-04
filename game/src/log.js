// log.js — the survey log: every discovery, in mission time, newest last.
export const LOG_MAX = 6;

export function createLog() {
  return { entries: [] };
}

/** Add an entry. `clock` is seconds elapsed in the mission. */
export function addLog(log, text, clock) {
  const m = Math.floor(clock / 60);
  const s = Math.floor(clock % 60);
  const stamp = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  log.entries.push({ stamp, text });
  if (log.entries.length > LOG_MAX) log.entries.shift();
}

/** The entries to show, oldest first. */
export function logEntries(log) {
  return log.entries;
}
