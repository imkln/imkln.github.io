const glideMs = 110;
const coastMs = 330;
const snapDistance = 0.5;

/** Tracks and animates the pan position. */
export function createMotion(onChange: (position: { x: number; y: number }) => void) {
  const position = { x: 0, y: 0 };
  const target = { x: 0, y: 0 };

  let duration = glideMs;
  let frame = 0;
  let previousTime = 0;

  function step(time: number) {
    const elapsed = previousTime ? Math.max(1, Math.min(32, time - previousTime)) : 16;
    const gapFraction = 1 - Math.exp(-elapsed / duration);

    position.x += (target.x - position.x) * gapFraction;
    position.y += (target.y - position.y) * gapFraction;

    if (Math.hypot(target.x - position.x, target.y - position.y) < snapDistance) {
      Object.assign(position, target);
      frame = previousTime = 0;
    } else {
      previousTime = time;
      frame = requestAnimationFrame(step);
    }

    onChange(position);
  }

  function moveTarget(x: number, y: number, pace: number) {
    target.x += x;
    target.y += y;
    duration = pace;
    frame ||= requestAnimationFrame(step);
  }

  function move(x: number, y: number) {
    moveTarget(x, y, duration);
    Object.assign(position, target);
  }

  function glide(x: number, y: number) {
    moveTarget(x, y, glideMs);
  }

  function coast(x: number, y: number) {
    moveTarget(x * coastMs, y * coastMs, coastMs);
  }

  function stop() {
    if (!frame) return false;

    cancelAnimationFrame(frame);
    frame = previousTime = 0;
    Object.assign(target, position);
    return true;
  }

  function reset() {
    stop();
    target.x = target.y = position.x = position.y = 0;
  }

  return { position, move, glide, coast, stop, reset };
}
