import { afterEach } from 'bun:test';

const originals = new Map();

export function browser(globals) {
  for (const [name, value] of Object.entries(globals)) {
    originals.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
    Object.defineProperty(globalThis, name, { configurable: true, value });
  }
}

afterEach(() => {
  for (const [name, descriptor] of originals) {
    if (descriptor) Object.defineProperty(globalThis, name, descriptor);
    else delete globalThis[name];
  }
  originals.clear();
});

export class Element extends EventTarget {
  children = [];
  attributes = new Map();
  classList = Object.assign(new Set(), {
    remove: (name) => this.classList.delete(name),
  });
  style = Object.assign(new Map(), {
    setProperty: (name, value) => this.style.set(name, value),
    removeProperty: (name) => this.style.delete(name),
  });

  append(child) {
    this.children.push(child);
    child.parent = this;
  }

  remove() {
    this.parent.children.splice(this.parent.children.indexOf(this), 1);
  }

  setAttribute(name, value) {
    this.attributes.set(name, value);
  }

  hasAttribute(name) {
    return this.attributes.has(name);
  }

  removeAttribute(name) {
    this.attributes.delete(name);
  }
}

export function box(left, top, width, height) {
  return {
    left,
    top,
    width,
    height,
    right: left + width,
    bottom: top + height,
  };
}
