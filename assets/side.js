/* Aparência (sistema, escuro, claro) e saudação do menu lateral. */
(function () {
  'use strict';
  var mq = matchMedia('(prefers-color-scheme: light)');
  function mode() { var t; try { t = localStorage.getItem('mf-theme'); } catch (e) {} return t === 'dark' || t === 'light' ? t : 'system'; }
  function apply(m) {
    document.documentElement.dataset.theme = m === 'system' ? (mq.matches ? 'light' : 'dark') : m;
    document.querySelectorAll('#theme [data-mode]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.mode === m)); });
  }
  apply(mode());
  (mq.addEventListener ? mq.addEventListener.bind(mq, 'change') : mq.addListener.bind(mq))(function () { if (mode() === 'system') apply('system'); });
  document.querySelectorAll('#theme [data-mode]').forEach(function (b) {
    b.onclick = function () {
      var m = b.dataset.mode; try { localStorage.setItem('mf-theme', m); } catch (e) {}
      apply(m);
      if (window.MF_USER && window.MF_CLOUD) window.MF_CLOUD.push('mf-theme', m).catch(function () {});
    };
  });
  function hi() {
    var h = new Date().getHours(), g = h >= 5 && h < 12 ? 'Bom dia' : h >= 12 && h < 18 ? 'Boa tarde' : 'Boa noite';
    var u = window.MF_USER, w = ((u && u.nome) || '').trim().split(/\s+/).filter(Boolean), n = w[0] || '';
    var el = document.getElementById('sideHi'), av = document.getElementById('sideAv');
    if (el) el.textContent = g + (n ? ', ' + n.charAt(0).toLocaleUpperCase('pt-BR') + n.slice(1) : '');
    if (av) {
      if (w.length) { av.textContent = (w[0][0] + (w.length > 1 ? w[w.length - 1][0] : '')).toLocaleUpperCase('pt-BR'); av.hidden = false; }
      else if (u && u.email) { av.textContent = u.email[0].toLocaleUpperCase('pt-BR'); av.hidden = false; }
      else av.hidden = true;
    }
  }
  hi(); setInterval(hi, 60000); document.addEventListener('mf-auth', hi);
})();
