/** Plays the entrance animation on the elements and removes it once everything has finished. */
export async function reveal(root: HTMLElement, elements: readonly Element[]) {
  for (const element of elements) element.classList.add('reveal');

  const animations = root.getAnimations({ subtree: true });
  await Promise.allSettled(animations.map(({ finished }) => finished));

  for (const element of elements) element.classList.remove('reveal');
}
