const button = document.querySelector('.mobile-bar button') as HTMLButtonElement;
const links = document.querySelectorAll('.header nav a');

/** Opens or closes the mobile menu and changes the button icon. */
function setMenuOpen(open: boolean) {
  button.ariaExpanded = String(open);
  button.textContent = open ? '×' : '☰';
}

button.onclick = () => {
  button.setAttribute('data-animate', '');
  setMenuOpen(button.ariaExpanded !== 'true');
};

for (const link of links) {
  link.addEventListener('click', () => {
    setMenuOpen(false);
  });
}

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && button.ariaExpanded === 'true') {
    setMenuOpen(false);
    button.focus();
  }
});

window.matchMedia('(max-width: 720px)').onchange = () => {
  button.removeAttribute('data-animate');
  setMenuOpen(false);
};
