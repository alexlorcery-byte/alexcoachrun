/* Alex Coach Run : comportement du site. Aucune bibliothèque, aucun suivi. */
(function () {
  'use strict';
  var doc = document, racine = doc.documentElement;
  var $ = function (s, r) { return (r || doc).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); };
  var calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* Apostrophes et espaces insécables à la française */
  function typo(t) { return String(t).replace(/([A-Za-zÀ-ÿ])'/g, '$1\u2019').replace(/(\d) (?=(h|min|km|m|%|×)(?![\wÀ-ÿ]))/g, '$1\u00a0').replace(/(\d) (?=\/km)/g, '$1\u00a0').replace(/ (?=[?!:;»])/g, '\u00a0'); }
  function el(nom, attrs, enfants) {
    var n = doc.createElement(nom);
    Object.keys(attrs || {}).forEach(function (k) { if (k === 'texte') n.textContent = typo(attrs[k]); else n.setAttribute(k, attrs[k]); });
    (enfants || []).forEach(function (e) { n.appendChild(typeof e === 'string' ? doc.createTextNode(typo(e)) : e); });
    return n;
  }

  /* Menu sur téléphone */
  var burger = $('.burger'), menu = $('.menu');
  function fermer() { menu.classList.remove('ouvert'); burger.setAttribute('aria-expanded', 'false'); burger.textContent = 'Menu'; }
  if (burger) {
    burger.addEventListener('click', function () {
      var o = menu.classList.toggle('ouvert');
      burger.setAttribute('aria-expanded', String(o)); burger.textContent = o ? 'Fermer' : 'Menu';
    });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) fermer(); });
    doc.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu.classList.contains('ouvert')) { fermer(); burger.focus(); } });
  }

  /* Dates : ce qui est passé disparaît tout seul */
  function jour(s) { var t = s.split('-'); return new Date(+t[0], +t[1] - 1, +t[2]); }
  var auj = new Date(); auj.setHours(0, 0, 0, 0);
  $$('[data-fin]').forEach(function (n) { if (auj >= jour(n.getAttribute('data-fin'))) n.hidden = true; });
  $$('[data-debut]').forEach(function (n) { n.hidden = auj < jour(n.getAttribute('data-debut')); });
  var courses = $$('.course[data-date]');
  courses.forEach(function (c) {
    var j = Math.round((jour(c.getAttribute('data-date')) - auj) / 864e5), r = $('.reste', c);
    if (j < 0) { c.hidden = true; return; }
    var s = Math.floor(j / 7);
    r.textContent = j === 0 ? "C'est aujourd'hui" : s < 2 ? 'Dans ' + j + ' jour' + (j > 1 ? 's' : '') : 'Dans ' + s + ' semaines';
  });
  if (courses.length && courses.every(function (c) { return c.hidden; })) $('#courses-vides').hidden = false;

  /* Compte à rebours de l'offre */
  $$('[data-rebours]').forEach(function (n) {
    if (n.closest('[hidden]')) return;
    var fin = jour(n.getAttribute('data-rebours')).getTime(), cases = $$('b', n);
    var maj = function () {
      var m = Math.max(0, Math.floor((fin - Date.now()) / 6e4));
      [Math.floor(m / 1440), Math.floor(m % 1440 / 60), m % 60].forEach(function (v, i) { cases[i].textContent = v; });
    };
    maj(); setInterval(maj, 15000);
  });

  /* La route se dessine au défilement */
  var prepa = $('#methode');
  if (prepa && !calme) {
    var svg = $('.scene', prepa), cadre = $('.prepa-image', prepa), rect = $('#traceRect'), pion = $('#coureur'), sem = $('.semaine', prepa), etapes = $$('.etape', prepa);
    var P = [[560,1640],[815,1480],[255,1290],[725,1105],[335,935],[618,775],[418,640],[556,515],[476,408],[500,276]];
    var L = [0]; P.slice(1).forEach(function (p, i) { L.push(L[i] + Math.hypot(p[0] - P[i][0], p[1] - P[i][1])); });
    var bornes = [0, 0.22, 0.45, 0.68, 0.92], sommets = [0, 2, 4, 6, 9], semaines = [0, 1, 4, 8, 12];
    prepa.classList.add('anime');
    var cible = 0, pos = 0, enCours = false, etapeActive = -1;
    var mesurer = function () { var r = prepa.getBoundingClientRect(), h = r.height - innerHeight; return Math.max(0, Math.min(1, -r.top / (h || 1))); };
    var dessiner = function (p) {
      var k = 0; while (k < 3 && p >= bornes[k + 1]) k++;
      var u = Math.max(0, Math.min(1, (p - bornes[k]) / (bornes[k + 1] - bornes[k])));
      var d = L[sommets[k]] + (L[sommets[k + 1]] - L[sommets[k]]) * u, i = 0;
      while (i < P.length - 2 && d > L[i + 1]) i++;
      var t = (d - L[i]) / (L[i + 1] - L[i]), x = P[i][0] + (P[i + 1][0] - P[i][0]) * t, y = P[i][1] + (P[i + 1][1] - P[i][1]) * t;
      rect.setAttribute('y', y.toFixed(1)); rect.setAttribute('height', d < 8 ? 0 : (1720 - y).toFixed(1));
      pion.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') scale(' + (0.45 + 0.55 * (y - 276) / 1364).toFixed(3) + ')');
      var ech = cadre.clientWidth / 1000, vue = cadre.clientHeight / ech;
      var haut = Math.max(0, Math.min(1700 - vue, y - vue * 0.6));
      svg.style.transform = 'translate3d(0,' + (-haut * ech).toFixed(1) + 'px,0)';
      var s = Math.round(semaines[k] + (semaines[k + 1] - semaines[k]) * u);
      sem.textContent = s === 0 ? 'Départ' : s >= 12 ? 'Jour J' : 'Semaine ' + s;
      var a = u >= 1 ? k + 1 : k;
      if (a !== etapeActive) { etapeActive = a; etapes.forEach(function (e, n) { e.classList.toggle('fait', n < a); e.classList.toggle('ici', n === a); }); }
    };
    var tour = function () {
      pos += (cible - pos) * 0.32;
      if (Math.abs(cible - pos) < 0.0004) { pos = cible; enCours = false; }
      dessiner(pos);
      if (enCours) requestAnimationFrame(tour);
    };
    var reveiller = function () { cible = mesurer(); if (!enCours) { enCours = true; requestAnimationFrame(tour); } };
    addEventListener('scroll', reveiller, { passive: true });
    addEventListener('resize', function () { cible = pos = mesurer(); dessiner(pos); });
    cible = pos = mesurer(); dessiner(pos);
  }

  /* Témoignages : sous-titres et une seule vidéo à la fois */
  var ST = {
    maurane: [[0,4,"Salut, moi c'est Maurane et j'habite près de Rennes. Je fais de la course à pied"],[4,7.7,"sur route et, auparavant, je faisais de l'athlétisme, principalement sur la piste."],[7.7,12.5,"Moi, je fais des semi-marathons et là, j'avais pour ambition de faire"],[12.5,17.6,"un record pour mon deuxième, et j'ai réussi à faire 1 h 43 et 30 secondes."],[17.6,21.8,"Donc je suis très contente de l'objectif. Les séances que m'a préparées coach Alex"],[21.8,26.7,"m'ont beaucoup aidée, notamment dans la vision à long terme de la préparation,"],[26.7,30.9,"les séances qui étaient bien ciblées par rapport à l'allure que je voulais viser,"],[30.9,34.5,"et le suivi personnalisé tout au long du coaching."],[34.5,38.4,"L'objectif va être de faire un chrono encore plus rapide la prochaine fois."],[38.4,44.2,"Et puis je recommande coach Alex à n'importe qui, si c'est pour simplement suivre un plan d'entraînement"],[44.2,48.4,"ou alors si c'est vraiment pour l'objectif de faire une performance lors d'une course."]],
    enzo: [[0,4.6,"Salut, moi c'est Enzo, je suis sportif pluridisciplinaire."],[4.6,9.4,"Je pratique la boxe française, l'ultimate frisbee et la course à pied principalement."],[9.4,12.6,"J'avais pour objectif de préparer un semi-marathon"],[12.6,16.5,"avec un temps que je voulais faire en dessous de 1 h 30."],[16.5,20.4,"J'ai commencé à suivre un coaching avec Alex"],[20.4,24.8,"qui s'est plutôt bien passé au départ, et puis finalement, entre-temps, j'ai eu un combat"],[24.8,30.3,"qui s'est un peu moins bien passé que prévu. J'ai donc eu une blessure, j'ai dû me rééduquer"],[30.3,34.8,"pas mal avec du kiné. Donc Alex, il m'a suivi"],[34.8,38.1,"pour la réathlétisation, pour reprendre la course à pied progressivement."],[38.1,43,"Et depuis quelques semaines maintenant, je prépare un 10 km,"],[43,47,"pareil, avec des objectifs de temps, en 38 minutes,"],[47,50.5,"et Alex m'accompagne sur toute cette prépa-là."],[50.5,55.8,"Je recommande Alex notamment pour les personnes qui veulent débuter la course à pied"],[55.8,58.9,"avec une reprise progressive de l'effort,"],[58.9,61.8,"et puis aussi pour les personnes qui sont plus expérimentées"],[61.8,66.1,"et qui visent des chronos, parce que moi, c'est vraiment ce qui s'est passé."],[66.1,72,"J'aime la façon dont il travaille. Il suit pas mal les activités que je peux mettre"],[72,77,"sur Intervals, sur Strava. On ajuste les prépas, il s'adapte au planning."],[77,79.2,"Je recommande à 100 %."]]
  };
  var videos = $$('.temoin video');
  videos.forEach(function (v) {
    var lignes = ST[v.getAttribute('data-st')];
    if (lignes && v.addTextTrack && window.VTTCue) {
      var piste = v.addTextTrack('captions', 'Français', 'fr');
      lignes.forEach(function (l) { piste.addCue(new VTTCue(l[0], l[1], l[2])); });
      piste.mode = 'showing';
    }
    var lire = el('button', { type: 'button', 'class': 'lire', 'aria-label': v.getAttribute('aria-label').replace('Témoignage', 'Lire le témoignage') }, [el('span', { texte: v.getAttribute('data-duree') })]);
    v.controls = false; v.parentNode.appendChild(lire);
    lire.addEventListener('click', function () { lire.remove(); v.controls = true; v.focus(); var p = v.play(); if (p && p.catch) p.catch(function () {}); });
    v.addEventListener('play', function () { videos.forEach(function (w) { if (w !== v) w.pause(); }); });
  });

  /* Vidéo d'ambiance : seulement à l'écran, avec un bouton pause */
  $$('video[data-boucle]').forEach(function (v) {
    var voulu = !calme, b = el('button', { type: 'button', texte: voulu ? 'Pause' : 'Lecture' });
    v.parentNode.appendChild(b); v.muted = true;
    var jouer = function () { var p = v.play(); if (p && p.catch) p.catch(function () {}); };
    b.addEventListener('click', function () { voulu = v.paused; if (voulu) jouer(); else v.pause(); });
    v.addEventListener('play', function () { b.textContent = 'Pause'; });
    v.addEventListener('pause', function () { b.textContent = 'Lecture'; });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { if (es[0].isIntersecting) { if (voulu) jouer(); } else if (!v.paused) { v.pause(); } }, { threshold: 0.15 }).observe(v);
  });

  /* Calculs */
  function deux(n) { return String(n).padStart(2, '0'); }
  function allure(sec) { sec = Math.round(sec); return Math.floor(sec / 60) + "'" + deux(sec % 60); }
  function duree(sec) { sec = Math.round(sec); var h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60; return h ? h + ' h ' + deux(m) + "'" + deux(s) : m + "'" + deux(s); }
  function nombre(v, d) { return v.toFixed(d == null ? 1 : d).replace('.', ','); }
  var ZONES = [['Endurance fondamentale', 62, 70], ['Allure marathon', 75, 80], ['Allure semi-marathon', 80, 85], ['Allure 10 km', 88, 92], ['VMA, fractionné court', 95, 105]];
  /* Part de VMA tenue en course : milieu des zones ci-dessus (95 % pour le 5 km) */
  var DIST = { '5': { nom: '5 km', km: 5, part: 0.95 }, '10': { nom: '10 km', km: 10, part: 0.90 }, 'semi': { nom: 'semi-marathon', km: 21.0975, part: 0.825 }, 'marathon': { nom: 'marathon', km: 42.195, part: 0.775 } };
  function auKm(v, pc) { return 3600 / (v * pc / 100); }
  function plage(v, a, b) { return allure(auKm(v, a)) + ' à ' + allure(auKm(v, b)) + ' /km'; }
  function plageSur(v, a, b, m) { return duree(auKm(v, a) * m / 1000) + ' à ' + duree(auKm(v, b) * m / 1000); }

  /* La VMA saisie reste dans le navigateur, pour préparer le plan 10 km */
  function garderVma(v) { try { localStorage.setItem('vma', String(v)); } catch (e) {} }
  function vmaGardee() { try { var v = parseFloat(localStorage.getItem('vma')); return v >= 8 && v <= 25 ? v : null; } catch (e) { return null; } }

  var outil = $('#outil');
  if (outil) {
    var champ = $('#vma'), vueA = $('#v-allures'), vueS = $('#v-seances'), vueP = $('#v-passages'), vueT = $('#v-semaine');
    var etat = { mode: 'vma', vma: 15, seance: 0, nb: 3, cibleModifiee: false };

    var SEANCES = [
      { onglet: '10 km', titre: '5 × 2000 m', profil: [[3,28],[1.6,90,1],[.5,20],[1.6,90,1],[.5,20],[1.6,90,1],[.5,20],[1.6,90,1],[.5,20],[1.6,90,1],[2,28]],
        lignes: function (v) { return [['Échauffement', "20' de footing entre zone 1 et zone 2, gammes, 3 accélérations"], ['Corps de séance', '5 × 2000 m, récupération 2\' au trot'], ['À ton allure', plage(v, 88, 92), 'chaque 2000 m en ' + plageSur(v, 88, 92, 2000)], ['Retour au calme', "10' de footing en zone 1"]]; } },
      { onglet: 'Marathon', titre: 'Sortie longue, 3 × 5 km', profil: [[2.5,34],[2.5,66,1],[.7,34],[2.5,66,1],[.7,34],[2.5,66,1],[1.5,30]],
        lignes: function (v) { return [['Échauffement', '5 km en endurance fondamentale'], ['Corps de séance', '3 × 5 km, récupération 1 km en endurance'], ['À ton allure', plage(v, 75, 80), 'chaque 5 km en ' + plageSur(v, 75, 80, 5000)], ['Retour au calme', '3 km souples en zone 1, environ 25 km au total']]; } },
      { onglet: 'Trail', titre: "8 × 3' en côte", profil: [[3,28],[1,85,1],[1,15],[1,85,1],[1,15],[1,85,1],[1,15],[1,85,1],[1,15],[1,85,1],[1,15],[1,85,1],[1,15],[1,85,1],[1,15],[1,85,1],[2,28]],
        lignes: function () { return [['Échauffement', "20' de footing vallonné, gammes"], ['Corps de séance', "8 × 3' en montée, pente de 6 à 10 %, récupération en descente active"], ['À ton effort', 'environ 85 % de FC max', "en courant ou en marche rapide : en côte, l'allure au kilomètre ne veut plus rien dire"], ['Retour au calme', "10' de footing en zone 1, puis travail de descente technique"]]; } },
      { onglet: 'Cross', titre: '2 × (6 × 300 m)', profil: [[4,28]].concat([0,1].reduce(function (a, s) { for (var i = 0; i < 6; i++) a.push([.7,100,1],[i === 5 && !s ? 1.8 : .5,15]); return a; }, []), [[2,28]]),
        lignes: function (v) { return [['Échauffement', "20' de footing sur herbe, gammes, 2 lignes droites"], ['Corps de séance', "2 séries de 6 × 300 m, récupération 1' entre les répétitions et 4' entre les séries"], ['À ton allure', plage(v, 100, 105), 'chaque 300 m en ' + plageSur(v, 100, 105, 300)], ['Retour au calme', "10' de footing en zone 1"]]; } }
    ];
    function ef(v) { return plage(v, 62, 70); }
    function vite(v, n) { return [n + ' × 1 min vite, 1 min trot', plage(v, 95, 105) + ', soit ' + Math.round(v * .95 / 3.6 * 60 / 10) * 10 + ' à ' + Math.round(v * 1.05 / 3.6 * 60 / 10) * 10 + ' m par minute vite']; }
    var SEMAINES = {
      2: function (v) { return [['Mercredi', vite(v, 8)], ['Dimanche', ['Footing long, 1 h', ef(v)]]]; },
      3: function (v) { return [['Mardi', vite(v, 10)], ['Vendredi', ['Footing, 45 min', ef(v)]], ['Dimanche', ['Sortie longue, 1 h 15', ef(v)]]]; },
      4: function (v) { return [['Mardi', vite(v, 10)], ['Mercredi', ['Footing, 40 min', ef(v)]], ['Vendredi', ['3 × 8 min à allure semi, 2 min trot', plage(v, 80, 85)]], ['Dimanche', ['Sortie longue, 1 h 30', ef(v)]]]; },
      5: function (v) { return [['Lundi', ['Footing de récupération, 35 min', 'très facile, en zone 1']], ['Mardi', vite(v, 12)], ['Jeudi', ['Footing, 50 min', ef(v)]], ['Vendredi', ['4 × 8 min à allure semi, 2 min trot', plage(v, 80, 85)]], ['Dimanche', ['Sortie longue, 1 h 30', ef(v)]]]; }
    };

    function lire(pre) {
      var h = +($('#' + pre + '-h').value || 0), m = +($('#' + pre + '-m').value || 0), s = +($('#' + pre + '-s').value || 0);
      return h * 3600 + m * 60 + s;
    }
    function ecrire(pre, t) { t = Math.round(t); $('#' + pre + '-h').value = Math.floor(t / 3600); $('#' + pre + '-m').value = deux(Math.floor(t % 3600 / 60)); $('#' + pre + '-s').value = deux(t % 60); }
    function valide(v) { return v >= 8 && v <= 25; }

    function calculerVma() {
      var v;
      if (etat.mode === 'vma') v = parseFloat(String(champ.value).replace(',', '.'));
      else { var d = DIST[$('#c-dist').value], t = lire('c'); v = t > 0 ? d.km / (t / 3600) / d.part : NaN; }
      var ok = valide(v);
      $('#vma-estimee').textContent = ok ? nombre(v) + ' km/h' : '…';
      var a = $('#aide-saisie');
      a.textContent = etat.mode === 'vma' ? (ok ? 'Entre 8 et 25 km/h.' : 'Entre une VMA comprise entre 8 et 25 km/h.') : (ok ? 'Estimation à partir de ton chrono. Un test sur le terrain reste plus fiable.' : 'Ce chrono donne une VMA hors de la plage 8 à 25 km/h : vérifie la distance et le temps.');
      if (ok) { etat.vma = Math.round(v * 10) / 10; if (champ.dataset.touche || etat.mode !== 'vma') garderVma(etat.vma); if (!etat.cibleModifiee) cibleParDefaut(); rendre(); }
    }
    function cibleParDefaut() { var d = DIST[$('#p-dist').value]; ecrire('p', d.km / (etat.vma * d.part) * 3600); }

    function rendreAllures() {
      var corps = $('tbody', vueA); corps.textContent = '';
      ZONES.forEach(function (z) {
        corps.appendChild(el('tr', {}, [
          el('td', {}, [z[0], el('small', {}, [z[1] + ' à ' + z[2] + ' % de VMA', el('span', { 'class': 'mob', texte: ', ' + nombre(etat.vma * z[1] / 100) + ' à ' + nombre(etat.vma * z[2] / 100) + ' km/h' })])]),
          el('td', { 'class': 'fort' }, [allure(auKm(etat.vma, z[1])) + ' à ' + allure(auKm(etat.vma, z[2])), el('small', { texte: ' /km' })]),
          el('td', { 'class': 'large', texte: nombre(etat.vma * z[1] / 100) + ' à ' + nombre(etat.vma * z[2] / 100) + ' km/h' })
        ]));
      });
      $('.sous', vueA).textContent = 'À 100 % de ta VMA, un 400 m se court en ' + allure(1440 / etat.vma) + ' et un 1000 m en ' + allure(3600 / etat.vma) + '.';
    }
    function rendreSeance() {
      var s = SEANCES[etat.seance];
      $$('.types button', vueS).forEach(function (b, i) { b.setAttribute('aria-pressed', String(i === etat.seance)); });
      $('.seance-titre', vueS).textContent = s.titre;
      var pr = $('.profil', vueS); pr.textContent = '';
      s.profil.forEach(function (b) { pr.appendChild(el('i', { style: 'flex:' + b[0] + ';height:' + b[1] + '%', 'class': b[2] ? '' : 'doux' })); });
      var dl = $('.detail', vueS); dl.textContent = '';
      s.lignes(etat.vma).forEach(function (l) {
        dl.appendChild(el('dt', { texte: l[0] }));
        dl.appendChild(l[2] ? el('dd', {}, [el('b', { texte: l[1] }), ', ' + l[2]]) : el('dd', { texte: l[1] }));
      });
    }
    function rendrePassages() {
      var d = DIST[$('#p-dist').value], t = lire('p'), ol = $('.passages', vueP), pied = $('.sous', vueP);
      ol.textContent = '';
      var parKm = t / d.km;
      if (!(parKm >= 140 && parKm <= 720)) { pied.textContent = 'Entre un temps réaliste pour cette distance.'; return; }
      var pas = d.km <= 10 ? 1 : 5, k;
      for (k = pas; k < d.km - 0.01; k += pas) {
        if (d.km > 40 && k === 25) ol.appendChild(el('li', {}, ['Semi', el('b', { texte: duree(parKm * 21.0975) })]));
        ol.appendChild(el('li', {}, ['Km ' + k, el('b', { texte: duree(parKm * k) })]));
      }
      ol.appendChild(el('li', { 'class': 'fin' }, ['Arrivée', el('b', { texte: duree(t) })]));
      pied.textContent = 'Allure régulière : ' + allure(parKm) + ' /km, soit ' + nombre(3600 / parKm) + ' km/h.';
    }
    function rendreSemaine() {
      $$('.types button', vueT).forEach(function (b) { b.setAttribute('aria-pressed', String(+b.value === etat.nb)); });
      var ul = $('.semaine-type', vueT); ul.textContent = '';
      SEMAINES[etat.nb](etat.vma).forEach(function (j) {
        ul.appendChild(el('li', {}, [el('div', { 'class': 'jour', texte: j[0] }), el('div', {}, [el('b', { texte: j[1][0] }), el('span', { texte: j[1][1] })])]));
      });
    }
    function rendre() { rendreAllures(); rendreSeance(); rendrePassages(); rendreSemaine(); }

    $$('.bascule button', outil).forEach(function (b) {
      b.addEventListener('click', function () {
        etat.mode = b.value;
        $$('.bascule button', outil).forEach(function (c) { c.setAttribute('aria-pressed', String(c === b)); });
        $('#mode-vma').hidden = etat.mode !== 'vma'; $('#mode-chrono').hidden = etat.mode === 'vma';
        calculerVma();
      });
    });
    champ.addEventListener('input', function () { champ.dataset.touche = '1'; calculerVma(); });
    ['c-dist', 'c-h', 'c-m', 'c-s'].forEach(function (i) { $('#' + i).addEventListener('input', calculerVma); });
    ['p-h', 'p-m', 'p-s'].forEach(function (i) { $('#' + i).addEventListener('input', function () { etat.cibleModifiee = true; rendrePassages(); }); });
    $('#p-dist').addEventListener('input', function () { etat.cibleModifiee = false; cibleParDefaut(); rendrePassages(); });
    SEANCES.forEach(function (s, i) { var b = el('button', { type: 'button', texte: s.onglet }); b.addEventListener('click', function () { etat.seance = i; rendreSeance(); }); $('.types', vueS).appendChild(b); });
    $$('.types button', vueT).forEach(function (b) { b.addEventListener('click', function () { etat.nb = +b.value; rendreSemaine(); }); });

    var onglets = $$('[role=tab]', outil);
    function montrer(i, focus) {
      onglets.forEach(function (o, n) { var a = n === i; o.setAttribute('aria-selected', String(a)); o.tabIndex = a ? 0 : -1; $('#' + o.getAttribute('aria-controls')).hidden = !a; });
      if (focus) onglets[i].focus();
      var z = onglets[i].parentNode; z.scrollTo({ left: onglets[i].offsetLeft - z.offsetLeft - 20, behavior: calme ? 'auto' : 'smooth' });
    }
    onglets.forEach(function (o, i) {
      o.addEventListener('click', function () { montrer(i); });
      o.addEventListener('keydown', function (e) { var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); montrer((i + d + onglets.length) % onglets.length, true); } });
    });
    var connue = vmaGardee(); if (connue) champ.value = connue;
    calculerVma();
  }

  /* Choisir une formule : prépare le formulaire */
  var form = $('#formulaire');
  function preparer(objet, texte) {
    if (!form) return;
    if (objet) form.objet.value = objet;
    if (texte && (!form.message.value.trim() || form.message.getAttribute('data-auto') === form.message.value)) { form.message.value = texte; form.message.setAttribute('data-auto', texte); }
  }
  $$('[data-objet]').forEach(function (a) { a.addEventListener('click', function () { preparer(a.getAttribute('data-objet'), a.getAttribute('data-message')); }); });

  /* Quelle formule pour moi ? */
  var quiz = $('#quiz');
  if (quiz) {
    var QUESTIONS = [
      { q: "C'est quoi ton objectif ?", r: [['Un 10 km'], ['Un semi ou un marathon'], ['Un trail'], ['Reprendre après une pause ou une blessure', 'reprise']] },
      { q: 'Tu as une course en vue ?', r: [['Oui, dans moins de 3 mois', 'court'], ['Oui, dans 3 mois ou plus', 'long'], ['Non, pas pour le moment', 'sans']] },
      { q: 'Quel suivi te conviendrait ?', r: [['Un plan clair, ajusté toutes les 2 semaines', 1], ['Des ajustements chaque semaine', 2], ['Un rendez-vous vidéo chaque mois et un bilan complet', 3]] },
      { q: 'Sur quoi veux-tu surtout de l\'aide ?', r: [['Savoir quoi courir, et à quelle allure', 1], ['Ma technique de course et mon alimentation', 2], ['Analyser mes données et planifier ma saison', 3]] }
    ];
    var FORMULES = {
      essentielle: ['Essentielle', 'Un plan personnalisé sur ta montre, ajusté toutes les 2 semaines, avec le renforcement du lundi en visio et une réponse à tes questions sous 48 h.'],
      premium: ['Premium', "Ton plan bouge chaque semaine selon tes ressentis et ta charge. Tu as aussi l'analyse vidéo de ta technique, des conseils nutritionnels généraux et une réponse sous 24 h."],
      performance: ['Performance', "Tout Premium, avec un bilan mensuel approfondi, un rendez-vous vidéo de 30 min, l'analyse de tes données Garmin ou Coros et la planification de ta saison."]
    };
    var rep = [], zone = $('.quiz-zone', quiz), pas = $$('.quiz-pas i', quiz);
    var montrerQuestion = function (focus) {
      var n = rep.length; zone.textContent = '';
      pas.forEach(function (p, i) { p.classList.toggle('ok', i < n); });
      if (n === QUESTIONS.length) return montrerResultat();
      var Q = QUESTIONS[n], choix = el('div', { 'class': 'choix' });
      Q.r.forEach(function (r) { var b = el('button', { type: 'button', texte: r[0] }); b.addEventListener('click', function () { rep.push(r); montrerQuestion(true); }); choix.appendChild(b); });
      var leg = el('legend', { tabindex: '-1' }, [el('span', { 'class': 'sr', texte: 'Question ' + (n + 1) + ' sur 4. ' }), Q.q]);
      zone.appendChild(el('fieldset', {}, [leg, choix]));
      if (n) { var ret = el('button', { type: 'button', 'class': 'lien', texte: 'Question précédente' }); ret.addEventListener('click', function () { rep.pop(); montrerQuestion(true); }); zone.appendChild(ret); }
      if (focus) leg.focus({ preventScroll: true });
    };
    var montrerResultat = function () {
      var suivi = rep[2][1], aide = rep[3][1], delai = rep[1][1], cle;
      cle = ['essentielle', 'premium', 'performance'][Math.round((suivi * 2 + aide) / 3) - 1];
      var f = FORMULES[cle], offre = $('.offre'), offreOk = offre && !offre.hidden;
      var suite = rep[0][1] === 'reprise' ? "On repart progressivement, en suivant l'avis de ton médecin ou de ton kiné." : delai === 'court' ? "Ta course est dans moins de 3 mois : on adapte la prépa au temps qu'il te reste." : '';
      if (offreOk) suite += (suite ? ' ' : '') + "Jusqu'au 31 janvier, ton 3e mois est offert si tu fais 80 % de tes séances.";
      var resume = 'Mon objectif : ' + rep[0][0].toLowerCase() + '. Course : ' + rep[1][0].toLowerCase() + '. Suivi souhaité : ' + rep[2][0].toLowerCase() + '.';
      var titre = el('strong', { tabindex: '-1', texte: f[0] });
      var aller = el('a', { 'class': 'btn btn-plein', href: '#contact', texte: 'En parler avec Alex' });
      aller.addEventListener('click', function () { preparer(cle, resume); });
      var voir = el('a', { 'class': 'btn', href: '#f-' + cle, texte: 'Voir le détail' });
      var refaire = el('button', { type: 'button', 'class': 'lien', texte: 'Refaire le questionnaire' });
      refaire.addEventListener('click', function () { rep = []; $$('.choisie').forEach(function (n) { n.classList.remove('choisie'); }); montrerQuestion(true); });
      zone.appendChild(el('div', { 'class': 'resultat' }, [el('p', { texte: 'La formule qui te correspond :', style: 'margin:0 0 6px' }), titre, el('p', { texte: f[1] })].concat(suite ? [el('p', { texte: suite })] : [], [el('div', { 'class': 'boutons' }, [aller, voir]), refaire])));
      $$('.choisie').forEach(function (n) { n.classList.remove('choisie'); });
      var carte = $('#f-' + cle); if (carte) carte.classList.add('choisie');
      titre.focus({ preventScroll: true });
    };
    montrerQuestion(false);
  }

  /* Formulaire */
  if (form) {
    var retour = $('#retour'), bouton = $('button[type=submit]', form), ouvert = Date.now();
    var erreur = function (c, t) {
      var id = c.id + '-err', n = $('#' + id);
      if (!t) { c.removeAttribute('aria-invalid'); c.removeAttribute('aria-describedby'); if (n) n.remove(); return; }
      if (!n) { n = el('p', { id: id, 'class': 'erreur' }); c.parentNode.appendChild(n); }
      n.textContent = t; c.setAttribute('aria-invalid', 'true'); c.setAttribute('aria-describedby', id);
    };
    var verifier = function () {
      var m = form.email.value.trim(), premier = null;
      [[form.nom, form.nom.value.trim() ? '' : 'Indique ton prénom.'], [form.email, /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(m) ? '' : 'Indique une adresse e-mail valide pour que je puisse te répondre.'], [form.message, form.message.value.trim().length > 4 ? '' : 'Dis-moi en une phrase ce que tu prépares.']].forEach(function (x) { erreur(x[0], x[1]); if (x[1] && !premier) premier = x[0]; });
      if (premier) premier.focus();
      return !premier;
    };
    [form.nom, form.email, form.message].forEach(function (c) { c.addEventListener('input', function () { if (c.getAttribute('aria-invalid')) erreur(c, ''); }); });
    var secours = function () {
      var sujet = form.objet.options[form.objet.selectedIndex].text, txt = 'Bonjour Alex, je suis ' + form.nom.value.trim() + '. ' + form.message.value.trim() + ' (' + sujet + ')';
      retour.className = 'retour'; retour.textContent = '';
      retour.appendChild(doc.createTextNode("L'envoi n'est pas passé, mais ton message est prêt. Envoie-le "));
      retour.appendChild(el('a', { href: 'https://wa.me/33622818362?text=' + encodeURIComponent(txt), target: '_blank', rel: 'noopener', texte: 'par WhatsApp' }));
      retour.appendChild(doc.createTextNode(' ou '));
      retour.appendChild(el('a', { href: 'mailto:contact@alexcoachrun.fr?subject=' + encodeURIComponent(sujet) + '&body=' + encodeURIComponent(txt), texte: 'par e-mail à contact@alexcoachrun.fr' }));
      retour.appendChild(doc.createTextNode('.'));
      retour.hidden = false;
    };
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!verifier()) return;
      var donnees = new FormData(form);
      donnees.append('delai', String(Math.round((Date.now() - ouvert) / 1000)));
      bouton.disabled = true; bouton.textContent = 'Envoi en cours'; retour.hidden = true;
      fetch('contact.php', { method: 'POST', body: donnees, headers: { Accept: 'application/json' } })
        .then(function (r) { if (!r.ok) throw 0; return r.json(); })
        .then(function (j) { if (!j || j.ok !== true) throw 0; retour.className = 'retour ok'; retour.textContent = "C'est envoyé. Je te réponds sous 48 h."; retour.hidden = false; form.reset(); })
        .catch(secours)
        .then(function () { bouton.disabled = false; bouton.textContent = 'Envoyer ma demande'; });
    });
    try {
      var q = new URLSearchParams(location.search), o = q.get('objet');
      if (o && $('option[value="' + o.replace(/[^a-z]/g, '') + '"]', form)) form.objet.value = o;
    } catch (e) {}
  }

  /* Plan 10 km offert */
  var fp = $('#form-plan');
  if (fp) {
    var rp = $('#retour-plan'), bp = $('button[type=submit]', fp), vu = Date.now();
    var dire = function (ok, texte) {
      var v = vmaGardee();
      rp.className = 'retour' + (ok ? ' ok' : ''); rp.textContent = '';
      rp.appendChild(doc.createTextNode(typo(texte) + ' '));
      if (ok !== null) rp.appendChild(el('a', { href: 'plan-10-km.html' + (v ? '?vma=' + v : ''), texte: 'Ouvrir mon plan' }));
      rp.hidden = false;
    };
    fp.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!fp.nom.value.trim()) { dire(null, 'Indique ton prénom.'); fp.nom.focus(); return; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(fp.email.value.trim())) { dire(null, 'Indique une adresse e-mail valide.'); fp.email.focus(); return; }
      var d = new FormData(fp); d.append('delai', String(Math.round((Date.now() - vu) / 1000)));
      if (vmaGardee()) d.append('vma', String(vmaGardee()));
      bp.disabled = true; bp.textContent = 'Envoi en cours';
      fetch('contact.php', { method: 'POST', body: d, headers: { Accept: 'application/json' } })
        .then(function (r) { if (!r.ok) throw 0; return r.json(); })
        .then(function (j) { if (!j || j.ok !== true) throw 0; dire(true, "C'est envoyé, regarde tes e-mails."); })
        .catch(function () { dire(false, "L'e-mail n'est pas parti, mais ton plan est prêt."); })
        .then(function () { bp.disabled = false; bp.textContent = 'Recevoir mon plan'; });
    });
  }

  /* Page du plan 10 km : les allures suivent la VMA */
  var pagePlan = $('#page-plan');
  if (pagePlan) {
    var cv = $('#plan-vma'), adresse = parseFloat(new URLSearchParams(location.search).get('vma'));
    var majPlan = function () {
      var v = parseFloat(String(cv.value).replace(',', '.'));
      if (!(v >= 8 && v <= 25)) return;
      $$('[data-plage]', pagePlan).forEach(function (n) {
        var z = n.getAttribute('data-plage').split(','), m = +n.getAttribute('data-metres');
        n.textContent = typo(plage(v, +z[0], +z[1]) + (m > 1000 ? ', soit ' + plageSur(v, +z[0], +z[1], m) + ' par répétition' : ''));
      });
      $('[data-course]', pagePlan).textContent = typo('Pars autour de ' + allure(auKm(v, 90)) + ' /km. Objectif : environ ' + duree(auKm(v, 90) * 10) + '.');
    };
    cv.value = adresse >= 8 && adresse <= 25 ? adresse : vmaGardee() || 15;
    cv.addEventListener('input', function () { majPlan(); var v = parseFloat(cv.value); if (v >= 8 && v <= 25) garderVma(v); });
    $('#imprimer').addEventListener('click', function () { print(); });
    majPlan();
  }

  /* Barre du bas sur téléphone : après le premier écran, et pas par-dessus le formulaire */
  var bas = $('.barre-mobile'), hero = $('.hero .boutons'), contact = $('#contact');
  if (bas && 'IntersectionObserver' in window) {
    var vus = new Set(), io = new IntersectionObserver(function (es) { es.forEach(function (x) { if (x.isIntersecting) vus.add(x.target); else vus.delete(x.target); }); bas.classList.toggle('cachee', vus.size > 0); });
    [hero, contact].forEach(function (n) { if (n) io.observe(n); });
  }

  /* Menu : section en cours */
  if ('IntersectionObserver' in window) {
    var liens = {}; $$('.menu a[href^="#"]').forEach(function (a) { liens[a.getAttribute('href').slice(1)] = a; });
    var obs = new IntersectionObserver(function (es) { es.forEach(function (x) { if (x.isIntersecting) Object.keys(liens).forEach(function (k) { if (k === x.target.id) liens[k].setAttribute('aria-current', 'true'); else liens[k].removeAttribute('aria-current'); }); }); }, { rootMargin: '-45% 0px -50% 0px' });
    $$('main section[id]').forEach(function (s) { obs.observe(s); });
  }
})();
