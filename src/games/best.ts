/** The best result of a visitor, kept in his own browser. Private windows may refuse the storage. */
export function best(game: string, now?: number, low = false) {
  try {
    const key = `enter-${game}`,
      old = Number(localStorage.getItem(key)) || 0;
    if (now === undefined || (old && (low ? now >= old : now <= old))) return old;
    localStorage.setItem(key, String(now));
    return now;
  } catch {
    return now ?? 0;
  }
}
