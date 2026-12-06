const TRANSITION_START = 0.25;
const TRANSITION_END = 0.75;
const SETTLE_MIDPOINT = 0.5;
const REST_PADDING = 0.02;

export function clampProgress(value: number) {
  return Math.max(0, Math.min(1, value));
}

export function collectionPosition(
  position: number,
  count: number,
  current: number | undefined,
) {
  const before = Math.min(count - 2, Math.floor(position));
  const after = before + 1;
  const progress = clampProgress(
    (position - before - TRANSITION_START) /
      (TRANSITION_END - TRANSITION_START),
  );
  if (progress === 0) return { current: before };
  if (progress === 1) return { current: after };
  return {
    current: current === before || current === after ? current : undefined,
    transition: {
      before,
      after,
      reveal: progress * progress * (3 - 2 * progress),
    },
  };
}

export function settleTo(position: number, direction: number) {
  const interval = Math.floor(position);
  const progress = position - interval;
  if (
    direction > 0 &&
    progress >= SETTLE_MIDPOINT &&
    progress < TRANSITION_END
  ) {
    return interval + TRANSITION_END + REST_PADDING;
  }
  if (
    direction < 0 &&
    progress <= SETTLE_MIDPOINT &&
    progress > TRANSITION_START
  ) {
    return interval + TRANSITION_START - REST_PADDING;
  }
  return undefined;
}

export function measureScroll(
  top: number,
  height: number,
  stageHeight: number,
  intervals: number,
  scrollY: number,
) {
  const step = Math.max(1, (height - stageHeight) / intervals);
  return {
    position: Math.max(0, Math.min(intervals, -top / step)),
    step,
    start: scrollY + top,
  };
}
