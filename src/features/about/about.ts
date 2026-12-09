function revealLines(paragraph: HTMLElement, text: string) {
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
    line.style.setProperty('--reveal-index', String(index));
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
  paragraph: HTMLElement,
  container: HTMLElement,
) {
  const text = paragraph.textContent.trim().replace(/\s+/g, ' ');
  root.setAttribute('data-preparing', '');
  await document.fonts.ready;

  const lineCount = revealLines(paragraph, text);
  container.style.setProperty('--reveal-index', String(lineCount));
  container.classList.add('reveal');
  root.removeAttribute('data-preparing');
  await Promise.allSettled(
    container.getAnimations({ subtree: true }).map(({ finished }) => finished),
  );
  paragraph.textContent = text;
  container.classList.remove('reveal');
  container.style.removeProperty('--reveal-index');
}

export function mountAbout(root: HTMLElement) {
  const intro = root.querySelector<HTMLElement>('.intro');
  const wordmark = root.querySelector<HTMLElement>('.wordmark');
  const name = wordmark?.querySelector('h1');
  if (!intro || !wordmark || !name) return;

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

  void reveal(root, intro, wordmark);
}
