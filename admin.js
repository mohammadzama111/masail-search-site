/* Gupt Sawal admin — password session me rehta hai (localStorage), API header me jata hai. */
(function () {
  'use strict';
  var API = (window.MASAIL_API || '').replace(/\/+$/, '');
  var pass = '';
  var status = 'pending';

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function api(path, opts) {
    opts = opts || {};
    opts.headers = Object.assign({ 'X-Admin-Password': pass }, opts.headers || {});
    return fetch(API + path, opts).then(function (r) {
      return r.json().then(function (d) { return { s: r.status, d: d }; });
    });
  }

  function setStatus(t) { document.getElementById('status').textContent = t || ''; }

  function render(items) {
    var box = document.getElementById('list');
    box.textContent = '';
    if (!items.length) { box.appendChild(el('p', 'status', 'Is list me kuch nahi hai.')); return; }
    items.forEach(function (it) {
      var card = el('div', 'qitem');
      card.appendChild(el('p', 'txt', it.body));
      var meta = el('p', 'meta', '#' + it.id + ' · ' + (it.topic || 'topic nahi') + ' · ' + (it.created_at || '').slice(0, 16).replace('T', ' '));
      card.appendChild(meta);

      if (status === 'pending') {
        var ctl = el('div', 'ctl');
        var rn = el('input');
        rn.type = 'number'; rn.min = '1'; rn.max = '3000'; rn.placeholder = 'Ruling no.';
        var vid = el('input');
        vid.type = 'text'; vid.placeholder = 'Video id (marzi)';
        var ok = el('button', 'ok', 'Approve');
        var no = el('button', 'no', 'Reject');
        ok.onclick = function () {
          var n = parseInt(rn.value, 10);
          if (!n) { alert('Ruling number zaroori hai — bina ruling number ke jawab public nahi hoga.'); return; }
          decide(it.id, 'approve', n, vid.value.trim(), ok);
        };
        no.onclick = function () { decide(it.id, 'reject', null, null, no); };
        ctl.appendChild(rn); ctl.appendChild(vid); ctl.appendChild(ok); ctl.appendChild(no);
        card.appendChild(ctl);
      } else {
        var a = el('div', 'ctl');
        if (it.ruling_n) {
          var l = el('a', null, 'Ruling ' + it.ruling_n + ' (sistani.org)');
          l.href = 'https://www.sistani.org/english/book/48/';
          l.target = '_blank'; l.rel = 'noopener';
          l.style.fontSize = '13px'; l.style.color = 'var(--green-2)';
          a.appendChild(l);
        }
        if (it.video_id) {
          var v = el('a', null, ' video');
          v.href = 'https://www.youtube.com/shorts/' + it.video_id;
          v.target = '_blank'; v.rel = 'noopener';
          v.style.fontSize = '13px'; v.style.color = 'var(--green-2)';
          a.appendChild(v);
        }
        card.appendChild(a);
      }
      box.appendChild(card);
    });
  }

  function decide(id, action, ruling, video, btn) {
    btn.disabled = true;
    api('/api/admin/decide', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: id, action: action, ruling_n: ruling, video_id: video || null })
    }).then(function (res) {
      btn.disabled = false;
      if (res.d && res.d.ok) load();
      else alert((res.d && res.d.error) || 'Nahi hua');
    }).catch(function () { btn.disabled = false; alert('Server error'); });
  }

  function load() {
    setStatus('Load ho raha hai…');
    api('/api/admin/list?status=' + encodeURIComponent(status)).then(function (res) {
      if (res.s === 401) { lock(); setStatus('Password galat.'); return; }
      if (!res.d || !res.d.ok) { setStatus('Load nahi hua.'); return; }
      var c = (res.d.counts || []).map(function (x) { return x.status + ': ' + x.n; }).join(' · ');
      setStatus(c || '');
      render(res.d.items || []);
    }).catch(function () { setStatus('Server se baat nahi hui.'); });
  }

  function unlock() {
    document.getElementById('loginBox').hidden = true;
    document.getElementById('panel').hidden = false;
    load();
  }

  function lock() {
    pass = '';
    try { sessionStorage.removeItem('gs_admin'); } catch (e) {}
    document.getElementById('panel').hidden = true;
    document.getElementById('loginBox').hidden = false;
  }

  function init() {
    if (!API) {
      document.getElementById('loginBox').innerHTML = '<p style="margin:0;font-size:14px;color:#8a3b2e">API set nahi hui — Worker deploy hone ke baad kaam karega.</p>';
      return;
    }
    try { pass = sessionStorage.getItem('gs_admin') || ''; } catch (e) {}
    if (pass) unlock();

    document.getElementById('login').onclick = function () {
      pass = document.getElementById('pass').value;
      try { sessionStorage.setItem('gs_admin', pass); } catch (e) {}
      unlock();
    };
    document.getElementById('pass').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') document.getElementById('login').click();
    });
    document.getElementById('lock').onclick = lock;
    Array.prototype.forEach.call(document.querySelectorAll('.tabs button[data-status]'), function (b) {
      b.onclick = function () {
        Array.prototype.forEach.call(document.querySelectorAll('.tabs button[data-status]'), function (x) { x.classList.remove('on'); });
        b.classList.add('on');
        status = b.getAttribute('data-status');
        load();
      };
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
