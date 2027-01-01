(function () {
  'use strict';

  const storageKey = 'fancygrid-gdpr';

  try {
    if (window.localStorage.getItem(storageKey)) {
      return;
    }
  } catch {
    // Storage can be unavailable in private or restricted browser contexts.
  }

  if (document.getElementById('fg-eu-cookie-confirmation')) {
    return;
  }

  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = '/cookies-policy/gdpr.css?_dc=2';
  link.addEventListener('load', showWidget, { once: true });
  document.head.appendChild(link);

  function showWidget() {
    const widget = document.createElement('div');
    widget.id = 'fg-eu-cookie-confirmation';
    widget.className = 'fg-cookie-notification-position-bottom can-use-gradients';
    widget.innerHTML = [
      '<div id="fg-eu-cookie-confirmation-inner">',
      '<p></p>',
      '<p>By using FancyGrid, you agree to our <a href="/cookies-policy/" target="_blank" rel="noopener">Cookie Policy</a>.</p>',
      '<p></p>',
      '<div id="fg-en-cookie-confirmation-buttons-area">',
      '<a href="#" id="fg-eu-confirmation-button">Accept</a>',
      '</div>',
      '</div>'
    ].join('');

    widget.inert = true;
    document.body.appendChild(widget);

    const inner = widget.querySelector('#fg-eu-cookie-confirmation-inner');
    const button = widget.querySelector('#fg-eu-confirmation-button');

    const showTimer = window.setTimeout(() => {
      widget.style.opacity = '1';
      inner.style.opacity = '1';
      widget.inert = false;
    }, 1000);

    button.addEventListener('click', event => {
      event.preventDefault();
      window.clearTimeout(showTimer);

      try {
        window.localStorage.setItem(storageKey, 'true');
      } catch {
        // The user can still dismiss the banner for this visit.
      }

      widget.style.opacity = '0';
      inner.style.opacity = '0';
      widget.style.pointerEvents = 'none';
      widget.inert = true;
      window.setTimeout(() => widget.remove(), 1000);
    }, { once: true });
  }
})();
