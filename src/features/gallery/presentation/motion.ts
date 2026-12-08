const maxRowDelay = 120;
export const previewSlideDuration = 630;
export const previewDuration = previewSlideDuration + maxRowDelay;

export interface Tile {
  element: HTMLElement;
  photo: HTMLImageElement;
  index: number;
  row: number;
  animation?: Animation;
}

function translate(x: number, y: number) {
  return `translate(${String(x)}px,${String(y)}px)`;
}

export function sweep(
  photo: DOMRect,
  viewport: DOMRect,
  leaving: boolean,
  row: number,
  duration = 900,
) {
  const travel = viewport.width * 1.82 + photo.width + 24;

  return {
    positions: leaving ? [0, -travel] : [travel, 0],
    options: {
      duration,
      delay: Math.min(maxRowDelay, row * 29),
      easing: leaving
        ? 'cubic-bezier(.37,.04,.68,.67)'
        : 'cubic-bezier(.2,.57,.3,1)',
      fill: 'both',
    } satisfies KeyframeAnimationOptions,
  };
}

export function photoEdgePoints(x: number, y: number) {
  if (Math.hypot(x, y) < 0.2) return [];
  const horizontal = Math.tanh(x / 19) * 6;
  const vertical = Math.tanh(y / 19) * 7;
  const sides = [
    (t: number, bow: number) => [100 * t, Math.max(0, vertical * bow)],
    (t: number, bow: number) => [100 - Math.max(0, -horizontal * bow), 100 * t],
    (t: number, bow: number) => [
      100 * (1 - t),
      100 - Math.max(0, -vertical * bow),
    ],
    (t: number, bow: number) => [Math.max(0, horizontal * bow), 100 * (1 - t)],
  ];
  return sides.flatMap((side) =>
    Array.from({ length: 13 }, (_, index) => {
      const t = index / 12;
      return side(t, Math.sin(Math.PI * t) * (0.5 + 0.5 * t));
    }),
  );
}

export function photoEdge(x: number, y: number) {
  const points = photoEdgePoints(x, y);
  if (!points.length) return 'none';

  const coordinates = points.map((point) =>
    point.map((value) => `${value.toFixed(2)}%`).join(' '),
  );
  return `polygon(${coordinates.join(',')})`;
}

export function zoomGeometry(tile: DOMRect, center: DOMRect) {
  const x = tile.left + tile.width / 2 - center.left - center.width / 2;
  const y = tile.top + tile.height / 2 - center.top - center.height / 2;
  return {
    x,
    y,
    scaleX: tile.width / center.width,
    scaleY: tile.height / center.height,
  };
}

export function tileTransform(tile: DOMRect, center: DOMRect) {
  const { x, y, scaleX, scaleY } = zoomGeometry(tile, center);
  return `${translate(x, y)} scale(${String(scaleX)},${String(scaleY)})`;
}

export function moveTile(
  tile: Tile,
  area: DOMRect,
  leaving: boolean,
  duration?: number,
) {
  const box = tile.element.getBoundingClientRect();
  tile.animation?.cancel();
  const sweepLeft = leaving ? area.left : area.left - area.width * 0.72;
  const sweepRight = leaving ? area.right + area.width * 0.72 : area.right;
  if (
    box.right <= sweepLeft ||
    box.left >= sweepRight ||
    box.bottom <= area.top ||
    box.top >= area.bottom
  )
    return;
  const { positions, options } = sweep(box, area, leaving, tile.row, duration);
  const keyframes = positions.map((x) => ({ transform: translate(x, 0) }));
  tile.animation = tile.photo.animate(keyframes, options);
}
