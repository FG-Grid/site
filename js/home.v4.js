(function () {
  'use strict';

  const html = document.documentElement;
  const menuButton = document.querySelector('main > hd > nav > btn');
  const menu = document.getElementById('home-navigation');
  const year = document.getElementById('this-year');

  function updateScrollState() {
    html.classList.toggle('scrolled', window.scrollY > 5);
  }

  window.addEventListener('scroll', updateScrollState, { passive: true });
  window.addEventListener('pageshow', updateScrollState);
  updateScrollState();

  if (menuButton && menu) {
    function setMenuOpen(open) {
      menuButton.classList.toggle('open', open);
      menu.classList.toggle('open', open);
      menuButton.setAttribute('aria-expanded', String(open));
    }

    menuButton.addEventListener('click', () => {
      setMenuOpen(!menuButton.classList.contains('open'));
    });

    menuButton.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        menuButton.click();
      }
    });

    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && menuButton.classList.contains('open')) {
        setMenuOpen(false);
        menuButton.focus();
      }
    });

    window.matchMedia('(min-width: 768px)').addEventListener('change', () => {
      setMenuOpen(false);
    });
  }

  document.querySelectorAll('screen.swap').forEach(screen => {
    const images = Array.from(screen.querySelectorAll('img'));

    if (images.length < 2) {
      return;
    }

    let active = images.findIndex(image => image.classList.contains('active'));
    if (active < 0) {
      active = 0;
      images[active].classList.add('active');
    }

    const seconds = Number.parseInt(screen.getAttribute('delay') || '3', 10);
    const delay = Number.isFinite(seconds) && seconds > 0 ? seconds * 1000 : 3000;

    window.setInterval(() => {
      images[active].classList.remove('active');
      active = (active + 1) % images.length;
      images[active].classList.add('active');
    }, delay);
  });

  if (year) {
    year.textContent = new Date().getFullYear();
  }
})();
