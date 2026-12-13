// core.js — modèle de données, persistance et calculs. Aucun accès au DOM :
// ce module est testable tel quel sous Node.

export const STORAGE_KEY = 'lifedash.v1';
export const SCHEMA_VERSION = 2;
export const CDI_DEADLINE = '2028-06-30';
export const CHECKLIST_START = '2027-01'; // mois 1 de la checklist CDI (18 mois → juin 2028)

/* ---------- Dates (toujours en heure locale, format ISO AAAA-MM-JJ) ---------- */
export const pad = (n) => String(n).padStart(2, '0');
export const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseISO = (s) => {
  const [y, m, d] = String(s).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
};
export const monthKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
export const addMonths = (mk, n) => {
  const [y, m] = mk.split('-').map(Number);
  const t = y * 12 + (m - 1) + n;
  return `${Math.floor(t / 12)}-${pad((t % 12) + 1)}`;
};
export const monthDiff = (a, b) => {
  const [ya, ma] = a.split('-').map(Number);
  const [yb, mb] = b.split('-').map(Number);
  return yb * 12 + mb - (ya * 12 + ma);
};
export const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const daysBetween = (a, b) => Math.round((startOfDay(b) - startOfDay(a)) / 86400000);
export const startOfWeek = (d) => {
  const s = startOfDay(d);
  s.setDate(s.getDate() - ((s.getDay() + 6) % 7)); // lundi
  return s;
};
export const addDays = (d, n) => {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
};
export const inWeek = (iso, now) => {
  if (!iso) return false;
  const d = parseISO(iso);
  const s = startOfWeek(now);
  return d >= s && d < addDays(s, 7);
};
export const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-5);
export const isNum = (v) => typeof v === 'number' && Number.isFinite(v);

/* ---------- État initial : seule donnée réelle fournie, 1 000 € au 11/12/2026 ---------- */
export function defaultState() {
  return {
    version: SCHEMA_VERSION,
    createdAt: new Date().toISOString(),
    settings: {
      name: 'Samuel',
      gradeTarget: 10,
      weekly: { rdv: 2, relances: 5, seances: 3, epargne: true, etudes: true },
    },
    career: { deals: [], rdv: [], followups: [], checklist: {} },
    studies: { blocks: [], subjects: [], grades: [], deadlines: [] },
    money: {
      baseline: { date: '2026-12-11', amount: 1000 },
      goal: 15000,
      deadline: '2028-08-31',
      planStart: '2027-01',
      monthlyTarget: 800,
      entries: [],
    },
    sport: {
      sessions: [],
      lifts: [],
      exercises: ['Squat', 'Développé couché', 'Soulevé de terre', 'Développé militaire', 'Tractions'],
    },
    // Branchements prévus, non codés : chaque entrée garde source: 'manual'.
    integrations: {
      hubspot: { enabled: false, note: 'Synchro deal sheet / RDV / relances prévue' },
      googleHealth: { enabled: false, note: 'Fitbit via Google Health API prévu' },
    },
  };
}

const isPlain = (o) => o && typeof o === 'object' && !Array.isArray(o);
function merge(def, obj) {
  if (!isPlain(obj)) return def;
  const out = { ...def };
  for (const k of Object.keys(obj)) {
    if (isPlain(def[k])) out[k] = merge(def[k], obj[k]);
    else if (Array.isArray(def[k])) out[k] = Array.isArray(obj[k]) ? obj[k] : def[k];
    else out[k] = obj[k];
  }
  return out;
}

export function load(storage = globalThis.localStorage) {
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    return migrate(merge(defaultState(), JSON.parse(raw)));
  } catch {
    return defaultState();
  }
}

export function save(state, storage = globalThis.localStorage) {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

/** Vérifie un fichier importé ; renvoie l'état fusionné ou lève une erreur lisible. */
export function parseImport(text) {
  let obj;
  try {
    obj = JSON.parse(text);
  } catch {
    throw new Error('Fichier illisible : JSON invalide.');
  }
  if (!isPlain(obj)) throw new Error('Format inattendu.');
  for (const k of ['career', 'studies', 'money', 'sport']) {
    if (!isPlain(obj[k])) throw new Error(`Section « ${k} » absente : ce n'est pas un export Life Dashboard.`);
  }
  return migrate(merge(defaultState(), obj));
}

/* ---------- Études ----------
 * Une matière = un bloc { id, name, mode, coef }.
 * Ses notes vivent dans studies.grades : { id, subjectId, kind: 'cc' | 'exam', label, value, weight, date }.
 * mode 'mixed' : 40 % CC + 60 % partiel (par défaut) ; mode 'cc' : 100 % contrôle continu.
 */
export const hasExam = (s) => s.mode !== 'cc';
const normName = (n) => String(n || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();

/** Version 1 → 2 : notes cc/exam rangées dans la matière deviennent des notes ; matières de même nom fusionnées. */
export function migrate(state) {
  const st = state.studies;
  st.grades ||= [];
  const byName = new Map();
  const keep = [];
  for (const s of st.subjects) {
    const legacy = [];
    if (isNum(s.cc)) legacy.push({ kind: 'cc', label: 'Contrôle continu', value: s.cc });
    if (isNum(s.exam)) legacy.push({ kind: 'exam', label: 'Partiel', value: s.exam });
    delete s.cc;
    delete s.exam;
    const key = normName(s.name);
    const target = byName.get(key);
    const owner = target || s;
    for (const g of legacy) st.grades.push({ id: uid(), subjectId: owner.id, weight: 1, date: (s.createdAt || '').slice(0, 10) || null, source: 'manual', ...g });
    if (target) {
      for (const g of st.grades) if (g.subjectId === s.id) g.subjectId = target.id;
      for (const d of st.deadlines) if (d.subjectId === s.id) d.subjectId = target.id;
      if (s.mode !== 'cc') target.mode = 'mixed'; // une des deux a un partiel : on le garde
    } else {
      byName.set(key, s);
      keep.push(s);
    }
  }
  st.subjects = keep;
  state.version = SCHEMA_VERSION;
  return state;
}

const wavg = (list) => {
  let a = 0;
  let w = 0;
  for (const g of list) {
    if (!isNum(g.value)) continue;
    const k = isNum(g.weight) && g.weight > 0 ? g.weight : 1;
    a += g.value * k;
    w += k;
  }
  return w ? a / w : null;
};

export const gradesOf = (state, s) => state.studies.grades.filter((g) => g.subjectId === s.id).sort((a, b) => (a.date || '').localeCompare(b.date || ''));

/** Moyenne de CC (pondérée par le coefficient de chaque note), partiel, moyenne de la matière. */
export function subjectStats(state, s) {
  const grades = gradesOf(state, s);
  const cc = grades.filter((g) => g.kind !== 'exam');
  const exam = hasExam(s) ? grades.filter((g) => g.kind === 'exam') : [];
  const ccAvg = wavg(cc);
  const examAvg = wavg(exam);
  const avg = !hasExam(s) ? ccAvg : ccAvg != null && examAvg != null ? 0.4 * ccAvg + 0.6 * examAvg : null;
  return { grades, cc, exam, ccAvg, examAvg, avg, ignored: hasExam(s) ? [] : grades.filter((g) => g.kind === 'exam') };
}

/** Note à viser au partiel = (objectif − 0,4 × CC) / 0,6 */
export function examTarget(state, s, target) {
  const st = subjectStats(state, s);
  if (!hasExam(s) || st.ccAvg == null || st.examAvg != null) return null;
  const value = (target - 0.4 * st.ccAvg) / 0.6;
  return { value, status: value > 20 ? 'impossible' : value <= 0 ? 'acquired' : 'needed' };
}

/**
 * general : matières dont la moyenne est définitive.
 * provisional : idem + matières en attente de partiel, comptées à leur moyenne de CC.
 */
export function studiesStats(state, subjects = state.studies.subjects) {
  let sum = 0, w = 0, psum = 0, pw = 0, pending = 0, complete = 0;
  for (const s of subjects) {
    const c = isNum(s.coef) && s.coef > 0 ? s.coef : 1;
    const st = subjectStats(state, s);
    if (st.avg != null) {
      sum += st.avg * c; w += c; psum += st.avg * c; pw += c; complete++;
    } else if (hasExam(s) && st.ccAvg != null) {
      psum += st.ccAvg * c; pw += c; pending++;
    }
  }
  return {
    general: w ? sum / w : null,
    provisional: pending && pw ? psum / pw : null,
    pending, complete, total: subjects.length, weight: w, provisionalWeight: pw,
    grades: state.studies.grades.length,
  };
}

/** Nombre de blocs dont la moyenne atteint l'objectif. */
export function blocksOnTarget(state) {
  return (state.studies.blocks || []).filter((b) => {
    const v = displayAverage(studiesStats(state, state.studies.subjects.filter((s) => s.blockId === b.id))).value;
    return v != null && v >= state.settings.gradeTarget;
  }).length;
}

/** Moyenne à afficher en tête : toute note saisie la fait bouger. */
export function displayAverage(st) {
  if (st.provisional != null) return { value: st.provisional, kind: 'provisional', final: st.general };
  return { value: st.general, kind: st.general == null ? 'none' : 'final', final: st.general };
}

/* ---------- Argent ---------- */
export const MONEY_SCENARIOS = [500, 600, 700, 800, 900, 1000, 1100, 1200];

export function moneyStats(state, now = new Date()) {
  const m = state.money;
  const baseMonth = m.baseline.date.slice(0, 7);
  const endMonth = m.deadline.slice(0, 7);
  const cur = monthKey(now);
  const entries = [...m.entries].sort((a, b) => a.month.localeCompare(b.month) || (a.date || '').localeCompare(b.date || ''));
  const saved = m.baseline.amount + entries.reduce((s, e) => s + (+e.amount || 0), 0);
  const cumAt = (mk) => m.baseline.amount + entries.filter((e) => e.month <= mk).reduce((s, e) => s + e.amount, 0);
  const monthAmount = (mk) => entries.filter((e) => e.month === mk).reduce((s, e) => s + e.amount, 0);
  const hasCur = entries.some((e) => e.month === cur);

  let firstLeft = hasCur ? addMonths(cur, 1) : cur;
  if (firstLeft < m.planStart) firstLeft = m.planStart;
  const monthsLeft = firstLeft > endMonth ? 0 : monthDiff(firstLeft, endMonth) + 1;
  const remaining = Math.max(0, m.goal - saved);
  const required = remaining <= 0 ? 0 : monthsLeft > 0 ? remaining / monthsLeft : Infinity;

  const planMonths = monthDiff(m.planStart, endMonth) + 1;
  const minMonthly = (m.goal - m.baseline.amount) / planMonths; // ≈ 700 €/mois

  // Écart à la trajectoire minimale, mesuré au dernier mois clos (ou au mois courant s'il est saisi)
  const checkMonth = hasCur ? cur : addMonths(cur, -1);
  let gapMin = 0;
  let gapTarget = 0;
  if (checkMonth >= m.planStart) {
    const elapsed = Math.min(monthDiff(m.planStart, checkMonth) + 1, planMonths);
    const actual = cumAt(checkMonth);
    gapMin = actual - (m.baseline.amount + minMonthly * elapsed);
    gapTarget = actual - (m.baseline.amount + m.monthlyTarget * elapsed);
  }
  const late = remaining > 0 && (gapMin < -0.5 || required > m.monthlyTarget + 0.5);

  const reachAt = (rate, amount = m.goal) => {
    const need = amount - saved;
    if (need <= 0) return null;
    if (!(rate > 0)) return null;
    return addMonths(firstLeft, Math.ceil(need / rate) - 1);
  };

  const scenarios = MONEY_SCENARIOS.map((rate) => {
    const final = saved + rate * monthsLeft;
    return { rate, final, reach: reachAt(rate), ok: final >= m.goal - 0.5 };
  });

  const lastMonth = entries.length ? (entries[entries.length - 1].month > cur ? entries[entries.length - 1].month : cur) : cur;
  const milestones = [0.25, 0.5, 0.75, 1].map((f) => {
    const value = m.goal * f;
    const reached = saved >= value - 0.001;
    let reachedMonth = null;
    if (reached) {
      for (let mk = baseMonth; mk <= lastMonth; mk = addMonths(mk, 1)) {
        if (cumAt(mk) >= value - 0.001) {
          reachedMonth = mk;
          break;
        }
      }
    }
    const projected = reached ? null : reachAt(m.monthlyTarget, value);
    return { value, reached, reachedMonth, projected, onTime: reached || (projected != null && projected <= endMonth) };
  });

  // Séries pour la courbe
  const realEnd = addMonths(firstLeft, -1) < baseMonth ? baseMonth : addMonths(firstLeft, -1);
  const real = [];
  for (let mk = baseMonth; mk <= realEnd; mk = addMonths(mk, 1)) real.push({ month: mk, value: cumAt(mk) });
  const projection = [{ month: realEnd, value: saved }];
  for (let i = 0; i < monthsLeft; i++) projection.push({ month: addMonths(firstLeft, i), value: saved + m.monthlyTarget * (i + 1) });

  return {
    saved, remaining, required, minMonthly, monthsLeft, firstLeft, planMonths,
    hasCur, monthDone: hasCur || cur < m.planStart, curMonth: cur, curAmount: monthAmount(cur), monthAmount,
    gapMin, gapTarget, late, progress: Math.min(1, saved / m.goal),
    projFinal: saved + m.monthlyTarget * monthsLeft, reachTarget: reachAt(m.monthlyTarget),
    scenarios, milestones, real, projection, baseMonth, endMonth, entries,
  };
}

/** Aperçu avant validation d'une mise de côté. */
export function previewSaving(state, month, amount, now = new Date()) {
  const next = structuredClone(state);
  next.money.entries.push({ id: 'preview', month, amount, date: toISO(now) });
  const before = moneyStats(state, now);
  const after = moneyStats(next, now);
  const crossed = after.milestones.filter((m, i) => m.reached && !before.milestones[i].reached).map((m) => m.value);
  return { before, after, crossed };
}

/* ---------- Carrière ---------- */
export const CDI_CHECKLIST = [
  {
    id: 'fondation', label: 'Fondation', range: 'Mois 1 à 4',
    items: [
      { id: 'f1', m: 1, label: 'Point hebdo avec le manager et objectifs chiffrés écrits' },
      { id: 'f2', m: 2, label: 'Maîtriser l’offre, les références et un pitch de 2 minutes' },
      { id: 'f3', m: 3, label: 'Cartographier 30 comptes cibles et leurs décideurs' },
      { id: 'f4', m: 3, label: 'Clarifier avec manager et RH les critères d’un CDI' },
      { id: 'f5', m: 4, label: 'Saisie hebdo tenue 8 semaines sans interruption' },
    ],
  },
  {
    id: 'dealsheet', label: 'Deal sheet', range: 'Mois 5 à 12',
    items: [
      { id: 'd1', m: 5, label: 'Premier RDV obtenu seul, de la prospection au rendez-vous' },
      { id: 'd2', m: 7, label: 'Contribution à une proposition commerciale, rôle documenté' },
      { id: 'd3', m: 9, label: 'Participation à une soutenance client' },
      { id: 'd4', m: 12, label: 'Premier deal gagné avec mon rôle clairement attribué' },
      { id: 'd5', m: 12, label: 'Deal sheet d’au moins 10 lignes qualifiées' },
    ],
  },
  {
    id: 'conversion', label: 'Conversion', range: 'Mois 13 à 18',
    items: [
      { id: 'c1', m: 13, label: 'Bilan écrit de la deal sheet partagé au manager' },
      { id: 'c2', m: 14, label: 'Sponsor interne identifié (associé ou directeur)' },
      { id: 'c3', m: 15, label: 'Discussion CDI ouverte formellement' },
      { id: 'c4', m: 16, label: 'Plan B prêt : 3 cabinets cibles, réseau activé' },
      { id: 'c5', m: 18, label: 'Proposition de CDI signée' },
    ],
  },
];

export const FAILURE_SIGNALS = [
  { id: 's1', label: 'Aucun RDV pris depuis 3 semaines', auto: true },
  { id: 's2', label: 'Relances en retard qui s’accumulent', auto: true },
  { id: 's3', label: 'Résultats invisibles pour le manager', auto: false },
  { id: 's4', label: 'Moyenne générale sous l’objectif', auto: true },
  { id: 's5', label: 'Pas de discussion CDI à 6 mois de l’échéance', auto: true },
];

export function checklistStats(state, now = new Date()) {
  const month = monthDiff(CHECKLIST_START, monthKey(now)) + 1; // 0 ou moins : pas commencé
  const done = state.career.checklist;
  const phases = CDI_CHECKLIST.map((p) => {
    const items = p.items.map((it) => ({ ...it, done: !!done[it.id], overdue: !done[it.id] && it.m < month, due: addMonths(CHECKLIST_START, it.m - 1) }));
    return { ...p, items, doneCount: items.filter((i) => i.done).length };
  });
  const all = phases.flatMap((p) => p.items);
  return { month, phases, done: all.filter((i) => i.done).length, total: all.length, overdue: all.filter((i) => i.overdue) };
}

export function failureSignals(state, now = new Date()) {
  const today = toISO(now);
  const rdv = state.career.rdv;
  const lastRdv = rdv.reduce((mx, r) => (r.date > mx ? r.date : mx), '');
  const ageDays = daysBetween(new Date(state.createdAt || now), now);
  const overdue = state.career.followups.filter((f) => !f.done && f.date < today).length;
  const avg = displayAverage(studiesStats(state)).value;
  const sixMonthsBefore = '2027-12-30';
  return FAILURE_SIGNALS.map((s) => {
    let status = 'ok';
    let detail = '';
    if (s.id === 's1') {
      if (!lastRdv) { status = ageDays >= 21 ? 'alert' : 'nodata'; detail = 'Aucun RDV saisi'; }
      else { const d = daysBetween(parseISO(lastRdv), now); status = d > 21 ? 'alert' : 'ok'; detail = d <= 0 ? 'Dernier RDV aujourd’hui' : `Dernier RDV il y a ${d} j`; }
    } else if (s.id === 's2') {
      status = overdue >= 3 ? 'alert' : overdue > 0 ? 'watch' : 'ok';
      detail = overdue ? `${overdue} en retard` : 'Aucune en retard';
    } else if (s.id === 's3') {
      status = state.career.checklist.s3 ? 'ok' : 'manual';
      detail = state.career.checklist.s3 ? 'Vérifié' : 'À vérifier avec le manager';
    } else if (s.id === 's4') {
      if (avg == null) { status = 'nodata'; detail = 'Pas encore de moyenne'; }
      else { status = avg < state.settings.gradeTarget ? 'alert' : 'ok'; detail = `Moyenne ${avg.toFixed(2).replace('.', ',')}`; }
    } else if (s.id === 's5') {
      const open = !!state.career.checklist.c3;
      status = open ? 'ok' : today >= sixMonthsBefore ? 'alert' : 'ok';
      detail = open ? 'Discussion ouverte' : `Échéance de vigilance : 30/12/2027`;
    }
    return { ...s, status, detail };
  });
}

export function careerStats(state, now = new Date()) {
  const today = toISO(now);
  const mk = monthKey(now);
  const { deals, rdv, followups } = state.career;
  return {
    rdvMonth: rdv.filter((r) => r.date?.startsWith(mk)).length,
    rdvWeek: rdv.filter((r) => inWeek(r.date, now)).length,
    followDoneWeek: followups.filter((f) => f.done && inWeek(f.doneDate, now)).length,
    overdue: followups.filter((f) => !f.done && f.date < today),
    dueToday: followups.filter((f) => !f.done && f.date === today),
    open: followups.filter((f) => !f.done),
    deals: deals.length,
    won: deals.filter((d) => d.result === 'Gagné').length,
  };
}

/* ---------- Sport ---------- */
export function sportStats(state, now = new Date()) {
  const { sessions, lifts } = state.sport;
  const week0 = startOfWeek(now);
  const weeks = [];
  for (let i = 7; i >= 0; i--) {
    const s = addDays(week0, -7 * i);
    const e = addDays(s, 7);
    weeks.push({ start: toISO(s), count: sessions.filter((x) => { const d = parseISO(x.date); return d >= s && d < e; }).length });
  }
  const byEx = {};
  for (const l of [...lifts].sort((a, b) => a.date.localeCompare(b.date))) (byEx[l.exercise] ||= []).push(l);
  const exercises = Object.entries(byEx).map(([name, list]) => {
    const last = list[list.length - 1];
    const prev = list.length > 1 ? list[list.length - 2] : null;
    const best = list.reduce((b, l) => (l.weight > b.weight ? l : b), list[0]);
    return { name, list, last, prev, best, delta: prev ? last.weight - prev.weight : null };
  }).sort((a, b) => b.last.date.localeCompare(a.last.date));
  return { week: weeks[weeks.length - 1].count, weeks, exercises, minutesWeek: sessions.filter((x) => inWeek(x.date, now)).reduce((s, x) => s + (x.duration || 0), 0) };
}

/* ---------- Accueil : objectifs hebdo et priorités ---------- */
export function weeklyGoals(state, now = new Date()) {
  const w = state.settings.weekly;
  const c = careerStats(state, now);
  const goals = [];
  if (w.rdv > 0) goals.push({ key: 'rdv', route: 'carriere', label: 'RDV pris', value: c.rdvWeek, target: w.rdv });
  if (w.relances > 0) goals.push({ key: 'relances', route: 'carriere', label: 'Relances faites', value: c.followDoneWeek, target: w.relances });
  if (w.seances > 0) goals.push({ key: 'seances', route: 'sport', label: 'Séances de sport', value: sportStats(state, now).week, target: w.seances });
  if (w.epargne) {
    const ms = moneyStats(state, now);
    goals.push({ key: 'epargne', route: 'argent', label: 'Mise de côté du mois', value: ms.monthDone ? 1 : 0, target: 1, bool: true });
  }
  if (w.etudes) {
    const due = state.studies.deadlines.filter((d) => inWeek(d.date, now));
    if (due.length) goals.push({ key: 'etudes', route: 'etudes', label: 'Échéances de la semaine', value: due.filter((d) => d.done).length, target: due.length });
  }
  for (const g of goals) g.met = g.value >= g.target;
  return { goals, met: goals.filter((g) => g.met).length, total: goals.length };
}

export function priorities(state, now = new Date()) {
  const out = [];
  const today = toISO(now);
  const c = careerStats(state, now);
  const plural = (n, s, p) => (n > 1 ? p : s);

  if (c.overdue.length) out.push({ route: 'carriere', score: 100, tone: 'late', title: `${c.overdue.length} ${plural(c.overdue.length, 'relance en retard', 'relances en retard')}`, detail: c.overdue.slice(0, 2).map((f) => f.account).join(' · ') });
  if (c.dueToday.length) out.push({ route: 'carriere', score: 80, title: `${c.dueToday.length} ${plural(c.dueToday.length, 'relance prévue', 'relances prévues')} aujourd’hui`, detail: c.dueToday.slice(0, 2).map((f) => f.account).join(' · ') });

  for (const d of state.studies.deadlines.filter((x) => !x.done)) {
    const n = daysBetween(now, parseISO(d.date));
    if (n < 0) out.push({ route: 'etudes', score: 98, tone: 'late', title: `${d.type} en retard : ${d.title}`, detail: `Échéance dépassée de ${-n} j` });
    else if (n <= 7) out.push({ route: 'etudes', score: n <= 2 ? 92 : 72 - n, title: `${d.type} : ${d.title}`, detail: n === 0 ? 'Aujourd’hui' : n === 1 ? 'Demain' : `Dans ${n} jours` });
  }

  const ms = moneyStats(state, now);
  if (ms.late) out.push({ route: 'argent', score: 85, tone: 'late', title: 'Épargne en retard sur le plan', detail: `Il faut désormais ${Math.ceil(ms.required)} €/mois` });
  else if (!ms.monthDone && ms.remaining > 0 && state.settings.weekly.epargne) {
    const day = now.getDate();
    out.push({ route: 'argent', score: day >= 20 ? 78 : 45, title: 'Mise de côté du mois à faire', detail: `Rythme cible ${state.money.monthlyTarget} €` });
  }

  const target = state.settings.weekly.seances;
  if (target > 0) {
    const left = target - sportStats(state, now).week;
    const daysLeft = 7 - ((now.getDay() + 6) % 7); // jours restants, aujourd'hui inclus
    if (left > 0) out.push({ route: 'sport', score: left >= daysLeft ? 76 : 40, tone: left > daysLeft ? 'late' : undefined, title: `${left} ${plural(left, 'séance', 'séances')} pour tenir la semaine`, detail: `${daysLeft} ${plural(daysLeft, 'jour restant', 'jours restants')}` });
  }

  for (const s of state.studies.subjects) {
    const t = examTarget(state, s, state.settings.gradeTarget);
    if (t?.status === 'impossible') out.push({ route: 'etudes', score: 66, tone: 'late', title: `${s.name} : objectif hors d’atteinte`, detail: 'Partiel requis au-delà de 20' });
  }

  const cl = checklistStats(state, now);
  if (cl.overdue.length) out.push({ route: 'carriere', score: 55, tone: 'late', title: `Checklist CDI : ${cl.overdue.length} ${plural(cl.overdue.length, 'étape en retard', 'étapes en retard')}`, detail: cl.overdue[0].label });

  const w = state.settings.weekly;
  const dow = (now.getDay() + 6) % 7;
  if (w.rdv > 0 && c.rdvWeek < w.rdv && dow >= 3) out.push({ route: 'carriere', score: 50, title: `${w.rdv - c.rdvWeek} RDV à décrocher cette semaine`, detail: `${c.rdvWeek} / ${w.rdv} pris` });

  return out.sort((a, b) => b.score - a.score).slice(0, 3);
}
