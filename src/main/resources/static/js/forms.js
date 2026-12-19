/* Orbit form interactions: password visibility and browser-native validation.
   No HTML is generated and no UI copy is stored here; messages come from the
   HTML attributes (required, minlength, type) and the browser's validation API. */
(function () {
  const doc = document;

  /* Password reveal */
  doc.querySelectorAll('#loginPasswordToggle, #signupPasswordToggle').forEach(toggle => {
    const password = doc.getElementById(toggle.id === 'loginPasswordToggle' ? 'loginPassword' : 'signupPassword');
    if (!toggle || !password) return;
    toggle.addEventListener('click', () => {
      const reveal = password.type === 'password';
      password.type = reveal ? 'text' : 'password';
      toggle.classList.toggle('active', reveal);
    });
  });

  /* Show the browser's validation message next to the field */
  doc.addEventListener('invalid', event => {
    const field = event.target.closest ? event.target.closest('.field') : null;
    if (!field) return;
    field.classList.add('invalid');
    const slot = field.querySelector('.field-error');
    if (slot) slot.textContent = event.target.validationMessage || '';
  }, true);

  function clearField(event) {
    const field = event.target.closest ? event.target.closest('.field') : null;
    if (!field) return;
    field.classList.remove('invalid');
    const slot = field.querySelector('.field-error');
    if (slot) slot.textContent = '';
  }
  doc.addEventListener('input', clearField, true);
  doc.addEventListener('change', clearField, true);

  /* Client-side validation gate. Real forms post to the server (Thymeleaf). */
  doc.addEventListener('submit', event => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement)) return;

    if (form.hasAttribute('data-demo')) {
      event.preventDefault();
      if (form.checkValidity()) window.OrbitUI?.toast(form.dataset.demoMessage || '', 'success');
      else form.reportValidity();
      return;
    }

    if (!form.checkValidity()) {
      event.preventDefault();
      form.classList.add('was-validated');
      const firstInvalid = form.querySelector(':invalid');
      if (firstInvalid) firstInvalid.focus({ preventScroll: false });
    }
  });
})();
