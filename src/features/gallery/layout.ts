const landscapeRatio = 16 / 9;

export function wrap(value: number, count: number) {
  return ((value % count) + count) % count;
}

function isPrime(value: number) {
  for (let divisor = 2; divisor * divisor <= value; divisor++) {
    if (value % divisor === 0) return false;
  }

  return value >= 2;
}

export function rowStride(count: number, visibleColumns: number) {
  const midpoint = Math.floor(count / 2);

  // A prime that does not divide the count gives a full cycle of row starts.
  for (let stride = Math.max(2, visibleColumns); stride <= midpoint; stride++) {
    if (isPrime(stride) && count % stride !== 0) return stride;
  }

  // Small grids benefit more from separating adjacent rows than cycling all starts.
  for (let stride = midpoint; stride >= 2; stride--) {
    if (isPrime(stride)) return stride;
  }

  // With fewer than four photos, start each row one photo earlier.
  return count - 1;
}

export function gridPhotoIndex(
  column: number,
  row: number,
  count: number,
  stride: number,
) {
  return wrap(column + row * stride, count);
}

export function tileSize(rowHeight: number, ratio: number) {
  const height = rowHeight * Math.sqrt(landscapeRatio / ratio);

  return { width: height * ratio, height };
}

export function galleryLayout(
  width: number,
  height: number,
  ratios: readonly number[],
) {
  const rowHeight = Math.max(76, Math.min(148, width * 0.137));
  const sizes = ratios.map((ratio) => tileSize(rowHeight, ratio));

  const columnSpacing =
    Math.max(...sizes.map((size) => size.width)) + Math.max(32, width * 0.075);
  const rowSpacing =
    Math.max(...sizes.map((size) => size.height)) + Math.max(24, width * 0.035);

  const offscreenColumns = Math.ceil((width * 0.76) / columnSpacing) + 1;
  const visibleColumns = Math.ceil(width / columnSpacing);

  return {
    width,
    height,
    sizes,
    columnSpacing,
    rowSpacing,
    offscreenColumns,
    columns: visibleColumns + 2 * offscreenColumns + 1,
    rows: Math.ceil(height / rowSpacing) + 3,
    stride: rowStride(ratios.length, visibleColumns),
  };
}
