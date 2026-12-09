function fitName(heading: HTMLElement, width: number) {
  heading.style.setProperty('--name-size', '100px');
  const size = (100 * width) / heading.getBoundingClientRect().width;
  heading.style.setProperty(
    '--name-size',
    `${String(Math.min(size, innerHeight * 0.43))}px`,
  );
}

function splitLines(paragraph: HTMLElement, text: string) {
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

  return [...rows.values()].map((row, index) => {
    const line = document.createElement('span');
    line.className = 'intro-line';
    line.style.setProperty('--line', String(index));
    const content = document.createElement('span');
    content.textContent = row.join(' ') + ' ';
    line.append(content);
    return line;
  });
}

async function reveal(
  root: HTMLElement,
  paragraph: HTMLElement,
  container: HTMLElement,
  heading: HTMLElement,
) {
  const text = paragraph.textContent.trim().replace(/\s+/g, ' ');
  root.setAttribute('data-preparing', '');
  await document.fonts.ready;

  const lines = splitLines(paragraph, text);
  function finish() {
    paragraph.textContent = text;
    container.classList.remove('reveal');
  }

  paragraph.replaceChildren(...lines);
  container.style.setProperty('--line', String(lines.length));
  container.classList.add('reveal');
  root.removeAttribute('data-preparing');
  heading.addEventListener('animationend', finish, { once: true });
  heading.addEventListener('animationcancel', finish, { once: true });
}

export function mountAbout(root: HTMLElement) {
  const intro = root.querySelector<HTMLElement>('.intro');
  const wordmark = root.querySelector<HTMLElement>('.wordmark');
  const name = wordmark?.querySelector('h1');
  if (!intro || !wordmark || !name) return;

  const fit = () => {
    fitName(name, wordmark.clientWidth);
  };
  fit();
  window.addEventListener('resize', fit);
  void document.fonts.ready.then(fit);

  if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
    void reveal(root, intro, wordmark, name);
}
