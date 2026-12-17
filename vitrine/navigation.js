document.querySelectorAll('.menu-toggle').forEach((button) => {
  button.addEventListener('click', () => {
    const header = button.closest('.header-inner');
    const isOpen = button.getAttribute('aria-expanded') === 'true';
    button.setAttribute('aria-expanded', String(!isOpen));
    button.setAttribute('aria-label', isOpen ? 'Ouvrir le menu' : 'Fermer le menu');
    header.classList.toggle('menu-open', !isOpen);
  });
});