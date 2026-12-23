/* RUABench · /eval/ — application form.
   The site is static, so where an application goes is set here:
   - ENDPOINT: a URL that accepts a JSON POST (see payload() for the fields). Used when set.
   - otherwise the form opens a prefilled email to MAILTO and shows the same text to copy. */
(function () {
  var ENDPOINT = 'https://8.138.122.171/api/eval/apply';
  var MAILTO = 'zoeyuchao@gmail.com';

  var form = document.getElementById('ev-form');
  if (!form) return;
  var done = document.getElementById('ev-done');
  var $ = function (sel, root) { return (root || form).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || form).querySelectorAll(sel)); };

  var LABEL = {
    interface: { api: 'Model API (OpenAI-compatible)', server: 'Policy server (HTTP / WebSocket)', checkpoint: 'Checkpoint (weights + adapter)' },
    type: { rua: 'RUA', cua: 'CUA', vla: 'VLA', wam: 'WAM' },
    emb: { panda_gripper: '1x Gripper (Panda)', dual_arx5_gripper: '2x Gripper (Dual ARX5)', fr3_sharpa: '1x Dexterous hand (FR3 + Sharpa)', dual_arx5_sharpa: '2x Dexterous hand (Dual ARX5 + Sharpa)' },
    channel: { wechat: 'WeChat', discord: 'Discord', github: 'GitHub' }
  };

  /* ---- state of the choice cells ---- */
  function paint() {
    $$('.ev-opt').forEach(function (o) { o.classList.toggle('is-on', $('input', o).checked); });
    var ack = $('.ev-ack');
    ack.classList.toggle('is-on', $('input', ack).checked);

    var alt = radio('altContact');
    $('[data-field="phone"]').hidden = alt !== 'phone';
    $('[data-field="wechatId"]').hidden = alt !== 'wechat';

    var ch = radio('preferredChannel');
    $$('.ev-channel').forEach(function (c) { c.hidden = c.dataset.channel !== ch; });
  }
  function radio(name) { var r = $('input[name="' + name + '"]:checked'); return r ? r.value : ''; }
  function checks(name) { return $$('input[name="' + name + '"]:checked').map(function (c) { return c.value; }); }
  function text(name) { return (form.elements[name].value || '').trim(); }

  /* ---- validation ---- */
  function read() {
    return {
      interface: radio('interface'),
      submissionTypes: checks('submissionTypes'),
      embodiments: checks('embodiments'),
      teamName: text('teamName'),
      organization: text('organization'),
      policyName: text('policyName'),
      email: text('email'),
      altContact: radio('altContact'),
      phone: text('phone'),
      wechatId: text('wechatId'),
      preferredChannel: radio('preferredChannel') || 'wechat',
      protocolAcknowledged: form.elements.protocolAcknowledged.checked
    };
  }
  function check(d) {
    var e = {};
    if (!d.interface) e.interface = 'Choose how we reach your policy.';
    if (!d.teamName) e.teamName = 'Enter your team name.';
    if (!d.organization) e.organization = 'Enter your organization.';
    if (!d.policyName) e.policyName = 'Enter a policy name.';
    else if (!/^[A-Za-z0-9_.-]+$/.test(d.policyName)) e.policyName = 'Use letters, digits, dot, dash or underscore only.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email)) e.email = 'Enter a valid email address.';
    if (!d.submissionTypes.length) e.submissionTypes = 'Choose at least one submission type.';
    if (!d.embodiments.length) e.embodiments = 'Choose at least one embodiment.';
    if (!d.altContact) e.altContact = 'Choose phone or WeChat.';
    else if (d.altContact === 'phone' && !/^\+?[\d\s-]{7,20}$/.test(d.phone)) e.phone = 'Enter a valid phone number.';
    else if (d.altContact === 'wechat' && !d.wechatId) e.wechatId = 'Enter your WeChat ID.';
    if (!d.protocolAcknowledged) e.protocolAcknowledged = 'Please read and acknowledge the Evaluation Protocol.';
    return e;
  }
  function show(errors) {
    $$('[data-err]').forEach(function (n) { n.textContent = errors[n.dataset.err] || ''; });
    $$('[data-field]').forEach(function (n) {
      var bad = !!errors[n.dataset.field];
      n.classList.toggle('is-invalid', bad);
      $$('input', n).forEach(function (i) { if (bad) i.setAttribute('aria-invalid', 'true'); else i.removeAttribute('aria-invalid'); });
    });
    var first = $('.is-invalid');
    if (first) {
      first.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      var i = $('input', first); if (i) i.focus({ preventScroll: true });
    }
  }
  function clear(field) {
    var n = $('[data-field="' + field + '"]'), m = $('[data-err="' + field + '"]');
    if (n) n.classList.remove('is-invalid');
    if (m) m.textContent = '';
  }

  /* ---- what gets sent ---- */
  function payload(d) {
    return {
      interface: d.interface,
      submission_types: d.submissionTypes,
      embodiments: d.embodiments,
      team_name: d.teamName,
      organization: d.organization,
      policy_name: d.policyName,
      email: d.email,
      contact_methods: ['email', d.altContact],
      phone: d.altContact === 'phone' ? d.phone : '',
      wechat_id: d.altContact === 'wechat' ? d.wechatId : '',
      preferred_channel: d.preferredChannel
    };
  }
  function letter(d) {
    return [
      'RUABench evaluation application',
      '',
      'Team:              ' + d.teamName,
      'Organization:      ' + d.organization,
      'Policy name:       ' + d.policyName,
      'Submission type:   ' + d.submissionTypes.map(function (k) { return LABEL.type[k]; }).join(', '),
      'Embodiment:        ' + d.embodiments.map(function (k) { return LABEL.emb[k]; }).join('; '),
      'Policy interface:  ' + LABEL.interface[d.interface],
      '',
      'Email:             ' + d.email,
      (d.altContact === 'phone' ? 'Phone:             ' + d.phone : 'WeChat ID:         ' + d.wechatId),
      'Preferred channel: ' + LABEL.channel[d.preferredChannel],
      '',
      'I have read the RUABench Evaluation Protocol.'
    ].join('\n');
  }
  function mailHref(d) {
    return 'mailto:' + MAILTO + '?subject=' + encodeURIComponent('[RUABench Eval] ' + d.teamName + ' · ' + d.policyName) + '&body=' + encodeURIComponent(letter(d));
  }

  /* ---- after submitting ---- */
  function el(tag, txt) { var n = document.createElement(tag); n.textContent = txt; return n; }
  function finish(d, viaMail) {
    var title = document.getElementById('ev-done-title'), p = document.getElementById('ev-done-text');
    p.textContent = '';
    if (viaMail) {
      title.textContent = 'Send the email to finish';
      p.append('To ', el('strong', MAILTO));
      document.getElementById('ev-mail-body').textContent = letter(d);
      document.getElementById('ev-mail-open').href = mailHref(d);
      document.getElementById('ev-mail').hidden = false;
    } else {
      title.textContent = 'Application received';
      p.append(el('strong', d.teamName), ' · ', el('code', d.policyName));
    }
    form.hidden = true;
    done.hidden = false;
    done.scrollIntoView({ block: 'center' });
  }

  var busy = false;
  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    if (busy) return;
    var d = read(), errors = check(d);
    show(errors);
    if (Object.keys(errors).length) return;
    if (form.elements.website.value) return finish(d, false);   // a bot filled the hidden field: drop it quietly

    if (!ENDPOINT) { finish(d, true); location.href = mailHref(d); return; }

    var btn = $('.ev-submit'), label = $('.ev-submit-text');
    busy = true; btn.disabled = true; form.setAttribute('aria-busy', 'true'); label.textContent = 'Submitting';
    fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload(d)) })
      .then(function (r) { if (!r.ok) throw new Error(r.status); finish(d, false); })
      .catch(function () { $('[data-err="form"]').textContent = 'Submission failed. Please try again.'; })
      .then(function () { busy = false; btn.disabled = false; form.removeAttribute('aria-busy'); label.textContent = 'Submit application'; });
  });

  form.addEventListener('change', function (ev) {
    var t = ev.target;
    if (t.name) clear(t.name);
    if (t.name === 'altContact') { clear('phone'); clear('wechatId'); }
    paint();
    if (t.name === 'altContact') { var i = form.elements[t.value === 'phone' ? 'phone' : 'wechatId']; if (i) i.focus(); }
  });
  form.addEventListener('input', function (ev) { if (ev.target.name) clear(ev.target.name); });

  document.getElementById('ev-mail-copy').addEventListener('click', function () {
    var b = this, txt = document.getElementById('ev-mail-body').textContent;
    var ok = function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = 'Copy application'; }, 1600); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(ok, function () {});
    else { var r = document.createRange(); r.selectNodeContents(document.getElementById('ev-mail-body')); var s = getSelection(); s.removeAllRanges(); s.addRange(r); try { document.execCommand('copy'); ok(); } catch (e) {} }
  });

  paint();
  window.addEventListener('pageshow', paint);   // the browser may restore choices after a back/forward
})();
