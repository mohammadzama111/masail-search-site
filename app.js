/* Masail Search — client side search over Sistani's Islamic Laws (book 48) */
(function () {
  'use strict';

  var BASE = 'https://www.sistani.org';
  var V = '6';
  var state = {
    sections: [],
    curated: [],
    videos: [],
    index: null,
    df: null,
    indexPromise: null,
    secData: {},
    secPromise: {},
    lastQuery: ''
  };

  var SYN = {
    namaz: ['prayer', 'prayers', 'salah', 'salat'], namaaz: ['prayer'],
    wuzu: ['wudu', 'ablution'], wudhu: ['wudu', 'ablution'], wudu: ['wudu', 'ablution'],
    ghusl: ['ghusl', 'bath'], roza: ['fast', 'fasting', 'sawm'], rozah: ['fast', 'fasting'],
    haiz: ['menstruation', 'hayd'], hayz: ['menstruation', 'hayd'],
    nifas: ['nifas', 'lochia'], istihaza: ['istihaza', 'istihadah'],
    tayammum: ['tayammum'], tayamum: ['tayammum'],
    najis: ['impure', 'najis', 'impurity'], najasat: ['impurity', 'najis'],
    paak: ['pure', 'purity'], paani: ['water'], pani: ['water'],
    khoon: ['blood'], peshab: ['urine'], tatti: ['faeces', 'feces', 'stool'], mani: ['semen'],
    qibla: ['qiblah', 'qibla'], azan: ['adhan'], sajda: ['sajdah', 'prostration', 'prostrate'],
    sajde: ['sajdah', 'prostration'], ruku: ['bowing', 'ruku'], qunut: ['qunut'],
    sahw: ['inadvertence', 'sahw'], shak: ['doubt', 'doubts'], qaza: ['lapsed', 'qada'],
    musafir: ['traveller', 'traveler'], safar: ['journey', 'travel', 'traveller'],
    jamaat: ['congregational', 'congregation'], janaza: ['funeral', 'deceased'],
    kafan: ['shroud', 'shrouding'], dafan: ['burial', 'bury'], qabr: ['grave'],
    mayyit: ['deceased', 'corpse', 'dead'], wirasat: ['inheritance', 'heir', 'heirs'],
    wasiyat: ['will', 'bequest'], waqf: ['endowment'], nadhr: ['vow'], qasam: ['oath'],
    sood: ['interest', 'usury', 'riba'], karobar: ['business', 'transaction', 'trade'],
    kiraya: ['rent', 'hiring'], qarz: ['loan', 'debt'], udhar: ['loan', 'debt'],
    amanat: ['trust', 'deposit'], shadi: ['marriage', 'marry'], nikah: ['marriage', 'nikah'],
    talaq: ['divorce'], iddat: ['iddah', 'waiting'], mehr: ['dower', 'mahr'],
    mutah: ['temporary', 'mutah'], doodh: ['breastfeed', 'breastfeeding', 'milk'],
    aurat: ['woman', 'women'], mard: ['man', 'men'], kapde: ['clothing', 'clothes', 'garment'],
    kapra: ['cloth', 'clothing'], libas: ['clothing'], masjid: ['mosque'],
    paisa: ['money'], sona: ['gold'], chandi: ['silver'], machli: ['fish'],
    shikar: ['hunting'], zibah: ['slaughter', 'slaughtering'], halal: ['lawful'],
    haram: ['unlawful'], sharab: ['wine', 'alcohol'], khana: ['eating', 'food'],
    peena: ['drinking'], khums: ['khums', 'fifth'], zakat: ['zakat', 'alms'],
    fitra: ['fitrah', 'fitra'], hajj: ['hajj', 'pilgrimage'], ehram: ['ihram'],
    bacha: ['child', 'children'], bachcha: ['child'], biwi: ['wife'], shauhar: ['husband'],
    ghar: ['house', 'home'], zameen: ['land', 'earth'], suraj: ['sun'], chand: ['moon'],
    zalzala: ['earthquake'], grahan: ['eclipse'], eid: ['eid'], juma: ['friday'],
    ramzan: ['ramadan', 'ramadhan'], iftar: ['sunset'], sehri: ['dawn'],
    kaffara: ['recompense', 'kaffarah'], taqlid: ['jurist', 'mujtahid'],
    jabira: ['jabirah', 'bandage'], neend: ['sleep'], zakhm: ['wound', 'injury'],
    sui: ['injection', 'needle'], dawa: ['medicine'], cigarette: ['cigarette', 'smoking'],
    chehra: ['face'], haath: ['hands', 'hand'], sar: ['head'], pair: ['feet', 'foot'],
    naakhun: ['nails', 'nail'], polish: ['barrier', 'obstruction'], bima: ['insurance'],
    jua: ['gambling'], lottery: ['lottery', 'gambling'], naukri: ['employment', 'wage'],
    tankha: ['wage', 'salary'], qurbani: ['sacrifice'], bakri: ['goat', 'sheep'],
    gaay: ['cow'], oont: ['camel'], rakat: ['rakah', 'rakahs'], janabat: ['janabah', 'junub'],
    junub: ['junub', 'janabah'], masah: ['wipe', 'wiping'], dhona: ['wash', 'washing'],
    istinja: ['istinja'], taharat: ['purification', 'purity'], bacha: ['child']
  };

  var STOPQ = ('kya ka ki ke ko hai hain ho hota hoti kar karna kare karte kiya me mein mai aur ya to bhi na nahi koi kuch kaisa kaise kab kahan kaun kitna kitni wala wali wale se par pe ek do jab tab agar lekin magar kyun kyon is us ye yeh wo woh un sab apna apni apne mera meri mere aap hum tum kya hai mujhe mera chahiye batao bata bataye ' +
    'the a an and or of to in on for is are was were be been that this these those it its as at by from with without if then than so such not no nor but also any all some other one who which what when where how may must should can could would will do does did have has had his her their them they he she we you your our i me my us there here into out up down over under about after before during while only just same very more most less least').split(' ');

  function norm(w) {
    w = (w || '').toLowerCase();
    if (w.normalize) {
      w = w.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    }
    return w.replace(/[^a-z0-9]/g, '');
  }

  function fetchJson(url) {
    return fetch(url + '?v=' + V, { cache: 'force-cache' }).then(function (r) {
      if (!r.ok) throw new Error(url + ' ' + r.status);
      return r.json();
    });
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  /* ---------- data ---------- */

  function ensureIndex() {
    if (state.indexPromise) return state.indexPromise;
    setStatus('Rulings load ho rahi hain…');
    state.indexPromise = fetchJson('index.json').then(function (rows) {
      var df = Object.create(null);
      for (var i = 0; i < rows.length; i++) {
        var toks = rows[i][2].split(' ');
        var seen = Object.create(null);
        for (var j = 0; j < toks.length; j++) {
          if (!seen[toks[j]]) { seen[toks[j]] = 1; df[toks[j]] = (df[toks[j]] || 0) + 1; }
        }
      }
      state.index = rows;
      state.df = df;
      setStatus('');
      return rows;
    }).catch(function (e) {
      state.indexPromise = null;
      setStatus('Data load nahi hui. Internet check karke page refresh karein.');
      throw e;
    });
    return state.indexPromise;
  }

  function secOf(n) {
    for (var i = 0; i < state.index.length; i++) if (state.index[i][0] === n) return state.index[i][1];
    return 0;
  }

  function sectionById(id) {
    for (var i = 0; i < state.sections.length; i++) if (state.sections[i].id === id) return state.sections[i];
    return null;
  }

  function loadSection(id) {
    if (state.secData[id]) return Promise.resolve(state.secData[id]);
    if (state.secPromise[id]) return state.secPromise[id];
    state.secPromise[id] = fetchJson('sections/' + id + '.json').then(function (rows) {
      var map = {};
      for (var i = 0; i < rows.length; i++) map[rows[i].n] = rows[i];
      state.secData[id] = map;
      return map;
    });
    return state.secPromise[id];
  }

  /* ---------- search ---------- */

  function idf(term) {
    var d = state.df[term] || 0;
    return Math.log((state.index.length + 1) / (d + 1));
  }

  function queryGroups(q) {
    var words = q.split(/\s+/), groups = [];
    for (var i = 0; i < words.length; i++) {
      var n = norm(words[i]);
      if (!n || n.length < 2 || STOPQ.indexOf(n) !== -1) continue;
      var terms = [n];
      if (SYN[n]) terms = terms.concat(SYN[n].map(norm));
      groups.push(terms);
    }
    return groups;
  }

  function scoreIndex(groups, qsecs) {
    var scores = Object.create(null);
    for (var g = 0; g < groups.length; g++) {
      var terms = groups[g], weight = 0, i;
      for (i = 0; i < terms.length; i++) {
        if (state.df[terms[i]]) weight = Math.max(weight, idf(terms[i]));
      }
      if (!weight) continue;
      for (var k = 0; k < state.index.length; k++) {
        var row = state.index[k], toks = ' ' + row[2] + ' ';
        for (i = 0; i < terms.length; i++) {
          var t = terms[i];
          if (toks.indexOf(' ' + t + ' ') !== -1) {
            scores[row[0]] = (scores[row[0]] || 0) + idf(t);
            break;
          }
        }
      }
    }
    if (qsecs.length) {
      var set = {};
      for (var s = 0; s < qsecs.length; s++) set[qsecs[s]] = 1;
      for (var m = 0; m < state.index.length; m++) {
        if (set[state.index[m][1]]) scores[state.index[m][0]] = (scores[state.index[m][0]] || 0) + 2.0;
      }
    }
    var out = [];
    for (var n in scores) out.push([parseInt(n, 10), scores[n]]);
    out.sort(function (a, b) { return b[1] - a[1]; });
    return out;
  }

  function matchedSections(q) {
    var words = q.split(/\s+/), ids = [];
    for (var i = 0; i < words.length; i++) {
      var n = norm(words[i]);
      if (!n) continue;
      for (var s = 0; s < state.sections.length; s++) {
        var sec = state.sections[s];
        for (var a = 0; a < sec.al.length; a++) {
          if (norm(sec.al[a]) === n && ids.indexOf(sec.id) === -1) { ids.push(sec.id); break; }
        }
      }
    }
    return ids;
  }

  function matchCurated(q) {
    var qw = q.split(/\s+/).map(norm).filter(function (w) { return w && w.length > 2 && STOPQ.indexOf(w) === -1; });
    if (!qw.length) return null;
    var best = null, bestScore = 0;
    for (var i = 0; i < state.curated.length; i++) {
      var entry = state.curated[i];
      var cw = entry[0].split(/\s+/).map(norm);
      var hit = 0, rare = 0;
      for (var j = 0; j < qw.length; j++) {
        if (cw.indexOf(qw[j]) !== -1) {
          hit++;
          var w = state.df && state.df[qw[j]] ? idf(qw[j]) : 2;
          rare += w;
        }
      }
      var score = hit * 1.0 + rare * 0.35;
      var rareHit = false;
      for (var j2 = 0; j2 < qw.length; j2++) {
        if (cw.indexOf(qw[j2]) !== -1 && state.df && state.df[qw[j2]] && idf(qw[j2]) > 4.2) rareHit = true;
      }
      var need = (qw.length >= 2 && !rareHit) ? 2 : 1;
      if (hit >= need && score > bestScore) { bestScore = score; best = entry; }
    }
    return bestScore >= 1.9 ? best : null;
  }

  /* ---------- render ---------- */

  function setStatus(txt) {
    var s = document.getElementById('status');
    if (!txt) { s.hidden = true; s.textContent = ''; return; }
    s.hidden = false;
    s.textContent = txt;
  }

  function videosFor(secId) {
    var out = [];
    for (var i = 0; i < state.videos.length; i++) if (state.videos[i].sec === secId) out.push(state.videos[i]);
    return out;
  }

  function renderCard(rec, secId, label) {
    var sec = sectionById(secId);
    var card = el('article', 'card');

    if (label) card.appendChild(el('p', 'qline', label));

    var meta = el('div', 'meta');
    meta.appendChild(el('span', 'badge', 'Ruling ' + rec.n));
    if (sec) meta.appendChild(el('span', null, sec.hi));
    card.appendChild(meta);

    if (rec.ur) {
      var ur = el('p', 'ur');
      ur.setAttribute('dir', 'rtl');
      ur.setAttribute('lang', 'ur');
      ur.textContent = rec.ur;
      card.appendChild(ur);
    }
    if (rec.en) {
      if (rec.ur) {
        var det = document.createElement('details');
        det.appendChild(el('summary', null, 'English text'));
        var en = el('p', 'en', rec.en);
        det.appendChild(en);
        card.appendChild(det);
      } else {
        card.appendChild(el('p', 'en', rec.en));
      }
    }

    var links = el('div', 'links');
    var a1 = el('a', 'btn', 'Sistani.org par ruling');
    a1.href = BASE + rec.ue;
    a1.target = '_blank';
    a1.rel = 'noopener';
    links.appendChild(a1);
    if (rec.uu) {
      var a2 = el('a', 'btn', 'اردو میں دیکھیں');
      a2.href = BASE + rec.uu;
      a2.target = '_blank';
      a2.rel = 'noopener';
      a2.setAttribute('lang', 'ur');
      links.appendChild(a2);
    }
    var vids = sec ? videosFor(sec.id) : [];
    if (vids.length) {
      var v = el('a', 'btn video', '▶ ' + vids[0].t.slice(0, 42) + (vids[0].t.length > 42 ? '…' : ''));
      v.href = 'https://www.youtube.com/shorts/' + vids[0].id;
      v.target = '_blank';
      v.rel = 'noopener';
      links.appendChild(v);
    }
    card.appendChild(links);
    return card;
  }

  function showEmpty(q) {
    document.getElementById('empty').hidden = false;
    var box = document.getElementById('emptyChips');
    box.textContent = '';
    var chips = ['Wuzu', 'Namaz', 'Roza', 'Haiz', 'Khums', 'Nikah', 'Talaq', 'Mayyit'];
    chips.forEach(function (c) {
      var b = el('button', 'chip', c);
      b.type = 'button';
      b.onclick = function () { run(c); };
      box.appendChild(b);
    });
  }

  function run(q) {
    q = (q || '').trim();
    state.lastQuery = q;
    var results = document.getElementById('results');
    var empty = document.getElementById('empty');
    var clearBtn = document.getElementById('clear');
    clearBtn.hidden = !q;
    results.textContent = '';
    empty.hidden = true;
    if (!q) { setStatus(''); return; }

    ensureIndex().then(function () {
      if (q !== state.lastQuery) return;
      var groups = queryGroups(q);
      var qsecs = matchedSections(q);
      var hits = groups.length ? scoreIndex(groups, qsecs) : [];
      if (hits.length) {
        var top = hits[0][1];
        hits = hits.filter(function (h) { return h[1] >= top * 0.55 && h[1] >= 6.0; });
        if (qsecs.length) {
          var inSec = hits.filter(function (h) { return qsecs.indexOf(state.sections[secOf(h[0])].id) !== -1; });
          if (inSec.length) hits = inSec;
        }
      }
      var cur = matchCurated(q);
      if (cur) {
        hits = hits.filter(function (h) { return state.sections[secOf(h[0])].id === cur[2]; });
      }

      var plan = [];   /* [{n, secId, label}] */
      var seen = {};

      if (cur) {
        var csec = cur[2];
        cur[1].forEach(function (n) { plan.push({ n: n, secId: csec, label: cur[0] }); seen[n] = 1; });
      }
      for (var i = 0; i < hits.length && plan.length < 5; i++) {
        var n = hits[i][0];
        if (seen[n]) continue;
        var secIdx = null;
        for (var k = 0; k < state.index.length; k++) { if (state.index[k][0] === n) { secIdx = state.index[k][1]; break; } }
        var sec = state.sections[secIdx];
        if (!sec) continue;
        plan.push({ n: n, secId: sec.id, label: null });
        seen[n] = 1;
      }

      if (!plan.length) {
        setStatus('');
        showEmpty(q);
        return;
      }

      var secIds = [];
      plan.forEach(function (p) { if (secIds.indexOf(p.secId) === -1) secIds.push(p.secId); });
      setStatus('Jawab taiyar ho raha hai…');
      Promise.all(secIds.map(loadSection)).then(function () {
        if (q !== state.lastQuery) return;
        setStatus('');
        var shown = 0;
        plan.forEach(function (p) {
          var rec = state.secData[p.secId] && state.secData[p.secId][p.n];
          if (!rec) return;
          results.appendChild(renderCard(rec, p.secId, p.label));
          shown++;
        });
        if (!shown) showEmpty(q);
      });
    }).catch(function () { /* status already set */ });
  }

  /* ---------- boot ---------- */

  function renderChips() {
    var box = document.getElementById('chips');
    var list = [
      ['Haiz me namaz', 'haiz me namaz'],
      ['Wuzu toot jaye', 'wuzu toot jaye'],
      ['Roza qaza', 'roza qaza'],
      ['Namaz ka tareeqa', 'namaz ka tareeqa'],
      ['Khums kab wajib', 'khums kab wajib'],
      ['Sood haram', 'sood haram'],
      ['Mutah nikah', 'mutah nikah'],
      ['Janaza namaz', 'janaza namaz']
    ];
    list.forEach(function (pair) {
      var b = el('button', 'chip', pair[0]);
      b.type = 'button';
      b.onclick = function () {
        document.getElementById('q').value = pair[1];
        run(pair[1]);
      };
      box.appendChild(b);
    });
  }

  function init() {
    renderChips();
    var input = document.getElementById('q');
    var timer = null;
    input.addEventListener('input', function () {
      var v = input.value;
      document.getElementById('clear').hidden = !v;
      clearTimeout(timer);
      timer = setTimeout(function () { run(v); }, 160);
    });
    document.getElementById('clear').onclick = function () {
      input.value = '';
      document.getElementById('clear').hidden = true;
      run('');
      input.focus();
    };

    Promise.all([fetchJson('sections.json'), fetchJson('data/curated.json'), fetchJson('videos.json')])
      .then(function (res) {
        state.sections = res[0].sections;
        state.curated = res[1];
        state.videos = res[2];
        /* warm the index in the background so the first search is instant */
        if ('requestIdleCallback' in window) requestIdleCallback(function () { ensureIndex(); }, { timeout: 2500 });
        else setTimeout(function () { ensureIndex(); }, 1200);
      })
      .catch(function () { setStatus('Data load nahi hui. Page refresh karein.'); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
