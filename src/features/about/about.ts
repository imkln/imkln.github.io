import { reveal } from '../../shared/styles/reveal';

/** Creates a span around some content. */
function createSpan(content: string | Node) {
  const span = document.createElement('span');
  span.append(content);

  return span;
}

/** Splits a paragraph into its rendered lines and returns a function that restores it. */
function splitLines(paragraph: HTMLParagraphElement) {
  const text = paragraph.textContent.trim();
  const words = text.split(/\s+/).map((word) => createSpan(word + ' '));
  paragraph.replaceChildren(...words);

  const rows = new Map<number, string>();
  for (const word of words) rows.set(word.offsetTop, (rows.get(word.offsetTop) ?? '') + word.textContent);

  const lines = [...rows.values()].map((row) => {
    const line = createSpan(createSpan(row));
    line.className = 'intro-line';
    return line;
  });
  paragraph.replaceChildren(...lines);

  return () => {
    paragraph.textContent = text;
  };
}

/** Sizes the name to span its container. */
function fitName(name: HTMLElement) {
  const width = name.parentElement?.clientWidth;
  if (!width) return;

  name.style.fontSize = '100px';
  const fullWidthSize = (100 * width) / name.getBoundingClientRect().width;
  name.style.fontSize = `${String(Math.min(fullWidthSize, window.innerHeight * 0.28))}px`;
}

/** Reveals the intro line by line, followed by the links and name. */
export async function mountAbout(root: HTMLElement) {
  await document.fonts.ready;

  const name = root.querySelector('h1') as HTMLElement;
  fitName(name);
  window.addEventListener('resize', () => {
    fitName(name);
  });

  const restores = [...root.querySelectorAll('p')].map(splitLines);
  const rows = [...root.querySelectorAll<HTMLElement>('.intro-line, .about-links, .wordmark')];
  rows.forEach((row, index) => {
    row.style.setProperty('--reveal-index', String(index));
  });

  root.removeAttribute('data-preparing');
  await reveal(root, rows);

  for (const restore of restores) restore();
}
