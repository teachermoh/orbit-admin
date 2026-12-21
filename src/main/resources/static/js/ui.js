/* Orbit UI interactions: theme, sidebar, dropdowns, modals, confirm dialogs and toasts.
   This file contains no HTML markup, no UI copy and no list data. */
(function () {
  const doc = document;
  const root = doc.documentElement;
  const $ = (sel, scope = doc) => scope.querySelector(sel);
  const $$ = (sel, scope = doc) => Array.from(scope.querySelectorAll(sel));

  /* ---------- Theme ---------- */
  try {
    if (localStorage.getItem('orbit.theme') === 'dark') root.classList.add('dark');
  } catch (e) {}

  function syncThemeIcons() {
    const isDark = root.classList.contains('dark');
    $$('#themeToggle, #loginThemeToggle').forEach(btn => {
      const use = btn.querySelector('use');
      if (use) use.setAttribute('href', isDark ? '#i-sun' : '#i-moon');
    });
  }
  $$('#themeToggle, #loginThemeToggle').forEach(btn => {
    btn.addEventListener('click', () => {
      root.classList.toggle('dark');
      try { localStorage.setItem('orbit.theme', root.classList.contains('dark') ? 'dark' : 'light'); } catch (e) {}
      syncThemeIcons();
    });
  });
  syncThemeIcons();

  /* ---------- Sign in / create account mode ---------- */
  const authScreen = $('#loginScreen');
  function setAuthMode(mode) {
    if (!authScreen) return;
    const signup = mode === 'signup';
    $$('.signin-only', authScreen).forEach(node => node.classList.toggle('hidden', signup));
    $$('.signup-only', authScreen).forEach(node => node.classList.toggle('hidden', !signup));
    const error = $(signup ? '#signupError' : '#loginError', authScreen);
    if (error) error.textContent = '';
  }
  $('#openSignup')?.addEventListener('click', () => setAuthMode('signup'));
  $('#openSignin')?.addEventListener('click', () => setAuthMode('signin'));

  /* ---------- Sidebar ---------- */
  const sidebar = $('#sidebar');
  const scrim = $('#sidebarScrim');
  const shell = $('#appShell');
  const mobileQuery = window.matchMedia('(max-width: 1024px)');

  function closeDrawer() {
    if (!sidebar) return;
    sidebar.classList.remove('open');
    if (scrim) scrim.classList.remove('show');
    doc.body.classList.remove('drawer-open');
  }

  const menuButton = $('#menuButton');
  if (menuButton && sidebar) {
    menuButton.addEventListener('click', () => {
      if (mobileQuery.matches) {
        const open = sidebar.classList.toggle('open');
        if (scrim) scrim.classList.toggle('show', open);
        doc.body.classList.toggle('drawer-open', open);
      } else if (shell) {
        shell.classList.toggle('sidebar-collapsed');
      }
    });
  }
  $('#sidebarClose')?.addEventListener('click', closeDrawer);
  scrim?.addEventListener('click', closeDrawer);

  /* ---------- Dropdown menus ---------- */
  function closeMenus() {
    $$('.dropdown.menu').forEach(menu => menu.classList.add('hidden'));
  }
  const profileButton = $('#profileButton');
  const profileMenu = $('#profileMenu');
  const quickAdd = $('#quickAdd');
  const quickMenu = $('#quickMenu');
  const menuToggles = [[profileButton, profileMenu], [quickAdd, quickMenu]];

  menuToggles.forEach(([button, menu]) => {
    if (!button || !menu) return;
    button.addEventListener('click', event => {
      event.stopPropagation();
      const willOpen = menu.classList.contains('hidden');
      closeMenus();
      menu.classList.toggle('hidden', !willOpen);
    });
  });

  doc.addEventListener('click', event => {
    if (!event.target.closest('.profile-wrap') && !event.target.closest('.quick-wrap')) closeMenus();
  });

  /* ---------- Modals ---------- */
  function openModal(id) {
    const modal = doc.getElementById(id);
    if (!modal) return;
    closeMenus();
    modal.classList.remove('hidden');
    doc.body.classList.add('modal-open');
    const focusable = modal.querySelector('input:not([type="hidden"]), select, textarea, button');
    if (focusable) focusable.focus({ preventScroll: true });
  }

  function visibleModals() {
    return $$('.modal-backdrop').filter(modal => !modal.classList.contains('hidden'));
  }

  function closeModal(modal) {
    if (!modal) return;
    modal.classList.add('hidden');
    if (!visibleModals().length) doc.body.classList.remove('modal-open');
  }

  doc.addEventListener('click', event => {
    const opener = event.target.closest('[data-modal-open]');
    if (opener) {
      event.preventDefault();
      openModal(opener.dataset.modalOpen);
      return;
    }
    const closer = event.target.closest('[data-close-modal]');
    if (closer) {
      event.preventDefault();
      closeModal(closer.closest('.modal-backdrop'));
      return;
    }
    if (event.target.classList && event.target.classList.contains('modal-backdrop')) closeModal(event.target);
  });

  /* ---------- Confirm dialog for delete forms ---------- */
  let pendingForm = null;
  const confirmModal = $('#confirmModal');

  doc.addEventListener('submit', event => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement) || !form.matches('form[data-confirm]') || form.dataset.confirmed === '1') return;
    event.preventDefault();
    if (!confirmModal) { form.dataset.confirmed = '1'; form.submit(); return; }
    pendingForm = form;
    const title = $('#confirmTitle');
    const message = $('#confirmMessage');
    const accept = $('#confirmAccept');
    if (title) title.textContent = form.dataset.confirmLabel || form.dataset.confirm || '';
    if (message) message.textContent = form.dataset.confirm || '';
    if (accept) accept.className = 'btn ' + (form.dataset.confirmTone === 'danger' ? 'btn-danger' : 'btn-primary');
    confirmModal.classList.remove('hidden');
    doc.body.classList.add('modal-open');
    if (accept) accept.focus({ preventScroll: true });
  });

  const confirmAccept = $('#confirmAccept');
  if (confirmAccept) {
    confirmAccept.addEventListener('click', () => {
      const form = pendingForm;
      pendingForm = null;
      closeModal(confirmModal);
      if (!form) return;
      form.dataset.confirmed = '1';
      form.submit();
    });
  }
  confirmModal?.addEventListener('click', event => {
    if (event.target.closest('[data-close-modal]') || event.target === confirmModal) pendingForm = null;
  });

  /* ---------- Escape closes the topmost layer ---------- */
  doc.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const modals = visibleModals();
    if (modals.length) { closeModal(modals[modals.length - 1]); return; }
    closeMenus();
    closeDrawer();
  });

  /* ---------- Toasts (markup comes from #toastTemplate in the page) ---------- */
  function toast(message, type = 'success', title = '') {
    const template = doc.getElementById('toastTemplate');
    const region = doc.getElementById('toastRegion');
    if (!template || !region) return;
    const node = template.content.firstElementChild.cloneNode(true);
    node.classList.add(type);
    const use = node.querySelector('.toast-icon use');
    if (use) use.setAttribute('href', type === 'error' ? '#i-alert-circle' : type === 'info' ? '#i-info' : '#i-check-circle');
    const heading = node.querySelector('b');
    if (heading) { heading.textContent = title; heading.hidden = !title; }
    const copy = node.querySelector('p');
    if (copy) copy.textContent = message;
    node.querySelector('.toast-close')?.addEventListener('click', () => node.remove());
    region.appendChild(node);
    window.setTimeout(() => node.remove(), 4200);
  }

  window.OrbitUI = { openModal, closeModal, toast, closeMenus, closeDrawer };

  /* ---------- Mobile search toggle ---------- */
  const mobileSearch = $('#mobileSearchToggle');
  const searchWrap = $('#searchWrap');
  mobileSearch?.addEventListener('click', () => {
    searchWrap?.classList.toggle('search-open');
    $('#globalSearch')?.focus();
  });
})();
