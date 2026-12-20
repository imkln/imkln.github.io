/** Splits the intro into lines so each line can animate separately. */
function splitLines(paragraph: HTMLParagraphElement) {
  const text = paragraph.textContent.trim();
  const words = text.split(/\s+/).map((value) => {
    const word = document.createElement('span');
    word.textContent = value + ' ';
    return word;
  });

  paragraph.replaceChildren(...words);

  const rows = new Map<number, string>();
  for (const word of words) {
    const top = word.offsetTop;
    rows.set(top, (rows.get(top) ?? '') + word.textContent);
  }

  const lines = [...rows.values()].map((row) => {
    const line = document.createElement('span');
    line.className = 'intro-line';

    const content = document.createElement('span');
    content.textContent = row;
    line.append(content);
    return line;
  });

  paragraph.replaceChildren(...lines);
}

/** Reveals the intro line by line, followed by the links and name. */
export async function mountAbout(root: HTMLElement) {
  root.setAttribute('data-preparing', '');
  await document.fonts.ready;

  const name = root.querySelector('h1') as HTMLHeadingElement;

  /** Fits the name across the bottom of the page. */
  function fitName() {
    const width = name.parentElement?.clientWidth;
    if (!width) return;

    name.style.fontSize = '100px';
    const scale = width / name.getBoundingClientRect().width;
    name.style.fontSize = String(100 * scale) + 'px';
  }

  fitName();
  window.addEventListener('resize', fitName);

  const paragraphs = root.querySelectorAll('p');
  paragraphs.forEach(splitLines);

  const rows = root.querySelectorAll<HTMLElement>('.intro-line, .about-links, .wordmark');
  rows.forEach((row, index) => {
    row.style.setProperty('--reveal-index', String(index));
    row.classList.add('reveal');
  });

  root.removeAttribute('data-preparing');

  const animations = root.getAnimations({ subtree: true });
  await Promise.allSettled(animations.map(({ finished }) => finished));

  for (const row of rows) {
    row.classList.remove('reveal');
    row.style.removeProperty('--reveal-index');
  }

  for (const paragraph of paragraphs) {
    paragraph.textContent = paragraph.textContent.trim();
  }
}
