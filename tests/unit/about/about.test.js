import { expect, it } from 'bun:test';
import { mountAbout } from '../../../src/features/about/about';
import { Element, box, browser } from '../dom';

function about() {
  const paragraph = (textContent) =>
    Object.assign(new Element(), {
      textContent,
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
  const intro = paragraph('  I build\nweb tools.  ');
  const personal = paragraph('I take photos.');
  const name = Object.assign(new Element(), {
    getBoundingClientRect: () => box(0, 0, 200, 100),
  });
  const animation = Promise.withResolvers();
  const links = Object.assign(new Element(), { getAnimations: () => [] });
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
  root.querySelectorAll = () => [intro, personal];
  root.querySelector = (selector) =>
    ({ '.about-links': links, '.wordmark': wordmark })[selector];
  mountAbout(root);
  return { intro, personal, name, links, wordmark, window, animation };
}

it('should reveal the paragraphs, links, and name in order', async () => {
  const { intro, personal, links, wordmark, animation } = about();
  await Promise.resolve();

  expect(
    intro.children.map((line) => line.children[0].textContent.trim()),
  ).toEqual(['I build', 'web tools.']);
  expect(
    intro.children.map((line) => line.style.get('--reveal-index')),
  ).toEqual(['0', '1']);
  expect(personal.children[0].style.get('--reveal-index')).toBe('2');
  expect(links.style.get('--reveal-index')).toBe('3');
  expect(wordmark.style.get('--reveal-index')).toBe('4');

  animation.resolve();
  await new Promise(queueMicrotask);
  expect(intro.textContent).toBe('I build web tools.');
  expect(personal.textContent).toBe('I take photos.');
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
