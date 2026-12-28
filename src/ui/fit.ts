/** Makes a word fill its box: the letters get wider or narrower, so every name keeps the same height. */
export function fitWidth(el: HTMLElement, target: number, size: number, min = 75, max = 125) {
  const at = (wdth: number, px: number) => {
    el.style.fontSize = `${px}px`;
    el.style.fontStretch = `${wdth}%`;
    return el.offsetWidth;
  };
  // The reduced motion rules give everything a tiny transition, and a word that is still changing measures wrong.
  el.style.setProperty("transition", "none", "important");
  const narrow = at(min, size);
  if (narrow > target) return void at(min, (size * target) / narrow);
  if (at(max, size) <= target) return;
  let lo = min,
    hi = max;
  for (let i = 0; i < 7; i++) {
    const mid = (lo + hi) / 2;
    if (at(mid, size) > target) hi = mid;
    else lo = mid;
  }
  at(lo, size);
}
