import { validate } from './validate.mjs';

const $ = id => document.getElementById(id);
const form = $('return-form');
const mode = $('mode');
const fields = ['email', 'reference', 'reason'];
const describedBy = new Map(fields.map(id => [id, $(id).getAttribute('aria-describedby')]));
const names = { email: 'Contact email', reference: 'Order reference', reason: 'Reason',
  submit: 'Submit demo', 'summary-title': 'Error summary', reset: 'Reset example', mode: 'Error pattern' };

function clearFeedback() {
  $('banner').hidden = true;
  $('summary').hidden = true;
  $('summary-links').replaceChildren();
  $('summary-title').textContent = '';
  $('result').hidden = true;
  $('result').textContent = '';
  for (const id of fields) {
    $(id).removeAttribute('aria-invalid');
    const original = describedBy.get(id);
    if (original) $(id).setAttribute('aria-describedby', original);
    else $(id).removeAttribute('aria-describedby');
    $(id + '-error').hidden = true;
    $(id + '-error').textContent = '';
  }
}

function updateTrace(errors) {
  $('trace-errors').textContent = errors === null ? 'Not submitted' : String(errors);
  $('trace-links').textContent = String(document.querySelectorAll('#summary-links a').length);
  $('trace-marked').textContent = String(form.querySelectorAll('[aria-invalid="true"]').length);
  $('trace-submit-focus').textContent = errors === null ? 'Not submitted'
    : names[document.activeElement?.id] ?? 'Page';
  $('trace-dest').textContent = 'No link used';
}

function renderSummary(errors) {
  $('summary-title').textContent = 'Fix ' + errors.length + (errors.length === 1 ? ' field' : ' fields');
  const list = $('summary-links');
  for (const { id, label, message } of errors) {
    const li = document.createElement('li');
    const link = document.createElement('a');
    link.href = '#' + id;
    link.textContent = label;
    link.addEventListener('click', event => {
      event.preventDefault();
      $(id).focus();
      $('trace-dest').textContent = names[document.activeElement?.id] ?? 'Page';
    });
    li.append(link, document.createTextNode(': ' + message));
    list.append(li);
    const error = $(id + '-error');
    error.textContent = message;
    error.hidden = false;
    $(id).setAttribute('aria-invalid', 'true');
    $(id).setAttribute('aria-describedby', [describedBy.get(id), error.id].filter(Boolean).join(' '));
  }
  $('summary').hidden = false;
  $('summary-title').focus();
}

form.addEventListener('submit', event => {
  event.preventDefault();
  clearFeedback();
  const data = Object.fromEntries(new FormData(form));
  const errors = validate(data);
  if (!errors.length) {
    $('result').hidden = false;
    $('result').textContent = 'Valid input. This demo did not send a request.';
  } else if (mode.value === 'summary') {
    renderSummary(errors);
  } else {
    $('banner').hidden = false;
  }
  updateTrace(errors.length);
});

function resetFeedback() {
  clearFeedback();
  updateTrace(null);
}

form.addEventListener('reset', resetFeedback);
mode.addEventListener('change', resetFeedback);
