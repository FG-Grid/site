(function () {
  'use strict';

  const headerButton = document.querySelector('main > hd > nav > btn');
  const headerMenu = headerButton?.nextElementSibling;

  if (headerButton && headerMenu) {
    headerButton.setAttribute('role', 'button');
    headerButton.setAttribute('tabindex', '0');
    headerButton.setAttribute('aria-label', 'Toggle navigation');

    function toggleHeader(open) {
      headerButton.classList.toggle('open', open);
      headerMenu.classList.toggle('open', open);
      headerButton.setAttribute('aria-expanded', String(open));
    }

    toggleHeader(false);
    headerButton.addEventListener('click', () => {
      toggleHeader(!headerButton.classList.contains('open'));
    });
    headerButton.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        headerButton.click();
      }
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && headerButton.classList.contains('open')) {
        toggleHeader(false);
        headerButton.focus();
      }
    });
    window.matchMedia('(min-width: 768px)').addEventListener('change', () => toggleHeader(false));
  }

  const sidebar = document.querySelector('#mc > side');
  const content = document.querySelector('#doc > bd');
  const scrollContainer = document.getElementById('mc');

  if (!sidebar || !content) {
    return;
  }

  const section = location.pathname.startsWith('/api') ? 'api' : 'docs';
  const base = '/' + section;
  const titleSuffix = section === 'api' ? 'API' : 'Docs';
  const links = Array.from(sidebar.querySelectorAll('a[href]'));
  const groups = Array.from(sidebar.querySelectorAll('li')).filter(getList);
  const animations = new WeakMap();
  let currentRequest;
  let revision = 0;

  function normalize(path) {
    return path.replace(/\/+$/, '') || '/';
  }

  function getList(group) {
    return group.querySelector(':scope > ul, :scope > div > ul');
  }

  function findLink(path) {
    return links.find(link => normalize(link.getAttribute('href')) === normalize(path));
  }

  function setGroup(group, open, animate = true) {
    const list = getList(group);

    if (!list) {
      return;
    }

    group.classList.toggle('active', open);
    const button = group.querySelector(':scope > btn');
    if (button) {
      button.classList.toggle('active', open);
      button.setAttribute('aria-expanded', String(open));
    }

    const height = list.getBoundingClientRect().height;
    animations.get(list)?.cancel();
    animations.delete(list);
    list.style.removeProperty('height');
    list.style.removeProperty('overflow');

    if (!animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
        typeof list.animate !== 'function') {
      list.style.display = open ? 'block' : 'none';
      return;
    }

    list.style.display = 'block';
    const target = open ? list.scrollHeight : 0;
    list.style.overflow = 'hidden';

    if (height === target) {
      list.style.display = open ? 'block' : 'none';
      list.style.removeProperty('overflow');
      return;
    }

    const animation = list.animate(
      [{ height: height + 'px' }, { height: target + 'px' }],
      { duration: 250, easing: 'ease' }
    );
    animations.set(list, animation);
    animation.onfinish = () => {
      if (animations.get(list) !== animation) {
        return;
      }
      animations.delete(list);
      list.style.display = open ? 'block' : 'none';
      list.style.removeProperty('overflow');
    };
  }

  function setActive(link) {
    links.forEach(item => {
      item.classList.toggle('active-item', item === link);
      if (item === link) {
        item.setAttribute('aria-current', 'page');
      } else {
        item.removeAttribute('aria-current');
      }
    });
  }

  function syncNavigation(path) {
    const link = findLink(path);
    groups.forEach(group => setGroup(group, !!link && group.contains(link), false));
    setActive(link);
  }

  function toggleGroup(group) {
    const open = !group.classList.contains('active');
    if (open && group.classList.contains('doc-items')) {
      groups.forEach(other => {
        if (other !== group && other.classList.contains('doc-items') &&
            other.classList.contains('active')) {
          setGroup(other, false);
        }
      });
    }
    setGroup(group, open);
  }

  function addCopyButtons() {
    content.querySelectorAll('pre code').forEach(code => {
      const pre = code.parentElement;

      if (pre.querySelector('.doc-copy-button')) {
        return;
      }

      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'doc-copy-button';
      button.textContent = 'Copy';
      Object.assign(button.style, {
        position: 'absolute',
        top: '2px',
        right: '6px',
        backgroundColor: 'rgba(0, 0, 0, 0)',
        color: '#888',
        padding: '4px 0px',
        cursor: 'pointer',
        border: 'none',
        fontSize: '12px',
        fontWeight: 600
      });
      pre.style.position = 'relative';
      pre.appendChild(button);

      button.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(code.textContent);
          button.textContent = 'Copied!';
          setTimeout(() => { button.textContent = 'Copy'; }, 3000);
        } catch (error) {
          console.error('Error copying text:', error);
        }
      });
    });
  }

  function destroyDemos() {
    content.querySelectorAll('[data-grid-demo]').forEach(element => {
      if (element.fgDemoGrid) {
        try {
          element.fgDemoGrid.destroy();
        } catch (error) {
          console.error('Error destroying grid example:', error);
        } finally {
          element.fgDemoGrid = null;
        }
      }
    });
  }

  function initDemos() {
    // Only the two explicitly marked, local documentation examples are executable.
    content.querySelectorAll('script[data-grid-demo]:not([src])').forEach(source => {
      const script = document.createElement('script');
      script.textContent = source.textContent;
      source.replaceWith(script);
    });
  }

  async function loadPage(path, push = false, restoreNavigation = false) {
    path = normalize(path);
    const link = findLink(path);
    const knownPath = link && path.startsWith(base + '/');
    const page = knownPath ? path.slice(base.length) : '/main';
    const url = base + '/pages' + page + '.html';
    const title = knownPath ? link.textContent.trim() + ' | ' + titleSuffix :
      section === 'api' ? 'FG-Grid API' : 'FG-Grid Docs';

    currentRequest?.abort();
    const controller = new AbortController();
    currentRequest = controller;
    const id = ++revision;

    try {
      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok) {
        throw new Error('HTTP ' + response.status);
      }

      const html = await response.text();
      if (id !== revision || controller.signal.aborted) {
        return;
      }

      destroyDemos();
      content.innerHTML = html;
      document.title = title;

      if (push && normalize(location.pathname) !== path) {
        history.pushState({}, title, path);
      }

      if (restoreNavigation) {
        syncNavigation(path);
      } else {
        setActive(link);
      }

      scrollContainer.scrollTop = 0;
      if (window.matchMedia('(max-width: 767px)').matches) {
        window.scrollTo(0, 0);
      }

      if (window.hljs) {
        window.hljs.initHighlighting.called = false;
        window.hljs.initHighlighting();
      }
      addCopyButtons();
      initDemos();
    } catch (error) {
      if (!controller.signal.aborted && id === revision) {
        console.error('Error during loading page:', error);
      }
    }
  }

  // Keep the existing custom buttons and CSS; add keyboard support.
  groups.forEach(group => {
    const button = group.querySelector(':scope > btn');
    if (!button) return;
    button.setAttribute('role', 'button');
    button.setAttribute('tabindex', '0');
    button.setAttribute('aria-label', 'Toggle ' + (group.querySelector(':scope > a')?.textContent.trim() || 'section'));
    button.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        button.click();
      }
    });
  });

  sidebar.addEventListener('click', event => {
    const trigger = event.target.closest('a, btn');
    if (!trigger || !sidebar.contains(trigger)) return;

    const group = trigger.closest('li');
    if (!group) return;

    const isButton = trigger.matches('btn');
    const link = isButton ? group.querySelector(':scope > a') : trigger;
    if (!link) return;

    const href = link.getAttribute('href');
    if (href !== '#' && !href.startsWith(base + '/')) return;

    if (!isButton && (event.button !== 0 || event.ctrlKey || event.metaKey ||
        event.shiftKey || event.altKey)) {
      return;
    }

    event.preventDefault();
    if (getList(group)) {
      toggleGroup(group);
    }

    // Docs group headers and nested API arrows only expand/collapse.
    if (href === '#' || (isButton && !group.classList.contains('doc-items'))) return;
    loadPage(href, true);
  });

  content.addEventListener('click', event => {
    const name = event.target.closest('api > name');
    if (name && content.contains(name)) {
      name.parentElement.classList.toggle('expand');
    }
  });

  window.addEventListener('popstate', () => loadPage(location.pathname, false, true));
  syncNavigation(location.pathname);
  loadPage(location.pathname, false, true);
})();
