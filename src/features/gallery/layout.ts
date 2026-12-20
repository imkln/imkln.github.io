/** Keeps an index in range by wrapping around in either direction. */
export function wrap(value: number, count: number) {
  return ((value % count) + count) % count;
}

/** Checks whether a number is prime. */
function isPrime(value: number) {
  for (let divisor = 2; divisor * divisor <= value; divisor++) {
    if (value % divisor === 0) return false;
  }

  return value >= 2;
}

/**
 * Chooses how far apart to start consecutive rows in the image list.
 * A prime step that doesn't divide the image count lets every image start a row.
 * For small collections, start about halfway through the list instead.
 */
export function rowStride(count: number, visibleColumns: number) {
  const midpoint = Math.floor(count / 2);

  for (let stride = visibleColumns; stride <= midpoint; stride++) {
    if (isPrime(stride) && count % stride !== 0) return stride;
  }

  for (let stride = midpoint; stride >= 2; stride--) {
    if (isPrime(stride)) return stride;
  }

  return count - 1;
}

/** Finds the image index for a given column and row in the repeating grid. */
export function gridPhotoIndex(column: number, row: number, count: number, stride: number) {
  return wrap(column + row * stride, count);
}

/** Gives each image the same area while preserving its aspect ratio. */
export function tileSize(rowHeight: number, ratio: number) {
  const height = rowHeight * Math.sqrt(16 / 9 / ratio);

  return { width: height * ratio, height };
}

/** Calculates image sizes, spacing, and how many rows and columns to draw. */
export function galleryLayout(width: number, height: number, ratios: readonly number[]) {
  const rowHeight = Math.max(76, Math.min(148, width * 0.137));
  const sizes = ratios.map((ratio) => tileSize(rowHeight, ratio));

  const widest = Math.max(...sizes.map((size) => size.width));
  const tallest = Math.max(...sizes.map((size) => size.height));

  const columnSpacing = widest + Math.max(32, width * 0.075);
  const rowSpacing = tallest + Math.max(24, width * 0.035);

  const visibleColumns = Math.ceil(width / columnSpacing);
  const visibleRows = Math.ceil(height / rowSpacing);
  const offscreenColumns = Math.ceil((width * 0.76) / columnSpacing) + 1;

  return {
    width,
    height,
    sizes,
    columnSpacing,
    rowSpacing,
    offscreenColumns,
    columns: visibleColumns + 2 * offscreenColumns + 1,
    rows: visibleRows + 3,
    stride: rowStride(ratios.length, visibleColumns),
  };
}
