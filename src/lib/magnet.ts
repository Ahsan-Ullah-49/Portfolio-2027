/**
 * The page scrolls freely, but a scene must never stop half way between two things. `x` is the place of the scroll:
 * near a whole number the scene only leans towards the next thing, and at the half it changes over.
 */
export const magnet = (x: number, lean = 0.18) => {
  const n = Math.round(x);
  return n + (x - n) * lean;
};

/** A spring that carries a scene to its goal. Small steps keep it the same on a slow computer. */
export function makeSpring(pull: number, brake: number) {
  let speed = 0;
  return (at: number, goal: number, ms: number, most = Infinity) => {
    for (let left = Math.min(ms, 120) / 1000; left > 0; left -= 0.016) {
      const dt = Math.min(left, 0.016);
      speed = Math.min(most, Math.max(-most, speed + ((goal - at) * pull - speed * brake) * dt));
      at += speed * dt;
    }
    if (Math.abs(goal - at) > 0.0006 || Math.abs(speed) > 0.006) return at;
    speed = 0;
    return goal;
  };
}
