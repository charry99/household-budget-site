// ui.js — small shared building blocks: element helper, modal dialogs,
// toasts, and the form fields every view reuses.

export function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

export function el(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}

let toastTimer = null;
export function toast(message) {
  const node = document.getElementById('toast');
  node.textContent = message;
  node.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => node.classList.remove('show'), 2600);
}

export function openModal(title, bodyHtml, onSubmit, submitLabel = 'Save') {
  const backdrop = document.getElementById('modal-backdrop');
  const modal = document.getElementById('modal');
  modal.innerHTML = `
    <h2>${esc(title)}</h2>
    <form id="modal-form">${bodyHtml}
      <div class="modal-actions">
        <button type="button" class="btn btn-soft" id="modal-cancel">Cancel</button>
        <button type="submit" class="btn">${esc(submitLabel)}</button>
      </div>
    </form>`;
  backdrop.hidden = false;
  const close = () => { backdrop.hidden = true; modal.innerHTML = ''; };
  modal.querySelector('#modal-cancel').addEventListener('click', close);
  backdrop.addEventListener('click', (e) => { if (e.target === backdrop) close(); }, { once: true });
  modal.querySelector('#modal-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target).entries());
    if (onSubmit(data) !== false) close();
  });
  const first = modal.querySelector('input, select, textarea');
  if (first) first.focus();
  return close;
}

export function field(label, inner) {
  return `<div class="field"><label>${esc(label)}</label>${inner}</div>`;
}

export function textInput(name, value = '', attrs = '') {
  return `<input name="${name}" value="${esc(value)}" ${attrs}>`;
}

export function numberInput(name, value = '', attrs = '') {
  return `<input name="${name}" type="number" step="0.01" min="0" value="${esc(value)}" ${attrs}>`;
}

export function dateInput(name, value = '') {
  return `<input name="${name}" type="date" value="${esc(value)}" required>`;
}

export function selectInput(name, options, selected = '') {
  const opts = options.map((o) =>
    `<option value="${esc(o.value)}"${o.value === selected ? ' selected' : ''}>${esc(o.label)}</option>`).join('');
  return `<select name="${name}">${opts}</select>`;
}

export function statCard(label, value, sub = '') {
  return `<div class="card"><p class="stat-label">${esc(label)}</p>
    <p class="stat-value">${esc(value)}</p>${sub ? `<p class="stat-sub">${sub}</p>` : ''}</div>`;
}

export function confirmDanger(title, message, onYes) {
  openModal(title, `<p>${esc(message)}</p>`, () => { onYes(); }, 'Yes, delete');
}
