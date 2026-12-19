/* Orbit table interactions: live search, column filters and result counts.
   Works on server-rendered rows (Thymeleaf / static HTML). No markup is created here. */
(function () {
  const doc = document;

  function applyTable(table) {
    const id = table.dataset.table;
    if (!id) return;
    const search = doc.querySelector('[data-table-search="' + id + '"]');
    const filters = Array.from(doc.querySelectorAll('[data-table-filter="' + id + '"]'));
    const query = (search?.value || '').trim().toLowerCase();
    const isEmptyRow = row => row.hasAttribute('data-empty-row') || !!row.querySelector('td[colspan]');
    const allRows = Array.from(table.querySelectorAll('tbody tr'));
    const rows = allRows.filter(row => !isEmptyRow(row));
    let shown = 0;

    rows.forEach(row => {
      const haystack = (row.dataset.search || row.textContent || '').toLowerCase();
      let matches = !query || haystack.includes(query);
      for (const filter of filters) {
        const value = filter.value;
        if (!value || value.toUpperCase() === 'ALL') continue;
        const key = filter.dataset.filterKey;
        if (key) {
          const actual = row.dataset[key];
          matches = matches && (actual !== undefined ? actual === value : haystack.includes(value.toLowerCase()));
        } else {
          matches = matches && haystack.includes(value.toLowerCase());
        }
      }
      row.classList.toggle('hidden', !matches);
      if (matches) shown += 1;
    });

    const emptyRow = allRows.find(isEmptyRow);
    if (emptyRow) emptyRow.classList.toggle('hidden', shown > 0);

    const count = doc.querySelector('[data-table-count="' + id + '"]');
    if (count) {
      const template = count.dataset.countTemplate;
      count.textContent = template ? template.replace('{shown}', String(shown)).replace('{total}', String(rows.length)) : String(shown);
    }
  }

  function bind() {
    Array.from(doc.querySelectorAll('table[data-table]')).forEach(table => {
      const id = table.dataset.table;
      doc.querySelector('[data-table-search="' + id + '"]')?.addEventListener('input', () => applyTable(table));
      doc.querySelectorAll('[data-table-filter="' + id + '"]').forEach(filter => filter.addEventListener('change', () => applyTable(table)));
      applyTable(table);
    });
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', bind);
  else bind();
})();
