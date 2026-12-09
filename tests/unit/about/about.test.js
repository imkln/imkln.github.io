import { expect, it } from 'bun:test';
import { mountAbout } from '../../../src/features/about/about';
import { Element, box, browser } from '../dom';

function about() {
  const intro = Object.assign(new Element(), {
    textContent: '  I build\nweb tools.  ',
    replaceChildren(...children) {
      this.children = children;
      this.textContent = children
        .map((child) =>
          typeof child === 'string'
            ? child
            : (child.children[0]?.textContent ?? child.textContent),
        )
        .join('');
    },
  });
  const name = Object.assign(new Element(), {
    getBoundingClientRect: () => box(0, 0, 200, 100),
  });
  const animation = Promise.withResolvers();
  const wordmark = Object.assign(new Element(), {
    clientWidth: 600,
    querySelector: () => name,
    getAnimations: () => [{ finished: animation.promise }],
  });
  let word = 0;
  const window = new EventTarget();
  browser({
    window,
    innerHeight: 500,
    document: {
      fonts: { ready: Promise.resolve() },
      createElement: () =>
        Object.assign(new Element(), { offsetTop: word++ < 2 ? 0 : 24 }),
    },
  });
  const root = new Element();
  root.querySelector = (selector) =>
    ({ '.intro': intro, '.wordmark': wordmark })[selector];
  mountAbout(root);
  return { intro, name, wordmark, window, animation };
}

it('should show the intro line by line, then show the name', async () => {
  const { intro, wordmark, animation } = about();
  await Promise.resolve();

  expect(
    intro.children.map((line) => line.children[0].textContent.trim()),
  ).toEqual(['I build', 'web tools.']);
  expect(
    intro.children.map((line) => line.style.get('--reveal-index')),
  ).toEqual(['0', '1']);
  expect(wordmark.style.get('--reveal-index')).toBe('2');

  animation.resolve();
  await new Promise(queueMicrotask);
  expect(intro.textContent).toBe('I build web tools.');
  expect(wordmark.classList.has('reveal')).toBe(false);
});

it('should shrink the name when the window gets narrower', async () => {
  const { name, wordmark, window, animation } = about();
  animation.resolve();
  expect(name.style.get('--name-size')).toBe('215px');
  wordmark.clientWidth = 300;
  window.dispatchEvent(new Event('resize'));
  expect(name.style.get('--name-size')).toBe('150px');
  await Promise.resolve();
});
