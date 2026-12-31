/* Login da Fiscalea — Supabase Auth.
   - Senhas NUNCA passam por código ou banco seus: o Supabase guarda o hash.
   - Sem configuração (assets/config.js vazio), o botão avisa que o login ainda não está ativo. */
(function () {
  'use strict';
  var cfg = window.MF_CONFIG || {};
  var enabled = !!(cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY);
  var CDN = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js';
  var cur = document.currentScript;
  var BASE = cur && cur.src ? cur.src.replace(/assets\/auth\.js.*$/, '') : '';
  var client = null, user = null, plano = null, view = 'entrar', lastFocus = null;

  var css = '#mf-login{border:1px solid var(--line,rgba(255,255,255,.12));background:var(--card,rgba(255,255,255,.06));color:var(--fg,#EAF0FF);border-radius:999px;padding:8px 16px;font:600 14px var(--f-body,system-ui);cursor:pointer;flex:none;white-space:nowrap;max-width:44vw;overflow:hidden;text-overflow:ellipsis}' +
    '#mf-login:hover{background:var(--card2,rgba(255,255,255,.1))}' +
    '#mf-dlg{width:min(420px,calc(100% - 28px));border:1px solid var(--line,rgba(255,255,255,.12));border-radius:24px;background:var(--bg2,#0B1224);color:var(--fg,#EAF0FF);padding:0;box-shadow:0 30px 100px rgba(0,0,0,.5)}' +
    '#mf-dlg::backdrop{background:rgba(3,6,14,.72);backdrop-filter:blur(6px)}' +
    '#mf-dlg .mf-in{padding:24px}' +
    '#mf-dlg h2{font:700 24px var(--f-head,system-ui);margin:0 0 6px}' +
    '#mf-dlg p{margin:0 0 14px;color:var(--muted,#9AA9C7);font-size:14px;line-height:1.55}' +
    '#mf-dlg label{display:block;font-size:13px;color:var(--muted,#9AA9C7);margin-bottom:12px}' +
    '#mf-dlg input[type=email],#mf-dlg input[type=password],#mf-dlg input[type=text]{width:100%;margin-top:5px;padding:12px 13px;border-radius:12px;border:1px solid var(--line,rgba(255,255,255,.12));background:var(--card2,rgba(255,255,255,.09));color:var(--fg,#EAF0FF);font:inherit;font-size:16px}' +
    '#mf-dlg .mf-ck{display:flex;gap:10px;align-items:flex-start;font-size:13px;color:var(--fg,#EAF0FF)}' +
    '#mf-dlg .mf-ck input{width:20px;height:20px;margin-top:2px;flex:none;accent-color:#8B5CF6}' +
    '#mf-dlg .mf-ck a{text-decoration:underline}' +
    '#mf-dlg .mf-go{width:100%;padding:13px;border-radius:14px;border:0;background:linear-gradient(110deg,#8B5CF6,#22D3EE);color:#fff;font:600 16px var(--f-body,system-ui);cursor:pointer;margin-top:4px}' +
    '#mf-dlg .mf-go[disabled]{opacity:.6;cursor:wait}' +
    '#mf-dlg .mf-alt{display:flex;flex-wrap:wrap;gap:6px 16px;margin-top:14px;font-size:13.5px}' +
    '#mf-dlg .mf-alt button{text-decoration:underline;color:var(--fg,#EAF0FF);background:none;border:0;cursor:pointer;font:inherit;padding:2px 0}' +
    '#mf-dlg .mf-x{position:absolute;top:12px;right:12px;width:36px;height:36px;border-radius:10px;border:1px solid var(--line,rgba(255,255,255,.12));background:var(--card,rgba(255,255,255,.06));color:inherit;font-size:20px;cursor:pointer}' +
    '#mf-login .mf-short{display:none}@media(max-width:620px){#mf-login .mf-hi{display:none}#mf-login .mf-short{display:inline}}' +
    '#mf-dlg .mf-sv{width:100%;padding:10px;border-radius:12px;border:1px solid var(--line,rgba(255,255,255,.12));background:var(--card,rgba(255,255,255,.06));color:inherit;font:600 14px var(--f-body,system-ui);cursor:pointer;margin:-4px 0 14px}' +
    '#mf-msg{min-height:1.4em;font-size:13.5px;margin:10px 0 0;border-radius:10px}' +
    '#mf-msg.err{color:#FB7185}#mf-msg.ok{color:#4ADE80}';

  function el(tag, attrs, text) {
    var e = document.createElement(tag);
    for (var k in (attrs || {})) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    return e;
  }

  function saudacao() { var h = new Date().getHours(); return h >= 5 && h < 12 ? 'Bom dia' : h >= 12 && h < 18 ? 'Boa tarde' : 'Boa noite'; }
  function nomeCompleto() { var m = user && user.user_metadata && user.user_metadata.nome; return (m || '').replace(/\s+/g, ' ').trim(); }
  function primeiroNome() {
    var n = nomeCompleto().split(' ')[0] || '';
    return n ? n.charAt(0).toLocaleUpperCase('pt-BR') + n.slice(1) : '';
  }
  function nomeValido(n) { n = (n || '').replace(/\s+/g, ' ').trim(); return n.length >= 5 && n.length <= 80 && n.indexOf(' ') > 0 && n.split(' ').every(function (w) { return w.length >= 1; }) && /^[A-Za-zÀ-ÖØ-öø-ÿ'’. -]+$/.test(n); }

  var st = el('style'); st.textContent = css; document.head.appendChild(st);

  var btn = el('button', { id: 'mf-login', type: 'button', 'aria-haspopup': 'dialog' }, 'Entrar');
  var navWrap = document.querySelector('.nav .wrap'), theme = document.getElementById('theme');
  var slot = document.getElementById('mf-slot');
  if (slot) slot.appendChild(btn); else if (navWrap) navWrap.insertBefore(btn, theme || null); else document.body.appendChild(btn);

  var dlg = el('dialog', { id: 'mf-dlg', 'aria-labelledby': 'mf-t' });
  dlg.innerHTML = '<button type="button" class="mf-x" aria-label="Fechar">&times;</button><div class="mf-in"><h2 id="mf-t"></h2><p id="mf-d"></p><form id="mf-form" novalidate></form><div id="mf-msg" role="status" aria-live="polite"></div><div class="mf-alt" id="mf-alt"></div></div>';
  document.body.appendChild(dlg);
  var form = dlg.querySelector('#mf-form'), msg = dlg.querySelector('#mf-msg'), alt = dlg.querySelector('#mf-alt');
  dlg.querySelector('.mf-x').onclick = close;
  dlg.addEventListener('click', function (e) { if (e.target === dlg) close(); });
  dlg.addEventListener('close', function () { if (lastFocus && lastFocus.focus) lastFocus.focus(); });

  function close() { if (dlg.open) dlg.close(); }
  function say(t, ok) { msg.textContent = t || ''; msg.className = t ? (ok ? 'ok' : 'err') : ''; }
  function field(id, label, type, ac) {
    var l = el('label'); l.appendChild(document.createTextNode(label));
    var i = el('input', { id: id, type: type, autocomplete: ac, required: 'required' });
    l.appendChild(i); return l;
  }
  function submitBtn(t) { return el('button', { type: 'submit', class: 'mf-go', id: 'mf-sub' }, t); }
  function link(t, v) { var b = el('button', { type: 'button' }, t); b.onclick = function () { show(v); }; return b; }

  function show(v) {
    view = v; say(''); form.innerHTML = ''; alt.innerHTML = '';
    var t = dlg.querySelector('#mf-t'), d = dlg.querySelector('#mf-d');
    if (!enabled) {
      t.textContent = 'Login em breve';
      d.textContent = 'O login ainda não foi ativado neste site. A ferramenta gratuita continua funcionando sem cadastro.';
      return;
    }
    if (v === 'conta') {
      d.textContent = (user && user.email ? user.email : '') + (plano ? ' · Plano: ' + plano : '');
      var pn = primeiroNome();
      t.textContent = saudacao() + (pn ? ', ' + pn : '') + '!';
      var fn = field('mf-nome', 'Seu nome e sobrenome', 'text', 'name'); fn.querySelector('input').value = nomeCompleto(); fn.querySelector('input').removeAttribute('required'); fn.querySelector('input').setAttribute('maxlength', '80');
      form.appendChild(fn);
      var sv = el('button', { type: 'button', class: 'mf-sv' }, nomeCompleto() ? 'Salvar nome' : 'Adicionar meu nome');
      sv.onclick = salvarNome; form.appendChild(sv);
      var out = el('button', { type: 'submit', class: 'mf-go' }, 'Sair'); form.appendChild(out);
    } else if (v === 'criar') {
      t.textContent = 'Criar conta';
      d.textContent = 'Use um e-mail seu. A senha precisa ter pelo menos 8 caracteres.';
      var fnm = field('mf-nome', 'Nome e sobrenome', 'text', 'name'); fnm.querySelector('input').setAttribute('maxlength', '80'); fnm.querySelector('input').setAttribute('placeholder', 'Ex.: Maria Silva');
      form.appendChild(fnm);
      form.appendChild(field('mf-email', 'E-mail', 'email', 'email'));
      form.appendChild(field('mf-pass', 'Senha', 'password', 'new-password'));
      var ck = el('label', { class: 'mf-ck' }); var c = el('input', { type: 'checkbox', id: 'mf-ok', required: 'required' });
      ck.appendChild(c); var s = el('span'); s.appendChild(document.createTextNode('Li e aceito os '));
      var a1 = el('a', { href: BASE + 'termos.html', target: '_blank', rel: 'noopener' }, 'Termos de uso');
      var a2 = el('a', { href: BASE + 'privacidade.html', target: '_blank', rel: 'noopener' }, 'Política de privacidade');
      s.appendChild(a1); s.appendChild(document.createTextNode(' e a ')); s.appendChild(a2); s.appendChild(document.createTextNode('.'));
      ck.appendChild(s); form.appendChild(ck); form.appendChild(submitBtn('Criar conta'));
      alt.appendChild(link('Já tenho conta', 'entrar'));
    } else if (v === 'recuperar') {
      t.textContent = 'Recuperar senha';
      d.textContent = 'Informe seu e-mail. Se houver conta, enviaremos um link para criar nova senha.';
      form.appendChild(field('mf-email', 'E-mail', 'email', 'email')); form.appendChild(submitBtn('Enviar link'));
      alt.appendChild(link('Voltar', 'entrar'));
    } else if (v === 'novasenha') {
      t.textContent = 'Nova senha';
      d.textContent = 'Escolha uma nova senha com pelo menos 8 caracteres.';
      form.appendChild(field('mf-pass', 'Nova senha', 'password', 'new-password')); form.appendChild(submitBtn('Salvar senha'));
    } else {
      view = 'entrar';
      t.textContent = 'Entrar';
      d.textContent = 'Acesse sua conta. O login é opcional: a ferramenta gratuita funciona sem ele.';
      form.appendChild(field('mf-email', 'E-mail', 'email', 'email'));
      form.appendChild(field('mf-pass', 'Senha', 'password', 'current-password'));
      form.appendChild(submitBtn('Entrar'));
      alt.appendChild(link('Criar conta', 'criar')); alt.appendChild(link('Esqueci a senha', 'recuperar'));
    }
  }

  function open(v) {
    lastFocus = document.activeElement;
    show(v || (user ? 'conta' : 'entrar'));
    if (!dlg.open) dlg.showModal();
    var f = dlg.querySelector('input'); if (f) f.focus(); else dlg.querySelector('.mf-x').focus();
  }
  btn.onclick = function () { open(); };

  var ERR = {
    'Invalid login credentials': 'E-mail ou senha incorretos.',
    'Email not confirmed': 'Confirme seu e-mail pelo link que enviamos antes de entrar.',
    'User already registered': 'Este e-mail já tem cadastro. Entre ou recupere a senha.',
    'Email rate limit exceeded': 'Muitas tentativas. Aguarde alguns minutos e tente de novo.',
    'For security purposes, you can only request this after': 'Aguarde um instante antes de pedir novamente.'
  };
  function human(e) {
    var m = (e && e.message) || '';
    for (var k in ERR) if (m.indexOf(k) === 0 || m.indexOf(k) > -1) return ERR[k];
    if (/Password should be at least/i.test(m)) return 'A senha precisa ter pelo menos 8 caracteres.';
    if (/rate limit|too many/i.test(m)) return 'Muitas tentativas. Aguarde alguns minutos e tente de novo.';
    return 'Não foi possível concluir. Tente novamente em instantes.';
  }
  function validEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); }

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    if (!client) { say('O login está carregando. Tente novamente.'); return; }
    var email = (form.querySelector('#mf-email') || {}).value, pass = (form.querySelector('#mf-pass') || {}).value;
    var sub = form.querySelector('button[type=submit]'), redirect = location.origin + location.pathname;
    function done() { if (sub) sub.disabled = false; }
    if (view !== 'conta' && view !== 'novasenha' && !validEmail((email || '').trim())) { say('Digite um e-mail válido.'); return; }
    if ((view === 'criar' || view === 'novasenha') && (!pass || pass.length < 8)) { say('A senha precisa ter pelo menos 8 caracteres.'); return; }
    if (view === 'entrar' && !pass) { say('Digite sua senha.'); return; }
    var nomeIn = (form.querySelector('#mf-nome') || {}).value;
    if (view === 'criar' && !nomeValido(nomeIn)) { say('Digite seu nome e sobrenome (apenas letras).'); return; }
    if (view === 'criar' && !form.querySelector('#mf-ok').checked) { say('Aceite os termos e a política de privacidade para criar a conta.'); return; }
    if (sub) sub.disabled = true; say('');
    email = (email || '').trim();
    var p;
    if (view === 'conta') p = client.auth.signOut().then(function (r) { if (r.error) throw r.error; close(); });
    else if (view === 'criar') p = client.auth.signUp({ email: email, password: pass, options: { emailRedirectTo: redirect, data: { nome: (nomeIn || '').replace(/\s+/g, ' ').trim() } } }).then(function (r) {
      if (r.error) throw r.error;
      if (r.data && r.data.user && r.data.user.identities && r.data.user.identities.length === 0) { say(ERR['User already registered']); return; }
      if (r.data && r.data.session) { close(); } else say('Cadastro criado. Enviamos um e-mail de confirmação: abra o link para ativar a conta.', true);
    });
    else if (view === 'recuperar') p = client.auth.resetPasswordForEmail(email, { redirectTo: redirect }).then(function (r) {
      if (r.error) throw r.error; say('Se houver uma conta com esse e-mail, o link foi enviado.', true);
    });
    else if (view === 'novasenha') p = client.auth.updateUser({ password: pass }).then(function (r) {
      if (r.error) throw r.error; say('Senha atualizada.', true); setTimeout(close, 1200);
    });
    else p = client.auth.signInWithPassword({ email: email, password: pass }).then(function (r) { if (r.error) throw r.error; close(); });
    p.catch(function (e) { say(human(e)); }).then(done);
  });

  function paint() {
    btn.textContent = '';
    if (user) {
      var pn = primeiroNome();
      var hi = el('span', { class: 'mf-hi' }, saudacao() + (pn ? ', ' + pn : ''));
      btn.appendChild(hi); btn.appendChild(el('span', { class: 'mf-short' }, 'Conta'));
    } else btn.appendChild(document.createTextNode('Entrar'));
    btn.setAttribute('aria-label', user ? 'Minha conta (' + (user.email || '') + ')' : 'Entrar ou criar conta');
  }
  function loadPlan() {
    plano = null;
    if (!client || !user) return;
    client.from('profiles').select('plano').eq('id', user.id).maybeSingle().then(function (r) {
      if (r && r.data && r.data.plano) { plano = r.data.plano; window.MF_PLANO = plano; if (dlg.open && view === 'conta') show('conta'); }
    }, function () {});
  }
  function setUser(u) { user = u || null; window.MF_USER = user ? { id: user.id, email: user.email, nome: (user.user_metadata && user.user_metadata.nome) || '' } : null; paint(); loadPlan(); if (!user) { plano = null; window.MF_PLANO = null; } }

  function salvarNome() {
    var inp = form.querySelector('#mf-nome'), n = ((inp && inp.value) || '').replace(/\s+/g, ' ').trim();
    if (!nomeValido(n)) { say('Digite seu nome e sobrenome (apenas letras).'); return; }
    if (!client || !user) return;
    client.auth.updateUser({ data: { nome: n } }).then(function (r) {
      if (r.error) throw r.error;
      client.from('profiles').update({ nome: n }).eq('id', user.id).then(function () {}, function () {});
      show('conta'); say('Nome salvo.', true);
    }).catch(function (e) { say(human(e)); });
  }

  /* Dados do usuário na nuvem (tabela user_data, protegida por RLS: cada um só acessa os seus). */
  window.MF_CLOUD = {
    pull: function () {
      if (!client || !user) return Promise.reject(new Error('sem login'));
      return client.from('user_data').select('chave,valor').then(function (r) {
        if (r.error) throw r.error;
        var o = {}; (r.data || []).forEach(function (x) { o[x.chave] = x.valor; }); return o;
      });
    },
    push: function (chave, valor) {
      if (!client || !user) return Promise.reject(new Error('sem login'));
      return client.from('user_data').upsert({ user_id: user.id, chave: chave, valor: valor, atualizado_em: new Date().toISOString() }).then(function (r) { if (r.error) throw r.error; });
    }
  };
  setInterval(function () { if (user) paint(); }, 60000);

  function init() {
    if (!window.supabase || !window.supabase.createClient) return;
    client = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
    client.auth.getSession().then(function (r) { setUser(r && r.data && r.data.session ? r.data.session.user : null); });
    client.auth.onAuthStateChange(function (ev, session) {
      setUser(session ? session.user : null);
      if (ev === 'PASSWORD_RECOVERY') open('novasenha');
      document.dispatchEvent(new CustomEvent('mf-auth', { detail: { event: ev, user: window.MF_USER } }));
    });
  }
  if (enabled) {
    if (window.supabase) init();
    else { var s = el('script', { src: CDN, async: 'async', crossorigin: 'anonymous' }); s.onload = init; s.onerror = function () { btn.title = 'Não foi possível carregar o login. Verifique sua conexão.'; }; document.head.appendChild(s); }
  }
  paint();
})();
