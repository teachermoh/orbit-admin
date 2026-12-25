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
  if ($('#signupError')) setAuthMode('signup');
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
    node.classList.add('show');
    window.setTimeout(() => node.remove(), 4200);
  }

  window.OrbitUI = { openModal, closeModal, toast, closeMenus, closeDrawer };

  /* ---------- Shared helpers ---------- */
  function refreshTables(id) {
    if (!window.OrbitTables) return;
    if (id) window.OrbitTables.refresh(id);
    else window.OrbitTables.refreshAll();
  }

  function setText(scope, selector, value) {
    const el = scope.querySelector(selector);
    if (el) el.textContent = value == null ? '' : String(value);
  }

  function setStat(name, value) {
    $$('[data-stat="' + name + '"]').forEach(el => { el.textContent = String(value); });
  }

  function applyCountTemplates(n) {
    $$('[data-count-template]').forEach(el => {
      el.textContent = el.dataset.countTemplate.replace('{n}', String(n));
    });
  }

  function formatDate(iso) {
    if (!iso) return '';
    const d = new Date(iso + 'T00:00:00');
    if (isNaN(d.getTime())) return iso;
    return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(d);
  }

  function formatTime12(value) {
    if (!value) return '';
    const parts = String(value).split(':');
    if (parts.length < 2) return value;
    let hour = parseInt(parts[0], 10);
    const minute = parts[1];
    if (isNaN(hour) || isNaN(parseInt(minute, 10))) return value;
    const suffix = hour >= 12 ? 'PM' : 'AM';
    hour = hour % 12 || 12;
    return hour + ':' + minute + ' ' + suffix;
  }

  function toTimeInput(text) {
    const match = String(text || '').trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
    if (!match) return '';
    let hour = parseInt(match[1], 10);
    const suffix = (match[3] || '').toUpperCase();
    if (suffix === 'PM' && hour < 12) hour += 12;
    if (suffix === 'AM' && hour === 12) hour = 0;
    return String(hour).padStart(2, '0') + ':' + match[2];
  }

  function resetFormState(form) {
    form.classList.remove('was-validated');
    $$('.field', form).forEach(field => field.classList.remove('invalid'));
    $$('.field-error', form).forEach(slot => { slot.textContent = ''; });
    $$('input, select, textarea', form).forEach(el => {
      if (typeof el.setCustomValidity === 'function') el.setCustomValidity('');
    });
  }

  function closeAndResetForm(form) {
    const modal = form.closest('.modal-backdrop');
    if (modal) closeModal(modal);
    form.reset();
    resetFormState(form);
  }

  function setBadge(badge, tone, label) {
    if (!badge) return;
    badge.className = 'badge ' + (tone || 'neutral');
    let mark = badge.querySelector('i');
    if (!mark) {
      mark = doc.createElement('i');
      badge.insertBefore(mark, badge.firstChild);
    }
    Array.from(badge.childNodes).forEach(node => { if (node !== mark) badge.removeChild(node); });
    badge.appendChild(doc.createTextNode(label || ''));
  }

  function isEmptyRow(row) {
    return row.hasAttribute('data-empty-row') || !!row.querySelector('td[colspan]');
  }

  function dataRows(table) {
    if (!table) return [];
    return $$('tbody tr', table).filter(row => !isEmptyRow(row));
  }

  function findRowByAction(actionName, id) {
    const btn = $$('[data-action="' + actionName + '"]').find(el => el.dataset.id === id);
    return btn ? btn.closest('tr') : null;
  }

  function insertRow(table, row) {
    const tbody = table.querySelector('tbody');
    const empty = tbody.querySelector('tr[data-empty-row]');
    tbody.insertBefore(row, empty || null);
  }

  function nextId(prefix, existingIds) {
    let max = 0;
    existingIds.forEach(id => {
      const m = String(id || '').match(/(\d+)$/);
      if (m) max = Math.max(max, parseInt(m[1], 10));
    });
    return prefix + (max + 1);
  }

  /* ---------- Navigation buttons ---------- */
  const viewRoutes = {
    'admin-attendance': '/admin/attendance',
    'admin-attendance-summary': '/admin/attendance-summary',
    'admin-batchandcourses': '/admin/batchandcourses',
    'admin-leave': '/admin/leave',
    'admin-notifications': '/admin/notifications',
    'admin-reports': '/admin/reports',
    'admin-students': '/admin/students',
    'admin-teachers': '/admin/teachers',
    'admin-timetable': '/admin/timetable',
    'teacher-attendance': '/teacher/attendance',
    'teacher-courses': '/teacher/courses',
    'teacher-leave': '/teacher/leave',
    'teacher-leave-types': '/teacher/leave-types',
    'teacher-manage-attendance': '/teacher/manage-attendance',
    'teacher-notifications': '/teacher/notifications',
    'teacher-position': '/teacher/position',
    'teacher-requests': '/teacher/requests',
    'teacher-students': '/teacher/students',
    'teacher-timetable': '/teacher/timetable',
    'teacher-today': '/teacher/today',
    'teacher-upcoming': '/teacher/upcoming',
    'student-attendance': '/student/attendance',
    'student-leave': '/student/leave',
    'student-notifications': '/student/notifications',
    'student-profile': '/student/profile',
    'student-timetable': '/student/timetable',
    'student-today': '/student/today'
  };
  const actionRoutes = {
    'add-teacher': '/admin/teachers?add=1',
    'add-student': window.location.pathname.startsWith('/teacher/') ? '/teacher/students?add=1' : '/admin/students?add=1',
    'add-course': '/admin/batchandcourses?addCourse=1'
  };
  function showNotice(card) {
    if (!card) return;
    card.classList.remove('unread');
    $$('.unread-dot', card).forEach(dot => dot.classList.add('hidden'));
    const title = card.querySelector('h3, b');
    if (title) toast(title.textContent.trim(), 'info');
    updateNoticeCounts();
    applyCurrentNoticeFilter();
  }

  /* ---------- Notification filters ---------- */
  let activeNoticeFilter = 'all';
  let activeAdminNoticeFilter = 'ALL';

  function applyNoticeFilter(key, value) {
    if (key === 'noticeFilter') {
      activeNoticeFilter = value;
      $$('.notification-card').forEach(card => {
        let show = true;
        if (value === 'unread') show = card.classList.contains('unread');
        else if (value === 'important') show = !!card.querySelector('.notification-mark.important');
        card.classList.toggle('hidden', !show);
      });
      return;
    }
    if (key === 'adminNoticeFilter') {
      activeAdminNoticeFilter = value;
      const table = $('table[data-table="admin-notifications"]');
      if (!table) return;
      const rows = dataRows(table);
      let shown = 0;
      rows.forEach(row => {
        let audience = (row.dataset.audience || '').toUpperCase();
        if (!audience) {
          const terms = (row.dataset.search || '').toLowerCase().split(/\s+/);
          if (terms.includes('teacher')) audience = 'TEACHER';
          else if (terms.includes('student')) audience = 'STUDENT';
          else if (terms.includes('admin')) audience = 'ADMIN';
          else if (terms.includes('all')) audience = 'ALL';
        }
        const show = !value || value.toUpperCase() === 'ALL' || audience === value.toUpperCase();
        if (show) { delete row.dataset.forceHidden; shown += 1; }
        else row.dataset.forceHidden = '1';
      });
      const subtitle = $('table[data-table="admin-notifications"]')?.closest('.panel-body, .content')?.querySelector('[data-count-template]')
        || $('[data-count-template]');
      if (subtitle) subtitle.textContent = subtitle.dataset.countTemplate.replace('{n}', String(shown));
      refreshTables('admin-notifications');
    }
  }

  function applyCurrentNoticeFilter() {
    const noticeTab = $('[data-action="set-ui"][data-key="noticeFilter"].active');
    if (noticeTab) applyNoticeFilter('noticeFilter', noticeTab.dataset.value);
    const adminTab = $('[data-action="set-ui"][data-key="adminNoticeFilter"].active');
    if (adminTab) applyNoticeFilter('adminNoticeFilter', adminTab.dataset.value);
  }

  function updateNoticeCounts() {
    const list = $('.notification-list');
    if (!list) return;
    const cards = $$('.notification-card', list);
    const unread = cards.filter(card => card.classList.contains('unread')).length;
    const important = cards.filter(card => !!card.querySelector('.notification-mark.important')).length;
    setStat('noticeTotal', cards.length);
    setStat('noticeUnread', unread);
    setStat('noticeImportant', important);
    const subtitle = $('[data-count-template="{n} unread messages"]') || $('p[data-count-template]');
    if (subtitle) subtitle.textContent = subtitle.dataset.countTemplate.replace('{n}', String(unread));
    const tabCounts = { all: cards.length, unread, important };
    $$('[data-tab-count]').forEach(el => {
      const key = el.dataset.tabCount;
      if (key in tabCounts) el.textContent = String(tabCounts[key]);
    });
    const topBadge = $('#topNotificationBadge');
    if (topBadge) {
      topBadge.textContent = String(unread);
      topBadge.classList.toggle('hidden', unread === 0);
    }
  }

  function updateAdminNotificationStats() {
    const table = $('table[data-table="admin-notifications"]');
    if (!table) return;
    const rows = dataRows(table);
    const counts = { STUDENT: 0, TEACHER: 0, ADMIN: 0, ALL: 0, important: 0 };
    rows.forEach(row => {
      const audience = (row.dataset.audience || '').toUpperCase();
      if (audience in counts) counts[audience] += 1;
      if (row.dataset.priority === 'IMPORTANT' || row.querySelector('td:nth-child(4) .badge.danger')) counts.important += 1;
    });
    setStat('adminTotal', rows.length);
    setStat('adminStudents', counts.STUDENT);
    setStat('adminTeachers', counts.TEACHER);
    setStat('adminImportant', counts.important);
    const tabCounts = { ALL: rows.length, STUDENT: counts.STUDENT, TEACHER: counts.TEACHER, ADMIN: counts.ADMIN };
    $$('[data-tab-count]').forEach(el => {
      const key = el.dataset.tabCount;
      if (key in tabCounts) el.textContent = String(tabCounts[key]);
    });
    const subtitle = $('[data-count-template="{n} messages in this view"]');
    if (subtitle) subtitle.textContent = subtitle.dataset.countTemplate.replace('{n}', String(rows.length));
  }

  /* ---------- Leave requests ---------- */
  function syncLeaveValidation(form) {
    const start = form.querySelector('#leaveStart');
    const end = form.querySelector('#leaveEnd');
    if (!start || !end) return;
    if (start.value) end.min = start.value;
    if (start.value && end.value && end.value < start.value) {
      end.setCustomValidity(end.dataset.error || '');
    } else {
      end.setCustomValidity('');
    }
  }

  function syncTimeRange(form, startSelector, endSelector) {
    const start = form.querySelector(startSelector);
    const end = form.querySelector(endSelector);
    if (!start || !end) return;
    if (start.value) end.min = start.value;
    if (start.value && end.value && end.value <= start.value) {
      end.setCustomValidity(end.dataset.error || '');
    } else {
      end.setCustomValidity('');
    }
  }

  function submitLeave(form) {
    const typeEl = form.querySelector('#leaveType');
    const start = form.querySelector('#leaveStart').value;
    const end = form.querySelector('#leaveEnd').value;
    const reason = form.querySelector('#leaveReason').value.trim();
    const type = typeEl ? typeEl.value : '';
    const selectedOption = typeEl ? typeEl.options[typeEl.selectedIndex] : null;
    const status = (form.dataset.status || 'PENDING').toUpperCase();
    const submitted = form.dataset.submitted || '';
    const rangeSep = form.dataset.rangeSeparator || ' – ';
    const startD = new Date(start + 'T00:00:00');
    const endD = new Date(end + 'T00:00:00');
    const days = Math.round((endD - startD) / 86400000) + 1;
    const dates = formatDate(start) + rangeSep + formatDate(end);
    const lowerStatus = status.toLowerCase();

    const template = doc.getElementById('requestRowTemplate') || doc.getElementById('leaveRowTemplate');
    const table = $('table[data-table="teacher-requests"]') || $('table[data-table="student-leave"]') || $('table[data-table="teacher-leave-list"]');
    if (template && table) {
      const row = template.content.firstElementChild.cloneNode(true);
      row.dataset.filterStatus = status;
      row.dataset.search = (template.id === 'requestRowTemplate'
        ? ['leave', type, reason, lowerStatus].join(' ')
        : [type, reason, lowerStatus].join(' ')).toLowerCase();
      setText(row, '[data-field="type"]', type);
      setText(row, '[data-field="dates"]', dates);
      setText(row, '[data-field="days"]', String(days));
      setText(row, '[data-field="reason"]', reason);
      setText(row, '[data-field="submitted"]', submitted);
      insertRow(table, row);
      updateLeaveStatsFromTable(table);
    } else {
      const pendingEl = $('[data-stat="pending"]');
      if (pendingEl) {
        const current = parseInt(pendingEl.textContent, 10);
        if (!isNaN(current)) pendingEl.textContent = String(current + 1);
      }
    }

    const annualLeft = $('[data-stat="annualLeft"]');
    if (annualLeft && selectedOption && selectedOption.hasAttribute('data-annual')) {
      const current = parseInt(annualLeft.textContent, 10);
      if (!isNaN(current)) annualLeft.textContent = String(Math.max(0, current - days)) + (annualLeft.dataset.suffix || '');
    }

    const progressTitle = $('[data-progress="title"]');
    if (progressTitle) progressTitle.textContent = type + (progressTitle.dataset.separator || '') + dates;
    const progressReason = $('[data-progress="reason"]');
    if (progressReason) progressReason.textContent = reason;

    refreshTables();
    toast(form.dataset.toast || '', 'success');
    closeAndResetForm(form);
  }

  function updateLeaveStatsFromTable(table) {
    const rows = dataRows(table);
    const counts = { PENDING: 0, APPROVED: 0, REJECTED: 0 };
    rows.forEach(row => {
      const status = (row.dataset.filterStatus || '').toUpperCase();
      if (status in counts) counts[status] += 1;
    });
    setStat('pending', counts.PENDING);
    setStat('approved', counts.APPROVED);
    setStat('rejected', counts.REJECTED);
    setStat('total', rows.length);
  }

  function reviewLeave(action) {
    const decision = (action.dataset.decision || '').toUpperCase();
    const label = action.dataset.decisionLabel || decision;
    const tone = action.dataset.decisionTone || 'neutral';
    const row = action.closest('tr');
    const template = doc.getElementById('decisionDoneTemplate');

    if (row) {
      const oldStatus = row.dataset.filterStatus || '';
      row.dataset.filterStatus = decision;
      if (oldStatus) {
        const re = new RegExp('\\b' + oldStatus.toLowerCase() + '\\b', 'g');
        row.dataset.search = (row.dataset.search || '').replace(re, decision.toLowerCase());
      } else {
        row.dataset.search = ((row.dataset.search || '') + ' ' + decision.toLowerCase()).trim();
      }
      const statusCell = row.querySelectorAll('td')[5];
      const statusBadge = statusCell ? statusCell.querySelector('.badge') : row.querySelector('.badge');
      setBadge(statusBadge, tone, label);
      const actions = row.querySelector('.row-actions');
      if (actions && template) {
        const done = template.content.firstElementChild.cloneNode(true);
        const badge = done.classList.contains('badge') ? done : done.querySelector('.badge');
        setBadge(badge, tone, label);
        const slot = done.querySelector('[data-field="decision"]');
        if (slot) slot.textContent = label;
        actions.replaceWith(done);
      } else if (actions) {
        actions.remove();
      }
      const table = row.closest('table');
      updateLeaveStatsFromTable(table);
      refreshTables();
      const subtitle = $('table[data-table="admin-leave"]')?.closest('.panel-body')?.querySelector('[data-count-template]');
      if (subtitle) {
        const pending = dataRows(table).filter(r => (r.dataset.filterStatus || '').toUpperCase() === 'PENDING').length;
        subtitle.textContent = subtitle.dataset.countTemplate.replace('{n}', String(pending));
      }
    } else {
      const approval = action.closest('.approval-row');
      if (approval) {
        approval.classList.add('decided');
        const actions = approval.querySelector('.approval-actions');
        if (actions && template) {
          const done = template.content.firstElementChild.cloneNode(true);
          const badge = done.classList.contains('badge') ? done : done.querySelector('.badge');
          setBadge(badge, tone, label);
          const slot = done.querySelector('[data-field="decision"]');
          if (slot) slot.textContent = label;
          actions.replaceWith(done);
        }
        const remaining = $$('.approval-row').filter(item => !item.classList.contains('decided')).length;
        setStat('pending', remaining);
        applyCountTemplates(remaining);
      }
    }
    toast(action.dataset.toast || '', 'success');
  }

  /* ---------- Compose notifications ---------- */
  function submitCompose(form) {
    const title = form.querySelector('#composeTitle').value.trim();
    const message = form.querySelector('#composeMessage').value.trim();
    const audienceSel = form.querySelector('#composeAudience');
    const prioritySel = form.querySelector('#composePriority');
    const audienceOpt = audienceSel.options[audienceSel.selectedIndex];
    const priorityOpt = prioritySel.options[prioritySel.selectedIndex];
    const audience = audienceSel.value;
    const priority = prioritySel.value;
    const template = doc.getElementById('notificationRowTemplate');
    const table = $('table[data-table="admin-notifications"]');

    if (template && table) {
      const row = template.content.firstElementChild.cloneNode(true);
      row.dataset.audience = audience;
      row.dataset.priority = priority;
      row.dataset.search = [title, message, audience.toLowerCase()].join(' ').toLowerCase();
      setText(row, '[data-field="title"]', title);
      setText(row, '[data-field="message"]', message);
      setText(row, '[data-field="sent"]', form.dataset.submitted || '');
      const audBadge = row.querySelector('[data-field="audience"]');
      if (audBadge) {
        audBadge.className = 'badge ' + (audienceOpt.dataset.badgeClass || 'neutral');
        audBadge.textContent = audienceOpt.dataset.label || audienceOpt.textContent.trim();
      }
      const priBadge = row.querySelector('[data-field="priority"]');
      if (priBadge) {
        priBadge.className = 'badge ' + (priorityOpt.dataset.badgeClass || 'neutral');
        priBadge.textContent = priorityOpt.dataset.label || priorityOpt.textContent.trim();
      }
      const ids = $$('[data-action="view-notification"][data-id], [data-action="delete-notification"][data-id]', table).map(btn => btn.dataset.id);
      const newId = nextId('n-', ids);
      row.querySelectorAll('[data-action]').forEach(btn => { btn.dataset.id = newId; });
      insertRow(table, row);
      updateAdminNotificationStats();
      refreshTables('admin-notifications');
      applyCurrentNoticeFilter();
    }
    toast(form.dataset.toast || '', 'success');
    closeAndResetForm(form);
  }

  /* ---------- Timetable sessions & meetings ---------- */
  function updateSessionStats() {
    const table = $('table[data-table="admin-timetable"]');
    if (!table) return;
    const count = dataRows(table).length;
    $$('[data-tt-stat="sessions"]').forEach(el => { el.textContent = String(count); });
  }

  function updateMeetingStats() {
    const table = $('table[data-table="admin-meetings"]');
    if (!table) return;
    const count = dataRows(table).length;
    $$('[data-tt-stat="meetings"]').forEach(el => { el.textContent = String(count); });
  }

  function openSessionModal(action) {
    const form = $('#sessionForm');
    if (!form) return;
    form.reset();
    resetFormState(form);
    const row = action ? action.closest('tr') : null;
    form.dataset.mode = row ? 'edit' : 'create';
    const heading = $('#sessionModalTitle');
    if (heading) heading.textContent = row ? form.dataset.editTitle : form.dataset.createTitle;
    if (row) {
      const tds = row.querySelectorAll('td');
      const subject = row.querySelector('.subject-pill')?.textContent.trim() || '';
      form.querySelector('#sessionId').value = action.dataset.id || '';
      form.querySelector('#sessionSubject').value = subject;
      form.querySelector('#sessionCourse').value = row.dataset.course || row.dataset.filterCourse || '';
      form.querySelector('#sessionTeacher').value = row.dataset.teacher || '';
      form.querySelector('#sessionDate').value = row.dataset.date || '';
      form.querySelector('#sessionStart').value = toTimeInput(tds[3]?.textContent || '');
      form.querySelector('#sessionEnd').value = toTimeInput(tds[4]?.textContent || '');
      form.querySelector('#sessionLocation').value = tds[5]?.textContent.trim() || '';
    }
    syncTimeRange(form, '#sessionStart', '#sessionEnd');
    openModal('sessionModal');
  }

  function submitSession(form) {
    const id = form.querySelector('#sessionId').value;
    const subject = form.querySelector('#sessionSubject').value.trim();
    const courseSel = form.querySelector('#sessionCourse');
    const courseOpt = courseSel.options[courseSel.selectedIndex];
    const teacher = form.querySelector('#sessionTeacher').value;
    const date = form.querySelector('#sessionDate').value;
    const location = form.querySelector('#sessionLocation').value;
    const start = form.querySelector('#sessionStart').value;
    const end = form.querySelector('#sessionEnd').value;
    const table = $('table[data-table="admin-timetable"]');
    if (!table) return;
    let row = id ? findRowByAction('edit-session', id) : null;
    const isEdit = !!row;
    if (!row) {
      const template = doc.getElementById('sessionRowTemplate');
      if (!template) return;
      row = template.content.firstElementChild.cloneNode(true);
    }
    const course = courseSel.value;
    const courseLabel = courseOpt.textContent.trim();
    const batch = courseOpt.dataset.batch || '';
    const startText = formatTime12(start);
    const endText = formatTime12(end);
    const dateText = formatDate(date);
    const entryId = isEdit ? id : nextId('S-', $$('[data-action="edit-session"][data-id], [data-action="delete-session"][data-id]').map(btn => btn.dataset.id));
    row.dataset.date = date;
    row.dataset.filterDate = date;
    row.dataset.filterCourse = course;
    row.dataset.course = course;
    row.dataset.courseLabel = courseLabel;
    row.dataset.batch = batch;
    row.dataset.teacher = teacher;
    row.dataset.search = [entryId, subject, courseLabel, batch, teacher, dateText, date, startText, endText, location].join(' ').toLowerCase();
    setText(row, '[data-field="id"]', entryId);
    setText(row, '[data-field="subject"]', subject);
    setText(row, '[data-field="meta"]', courseLabel + ' · ' + teacher);
    setText(row, '[data-field="date"]', dateText);
    setText(row, '[data-field="start"]', startText);
    setText(row, '[data-field="end"]', endText);
    setText(row, '[data-field="location"]', location);
    if (!isEdit) {
      row.querySelectorAll('[data-action]').forEach(btn => { btn.dataset.id = entryId; });
      insertRow(table, row);
    }
    updateSessionStats();
    refreshTables('admin-timetable');
    toast(form.dataset.mode === 'edit' ? form.dataset.editToast : form.dataset.toast, 'success');
    closeAndResetForm(form);
  }

  function openMeetingModal(action) {
    const form = $('#meetingForm');
    if (!form) return;
    form.reset();
    resetFormState(form);
    const row = action ? action.closest('tr') : null;
    form.dataset.mode = row ? 'edit' : 'create';
    const heading = $('#meetingModalTitle');
    if (heading) heading.textContent = row ? form.dataset.editTitle : form.dataset.createTitle;
    if (row) {
      const cells = row.children;
      form.querySelector('#meetingId').value = action.dataset.id || '';
      form.querySelector('#meetingTitle').value = row.querySelector('.person-copy b')?.textContent.trim() || '';
      form.querySelector('#meetingDescription').value = row.querySelector('.person-copy small')?.textContent.trim() || '';
      form.querySelector('#meetingDate').value = row.dataset.date || '';
      form.querySelector('#meetingStart').value = row.dataset.start || toTimeInput(cells[2]?.textContent || '');
      form.querySelector('#meetingEnd').value = row.dataset.end || toTimeInput(cells[3]?.textContent || '');
      form.querySelector('#meetingLocation').value = cells[4]?.textContent.trim() || '';
    }
    syncTimeRange(form, '#meetingStart', '#meetingEnd');
    openModal('meetingModal');
  }

  function submitMeeting(form) {
    const id = form.querySelector('#meetingId').value;
    const title = form.querySelector('#meetingTitle').value.trim();
    const description = form.querySelector('#meetingDescription').value.trim();
    const date = form.querySelector('#meetingDate').value;
    const location = form.querySelector('#meetingLocation').value;
    const start = form.querySelector('#meetingStart').value;
    const end = form.querySelector('#meetingEnd').value;
    const table = $('table[data-table="admin-meetings"]');
    if (!table) return;
    let row = id ? findRowByAction('edit-meeting', id) : null;
    const isEdit = !!row;
    if (!row) {
      const template = doc.getElementById('meetingRowTemplate');
      if (!template) return;
      row = template.content.firstElementChild.cloneNode(true);
    }
    const startText = formatTime12(start);
    const endText = formatTime12(end);
    const dateText = formatDate(date);
    row.dataset.date = date;
    row.dataset.start = start;
    row.dataset.end = end;
    row.dataset.search = [title, description, dateText, date, startText, endText, location].join(' ').toLowerCase();
    setText(row, '.person-copy b', title);
    setText(row, '.person-copy small', description);
    if (row.children[1]) row.children[1].textContent = dateText;
    if (row.children[2]) row.children[2].textContent = startText;
    if (row.children[3]) row.children[3].textContent = endText;
    if (row.children[4]) row.children[4].textContent = location;
    if (!isEdit) {
      const ids = $$('[data-action="edit-meeting"][data-id], [data-action="delete-meeting"][data-id]').map(btn => btn.dataset.id);
      const newId = nextId('M-', ids);
      row.querySelectorAll('[data-action]').forEach(btn => { btn.dataset.id = newId; });
      insertRow(table, row);
    }
    updateMeetingStats();
    refreshTables('admin-meetings');
    toast(form.dataset.mode === 'edit' ? form.dataset.editToast : form.dataset.toast, 'success');
    closeAndResetForm(form);
  }

  /* ---------- Teacher manage attendance ---------- */
  const manageDefaults = new Map();

  function attendanceStorageKey() {
    const course = $('[data-ui-key="manageCourseId"]')?.value || '';
    const date = $('[data-ui-key="manageDate"]')?.value || '';
    return 'orbit.attendance.' + course + '.' + date;
  }

  function captureManageDefaults() {
    $$('tr[data-attendance-row]').forEach(row => {
      const active = row.querySelector('.status-choice.active');
      if (active) manageDefaults.set(row.dataset.attendanceRow, active.dataset.status);
    });
  }

  function setRowStatus(row, status) {
    $$('.status-choice', row).forEach(btn => btn.classList.toggle('active', btn.dataset.status === status));
  }

  function visibleManageRows() {
    return $$('tr[data-attendance-row]').filter(row => !row.classList.contains('hidden'));
  }

  function updateManageCounts() {
    if (!$('tr[data-attendance-row]')) return;
    const counts = { PRESENT: 0, LATE: 0, ABSENT: 0 };
    visibleManageRows().forEach(row => {
      const active = row.querySelector('.status-choice.active');
      if (active && active.dataset.status in counts) counts[active.dataset.status] += 1;
    });
    $$('[data-att-count]').forEach(el => {
      const key = (el.dataset.attCount || '').toUpperCase();
      if (key in counts) el.textContent = String(counts[key]);
    });
  }

  function applyManageState() {
    const rows = $$('tr[data-attendance-row]');
    const course = $('[data-ui-key="manageCourseId"]')?.value || '';
    let visible = 0;
    rows.forEach(row => {
      const match = !course || row.dataset.courseId === course;
      row.classList.toggle('hidden', !match);
      if (match) visible += 1;
    });
    const empty = $('tr[data-attendance-empty]');
    if (empty) empty.classList.toggle('hidden', visible > 0);
    const enrolled = $('[data-att-enrolled]');
    if (enrolled) enrolled.textContent = visible + ' enrolled';
    if (!rows.length) return;
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(attendanceStorageKey()) || 'null'); } catch (e) {}
    rows.forEach(row => {
      const id = row.dataset.attendanceRow;
      const status = (saved && saved[id]) || manageDefaults.get(id) || 'PRESENT';
      setRowStatus(row, status);
    });
    updateManageCounts();
    const state = $('[data-save-state]');
    if (state) {
      if (saved) {
        state.className = 'badge success';
        state.textContent = state.dataset.savedLabel || '';
      } else {
        state.className = 'badge neutral';
        state.textContent = state.dataset.idleLabel || '';
      }
    }
  }

  function saveManageAttendance(action) {
    const rows = visibleManageRows();
    if (!rows.length) return;
    const payload = {};
    rows.forEach(row => {
      const active = row.querySelector('.status-choice.active');
      payload[row.dataset.attendanceRow] = active ? active.dataset.status : 'PRESENT';
    });
    try { localStorage.setItem(attendanceStorageKey(), JSON.stringify(payload)); } catch (e) {}
    updateManageCounts();
    const state = $('[data-save-state]');
    if (state) {
      state.className = 'badge success';
      state.textContent = state.dataset.savedLabel || '';
    }
    const message = action.dataset.toast || action.textContent.trim();
    if (message) toast(message, 'success');
  }

  /* ---------- Student attendance range ---------- */
  function applyStudentAttendanceRange(value) {
    const table = $('table[data-table="student-attendance"]');
    if (!table) return;
    const rows = dataRows(table);
    if (!rows.length) return;
    let maxTime = -Infinity;
    rows.forEach(row => {
      const t = Date.parse((row.dataset.date || '') + 'T00:00:00');
      if (!isNaN(t)) maxTime = Math.max(maxTime, t);
    });
    if (!isFinite(maxTime)) return;
    const maxDate = new Date(maxTime);
    rows.forEach(row => {
      const t = Date.parse((row.dataset.date || '') + 'T00:00:00');
      let show = true;
      if (!isNaN(t)) {
        if (value === 'week') {
          const diff = (maxTime - t) / 86400000;
          show = diff >= 0 && diff <= 6;
        } else if (value === 'month') {
          const d = new Date(t);
          show = d.getFullYear() === maxDate.getFullYear() && d.getMonth() === maxDate.getMonth();
        }
      }
      if (show) delete row.dataset.forceHidden;
      else row.dataset.forceHidden = '1';
    });
    refreshTables('student-attendance');
  }

  /* ---------- Timetable and attendance tabs ---------- */
  function applyTimetableMode(value) {
    $$('.timetable-grid').forEach(grid => grid.classList.toggle('day-mode', value === 'day'));
  }

  function applyTeacherAttendanceTab(value) {
    $$('[data-attendance-view]').forEach(el => {
      el.classList.toggle('hidden', el.dataset.attendanceView !== value);
    });
    refreshTables();
  }

  /* ---------- Admin attendance detail filters ---------- */
  function attendanceRowStatus(row) {
    let status = (row.dataset.filterStatus || '').trim().toUpperCase();
    if (!status) {
      const badge = row.querySelector('td:nth-child(6) .badge') || row.querySelector('.badge');
      status = badge ? badge.textContent.trim().toUpperCase() : '';
    }
    return status;
  }

  function applyAdminAttendanceFilters() {
    const table = $('table[data-table="admin-attendance"]');
    if (!table) return;
    const date = $('[data-ui-key="adminAttDate"]')?.value || '';
    const role = $('[data-ui-key="adminAttRole"]')?.value || 'ALL';
    const batch = $('[data-ui-key="adminAttBatch"]')?.value || 'ALL';
    const course = $('[data-ui-key="adminAttCourse"]')?.value || 'ALL';
    const status = $('[data-ui-key="adminAttStatus"]')?.value || 'ALL';
    const visible = [];
    dataRows(table).forEach(row => {
      let show = true;
      if (date && row.dataset.filterDate !== date) show = false;
      if (role !== 'ALL' && row.dataset.filterRole !== role) show = false;
      if (batch !== 'ALL' && row.dataset.filterBatch !== batch) show = false;
      if (course !== 'ALL' && row.dataset.filterCourse !== course) show = false;
      if (status !== 'ALL' && attendanceRowStatus(row) !== status.toUpperCase()) show = false;
      if (show) { delete row.dataset.forceHidden; visible.push(row); }
      else row.dataset.forceHidden = '1';
    });
    const counts = { PRESENT: 0, LATE: 0, ABSENT: 0, LEAVE: 0 };
    visible.forEach(row => {
      const st = attendanceRowStatus(row);
      if (st in counts) counts[st] += 1;
    });
    const total = visible.length;
    const rate = total ? Math.round(((counts.PRESENT + counts.LATE) / total) * 100) : 0;
    const dateText = formatDate(date);
    $$('[data-att-stat="records"]').forEach(el => { el.textContent = String(total); });
    $$('[data-att-stat="present"]').forEach(el => { el.textContent = String(counts.PRESENT); });
    $$('[data-att-stat="late"]').forEach(el => { el.textContent = String(counts.LATE); });
    $$('[data-att-stat="absent"]').forEach(el => { el.textContent = String(counts.ABSENT); });
    $$('[data-att-date]').forEach(el => { el.textContent = dateText; });
    $$('[data-att-stat-foot="rate"]').forEach(el => { el.textContent = el.dataset.template.replace('{n}', String(rate)); });
    $$('[data-att-stat-foot="leave"]').forEach(el => { el.textContent = el.dataset.template.replace('{n}', String(counts.LEAVE)); });
    $$('[data-att-summary]').forEach(el => {
      const kind = el.dataset.attSummary;
      if (kind === 'date') el.textContent = dateText;
      else if (kind === 'records') el.textContent = el.dataset.template.replace('{n}', String(total));
      else if (kind === 'rate') el.textContent = el.dataset.template.replace('{n}', String(rate));
    });
    refreshTables('admin-attendance');
  }

  /* ---------- CSV exports ---------- */
  function cleanCellText(node) {
    if (typeof node === 'string') return node.replace(/\s+/g, ' ').trim();
    const clone = node.cloneNode(true);
    clone.querySelectorAll('svg, button, .row-actions').forEach(el => el.remove());
    const parts = [];
    const walker = doc.createTreeWalker(clone, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const text = walker.currentNode.nodeValue.replace(/\s+/g, ' ').trim();
      if (text) parts.push(text);
    }
    return parts.join(' ').trim();
  }

  function csvEscape(value) {
    const text = value == null ? '' : String(value);
    return /[",\n\r]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
  }

  function triggerDownload(content, filename) {
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = doc.createElement('a');
    link.href = url;
    link.download = filename || 'export.csv';
    doc.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function downloadTableCsv(table, filename, onlyVisible) {
    if (!table) return;
    const headerCells = $$('thead th', table);
    const headers = headerCells.map(th => cleanCellText(th));
    const keepCols = headers.map((text, index) => (text ? index : -1)).filter(index => index >= 0);
    const lines = [keepCols.map(index => csvEscape(headers[index])).join(',')];
    dataRows(table).forEach(row => {
      if (onlyVisible && (row.classList.contains('hidden') || row.dataset.forceHidden === '1')) return;
      const cells = Array.from(row.children).filter(cell => cell.tagName === 'TD');
      lines.push(keepCols.map(index => csvEscape(cleanCellText(cells[index] || ''))).join(','));
    });
    triggerDownload('\uFEFF' + lines.join('\r\n'), filename);
  }

  function handleExport(action) {
    const type = (action.dataset.type || '').toLowerCase();
    const filename = action.dataset.filename || '';
    const message = action.dataset.toast || '';
    if (type === 'teachers' || type === 'students') {
      window.location.href = type === 'teachers' ? '/admin/teachers/export' : '/admin/students/export';
      if (message) toast(message, 'success');
      return;
    }
    if (type === 'attendance' || type === 'leaves') {
      const url = type === 'attendance' ? '/admin/attendance' : '/admin/leave';
      const tableId = type === 'attendance' ? 'admin-attendance' : 'admin-leave';
      fetch(url, { credentials: 'same-origin' })
        .then(response => {
          if (!response.ok) throw new Error('export failed');
          return response.text();
        })
        .then(html => {
          const parsed = new DOMParser().parseFromString(html, 'text/html');
          const table = parsed.querySelector('table[data-table="' + tableId + '"]');
          if (!table) throw new Error('table not found');
          downloadTableCsv(table, filename, false);
          if (message) toast(message, 'success');
        })
        .catch(() => {
          if (message) toast(message, 'error');
        });
    }
  }

  /* ---------- Client-side modal forms ---------- */
  doc.addEventListener('submit', event => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement)) return;
    const kind = form.dataset.clientForm;
    if (!kind) return;
    event.preventDefault();
    if (kind === 'leave') syncLeaveValidation(form);
    else if (kind === 'session') syncTimeRange(form, '#sessionStart', '#sessionEnd');
    else if (kind === 'meeting') syncTimeRange(form, '#meetingStart', '#meetingEnd');
    if (!form.checkValidity()) {
      form.classList.add('was-validated');
      const firstInvalid = form.querySelector(':invalid');
      if (typeof form.reportValidity === 'function') form.reportValidity();
      if (firstInvalid) firstInvalid.focus();
      return;
    }
    if (kind === 'leave') submitLeave(form);
    else if (kind === 'compose') submitCompose(form);
    else if (kind === 'session') submitSession(form);
    else if (kind === 'meeting') submitMeeting(form);
  });

  $$('#leaveForm #leaveStart, #leaveForm #leaveEnd').forEach(input => {
    input.addEventListener('input', () => syncLeaveValidation(input.form));
    input.addEventListener('change', () => syncLeaveValidation(input.form));
  });

  $$('#sessionForm #sessionStart, #sessionForm #sessionEnd').forEach(input => {
    input.addEventListener('input', () => syncTimeRange(input.form, '#sessionStart', '#sessionEnd'));
    input.addEventListener('change', () => syncTimeRange(input.form, '#sessionStart', '#sessionEnd'));
  });

  $$('#meetingForm #meetingStart, #meetingForm #meetingEnd').forEach(input => {
    input.addEventListener('input', () => syncTimeRange(input.form, '#meetingStart', '#meetingEnd'));
    input.addEventListener('change', () => syncTimeRange(input.form, '#meetingStart', '#meetingEnd'));
  });

  /* ---------- Main click actions ---------- */
  doc.addEventListener('click', event => {
    const view = event.target.closest('[data-view]');
    if (view) {
      const target = viewRoutes[view.dataset.view];
      if (target) { event.preventDefault(); window.location.assign(target); }
      return;
    }
    const action = event.target.closest('[data-action]');
    if (!action) return;
    const name = action.dataset.action;
    const target = actionRoutes[name];
    if (target) { event.preventDefault(); window.location.assign(target); return; }
    if (name === 'print') { event.preventDefault(); window.print(); return; }
    if (name === 'refresh') { event.preventDefault(); window.location.reload(); return; }

    if (name === 'set-ui') {
      event.preventDefault();
      const key = action.dataset.key;
      const value = action.dataset.value;
      $$('[data-action="set-ui"]').filter(el => el.dataset.key === key).forEach(el => el.classList.toggle('active', el === action));
      if (key === 'noticeFilter' || key === 'adminNoticeFilter') applyNoticeFilter(key, value);
      else if (key === 'studentAttendanceRange') applyStudentAttendanceRange(value);
      else if (key === 'teacherTimetableMode' || key === 'studentTimetableMode') applyTimetableMode(value);
      else if (key === 'teacherAttendanceTab') applyTeacherAttendanceTab(value);
      return;
    }

    if (name === 'mark-status') {
      event.preventDefault();
      const group = action.closest('.status-segment');
      if (group) $$('.status-choice', group).forEach(btn => btn.classList.toggle('active', btn === action));
      updateManageCounts();
      const state = $('[data-save-state]');
      if (state) {
        state.className = 'badge neutral';
        state.textContent = state.dataset.idleLabel || '';
      }
      return;
    }

    if (name === 'save-course-attendance') {
      event.preventDefault();
      saveManageAttendance(action);
      return;
    }

    if (name === 'mark-all-read') {
      event.preventDefault();
      $$('.notification-card.unread, .notification-mini.unread').forEach(card => {
        card.classList.remove('unread');
        $$('.unread-dot', card).forEach(dot => dot.classList.add('hidden'));
      });
      updateNoticeCounts();
      applyCurrentNoticeFilter();
      toast(action.textContent.trim(), 'success');
      return;
    }

    if (name === 'open-notification') {
      event.preventDefault();
      showNotice(action.closest('.notification-card, .notification-mini'));
      return;
    }

    if (name === 'view-notification') {
      event.preventDefault();
      const row = action.closest('tr');
      if (row) {
        const badge = row.querySelectorAll('td')[4]?.querySelector('.badge');
        const table = row.closest('table');
        if (badge && table?.dataset.readLabel && badge.classList.contains('warning')) {
          badge.className = 'badge success';
          badge.textContent = table.dataset.readLabel;
        }
      }
      showNotice(row);
      return;
    }

    if (name === 'delete-notification') {
      event.preventDefault();
      const item = action.closest('tr, .notification-card, .notification-mini');
      if (item) item.remove();
      if (item && item.tagName === 'TR') {
        updateAdminNotificationStats();
        refreshTables('admin-notifications');
        applyCurrentNoticeFilter();
      } else {
        updateNoticeCounts();
        applyCurrentNoticeFilter();
      }
      const label = action.title || action.getAttribute('aria-label') || '';
      if (label) toast(label, 'success');
      return;
    }

    if (name === 'review-leave') {
      event.preventDefault();
      reviewLeave(action);
      return;
    }

    if (name === 'request-leave') {
      event.preventDefault();
      const form = $('#leaveForm');
      if (!form) return;
      form.reset();
      resetFormState(form);
      const type = action.dataset.type;
      const typeSel = form.querySelector('#leaveType');
      if (type && typeSel) typeSel.value = type;
      openModal('leaveModal');
      return;
    }

    if (name === 'compose-notification') {
      event.preventDefault();
      const form = $('#composeForm');
      if (!form) return;
      form.reset();
      resetFormState(form);
      const audience = action.dataset.audience;
      const audienceSel = form.querySelector('#composeAudience');
      if (audience && audienceSel) audienceSel.value = audience;
      openModal('composeModal');
      return;
    }

    if (name === 'open-account') {
      event.preventDefault();
      openModal('accountModal');
      return;
    }

    if (name === 'view-teacher') {
      event.preventDefault();
      openModal('teacherInfoModal');
      return;
    }

    if (name === 'add-session') {
      event.preventDefault();
      openSessionModal(null);
      return;
    }

    if (name === 'edit-session') {
      event.preventDefault();
      openSessionModal(action);
      return;
    }

    if (name === 'delete-session') {
      event.preventDefault();
      const row = action.closest('tr');
      const table = row?.closest('table');
      const message = table?.dataset.deleteToast || '';
      if (row) row.remove();
      updateSessionStats();
      refreshTables('admin-timetable');
      if (message) toast(message, 'success');
      return;
    }

    if (name === 'add-meeting') {
      event.preventDefault();
      openMeetingModal(null);
      return;
    }

    if (name === 'edit-meeting') {
      event.preventDefault();
      openMeetingModal(action);
      return;
    }

    if (name === 'delete-meeting') {
      event.preventDefault();
      const row = action.closest('tr');
      const table = row?.closest('table');
      const message = table?.dataset.deleteToast || '';
      if (row) row.remove();
      updateMeetingStats();
      refreshTables('admin-meetings');
      if (message) toast(message, 'success');
      return;
    }

    if (name === 'export') {
      event.preventDefault();
      handleExport(action);
      return;
    }

    if (name === 'export-filtered-attendance') {
      event.preventDefault();
      const table = $('table[data-table="admin-attendance"]');
      downloadTableCsv(table, action.dataset.filename || 'attendance.csv', true);
      if (action.dataset.toast) toast(action.dataset.toast, 'success');
      return;
    }

    if (name === 'reset-attendance-filters') {
      event.preventDefault();
      $$('[data-table-search]').forEach(input => {
        input.value = '';
        input.dispatchEvent(new Event('input', { bubbles: true }));
      });
      $$('[data-table-filter]').forEach(select => {
        select.selectedIndex = 0;
        select.dispatchEvent(new Event('change', { bubbles: true }));
      });
      $$('[data-ui-key^="adminAtt"]').forEach(input => {
        if (input.tagName === 'SELECT') input.selectedIndex = 0;
        else input.value = input.defaultValue;
        input.dispatchEvent(new Event('change', { bubbles: true }));
      });
      applyAdminAttendanceFilters();
      return;
    }
  });

  /* ---------- Page initialisation ---------- */
  function initPage() {
    $$('tr[data-attendance-row]').forEach(row => {
      const active = row.querySelector('.status-choice.active');
      if (active && !row.dataset.status) row.dataset.status = active.dataset.status;
    });
    if ($('tr[data-attendance-row]')) {
      captureManageDefaults();
      applyManageState();
      $$('[data-ui-key="manageCourseId"], [data-ui-key="manageDate"]').forEach(input => {
        input.addEventListener('change', applyManageState);
      });
    }
    const attDate = $('[data-ui-key="adminAttDate"]');
    if (attDate && $('table[data-table="admin-attendance"]')) {
      $$('[data-ui-key^="adminAtt"]').forEach(input => {
        input.addEventListener('change', applyAdminAttendanceFilters);
        if (input.tagName !== 'SELECT') input.addEventListener('input', applyAdminAttendanceFilters);
      });
      applyAdminAttendanceFilters();
    }
    const attendanceTab = $('[data-action="set-ui"][data-key="studentAttendanceRange"].active');
    if (attendanceTab) applyStudentAttendanceRange(attendanceTab.dataset.value);
    const teacherAttTab = $('[data-action="set-ui"][data-key="teacherAttendanceTab"].active');
    if (teacherAttTab) applyTeacherAttendanceTab(teacherAttTab.dataset.value);
    const timetableTab = $('[data-action="set-ui"][data-key="teacherTimetableMode"].active') || $('[data-action="set-ui"][data-key="studentTimetableMode"].active');
    if (timetableTab) applyTimetableMode(timetableTab.dataset.value);
    const noticeTab = $('[data-action="set-ui"][data-key="noticeFilter"].active');
    if (noticeTab && $('.notification-list')) applyNoticeFilter('noticeFilter', noticeTab.dataset.value);
    const adminNoticeTab = $('[data-action="set-ui"][data-key="adminNoticeFilter"].active');
    if (adminNoticeTab && $('table[data-table="admin-notifications"]')) {
      updateAdminNotificationStats();
      applyNoticeFilter('adminNoticeFilter', adminNoticeTab.dataset.value);
    }
    if ($('.notification-list')) updateNoticeCounts();
    if (visibleModals().length) doc.body.classList.add('modal-open');
    const params = new URLSearchParams(window.location.search);
    if (params.get('compose') === '1' && $('#composeForm')) {
      const form = $('#composeForm');
      form.reset();
      resetFormState(form);
      const audience = params.get('audience');
      const audienceSel = form.querySelector('#composeAudience');
      if (audience && audienceSel) audienceSel.value = audience.toUpperCase();
      openModal('composeModal');
    }
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', initPage);
  else initPage();

  /* ---------- Mobile search toggle ---------- */
  const mobileSearch = $('#mobileSearchToggle');
  const searchWrap = $('#searchWrap');
  mobileSearch?.addEventListener('click', () => {
    searchWrap?.classList.toggle('search-open');
    $('#globalSearch')?.focus();
  });
})();
