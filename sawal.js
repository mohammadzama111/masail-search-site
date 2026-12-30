/* Gupt Sawal — form + public feed. API base site/api.js me hai. */
(function () {
  'use strict';
  var API = (window.MASAIL_API || '').replace(/\/+$/, '');
  var urls = null;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function showMsg(kind, text) {
    var box = document.getElementById('msg');
    box.textContent = '';
    var m = el('div', 'msg ' + kind, text);
    box.appendChild(m);
    setTimeout(function () { if (m.parentNode) m.parentNode.removeChild(m); }, 8000);
  }

  function loadUrls() {
    if (urls) return Promise.resolve(urls);
    return fetch('ruling_urls.json').then(function (r) { return r.json(); }).then(function (d) { urls = d; return d; });
  }

  function renderFeed(items) {
    var box = document.getElementById('feedList');
    box.textContent = '';
    if (!items || !items.length) {
      box.appendChild(el('p', 'hint', 'Abhi koi sawal approve nahi hua — pehla sawal aap bhej sakte hain.'));
      return;
    }
    loadUrls().then(function (map) {
      items.forEach(function (it) {
        var card = el('article', 'qa');
        card.appendChild(el('p', 'q', it.body));
        var a = el('div', 'a');
        var u = map[String(it.ruling_n)];
        var link = el('a', null, 'Sistani.org par Ruling ' + it.ruling_n);
        link.href = u ? ('https://www.sistani.org' + u[0]) : 'https://www.sistani.org/english/book/48/';
        link.target = '_blank';
        link.rel = 'noopener';
        a.appendChild(link);
        if (it.video_id) {
          a.appendChild(document.createTextNode(' · '));
          var v = el('a', null, 'Ahkam Seekho video');
          v.href = 'https://www.youtube.com/shorts/' + it.video_id;
          v.target = '_blank';
          v.rel = 'noopener';
          a.appendChild(v);
        }
        if (it.topic) a.appendChild(document.createTextNode(' · ' + it.topic));
        card.appendChild(a);
        box.appendChild(card);
      });
    });
  }

  function loadFeed() {
    if (!API) {
      document.getElementById('feedList').innerHTML = '<p class="hint">API abhi set nahi hui.</p>';
      return;
    }
    fetch(API + '/api/feed?limit=30')
      .then(function (r) { return r.json(); })
      .then(function (d) { renderFeed(d.items || []); })
      .catch(function () {
        var box = document.getElementById('feedList');
        box.textContent = '';
        box.appendChild(el('p', 'hint', 'Feed load nahi hui.'));
      });
  }

  function init() {
    if (!API) {
      var btn0 = document.getElementById('send');
      btn0.disabled = true;
      document.getElementById('msg').innerHTML = '<div class="msg err">Form abhi chalu nahi hua — API set hone ka intezar hai.</div>';
    }
    var form = document.getElementById('askForm');
    var btn = document.getElementById('send');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var q = document.getElementById('body').value.trim();
      var topic = document.getElementById('topic').value;
      if (q.length < 8) { showMsg('err', 'Sawal thoda lamba likhein.'); return; }
      btn.disabled = true;
      fetch(API + '/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ q: q, topic: topic })
      }).then(function (r) { return r.json().then(function (d) { return { s: r.status, d: d }; }); })
        .then(function (res) {
          btn.disabled = false;
          if (res.d && res.d.ok) {
            document.getElementById('body').value = '';
            document.getElementById('topic').value = '';
            showMsg('ok', 'Sawal pahunch gaya. Shukriya — jawab approve hone par yahan dikhega.');
          } else {
            showMsg('err', (res.d && res.d.error) ? res.d.error : 'Sawal nahi gaya, dobara koshish karein.');
          }
        })
        .catch(function () {
          btn.disabled = false;
          showMsg('err', 'Internet ya server ki dikkat. Dobara koshish karein.');
        });
    });
    loadFeed();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
