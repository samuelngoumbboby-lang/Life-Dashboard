// app.js — interface : navigation, vues, panneaux de saisie, animations.
import * as C from './core.js';

/* ================= Utilitaires ================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const nf0 = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });
const nf2 = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const nfKg = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 });
const eur = (v) => `${nf0.format(Math.round(v))} €`;
const grade = (v) => (v == null ? '—' : nf2.format(v));
const pct = (v) => `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 }).format(v * 100)} %`;
const dShort = (iso) => new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: 'short' }).format(C.parseISO(iso)).replace('.', '');
const dLong = (iso) => new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }).format(C.parseISO(iso));
const mLong = (mk) => new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' }).format(C.parseISO(`${mk}-01`));
const mShort = (mk) => {
  const d = C.parseISO(`${mk}-01`);
  return `${new Intl.DateTimeFormat('fr-FR', { month: 'short' }).format(d).replace('.', '')} ${String(d.getFullYear()).slice(2)}`;
};
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const plural = (n, s, p) => `${n} ${n > 1 ? p : s}`;
const today = () => C.toISO(new Date());
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');

/* ================= Icônes (SVG, animées via classes a-*) ================= */
const ICONS = {
  home: '<path class="a-lift" d="M4 10.6 12 4l8 6.6"/><path d="M6 9.4V20h4.5v-5.5h3V20H18V9.4"/>',
  career: '<rect x="3.5" y="7.5" width="17" height="12" rx="2"/><path class="a-lift" d="M9 7.5V6a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 6v1.5"/><path d="M3.5 12.5h17"/>',
  studies: '<path class="a-lift" d="M2.8 9 12 4.6 21.2 9 12 13.4z"/><path d="M6.8 11.2v4.4c0 1.4 2.3 2.6 5.2 2.6s5.2-1.2 5.2-2.6v-4.4"/><path class="a-down" d="M21.2 9v5"/>',
  money: '<ellipse class="a-lift" cx="12" cy="6.5" rx="7" ry="2.5"/><path d="M5 6.5v5c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5v-5"/><path d="M5 11.5v5c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5v-5"/>',
  sport: '<g class="a-tilt"><path d="M7 7.5v9M17 7.5v9M4.5 10v4M19.5 10v4M7 12h10"/></g>',
  plus: '<path class="a-spin" d="M12 5v14M5 12h14"/>',
  sliders: '<path d="M4 7h16M4 17h16"/><circle class="a-left" cx="15" cy="7" r="2.2" fill="var(--bg)"/><circle class="a-right" cx="9" cy="17" r="2.2" fill="var(--bg)"/>',
  arrow: '<path class="a-slide" d="M5 12h13M13 6.5 18.5 12 13 17.5"/>',
  check: '<path d="M5 12.5 9.5 17 19 7.5"/>',
  close: '<path class="a-spin" d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  alert: '<path d="M12 4 2.8 19.5h18.4z"/><path class="a-pop" d="M12 10v4.2M12 16.8v.01"/>',
  download: '<path class="a-down" d="M12 4.5v10M7.5 10.5 12 15l4.5-4.5"/><path d="M5 19.5h14"/>',
  upload: '<path class="a-lift" d="M12 15V5M7.5 9.5 12 5l4.5 4.5"/><path d="M5 19.5h14"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
};
const icon = (name) => `<span class="ico" aria-hidden="true"><svg viewBox="0 0 24 24">${ICONS[name]}</svg></span>`;
const CHECK_SVG = '<svg viewBox="0 0 24 24"><path d="M5 12.5 9.5 17 19 7.5"/></svg>';

/* ================= Modules et routes ================= */
const MODULES = {
  accueil: { label: 'Accueil', icon: 'home', color: 'var(--gold)' },
  carriere: { label: 'Carrière', icon: 'career', color: 'var(--c-career)' },
  etudes: { label: 'Études', icon: 'studies', color: 'var(--c-studies)' },
  argent: { label: 'Argent', icon: 'money', color: 'var(--c-money)' },
  sport: { label: 'Sport', icon: 'sport', color: 'var(--c-sport)' },
};
const ROUTES = Object.keys(MODULES);
const routeFromHash = () => {
  const r = location.hash.replace(/^#\/?/, '');
  return ROUTES.includes(r) ? r : 'accueil';
};

/* ================= État ================= */
let state = C.load();
const ui = { career: 'deals', studies: 'subjects', sport: 'sessions', route: null };

function commit(mutate, message) {
  mutate(state);
  if (!C.save(state)) toast('Stockage local plein : exportez vos données.');
  else if (message) toast(message);
  render(false);
}

/* ================= Schémas de saisie ================= */
const SECTORS = ['Banque', 'Assurance', 'Industrie', 'Énergie', 'Retail', 'Santé', 'Secteur public', 'Télécoms', 'Services', 'Autre'];
const SCHEMAS = {
  deal: {
    title: 'Ligne de deal sheet', tab: 'Deal', path: ['career', 'deals'],
    fields: [
      { k: 'date', label: 'Date', type: 'date', req: true, def: today, half: true },
      { k: 'role', label: 'Mon rôle', type: 'select', options: ['Sourcing', 'Support', 'Co-lead', 'Lead'], req: true, half: true },
      { k: 'account', label: 'Compte (anonymisé)', type: 'text', req: true, ph: 'ex. Compte A', hint: 'Jamais de nom de client : un alias suffit.', max: 40 },
      { k: 'sector', label: 'Secteur', type: 'select', options: SECTORS, req: true, half: true },
      { k: 'action', label: 'Action', type: 'select', options: ['Prospection', 'RDV découverte', 'Qualification', 'Proposition', 'Soutenance', 'Négociation', 'Signature'], req: true, half: true },
      { k: 'result', label: 'Résultat', type: 'select', options: ['En cours', 'Gagné', 'Perdu', 'Sans suite'], req: true },
    ],
  },
  rdv: {
    title: 'RDV pris', tab: 'RDV', path: ['career', 'rdv'],
    fields: [
      { k: 'date', label: 'Date du RDV', type: 'date', req: true, def: today, half: true },
      { k: 'kind', label: 'Type', type: 'select', options: ['Découverte', 'Suivi', 'Soutenance', 'Réseau'], req: true, half: true },
      { k: 'account', label: 'Compte (anonymisé)', type: 'text', req: true, ph: 'ex. Compte B', hint: 'Alias uniquement.', max: 40 },
      { k: 'origin', label: 'Origine', type: 'select', options: ['Prospection', 'Relance', 'Réseau', 'Recommandation', 'Entrant'], half: true },
    ],
  },
  followup: {
    title: 'Relance', tab: 'Relance', path: ['career', 'followups'],
    fields: [
      { k: 'date', label: 'À faire le', type: 'date', req: true, def: () => C.toISO(C.addDays(new Date(), 3)), half: true },
      { k: 'channel', label: 'Canal', type: 'select', options: ['E-mail', 'Téléphone', 'LinkedIn', 'En personne'], req: true, half: true },
      { k: 'account', label: 'Compte (anonymisé)', type: 'text', req: true, ph: 'ex. Compte C', max: 40 },
      { k: 'note', label: 'Objet', type: 'text', ph: 'ex. envoyer la référence secteur', max: 80 },
      { k: 'done', label: 'Faite', type: 'switch' },
    ],
  },
  subject: {
    title: 'Module', tab: 'Module', path: ['studies', 'subjects'],
    fields: [
      { k: 'name', label: 'Module', type: 'text', req: true, ph: 'ex. Gestion globale de l’entreprise', max: 70 },
      { k: 'blockId', label: 'Bloc', type: 'block' },
      { k: 'mode', label: 'Évaluation', type: 'select', req: true, options: [['mixed', 'CC 40 % + partiel 60 %'], ['cc', '100 % contrôle continu']] },
      { k: 'coef', label: 'Coefficient ou ECTS', type: 'num', req: true, min: 0.5, max: 60, def: () => 1, hint: 'Poids du module dans la moyenne du bloc et la moyenne générale.' },
    ],
  },
  block: {
    title: 'Bloc', tab: 'Bloc', path: ['studies', 'blocks'],
    fields: [{ k: 'name', label: 'Nom du bloc', type: 'text', req: true, ph: 'ex. Finance, Digital School', max: 60 }],
  },
  grade: {
    title: 'Note', tab: 'Note', path: ['studies', 'grades'],
    fields: [
      { k: 'subjectId', label: 'Module', type: 'subject', req: true },
      { k: 'kind', label: 'Type de note', type: 'select', req: true, options: [['cc', 'Contrôle continu'], ['exam', 'Partiel']], hideIf: (v) => subjectMode(v.subjectId) === 'cc' },
      { k: 'value', label: 'Note /20', type: 'num', req: true, min: 0, max: 20, ph: '/20', half: true },
      { k: 'weight', label: 'Coef. de la note', type: 'num', req: true, min: 0.1, max: 20, def: () => 1, half: true },
      { k: 'label', label: 'Intitulé', type: 'text', ph: 'ex. Quiz 1, oral, dossier', max: 40, half: true },
      { k: 'date', label: 'Date', type: 'date', def: today, half: true },
    ],
  },
  deadline: {
    title: 'Rendu ou examen', tab: 'Échéance', path: ['studies', 'deadlines'],
    fields: [
      { k: 'title', label: 'Intitulé', type: 'text', req: true, ph: 'ex. Cas pratique groupe', max: 60 },
      { k: 'type', label: 'Type', type: 'select', options: ['Rendu', 'Examen'], req: true, half: true },
      { k: 'date', label: 'Échéance', type: 'date', req: true, def: () => C.toISO(C.addDays(new Date(), 7)), half: true },
      { k: 'subjectId', label: 'Module', type: 'subject' },
      { k: 'done', label: 'Terminé', type: 'switch' },
    ],
  },
  session: {
    title: 'Séance', tab: 'Séance', path: ['sport', 'sessions'],
    fields: [
      { k: 'date', label: 'Date', type: 'date', req: true, def: today, half: true },
      { k: 'duration', label: 'Durée (min)', type: 'num', min: 5, max: 400, ph: '60', half: true },
      { k: 'type', label: 'Type', type: 'select', options: ['Musculation', 'Cardio', 'Mobilité', 'Sport collectif', 'Autre'], req: true },
      { k: 'note', label: 'Note', type: 'text', ph: 'facultatif', max: 80 },
    ],
  },
  lift: {
    title: 'Charge', tab: 'Charge', path: ['sport', 'lifts'],
    fields: [
      { k: 'exercise', label: 'Exercice', type: 'exercise', req: true, ph: 'ex. Squat', max: 40 },
      { k: 'date', label: 'Date', type: 'date', req: true, def: today },
      { k: 'weight', label: 'Charge (kg)', type: 'num', req: true, min: 0, max: 500, half: true },
      { k: 'reps', label: 'Répétitions', type: 'num', req: true, min: 1, max: 100, int: true, half: true },
      { k: 'sets', label: 'Séries', type: 'num', min: 1, max: 20, int: true, half: true },
    ],
  },
};
const ADD_TYPES = { carriere: ['deal', 'rdv', 'followup'], etudes: ['block', 'subject', 'grade', 'deadline'], sport: ['session', 'lift'] };
const subjectMode = (id) => state.studies.subjects.find((x) => x.id === id)?.mode;
const TAB_TO_TYPE = { deals: 'deal', rdv: 'rdv', followups: 'followup', checklist: 'deal', subjects: 'subject', deadlines: 'deadline', sessions: 'session', lifts: 'lift' };
const getColl = (type) => SCHEMAS[type].path.reduce((o, k) => o[k], state);

/* ================= Composants ================= */
function pageHead(route, title, sub, withAdd = true) {
  const m = MODULES[route];
  return `<header class="page-head">
    <div>
      <p class="eyebrow" style="--mod:${m.color}"><span class="dot"></span>${m.label}</p>
      <h1 class="h1">${title}</h1>
      ${sub ? `<p class="sub">${sub}</p>` : ''}
    </div>
    <div class="head-actions">
      ${withAdd ? `<button class="btn btn-primary hov" data-action="add" data-magnetic>${icon('plus')}<span>Ajouter</span></button>` : ''}
      <button class="icon-btn hov mobile-only" data-action="settings" aria-label="Réglages et données" data-magnetic>${icon('sliders')}</button>
    </div>
  </header>`;
}

function seg(name, items, active) {
  const i = Math.max(0, items.findIndex(([k]) => k === active));
  return `<div class="seg" role="tablist" data-seg="${name}" style="--n:${items.length};--i:${i}">
    <span class="seg-ind" aria-hidden="true"></span>
    ${items.map(([k, l]) => `<button class="seg-btn" role="tab" aria-selected="${k === active}" data-action="seg" data-seg="${name}" data-val="${k}">${l}</button>`).join('')}
  </div>`;
}

const empty = (title, text, type, label) => `<div class="empty glass">
  <p class="empty-t">${title}</p><p>${text}</p>
  ${type ? `<button class="btn btn-ghost hov" data-action="add" data-type="${type}" data-magnetic>${icon('plus')}<span>${label}</span></button>` : ''}
</div>`;

const secHead = (title, meta = '') => `<div class="sec-head"><h2 class="sec-title">${title}</h2>${meta ? `<span class="sec-meta">${meta}</span>` : ''}</div>`;

/* ================= Vue : Accueil ================= */
function viewHome() {
  const now = new Date();
  const h = now.getHours();
  const hello = h < 5 ? 'Bonne nuit' : h < 18 ? 'Bonjour' : 'Bonsoir';
  const wg = C.weeklyGoals(state, now);
  const days = Math.max(0, C.daysBetween(now, C.parseISO(C.CDI_DEADLINE)));
  const cs = C.careerStats(state, now);
  const ss = C.studiesStats(state);
  const da = C.displayAverage(ss);
  const ms = C.moneyStats(state, now);
  const sp = C.sportStats(state, now);
  const pr = C.priorities(state, now);
  const R = 52;
  const CIRC = 2 * Math.PI * R;
  const ratio = wg.total ? wg.met / wg.total : 0;

  const card = (route, num, sub, lab) => `<a class="card glass hov" href="#/${route}" style="--mod:${MODULES[route].color}" data-magnetic>
      <div class="card-top"><span class="card-lab">${lab || MODULES[route].label}</span>${icon('arrow')}</div>
      <div class="card-rule"></div>
      <div class="card-num num">${num}</div>
      <div class="card-sub">${sub}</div>
    </a>`;

  return `
  <header class="greet page-head">
    <div>
      <p class="eyebrow"><span class="dot"></span>Tableau de bord</p>
      <h1 class="h1">${hello}, ${esc(state.settings.name || 'Samuel')}</h1>
      <p class="greet-date">${cap(new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(now))}</p>
    </div>
    <div class="head-actions"><button class="icon-btn hov mobile-only" data-action="settings" aria-label="Réglages et données" data-magnetic>${icon('sliders')}</button></div>
  </header>

  <div class="hero hero-home glass">
    <div class="ring" role="img" aria-label="${wg.met} objectifs hebdomadaires atteints sur ${wg.total}">
      <svg viewBox="0 0 120 120"><circle class="ring-track" cx="60" cy="60" r="${R}" fill="none" stroke-width="7"/>
      <circle class="ring-bar" cx="60" cy="60" r="${R}" fill="none" stroke-width="7" stroke-linecap="round" stroke-dasharray="${CIRC}" stroke-dashoffset="${CIRC}" data-ring="${CIRC * (1 - ratio)}"/></svg>
      <div class="ring-center"><div class="ring-num">${wg.met}<small>/${wg.total}</small></div><div class="ring-lab">Semaine</div></div>
    </div>
    <div>
      <div class="countdown-num num">${nf0.format(days)}</div>
      <p class="countdown-lab">jours avant le <b>30 juin 2028</b><br>objectif CDI Business Developer</p>
    </div>
    <ul class="goal-list" aria-label="Objectifs de la semaine">
      ${wg.goals.length ? wg.goals.map((g) => `<li class="goal ${g.met ? 'met' : ''}"><span class="goal-mark">${g.met ? CHECK_SVG : ''}</span>${g.label}<span class="goal-val">${g.bool ? (g.met ? 'fait' : 'à faire') : `${g.value}/${g.target}`}</span></li>`).join('') : '<li class="goal">Aucun objectif hebdo fixé. Réglez-les dans Réglages.</li>'}
    </ul>
  </div>

  <nav class="cards" aria-label="Modules">
    ${card('carriere', `${cs.rdvMonth}<small> RDV</small>`, cs.overdue.length ? `<span class="late">${plural(cs.overdue.length, 'relance en retard', 'relances en retard')}</span>` : `ce mois · ${plural(cs.deals, 'ligne', 'lignes')} de deal sheet`)}
    ${card('etudes', da.value == null ? '—' : `${grade(da.value)}<small>/20</small>`, da.value == null ? (ss.total ? 'Notes à compléter' : 'Aucune matière saisie') : `${da.kind === 'provisional' ? 'moyenne provisoire' : 'moyenne générale'} · objectif ${grade(state.settings.gradeTarget)}`)}
    ${card('argent', eur(ms.saved), ms.late ? `<span class="late">En retard · ${eur(Math.ceil(ms.required))}/mois</span>` : `${pct(ms.progress)} de ${eur(state.money.goal)}`)}
    ${card('sport', `${sp.week}<small>/${state.settings.weekly.seances || '—'}</small>`, 'séances cette semaine')}
  </nav>

  <section>
    ${secHead('Priorités', 'calculées automatiquement')}
    ${pr.length ? `<div class="prio">${pr.map((p, i) => `<a class="prio-item hov ${p.tone ? `tone-${p.tone}` : ''}" href="#/${p.route}" style="--mod:${MODULES[p.route].color}">
        <span class="prio-n">0${i + 1}</span>
        <span><span class="prio-t" style="display:block">${esc(p.title)}</span><span class="prio-d" style="display:block">${esc(p.detail || MODULES[p.route].label)}</span></span>
        ${icon('arrow')}
      </a>`).join('')}</div>` : `<p class="note">Rien d’urgent : la semaine est sous contrôle.</p>`}
  </section>`;
}

/* ================= Vue : Carrière ================= */
function viewCareer() {
  const now = new Date();
  const cs = C.careerStats(state, now);
  return `${pageHead('carriere', 'Carrière', 'Deal sheet, rendez-vous, relances et trajectoire CDI.')}
  <div class="hero kpi glass" style="--mod:var(--c-career)">
    <div class="kpi-row">
      <div><p class="kpi-lab">RDV pris ce mois</p><p class="kpi-num num">${cs.rdvMonth}</p></div>
      <div class="kpi-side"><p class="kpi-lab">Cette semaine</p><p class="num" style="font-size:20px;margin-top:8px">${cs.rdvWeek}<span class="muted">/${state.settings.weekly.rdv || '—'}</span></p></div>
    </div>
    <div class="kpi-stats">
      <div><div class="v num ${cs.overdue.length ? 'late' : ''}">${cs.overdue.length}</div><div class="l">relances en retard</div></div>
      <div><div class="v num">${cs.followDoneWeek}<span class="muted">/${state.settings.weekly.relances || '—'}</span></div><div class="l">relances faites (sem.)</div></div>
      <div><div class="v num">${cs.won}<span class="muted">/${cs.deals}</span></div><div class="l">deals gagnés / lignes</div></div>
    </div>
  </div>
  ${seg('career', [['deals', 'Deal sheet'], ['rdv', 'RDV'], ['followups', 'Relances'], ['checklist', 'CDI']], ui.career)}
  <div class="panel" data-panel="career">${panelCareer()}</div>
  <p class="note" style="margin-top:22px">${icon('link')} <b>Synchronisation HubSpot</b> prévue plus tard : les entrées sont déjà marquées « saisie manuelle » pour la fusion.</p>`;
}

function panelCareer() {
  const now = new Date();
  const t = today();
  if (ui.career === 'deals') {
    const list = [...state.career.deals].sort((a, b) => b.date.localeCompare(a.date));
    if (!list.length) return empty('Deal sheet vide', 'Chaque action commerciale compte : date, compte anonymisé, secteur, action, résultat, votre rôle.', 'deal', 'Première ligne');
    return `<ul class="list glass">${list.map((d) => `<li class="rowi"><button class="row" data-action="edit" data-type="deal" data-id="${d.id}">
      <span class="row-date">${dShort(d.date)}</span>
      <span class="row-main"><span class="row-t">${esc(d.account)}</span><span class="row-m">${esc(d.sector)} · ${esc(d.action)} · ${esc(d.role)}</span></span>
      <span class="badge ${d.result === 'Gagné' ? 'won' : d.result === 'En cours' ? 'gold' : 'lost'}">${esc(d.result)}</span>
    </button></li>`).join('')}</ul>`;
  }
  if (ui.career === 'rdv') {
    const list = [...state.career.rdv].sort((a, b) => b.date.localeCompare(a.date));
    if (!list.length) return empty('Aucun RDV', 'Notez chaque rendez-vous obtenu : c’est l’indicateur le plus lisible pour votre manager.', 'rdv', 'Ajouter un RDV');
    return `<ul class="list glass">${list.map((r) => `<li class="rowi"><button class="row" data-action="edit" data-type="rdv" data-id="${r.id}">
      <span class="row-date">${dShort(r.date)}</span>
      <span class="row-main"><span class="row-t">${esc(r.account)}</span><span class="row-m">${esc(r.kind)}${r.origin ? ` · ${esc(r.origin)}` : ''}</span></span>
      ${r.date > t ? '<span class="badge gold">à venir</span>' : ''}
    </button></li>`).join('')}</ul>`;
  }
  if (ui.career === 'followups') {
    const list = [...state.career.followups].sort((a, b) => (a.done - b.done) || a.date.localeCompare(b.date));
    if (!list.length) return empty('Aucune relance', 'Planifiez vos relances : celles en retard remontent dans les priorités de l’accueil.', 'followup', 'Ajouter une relance');
    return `<ul class="list glass" style="--mod:var(--c-career)">${list.map((f) => {
      const late = !f.done && f.date < t;
      return `<li class="rowi">
        <button class="check" role="checkbox" aria-checked="${!!f.done}" aria-label="Relance faite : ${esc(f.account)}" data-action="toggle" data-type="followup" data-id="${f.id}">${CHECK_SVG}</button>
        <button class="row ${f.done ? 'done' : ''}" data-action="edit" data-type="followup" data-id="${f.id}">
          <span class="row-date ${late ? 'late' : ''}">${dShort(f.date)}</span>
          <span class="row-main"><span class="row-t">${esc(f.account)}</span><span class="row-m">${esc(f.channel)}${f.note ? ` · ${esc(f.note)}` : ''}</span></span>
          ${late ? '<span class="badge late">retard</span>' : f.date === t && !f.done ? '<span class="badge gold">aujourd’hui</span>' : ''}
        </button></li>`;
    }).join('')}</ul>`;
  }
  // Checklist CDI
  const cl = C.checklistStats(state, now);
  const sig = C.failureSignals(state, now);
  const monthTxt = cl.month < 1 ? `Démarre en ${mLong(C.CHECKLIST_START)}` : cl.month > 18 ? 'Période de 18 mois écoulée' : `Mois ${cl.month} sur 18`;
  return `<p class="sub" style="margin:-4px 0 14px">${monthTxt} · ${cl.done}/${cl.total} étapes validées${cl.overdue.length ? ` · <span class="late">${cl.overdue.length} en retard</span>` : ''}</p>
  ${cl.phases.map((p) => `<div class="phase glass" style="--mod:var(--c-career)">
    <div class="phase-head"><h3 class="phase-t">${p.label}</h3><span class="phase-r">${p.range} · <span class="num">${p.doneCount}/${p.items.length}</span></span></div>
    <div class="bar"><div class="bar-fill" style="--p:${p.doneCount / p.items.length}"></div></div>
    ${p.items.map((it) => `<button class="ck ${it.done ? 'is-done' : ''} ${it.overdue ? 'is-late' : ''}" data-action="checklist" data-id="${it.id}" role="checkbox" aria-checked="${it.done}">
      <span class="check" aria-checked="${it.done}" style="--mod:var(--c-career)">${CHECK_SVG}</span>
      <span><span class="ck-t" style="display:block">${it.label}</span><span class="ck-m" style="display:block">Mois ${it.m} · ${mLong(it.due)}${it.overdue ? ' · en retard' : ''}</span></span>
    </button>`).join('')}
  </div>`).join('')}
  <div class="phase glass" style="margin-top:12px">
    <div class="phase-head"><h3 class="phase-t">Signaux d’échec à éviter</h3><span class="phase-r">suivi automatique</span></div>
    <div style="margin-top:8px">${sig.map((s) => `<div class="sig ${s.status}">
      <span class="sig-dot"></span>
      <span><span class="sig-t" style="display:block">${s.label}</span><span class="sig-d">${s.status === 'alert' ? '<span class="late">Alerte</span> · ' : s.status === 'nodata' ? 'Pas assez de données · ' : ''}${esc(s.detail)}</span></span>
      ${s.auto ? '' : `<button class="check" role="checkbox" aria-checked="${s.status === 'ok'}" aria-label="Signal vérifié" data-action="checklist" data-id="${s.id}" style="--mod:var(--c-money)">${CHECK_SVG}</button>`}
    </div>`).join('')}</div>
  </div>`;
}

/* ================= Vue : Études ================= */
function viewStudies() {
  const ss = C.studiesStats(state);
  const da = C.displayAverage(ss);
  const target = state.settings.gradeTarget;
  const upcoming = state.studies.deadlines.filter((d) => !d.done).length;
  return `${pageHead('etudes', 'Études', 'MSc 2026–2028 · blocs, modules et notes.')}
  <div class="hero kpi glass" style="--mod:var(--c-studies)">
    <div class="kpi-row">
      <div><p class="kpi-lab">${da.kind === 'provisional' ? 'Moyenne générale · provisoire' : 'Moyenne générale pondérée'}</p><p class="kpi-num num ${da.value != null && da.value < target ? 'late' : ''}">${grade(da.value)}<small>/20</small></p></div>
      <label class="inline-field kpi-side">Objectif<input type="text" inputmode="decimal" value="${String(target).replace('.', ',')}" data-change="grade-target" aria-label="Objectif de moyenne"></label>
    </div>
    ${da.kind === 'provisional' ? `<p class="note" style="margin-top:-4px">${plural(ss.pending, 'partiel attendu, compté', 'partiels attendus, comptés')} à la note de CC.${da.final != null ? ` Moyenne sur notes définitives : <b class="num">${grade(da.final)}</b>.` : ''}</p>` : ''}
    <div class="kpi-stats">
      <div><div class="v num">${ss.complete}<span class="muted">/${ss.total}</span></div><div class="l">modules notés</div></div>
      <div><div class="v num">${C.blocksOnTarget(state)}<span class="muted">/${state.studies.blocks.length}</span></div><div class="l">blocs à l’objectif</div></div>
      <div><div class="v num">${upcoming}</div><div class="l">échéances ouvertes</div></div>
    </div>
  </div>
  ${seg('studies', [['subjects', 'Blocs et modules'], ['deadlines', 'Rendus et examens']], ui.studies)}
  <div class="panel" data-panel="studies">${panelStudies()}</div>`;
}

function panelStudies() {
  const target = state.settings.gradeTarget;
  if (ui.studies === 'subjects') {
    const { blocks, subjects } = state.studies;
    if (!blocks.length && !subjects.length) return empty('Aucun bloc', 'Reproduisez votre relevé : créez un bloc (ex. Finance), ajoutez-y ses modules, puis les notes de chaque module.', 'block', 'Créer un bloc');
    const word = 'font-size:12.5px;font-family:var(--sans);font-weight:700;padding-top:3px';
    const cell = (v, l, c = '', style = '') => `<span><span class="v num ${c}" style="display:block;${style}">${v}</span><span class="l" style="display:block">${l}</span></span>`;
    const moduleCard = (s) => {
      const st = C.subjectStats(state, s);
      const t = C.examTarget(state, s, target);
      const exam = C.hasExam(s);
      let aim = '—';
      let cls = '';
      if (t) {
        if (t.status === 'impossible') { aim = 'Inatteignable'; cls = 'late'; }
        else if (t.status === 'acquired') { aim = 'Acquis'; cls = 'ok'; }
        else aim = grade(t.value);
      } else if (st.avg != null) { aim = st.avg >= target ? 'Validé' : 'Sous l’obj.'; cls = st.avg >= target ? 'ok' : 'late'; }
      return `<article class="subj mod-card">
        <button class="subj-head hov" data-action="edit" data-type="subject" data-id="${s.id}" aria-label="Modifier le module ${esc(s.name)}">
          <span><span class="subj-t" style="display:block">${esc(s.name)}</span><span class="subj-c">${exam ? 'CC 40 % + partiel 60 %' : '100 % contrôle continu'} · coef ${nfKg.format(s.coef)}</span></span>
          ${icon('sliders')}
        </button>
        <div class="subj-grid">
          ${cell(grade(st.ccAvg), `CC · ${plural(st.cc.length, 'note', 'notes')}`)}
          ${exam ? cell(grade(st.examAvg), 'Partiel · 60 %') : cell('Aucun', 'Partiel', 'faint', word)}
          ${cell(grade(st.avg), 'Moyenne', st.avg != null && st.avg < target ? 'late' : '')}
          ${cell(aim, 'À viser', cls, aim.length > 6 ? word : '')}
        </div>
        ${st.grades.length ? `<ul class="grades">${st.grades.map((g) => {
          const ignored = !exam && g.kind === 'exam';
          return `<li><button class="grade-row" data-action="edit" data-type="grade" data-id="${g.id}">
            <span class="badge ${g.kind === 'exam' ? 'gold' : ''}">${g.kind === 'exam' ? 'Partiel' : 'CC'}</span>
            <span class="row-main"><span class="row-t">${esc(g.label || (g.kind === 'exam' ? 'Partiel' : 'Note de CC'))}</span><span class="row-m">${g.date ? dShort(g.date) : 'sans date'}${g.weight && g.weight !== 1 ? ` · coef ${nfKg.format(g.weight)}` : ''}${ignored ? ' · non comptée (100 % CC)' : ''}</span></span>
            <span class="row-v ${ignored ? 'faint' : ''}">${grade(g.value)}</span>
          </button></li>`;
        }).join('')}</ul>` : '<p class="note">Aucune note pour l’instant.</p>'}
        <button class="btn btn-ghost hov grade-add" data-action="add" data-type="grade" data-subject="${s.id}" data-magnetic>${icon('plus')}<span>Ajouter une note</span></button>
      </article>`;
    };
    const blockSection = (b) => {
      const mods = subjects.filter((s) => (b ? s.blockId === b.id : !blocks.some((x) => x.id === s.blockId)));
      if (!b && !mods.length) return '';
      const bs = C.studiesStats(state, mods);
      const da = C.displayAverage(bs);
      const ects = mods.reduce((t, s) => t + (s.coef > 0 ? s.coef : 1), 0);
      return `<section class="block glass" style="--mod:var(--c-studies)">
        <header class="block-head">
          ${b ? `<button class="block-title hov" data-action="edit" data-type="block" data-id="${b.id}" aria-label="Modifier le bloc ${esc(b.name)}">
            <span class="block-name">${esc(b.name)}</span>${icon('sliders')}</button>` : '<p class="block-name">Modules sans bloc</p>'}
          <div class="block-meta">
            <span class="block-avg num ${da.value != null && da.value < target ? 'late' : ''}">${grade(da.value)}<small>/20</small></span>
            <span class="sec-meta">${da.kind === 'provisional' ? 'provisoire · ' : ''}${plural(mods.length, 'module', 'modules')} · coef ${nfKg.format(ects)}</span>
          </div>
        </header>
        <div class="stack">${mods.map(moduleCard).join('') || '<p class="note">Aucun module dans ce bloc.</p>'}</div>
        ${b ? `<button class="btn btn-ghost hov grade-add" data-action="add" data-type="subject" data-block="${b.id}" data-magnetic>${icon('plus')}<span>Ajouter un module</span></button>` : '<p class="note">Touchez un module pour le rattacher à un bloc.</p>'}
      </section>`;
    };
    return `<div class="stack">${blocks.map(blockSection).join('')}${blockSection(null)}</div>
    <button class="btn btn-ghost btn-block hov" style="margin-top:14px" data-action="add" data-type="block" data-magnetic>${icon('plus')}<span>Nouveau bloc</span></button>
    <p class="note" style="margin-top:12px">Module : CC = moyenne des notes de CC pondérée par leur coefficient ; moyenne = 0,4 × CC + 0,6 × partiel (ou CC seul en 100 % CC). Bloc et moyenne générale : moyenne des modules pondérée par leur coefficient ou ECTS. Note à viser au partiel = (objectif − 0,4 × CC) / 0,6.</p>`;
  }
  const list = [...state.studies.deadlines].sort((a, b) => (a.done - b.done) || a.date.localeCompare(b.date));
  if (!list.length) return empty('Aucune échéance', 'Rendus et examens avec leur date : ceux à moins de 7 jours remontent dans les priorités.', 'deadline', 'Ajouter une échéance');
  const now = new Date();
  return `<ul class="list glass" style="--mod:var(--c-studies)">${list.map((d) => {
    const n = C.daysBetween(now, C.parseISO(d.date));
    const subj = state.studies.subjects.find((s) => s.id === d.subjectId);
    const badge = d.done ? '' : n < 0 ? '<span class="badge late">retard</span>' : `<span class="badge ${n <= 7 ? 'gold' : ''} num">J-${n}</span>`;
    return `<li class="rowi">
      <button class="check" role="checkbox" aria-checked="${!!d.done}" aria-label="Terminé : ${esc(d.title)}" data-action="toggle" data-type="deadline" data-id="${d.id}">${CHECK_SVG}</button>
      <button class="row ${d.done ? 'done' : ''}" data-action="edit" data-type="deadline" data-id="${d.id}">
        <span class="row-date ${!d.done && n < 0 ? 'late' : ''}">${dShort(d.date)}</span>
        <span class="row-main"><span class="row-t">${esc(d.title)}</span><span class="row-m">${esc(d.type)}${subj ? ` · ${esc(subj.name)}` : ''}</span></span>
        ${badge}
      </button></li>`;
  }).join('')}</ul>`;
}

/* ================= Vue : Argent ================= */
function viewMoney() {
  const ms = C.moneyStats(state);
  const m = state.money;
  const ticks = ms.milestones.slice(0, 3).map((x) => `<span class="bar-tick ${x.reached ? 'on' : ''}" style="left:${(x.value / m.goal) * 100}%"></span>`).join('');
  const curRow = ms.scenarios.find((s) => s.rate === m.monthlyTarget);
  return `${pageHead('argent', 'Argent', `Objectif ${eur(m.goal)} au ${dLong(m.deadline)}.`)}
  <div class="hero kpi glass" style="--mod:var(--c-money)">
    <div class="kpi-row">
      <div><p class="kpi-lab">Épargne actuelle</p><p class="kpi-num num">${nf0.format(Math.round(ms.saved))}<small> €</small></p></div>
      <div class="kpi-side"><p class="kpi-lab">Progression</p><p class="num" style="font-size:20px;margin-top:8px">${pct(ms.progress)}</p></div>
    </div>
    <div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="${m.goal}" aria-valuenow="${Math.round(ms.saved)}"><div class="bar-fill" style="--p:0" data-p="${ms.progress}"></div>${ticks}</div>
    <div class="kpi-stats">
      <div><div class="v num ${ms.required > m.monthlyTarget ? 'late' : ''}">${ms.required === Infinity ? '—' : eur(Math.ceil(ms.required))}</div><div class="l">minimum requis / mois</div></div>
      <div><label class="inline-field" style="display:block"><input type="text" inputmode="numeric" value="${m.monthlyTarget}" data-change="money-target" aria-label="Rythme cible mensuel en euros" style="width:100%;text-align:left;padding:0 8px;height:30px;font-size:16px"></label><div class="l">rythme cible € / mois</div></div>
      <div><div class="v num">${ms.monthsLeft}</div><div class="l">mois restants</div></div>
    </div>
  </div>
  ${ms.late ? `<div class="alert-banner" role="alert">${icon('alert')}<div><b>En retard sur le plan.</b> ${ms.gapMin < -0.5 ? `Écart de ${eur(-ms.gapMin)} sous la trajectoire minimale. ` : ''}Il faut désormais <b>${eur(Math.ceil(ms.required))}/mois</b> pendant ${plural(ms.monthsLeft, 'mois', 'mois')}${ms.required > m.monthlyTarget ? `, au-dessus du rythme cible de ${eur(m.monthlyTarget)}` : ''}.</div></div>` : ''}

  <section>
    ${secHead(`Mise de côté · ${mLong(ms.curMonth)}`, ms.hasCur ? `<span class="num">${eur(ms.curAmount)}</span> enregistrés` : ms.monthDone ? 'point de départ du 11/12/2026' : '<span class="late">à faire</span>')}
    <button class="btn btn-primary btn-block hov" data-action="add" data-magnetic>${icon('plus')}<span>${ms.hasCur ? 'Ajouter un autre versement' : 'Enregistrer la mise de côté du mois'}</span></button>
  </section>

  <section>
    ${secHead('Trajectoire', ms.reachTarget ? `15 000 € en ${mLong(ms.reachTarget)} au rythme cible` : ms.remaining <= 0 ? 'objectif atteint' : '')}
    <div class="chart glass">
      <div class="chart-legend"><span class="lg"><i></i>Réel</span><span class="lg"><i class="dot" ${ms.late ? 'style="border-color:var(--amber)"' : ''}></i>Projection à ${eur(m.monthlyTarget)}/mois</span><span class="lg"><i class="min"></i>Minimum (${eur(Math.round(ms.minMonthly))}/mois)</span></div>
      <div data-chart="money" style="min-height:220px"></div>
    </div>
    <p class="note" style="margin-top:10px">Projection linéaire : <b>sans intérêts ni variations de marché</b>.</p>
  </section>

  <section>
    ${secHead('Paliers')}
    <div class="miles glass" style="--mod:var(--c-money)">${ms.milestones.map((x) => `<div class="mile ${x.reached ? 'on' : x.onTime ? '' : 'off'}">
      <div class="v num">${nf0.format(x.value)}</div>
      <div class="s">${x.reached ? `atteint ${mShort(x.reachedMonth)}` : x.projected ? `prévu ${mShort(x.projected)}` : '—'}</div>
    </div>`).join('')}</div>
  </section>

  <div class="split">
  <section>
    ${secHead('Scénarios', `au ${dShort(m.deadline)} ${m.deadline.slice(0, 4)}`)}
    <div class="table-wrap glass"><table class="table">
      <thead><tr><th>Rythme</th><th class="r">Total à l’échéance</th><th class="r">15 000 € en</th></tr></thead>
      <tbody>${ms.scenarios.map((s) => `<tr class="${s.rate === m.monthlyTarget ? 'current' : ''} ${s.ok ? '' : 'no'}">
        <td class="num">${eur(s.rate)}</td><td class="num">${eur(s.final)}</td><td class="num">${s.reach ? mShort(s.reach) : ms.remaining <= 0 ? 'atteint' : '—'}${s.ok ? '' : ' <span class="late">✕</span>'}</td></tr>`).join('')}</tbody>
    </table></div>
    ${curRow ? '' : `<p class="note" style="margin-top:8px">Rythme cible actuel : ${eur(m.monthlyTarget)}/mois → ${eur(ms.projFinal)} à l’échéance.</p>`}
  </section>

  <section>
    ${secHead('Historique', `${plural(ms.entries.length + 1, 'ligne', 'lignes')}`)}
    <ul class="list glass" style="--mod:var(--c-money)">
      ${[...ms.entries].reverse().map((e) => `<li class="rowi"><button class="row" data-action="edit-saving" data-id="${e.id}">
        <span class="row-date">${mShort(e.month)}</span>
        <span class="row-main"><span class="row-t">Mise de côté</span><span class="row-m">saisie le ${dShort(e.date)}</span></span>
        <span class="row-v">+${eur(e.amount)}</span></button></li>`).join('')}
      <li class="rowi"><div class="row" style="cursor:default"><span class="row-date">${mShort(m.baseline.date.slice(0, 7))}</span>
        <span class="row-main"><span class="row-t">Point de départ</span><span class="row-m">solde au ${dLong(m.baseline.date)}</span></span>
        <span class="row-v">${eur(m.baseline.amount)}</span></div></li>
    </ul>
  </section>
  </div>`;
}

function mountMoneyChart(el) {
  const ms = C.moneyStats(state);
  const m = state.money;
  const W = Math.max(280, el.clientWidth);
  const H = W < 500 ? 220 : 280;
  const P = { l: 8, r: 52, t: 14, b: 26 };
  const n = C.monthDiff(ms.baseMonth, ms.endMonth);
  const yMax = Math.max(m.goal, ms.projFinal, ms.saved) * 1.06;
  const x = (mk) => P.l + (C.monthDiff(ms.baseMonth, mk) / n) * (W - P.l - P.r);
  const y = (v) => P.t + (1 - v / yMax) * (H - P.t - P.b);
  const path = (pts) => pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.month).toFixed(1)},${y(p.value).toFixed(1)}`).join('');
  const realPts = ms.real.length > 1 ? ms.real : [...ms.real, ...ms.real];
  const last = ms.real[ms.real.length - 1];
  const area = `${path(realPts)}L${x(last.month).toFixed(1)},${y(0)}L${x(ms.baseMonth).toFixed(1)},${y(0)}Z`;
  const minPath = `M${x(ms.baseMonth)},${y(m.baseline.amount)}L${x(addMonthsSafe(m.planStart, -1))},${y(m.baseline.amount)}L${x(ms.endMonth)},${y(m.goal)}`;
  const xLabels = [];
  for (let mk = ms.baseMonth; mk <= ms.endMonth; mk = C.addMonths(mk, 1)) {
    const edge = mk === ms.baseMonth || mk === ms.endMonth;
    const farEnough = C.monthDiff(ms.baseMonth, mk) >= 3 && C.monthDiff(mk, ms.endMonth) >= 3;
    if (edge || ((mk.endsWith('-06') || mk.endsWith('-12')) && farEnough)) xLabels.push(mk);
  }
  const lines = ms.milestones.map((s) => `<line class="${s.value === m.goal ? 'chart-goal' : 'chart-grid'}" x1="${P.l}" x2="${W - P.r}" y1="${y(s.value)}" y2="${y(s.value)}"/>
    <text class="chart-txt ${s.value === m.goal ? 'gold' : ''}" x="${W - P.r + 6}" y="${y(s.value) + 3.5}">${nf0.format(s.value)}</text>`).join('');
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Épargne réelle ${eur(ms.saved)}, projection ${eur(ms.projFinal)} au ${dLong(m.deadline)}">
    <defs><linearGradient id="gArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fc7b0" stop-opacity=".22"/><stop offset="1" stop-color="#9fc7b0" stop-opacity="0"/></linearGradient></defs>
    ${lines}
    <path class="chart-min" d="${minPath}"/>
    ${ms.real.length > 1 ? `<path class="chart-area" d="${area}"/>` : ''}
    ${ms.projection.length > 1 ? `<path class="chart-proj ${ms.late ? 'late' : ''}" d="${path(ms.projection)}"/>` : ''}
    ${ms.real.length > 1 ? `<path class="chart-real" pathLength="1" d="${path(ms.real)}"/>` : ''}
    <circle class="chart-dot" cx="${x(last.month)}" cy="${y(last.value)}" r="4.5"/>
    ${xLabels.map((mk) => `<text class="chart-txt" x="${x(mk)}" y="${H - 6}" text-anchor="${mk === ms.baseMonth ? 'start' : mk === ms.endMonth ? 'end' : 'middle'}">${mShort(mk)}</text>`).join('')}
  </svg>`;
}
const addMonthsSafe = (mk, n) => C.addMonths(mk, n);

/* ================= Vue : Sport ================= */
function viewSport() {
  const sp = C.sportStats(state);
  const target = state.settings.weekly.seances;
  const maxW = Math.max(target || 1, ...sp.weeks.map((w) => w.count));
  return `${pageHead('sport', 'Sport', 'Séances par semaine et charges des exercices clés.')}
  <div class="hero kpi glass" style="--mod:var(--c-sport)">
    <div class="kpi-row">
      <div><p class="kpi-lab">Séances cette semaine</p><p class="kpi-num num">${sp.week}<small>/${target || '—'}</small></p></div>
      <div class="kpi-side"><p class="kpi-lab">Volume</p><p class="num" style="font-size:20px;margin-top:8px">${sp.minutesWeek}<span class="muted"> min</span></p></div>
    </div>
    <div class="bars" aria-label="Séances sur les 8 dernières semaines">
      ${target ? `<div class="bars-target" style="bottom:${(22 + (target / maxW) * 66).toFixed(1)}px"><span>obj. ${target}</span></div>` : ''}
      ${sp.weeks.map((w, i) => `<div class="b"><div class="b-col ${w.count ? '' : 'zero'} ${i === 7 ? 'cur' : ''}" style="--h:${w.count ? (w.count / maxW) * 66 : 2}px" title="${w.count} séance(s)"></div><span class="b-l">${i === 7 ? 'S' : dShort(w.start).split(' ')[0]}</span></div>`).join('')}
    </div>
  </div>
  ${seg('sport', [['sessions', 'Séances'], ['lifts', 'Charges']], ui.sport)}
  <div class="panel" data-panel="sport">${panelSport()}</div>
  <p class="note" style="margin-top:22px">${icon('link')} <b>Fitbit via Google Health API</b> prévu plus tard. Saisie manuelle pour l’instant.</p>`;
}

function panelSport() {
  const sp = C.sportStats(state);
  if (ui.sport === 'sessions') {
    const list = [...state.sport.sessions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 40);
    if (!list.length) return empty('Aucune séance', 'Une ligne par séance : date, type, durée. Dix secondes de saisie.', 'session', 'Ajouter une séance');
    return `<ul class="list glass">${list.map((s) => `<li class="rowi"><button class="row" data-action="edit" data-type="session" data-id="${s.id}">
      <span class="row-date">${dShort(s.date)}</span>
      <span class="row-main"><span class="row-t">${esc(s.type)}</span><span class="row-m">${s.note ? esc(s.note) : 'Séance'}</span></span>
      <span class="row-v">${s.duration ? `${s.duration} min` : ''}</span></button></li>`).join('')}</ul>`;
  }
  if (!sp.exercises.length) return empty('Aucune charge', 'Suivez vos exercices clés : charge, répétitions, séries. La progression s’affiche par exercice.', 'lift', 'Ajouter une charge');
  return `<div class="list glass" style="padding:0 16px">${sp.exercises.map((e) => {
    const pts = e.list.slice(-10);
    const lo = Math.min(...pts.map((p) => p.weight));
    const hi = Math.max(...pts.map((p) => p.weight));
    const d = pts.map((p, i) => `${i ? 'L' : 'M'}${(pts.length === 1 ? 42 : (i / (pts.length - 1)) * 82 + 1).toFixed(1)},${(hi === lo ? 13 : 24 - ((p.weight - lo) / (hi - lo)) * 22).toFixed(1)}`).join('');
    return `<button class="ex" style="width:100%;text-align:left" data-action="edit" data-type="lift" data-id="${e.last.id}">
      <span><span class="ex-t" style="display:block">${esc(e.name)}</span><span class="ex-m">${e.last.reps} reps${e.last.sets ? ` × ${e.last.sets}` : ''} · ${dShort(e.last.date)} · record ${nfKg.format(e.best.weight)} kg</span></span>
      <span class="ex-v">${nfKg.format(e.last.weight)}<small> kg</small></span>
      <svg class="spark" viewBox="0 0 84 26" aria-hidden="true"><path d="${d}"/></svg>
      <span class="ex-d ${e.delta > 0 ? 'up' : e.delta < 0 ? 'down' : ''}">${e.delta == null ? 'première' : `${e.delta > 0 ? '+' : e.delta < 0 ? '−' : '±'}${nfKg.format(Math.abs(e.delta))} kg`}</span>
    </button>`;
  }).join('')}</div>
  <p class="note" style="margin-top:10px">Touchez un exercice pour modifier sa dernière entrée. Historique complet dans l’export JSON.</p>`;
}

/* ================= Rendu et navigation ================= */
const VIEWS = { accueil: viewHome, carriere: viewCareer, etudes: viewStudies, argent: viewMoney, sport: viewSport };
const view = $('#view');
const nav = $('#nav');

function renderNav() {
  nav.innerHTML = `
    <div class="nav-brand"><span class="brand-mark" aria-hidden="true"></span><div><p class="brand-name">Life Dashboard</p><p class="brand-sub">${esc(state.settings.name)} · 2026–2028</p></div></div>
    <p class="nav-section">Modules</p>
    <div class="nav-list">
      <span class="nav-ind" aria-hidden="true"></span>
      ${ROUTES.map((r) => `<a class="nav-item hov" href="#/${r}" data-route="${r}" style="--mod:${MODULES[r].color}" data-magnetic>${icon(MODULES[r].icon)}<span class="nav-label">${MODULES[r].label}</span></a>`).join('')}
    </div>
    <button class="nav-foot hov" data-action="settings" data-magnetic>${icon('sliders')}<span>Réglages et données</span></button>`;
}

function updateNav(route) {
  const list = $('.nav-list', nav);
  list.style.setProperty('--i', ROUTES.indexOf(route));
  list.style.setProperty('--mod', MODULES[route].color);
  $$('.nav-item', nav).forEach((a) => (a.dataset.route === route ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
}

function render(routeChanged = true) {
  const route = routeFromHash();
  const changed = routeChanged && route !== ui.route;
  ui.route = route;
  const y = window.scrollY;
  view.innerHTML = VIEWS[route]();
  view.classList.toggle('enter', changed);
  if (changed) {
    window.scrollTo(0, 0);
    document.title = route === 'accueil' ? 'Life Dashboard' : `${MODULES[route].label} · Life Dashboard`;
  } else window.scrollTo(0, y);
  updateNav(route);
  afterRender();
}

function afterRender() {
  const run = () => {
    $$('[data-ring]', view).forEach((c) => c.setAttribute('stroke-dashoffset', c.dataset.ring));
    $$('[data-p]', view).forEach((b) => b.style.setProperty('--p', b.dataset.p));
    $$('.bars', view).forEach((b) => b.classList.add('go'));
  };
  $$('[data-chart="money"]', view).forEach(mountMoneyChart);
  if (reduceMotion.matches) run();
  else requestAnimationFrame(() => requestAnimationFrame(run));
}

/* ================= Panneau (sheet) ================= */
const sheetRoot = $('#sheet-root');
let lastFocus = null;
let closeTimer = null;

function openSheet(title, body, onMount) {
  clearTimeout(closeTimer);
  lastFocus = document.activeElement;
  sheetRoot.innerHTML = `<div class="sheet-backdrop" data-action="close-sheet"></div>
    <div class="sheet glass" role="dialog" aria-modal="true" aria-labelledby="sheet-title">
      <div class="sheet-grip" aria-hidden="true"></div>
      <header class="sheet-head"><h2 class="h2" id="sheet-title">${esc(title)}</h2>
        <button class="icon-btn hov" data-action="close-sheet" aria-label="Fermer" data-magnetic>${icon('close')}</button></header>
      <div class="sheet-body">${body}</div>
    </div>`;
  document.body.classList.add('sheet-open');
  view.setAttribute('aria-hidden', 'true');
  nav.setAttribute('aria-hidden', 'true');
  const sheet = $('.sheet', sheetRoot);
  onMount?.(sheet);
  requestAnimationFrame(() => {
    sheetRoot.classList.add('open');
    const first = $('input:not([type=hidden]):not([type=checkbox]), select', sheet);
    (first && finePointer.matches ? first : $('.sheet-head .icon-btn', sheet))?.focus({ preventScroll: true });
  });
}

function closeSheet() {
  if (!sheetRoot.classList.contains('open')) return;
  sheetRoot.classList.remove('open');
  document.body.classList.remove('sheet-open');
  view.removeAttribute('aria-hidden');
  nav.removeAttribute('aria-hidden');
  closeTimer = setTimeout(() => (sheetRoot.innerHTML = ''), reduceMotion.matches ? 0 : 420);
  if (lastFocus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
  else view.focus({ preventScroll: true });
}

/* ---------- Formulaires génériques ---------- */
function fieldHTML(f, item, preset) {
  const v = item?.[f.k] ?? preset?.[f.k] ?? (item ? '' : f.def ? f.def() : '');
  const id = `f-${f.k}`;
  const cls = `field ${f.half ? 'half' : ''}`;
  const req = f.req ? ' required' : '';
  if (f.type === 'switch') return `<label class="switch">${f.label}<input type="checkbox" name="${f.k}" ${v ? 'checked' : ''}></label>`;
  let input;
  if (f.type === 'select') input = `<select id="${id}" name="${f.k}"${req}>${f.req ? '' : '<option value="">—</option>'}${f.options.map((o) => { const [val, lab] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(val)}" ${val === v ? 'selected' : ''}>${esc(lab)}</option>`; }).join('')}</select>`;
  else if (f.type === 'subject' && preset?.[f.k]) {
    const name = state.studies.subjects.find((x) => x.id === preset[f.k])?.name || '';
    return `<div class="field" data-field="${f.k}"><span class="lab">${f.label}</span><p class="static">${esc(name)}</p><input type="hidden" name="${f.k}" value="${esc(preset[f.k])}"></div>`;
  } else if (f.type === 'block' && preset?.[f.k]) {
    const name = state.studies.blocks.find((x) => x.id === preset[f.k])?.name || '';
    return `<div class="field" data-field="${f.k}"><span class="lab">${f.label}</span><p class="static">${esc(name)}</p><input type="hidden" name="${f.k}" value="${esc(preset[f.k])}"></div>`;
  } else if (f.type === 'block') input = `<select id="${id}" name="${f.k}"><option value="">Aucun</option>${state.studies.blocks.map((b) => `<option value="${b.id}" ${b.id === v ? 'selected' : ''}>${esc(b.name)}</option>`).join('')}</select>`;
  else if (f.type === 'subject') input = `<select id="${id}" name="${f.k}"${req}>${f.req ? '' : '<option value="">Aucune</option>'}${state.studies.subjects.map((s) => `<option value="${s.id}" ${s.id === v ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select>`;
  else if (f.type === 'num') input = `<input id="${id}" name="${f.k}" type="text" inputmode="decimal" autocomplete="off" value="${v === '' || v == null ? '' : String(v).replace('.', ',')}" placeholder="${esc(f.ph || '')}"${req}>`;
  else if (f.type === 'exercise') {
    const names = [...new Set([...state.sport.exercises, ...state.sport.lifts.map((l) => l.exercise)])];
    input = `<input id="${id}" name="${f.k}" type="text" list="ex-list" autocomplete="off" maxlength="${f.max}" value="${esc(v)}" placeholder="${esc(f.ph || '')}"${req}><datalist id="ex-list">${names.map((n) => `<option value="${esc(n)}">`).join('')}</datalist>`;
  } else input = `<input id="${id}" name="${f.k}" type="${f.type}" ${f.max ? `maxlength="${f.max}"` : ''} autocomplete="off" value="${esc(v)}" placeholder="${esc(f.ph || '')}"${req}>`;
  return `<div class="${cls}" data-field="${f.k}"${f.hideIf ? ' data-cond' : ''}><label for="${id}">${f.label}${f.req ? '' : ' <span class="faint">· facultatif</span>'}</label>${input}${f.hint ? `<span class="hint">${f.hint}</span>` : ''}<span class="msg" hidden></span></div>`;
}

function formHTML(type, item, preset) {
  const s = SCHEMAS[type];
  return `<form class="form" data-form="${type}" data-id="${item?.id || ''}" novalidate>
    ${s.fields.map((f) => fieldHTML(f, item, preset)).join('')}
    <div class="form-actions">
      ${item ? `<button type="button" class="btn btn-danger" data-action="delete" data-type="${type}" data-id="${item.id}">Supprimer</button>` : ''}
      <button type="submit" class="btn btn-primary hov">${icon('check')}<span>${item ? 'Mettre à jour' : 'Enregistrer'}</span></button>
    </div>
  </form>`;
}

const parseNum = (s) => {
  const t = String(s).trim().replace(/\s/g, '').replace(',', '.');
  if (t === '') return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : NaN;
};

function readForm(form) {
  const type = form.dataset.form;
  const s = SCHEMAS[type];
  const data = {};
  let ok = true;
  for (const f of s.fields) {
    const el = form.elements[f.k];
    const wrap = $(`[data-field="${f.k}"]`, form);
    const msg = wrap && $('.msg', wrap);
    let v;
    let err = '';
    if (wrap?.hidden) { data[f.k] = null; continue; }
    if (f.type === 'switch') v = el.checked;
    else if (f.type === 'num') {
      v = parseNum(el.value);
      if (Number.isNaN(v)) err = 'Nombre invalide';
      else if (v != null && f.min != null && v < f.min) err = `Minimum ${String(f.min).replace('.', ',')}`;
      else if (v != null && f.max != null && v > f.max) err = `Maximum ${f.max}`;
      else if (v != null && f.int && !Number.isInteger(v)) err = 'Nombre entier attendu';
    } else v = el.value.trim();
    if (!err && f.req && (v === '' || v == null)) err = 'Requis';
    if (wrap) {
      wrap.classList.toggle('err', !!err);
      if (msg) { msg.hidden = !err; msg.textContent = err; }
    }
    if (err) ok = false;
    data[f.k] = v === '' ? (f.type === 'subject' || f.type === 'block' ? '' : null) : v;
  }
  return ok ? data : null;
}

/** Masque les champs conditionnels (ex. « Type de note » pour une matière 100 % CC). */
function syncHidden(form) {
  if (!form?.dataset.form) return;
  const vals = {};
  for (const el of form.elements) if (el.name) vals[el.name] = el.type === 'checkbox' ? el.checked : el.value;
  for (const f of SCHEMAS[form.dataset.form].fields) {
    if (!f.hideIf) continue;
    const w = $(`[data-field="${f.k}"]`, form);
    if (w) w.hidden = !!f.hideIf(vals);
  }
}

function openForm(type, id, preset) {
  const item = id ? getColl(type).find((x) => x.id === id) : null;
  const mount = (sheet) => syncHidden($('form', sheet));
  if (item) return openSheet(`Modifier · ${SCHEMAS[type].title}`, formHTML(type, item), mount);
  if (type === 'grade' && !state.studies.subjects.length) {
    toast('Créez d’abord un module');
    type = 'subject';
  }
  if (preset?.subjectId) return openSheet('Nouvelle note', formHTML(type, null, preset), mount);
  if (preset?.blockId) return openSheet('Nouveau module', formHTML(type, null, preset), mount);
  const route = routeFromHash();
  const types = ADD_TYPES[route] || [type];
  if (types.length > 1) {
    openSheet(`Ajouter · ${MODULES[route].label}`, `${seg('sheet', types.map((t) => [t, SCHEMAS[t].tab]), type)}<div class="panel" data-panel="sheet">${formHTML(type)}</div>`, mount);
  } else openSheet(`Ajouter · ${SCHEMAS[type].title}`, formHTML(type), mount);
}

function submitForm(form) {
  const data = readForm(form);
  if (!data) {
    $('.field.err input, .field.err select', form)?.focus();
    return;
  }
  const type = form.dataset.form;
  const id = form.dataset.id;
  commit((s) => {
    const coll = SCHEMAS[type].path.reduce((o, k) => o[k], s);
    if (type === 'grade') data.kind = subjectMode(data.subjectId) === 'cc' ? 'cc' : data.kind || 'cc';
    if (type === 'lift' && data.exercise && !s.sport.exercises.includes(data.exercise)) s.sport.exercises.push(data.exercise);
    if (id) {
      const i = coll.findIndex((x) => x.id === id);
      const prev = coll[i];
      const next = { ...prev, ...data, updatedAt: new Date().toISOString() };
      if ('done' in data) next.doneDate = data.done ? prev.doneDate || today() : null;
      coll[i] = next;
    } else {
      const next = { id: C.uid(), ...data, source: 'manual', createdAt: new Date().toISOString() };
      if ('done' in data) next.doneDate = data.done ? today() : null;
      coll.push(next);
    }
  }, id ? 'Mis à jour' : 'Enregistré');
  closeSheet();
}

/* ---------- Argent : saisie avec aperçu ---------- */
function openSaving(id) {
  const entry = id ? state.money.entries.find((e) => e.id === id) : null;
  const ms = C.moneyStats(state);
  const minMonth = state.money.baseline.date.slice(0, 7);
  const months = [];
  for (let mk = ms.curMonth; mk >= minMonth && months.length < 24; mk = C.addMonths(mk, -1)) months.push(mk);
  if (entry && !months.includes(entry.month)) months.push(entry.month);
  const sel = entry?.month || ms.curMonth;
  openSheet(entry ? 'Modifier la mise de côté' : 'Mise de côté du mois', `
    <form class="form" data-saving="${entry?.id || ''}" novalidate>
      <div class="field half"><label for="sv-month">Mois</label><select id="sv-month" name="month">${months.map((m) => `<option value="${m}" ${m === sel ? 'selected' : ''}>${mLong(m)}</option>`).join('')}</select></div>
      <div class="field half" data-field="amount"><label for="sv-amount">Montant net (€)</label><input id="sv-amount" name="amount" type="text" inputmode="decimal" autocomplete="off" value="${entry ? String(entry.amount).replace('.', ',') : ''}" placeholder="${state.money.monthlyTarget}" required><span class="msg" hidden></span></div>
      <div class="field"><span class="lab">Aperçu avant validation</span><div class="preview" data-preview></div></div>
      <div class="form-actions">
        ${entry ? `<button type="button" class="btn btn-danger" data-action="delete-saving" data-id="${entry.id}">Supprimer</button>` : ''}
        <button type="submit" class="btn btn-primary hov">${icon('check')}<span>Valider</span></button>
      </div>
    </form>`, (sheet) => updatePreview($('form', sheet)));
}

function savingDraft(form) {
  const amount = parseNum(form.elements.amount.value);
  const base = structuredClone(state);
  const id = form.dataset.saving;
  if (id) base.money.entries = base.money.entries.filter((e) => e.id !== id);
  return { amount, month: form.elements.month.value, base };
}

function updatePreview(form) {
  const box = $('[data-preview]', form);
  const { amount, month, base } = savingDraft(form);
  const a = amount == null || Number.isNaN(amount) ? 0 : amount;
  const { before, after, crossed } = C.previewSaving(base, month, a);
  const minChange = before.required - after.required;
  box.innerHTML = `
    <div><div class="l">Nouveau total</div><div class="v num">${eur(after.saved)}</div></div>
    <div><div class="l">Progression</div><div class="v num">${pct(after.progress)}</div></div>
    <div><div class="l">Minimum requis ensuite</div><div class="v num ${after.required > state.money.monthlyTarget ? 'late' : ''}">${after.remaining <= 0 ? '0 €' : `${eur(Math.ceil(after.required))}/mois`}</div></div>
    <div><div class="l">15 000 € atteints</div><div class="v num">${after.remaining <= 0 ? 'atteint' : after.reachTarget ? mShort(after.reachTarget) : '—'}</div></div>
    <div class="full">${crossed.length ? `Palier franchi : <b>${crossed.map((c) => eur(c)).join(', ')}</b>. ` : ''}${a > 0 && Math.abs(minChange) >= 1 ? `Le minimum mensuel ${minChange > 0 ? 'baisse' : 'monte'} de ${eur(Math.abs(minChange))}.` : a > 0 ? '' : 'Saisissez un montant pour voir l’effet.'}${after.late ? ' <span class="late">Toujours en retard sur le plan.</span>' : ''}</div>`;
}

function submitSaving(form) {
  const { amount, month } = savingDraft(form);
  const wrap = $('[data-field="amount"]', form);
  const msg = $('.msg', wrap);
  const err = amount == null ? 'Requis' : Number.isNaN(amount) ? 'Nombre invalide' : amount <= 0 ? 'Montant positif attendu' : amount > 100000 ? 'Montant trop élevé' : '';
  wrap.classList.toggle('err', !!err);
  msg.hidden = !err;
  msg.textContent = err;
  if (err) return form.elements.amount.focus();
  const id = form.dataset.saving;
  commit((s) => {
    if (id) {
      const e = s.money.entries.find((x) => x.id === id);
      Object.assign(e, { month, amount, updatedAt: new Date().toISOString() });
    } else s.money.entries.push({ id: C.uid(), month, amount, date: today(), source: 'manual' });
  }, `${eur(amount)} enregistrés`);
  closeSheet();
}

/* ---------- Réglages et données ---------- */
function openSettings() {
  const st = state.settings;
  const w = st.weekly;
  openSheet('Réglages et données', `
    <form class="form" data-settings novalidate>
      <div class="field"><label for="st-name">Prénom</label><input id="st-name" name="name" type="text" maxlength="30" value="${esc(st.name)}"></div>
      <p class="form-sep">Objectifs hebdomadaires</p>
      <div class="field half"><label for="st-rdv">RDV à prendre</label><input id="st-rdv" name="rdv" type="text" inputmode="numeric" value="${w.rdv}"></div>
      <div class="field half"><label for="st-rel">Relances à faire</label><input id="st-rel" name="relances" type="text" inputmode="numeric" value="${w.relances}"></div>
      <div class="field half"><label for="st-sea">Séances de sport</label><input id="st-sea" name="seances" type="text" inputmode="numeric" value="${w.seances}"></div>
      <div class="field half"><label for="st-grade">Objectif de moyenne</label><input id="st-grade" name="grade" type="text" inputmode="decimal" value="${String(st.gradeTarget).replace('.', ',')}"></div>
      <label class="switch">Mise de côté du mois comptée<input type="checkbox" name="epargne" ${w.epargne ? 'checked' : ''}></label>
      <label class="switch">Échéances d’études de la semaine comptées<input type="checkbox" name="etudes" ${w.etudes ? 'checked' : ''}></label>
      <p class="note" style="grid-column:1/-1">Mettre 0 retire un objectif de l’anneau de l’accueil.</p>
      <p class="form-sep">Épargne</p>
      <div class="field half"><label for="st-rate">Rythme cible (€/mois)</label><input id="st-rate" name="rate" type="text" inputmode="numeric" value="${state.money.monthlyTarget}"></div>
      <div class="field half"><label>Minimum calculé</label><input type="text" value="${eur(Math.ceil(C.moneyStats(state).minMonthly))}/mois" disabled></div>
      <div class="form-actions"><button type="submit" class="btn btn-primary hov">${icon('check')}<span>Enregistrer les réglages</span></button></div>
    </form>
    <div class="form" style="margin-top:18px">
      <p class="form-sep">Données</p>
      <p class="note" style="grid-column:1/-1">Tout est stocké <b>uniquement sur cet appareil</b> (navigateur). Exportez régulièrement pour garder une sauvegarde ou passer d’un appareil à l’autre.</p>
      <button type="button" class="btn btn-ghost hov" data-action="export" data-magnetic>${icon('download')}<span>Exporter JSON</span></button>
      <button type="button" class="btn btn-ghost hov" data-action="import" data-magnetic>${icon('upload')}<span>Importer JSON</span></button>
      <input type="file" accept="application/json,.json" data-import hidden>
      <button type="button" class="btn btn-danger" data-action="reset" style="grid-column:1/-1">Tout effacer sur cet appareil</button>
      <p class="note" style="grid-column:1/-1">Intégrations prévues, non actives : synchro HubSpot (carrière), Fitbit via Google Health API (sport).</p>
    </div>`);
}

function submitSettings(form) {
  const int = (name, max) => {
    const n = parseNum(form.elements[name].value);
    return n == null || Number.isNaN(n) ? null : Math.max(0, Math.min(max, Math.round(n)));
  };
  const g = parseNum(form.elements.grade.value);
  const rate = int('rate', 100000);
  commit((s) => {
    s.settings.name = form.elements.name.value.trim() || 'Samuel';
    const w = s.settings.weekly;
    w.rdv = int('rdv', 50) ?? w.rdv;
    w.relances = int('relances', 100) ?? w.relances;
    w.seances = int('seances', 14) ?? w.seances;
    w.epargne = form.elements.epargne.checked;
    w.etudes = form.elements.etudes.checked;
    if (g != null && !Number.isNaN(g)) s.settings.gradeTarget = Math.max(0, Math.min(20, g));
    if (rate) s.money.monthlyTarget = rate;
  }, 'Réglages enregistrés');
  renderNav();
  updateNav(routeFromHash());
  closeSheet();
}

function exportData() {
  const blob = new Blob([JSON.stringify({ ...state, exportedAt: new Date().toISOString() }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `life-dashboard-${today()}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast('Export téléchargé');
}

async function importData(file) {
  try {
    const next = C.parseImport(await file.text());
    if (!confirm('Remplacer toutes les données de cet appareil par celles du fichier ?')) return;
    state = next;
    C.save(state);
    renderNav();
    closeSheet();
    render(false);
    toast('Import réussi');
  } catch (e) {
    toast(e.message || 'Import impossible');
  }
}

/* ================= Toast ================= */
let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
}

/* ================= Événements ================= */
const ACTIONS = {
  add(el) {
    const route = routeFromHash();
    if (route === 'argent') return openSaving();
    let type = el.dataset.type || TAB_TO_TYPE[{ carriere: ui.career, etudes: ui.studies, sport: ui.sport }[route]] || ADD_TYPES[route]?.[0];
    if (!el.dataset.type && type === 'subject' && !state.studies.blocks.length) type = 'block';
    const preset = el.dataset.subject ? { subjectId: el.dataset.subject } : el.dataset.block ? { blockId: el.dataset.block } : null;
    if (type) openForm(type, null, preset);
  },
  edit: (el) => openForm(el.dataset.type, el.dataset.id),
  'edit-saving': (el) => openSaving(el.dataset.id),
  settings: openSettings,
  'close-sheet': closeSheet,
  seg(el) {
    const name = el.dataset.seg;
    const val = el.dataset.val;
    const box = el.closest('.seg');
    const btns = $$('.seg-btn', box);
    box.style.setProperty('--i', btns.indexOf(el));
    btns.forEach((b) => b.setAttribute('aria-selected', b === el));
    const panel = $(`[data-panel="${name}"]`);
    if (name === 'sheet') {
      panel.innerHTML = formHTML(val);
      syncHidden($('form', panel));
    }
    else {
      ui[name] = val;
      panel.innerHTML = { career: panelCareer, studies: panelStudies, sport: panelSport }[name]();
      afterRender();
    }
    panel.classList.remove('swap');
    void panel.offsetWidth;
    panel.classList.add('swap');
  },
  toggle(el) {
    const { type, id } = el.dataset;
    commit((s) => {
      const it = SCHEMAS[type].path.reduce((o, k) => o[k], s).find((x) => x.id === id);
      it.done = !it.done;
      it.doneDate = it.done ? today() : null;
    });
  },
  checklist(el) {
    const id = el.dataset.id;
    commit((s) => {
      s.career.checklist[id] = !s.career.checklist[id];
    });
  },
  delete(el) {
    const { type, id } = el.dataset;
    const n = type === 'subject' ? state.studies.grades.filter((g) => g.subjectId === id).length : 0;
    const m = type === 'block' ? state.studies.subjects.filter((x) => x.blockId === id).length : 0;
    const msg = n ? `Supprimer ce module et ses ${n} note(s) ?` : m ? `Supprimer ce bloc ? Ses ${m} module(s) et leurs notes sont conservés, sans bloc.` : 'Supprimer cette entrée ?';
    if (!confirm(msg)) return;
    commit((s) => {
      const coll = SCHEMAS[type].path.reduce((o, k) => o[k], s);
      coll.splice(coll.findIndex((x) => x.id === id), 1);
      if (type === 'block') s.studies.subjects.forEach((x) => x.blockId === id && (x.blockId = ''));
      if (type === 'subject') {
        s.studies.deadlines.forEach((d) => d.subjectId === id && (d.subjectId = ''));
        s.studies.grades = s.studies.grades.filter((g) => g.subjectId !== id);
      }
    }, 'Supprimé');
    closeSheet();
  },
  'delete-saving'(el) {
    if (!confirm('Supprimer cette mise de côté ?')) return;
    commit((s) => {
      s.money.entries = s.money.entries.filter((e) => e.id !== el.dataset.id);
    }, 'Supprimé');
    closeSheet();
  },
  export: exportData,
  import: () => $('[data-import]')?.click(),
  reset() {
    if (!confirm('Effacer toutes les données de cet appareil ? Pensez à exporter avant.')) return;
    if (!confirm('Confirmer l’effacement définitif ?')) return;
    state = C.defaultState();
    C.save(state);
    renderNav();
    closeSheet();
    render(false);
    toast('Données réinitialisées');
  },
};

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const fn = ACTIONS[el.dataset.action];
  if (fn) {
    e.preventDefault();
    fn(el, e);
  }
});

document.addEventListener('submit', (e) => {
  const f = e.target;
  e.preventDefault();
  if (f.dataset.form) submitForm(f);
  else if ('saving' in f.dataset) submitSaving(f);
  else if ('settings' in f.dataset) submitSettings(f);
});

document.addEventListener('input', (e) => {
  const f = e.target.closest('form[data-saving]');
  if (f) updatePreview(f);
});

document.addEventListener('change', (e) => {
  const t = e.target;
  if (t.matches('form[data-saving] select')) updatePreview(t.form);
  if (t.form?.dataset.form) syncHidden(t.form);
  if (t.matches('[data-import]') && t.files[0]) importData(t.files[0]);
  if (t.dataset.change === 'grade-target') {
    const v = parseNum(t.value);
    if (v == null || Number.isNaN(v) || v < 0 || v > 20) return toast('Objectif entre 0 et 20');
    commit((s) => (s.settings.gradeTarget = v), 'Objectif mis à jour');
  }
  if (t.dataset.change === 'money-target') {
    const v = parseNum(t.value);
    if (v == null || Number.isNaN(v) || v <= 0 || v > 100000) return toast('Rythme invalide');
    commit((s) => (s.money.monthlyTarget = Math.round(v)), 'Rythme cible mis à jour');
  }
});

document.addEventListener('keydown', (e) => {
  if (!sheetRoot.classList.contains('open')) {
    if (e.key === 'Enter' && e.target.matches?.('[data-change]')) e.target.blur();
    return;
  }
  if (e.key === 'Escape') return closeSheet();
  if (e.key === 'Tab') {
    const f = $$('button, input, select, textarea, [tabindex]:not([tabindex="-1"])', $('.sheet', sheetRoot)).filter((x) => !x.disabled && !x.hidden && x.offsetParent !== null);
    if (!f.length) return;
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
  }
});

/* Effet magnétique discret (pointeur fin) et retour visuel au toucher */
document.addEventListener('pointermove', (e) => {
  if (!finePointer.matches || reduceMotion.matches) return;
  const el = e.target.closest?.('[data-magnetic]');
  if (!el) return;
  const r = el.getBoundingClientRect();
  const ico = $('.ico', el);
  if (!ico) return;
  const dx = ((e.clientX - r.left) / r.width - 0.5) * 6;
  const dy = ((e.clientY - r.top) / r.height - 0.5) * 6;
  ico.style.setProperty('--mx', `${dx.toFixed(1)}px`);
  ico.style.setProperty('--my', `${dy.toFixed(1)}px`);
}, { passive: true });
document.addEventListener('pointerout', (e) => {
  const el = e.target.closest?.('[data-magnetic]');
  if (el && !el.contains(e.relatedTarget)) {
    const ico = $('.ico', el);
    ico?.style.removeProperty('--mx');
    ico?.style.removeProperty('--my');
  }
}, { passive: true });
document.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'mouse') return;
  const el = e.target.closest?.('.hov');
  if (!el) return;
  el.classList.add('pressed');
  setTimeout(() => el.classList.remove('pressed'), 380);
}, { passive: true });

window.addEventListener('hashchange', () => {
  closeSheet();
  render(true);
});
let rz;
window.addEventListener('resize', () => {
  clearTimeout(rz);
  rz = setTimeout(() => $$('[data-chart="money"]', view).forEach(mountMoneyChart), 150);
});
// Rafraîchit l'accueil quand on revient sur l'app (nouveau jour, nouvelle semaine)
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && !sheetRoot.classList.contains('open')) render(false);
});
// Données modifiées dans un autre onglet
window.addEventListener('storage', (e) => {
  if (e.key === C.STORAGE_KEY) {
    state = C.load();
    render(false);
  }
});

/* ================= Démarrage ================= */
if (!localStorage.getItem(C.STORAGE_KEY)) C.save(state);
renderNav();
render(true);
navigator.storage?.persist?.();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
