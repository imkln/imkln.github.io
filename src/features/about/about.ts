function revealLines(paragraph: HTMLElement, text: string, offset: number) {
  const words = text.split(' ').map((value) => {
    const word = document.createElement('span');
    word.textContent = value;
    return word;
  });
  paragraph.replaceChildren(
    ...words.flatMap((word, index) => (index ? [' ', word] : [word])),
  );

  const rows = new Map<number, string[]>();
  for (const word of words) {
    const top = word.offsetTop;
    const row = rows.get(top) ?? [];
    row.push(word.textContent);
    rows.set(top, row);
  }

  const lines = [...rows.values()].map((row, index) => {
    const line = document.createElement('span');
    line.className = 'intro-line reveal';
    line.style.setProperty('--reveal-index', String(offset + index));
    const content = document.createElement('span');
    content.textContent = row.join(' ') + ' ';
    line.append(content);
    return line;
  });
  paragraph.replaceChildren(...lines);
  return lines.length;
}

async function reveal(
  root: HTMLElement,
  paragraphs: readonly HTMLElement[],
  trailingRows: readonly HTMLElement[],
) {
  root.setAttribute('data-preparing', '');
  await document.fonts.ready;

  let lineCount = 0;
  const originals = paragraphs.map((paragraph) => {
    const text = paragraph.textContent.trim().replace(/\s+/g, ' ');
    lineCount += revealLines(paragraph, text, lineCount);
    return { paragraph, text };
  });
  trailingRows.forEach((row, index) => {
    row.style.setProperty('--reveal-index', String(lineCount + index));
    row.classList.add('reveal');
  });
  root.removeAttribute('data-preparing');
  await Promise.allSettled(
    trailingRows
      .flatMap((row) => row.getAnimations({ subtree: true }))
      .map(({ finished }) => finished),
  );
  for (const { paragraph, text } of originals) paragraph.textContent = text;
  for (const row of trailingRows) {
    row.classList.remove('reveal');
    row.style.removeProperty('--reveal-index');
  }
}

export function mountAbout(root: HTMLElement) {
  const paragraphs = [
    ...root.querySelectorAll<HTMLElement>('.intro, .personal'),
  ];
  const links = root.querySelector<HTMLElement>('.about-links');
  const wordmark = root.querySelector<HTMLElement>('.wordmark');
  const name = wordmark?.querySelector('h1');
  if (!links || !wordmark || !name) return;

  const fit = () => {
    name.style.setProperty('--name-size', '100px');
    const size =
      (100 * wordmark.clientWidth) / name.getBoundingClientRect().width;
    name.style.setProperty(
      '--name-size',
      `${String(Math.min(size, innerHeight * 0.43))}px`,
    );
  };
  fit();
  window.addEventListener('resize', fit);
  void document.fonts.ready.then(fit);

  void reveal(root, paragraphs, [links, wordmark]);
}
