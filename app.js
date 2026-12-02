'use strict';
/* =====================================================================
   Reisekosten – Oberfläche (Etappe A: Erfassung und Einreichen)
   Anforderungen siehe Pflichtenheft Fassung 2 (F-, B-, P-Nummern)
   ===================================================================== */

/* ---------- Hilfsfunktionen ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const pad = n => String(n).padStart(2, '0');
const clone = o => JSON.parse(JSON.stringify(o));
const todayStr = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const SIG_KEY = 'reisekosten.unterschrift';

// Beträge werden in Cent gespeichert
function parseMoney(v) {
  let s = String(v ?? '').replace(/[€\s]/g, '');
  if (!s) return 0;
  if (/[+*/×÷x:()]|.-/i.test(s)) return calcMoney(s); // Rechenausdruck, z. B. „13,90+13,40+15,90“
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if ((s.match(/\./g) || []).length > 1) s = s.replace(/\./g, '');
  const n = Number(s);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : NaN;
}
// Taschenrechner: + − × ÷ und Klammern; Ergebnis in Cent (NaN bei Fehler oder negativ)
function calcMoney(expr) {
  const toks = String(expr).replace(/\s/g, '').replace(/[×xX]/g, '*').replace(/[÷:]/g, '/').replace(/[−–]/g, '-').match(/\d[\d.,]*|[-+*/()]|./g) || [];
  let i = 0;
  const num = t => { const c = parseMoney(t); return Number.isNaN(c) ? NaN : c / 100; };
  const atom = () => {
    const t = toks[i++];
    if (t === '(') { const v = sum(); if (toks[i++] !== ')') return NaN; return v; }
    if (t === '-') return -atom();
    return t && /^\d/.test(t) ? num(t) : NaN;
  };
  const prod = () => { let v = atom(); while (toks[i] === '*' || toks[i] === '/') { const o = toks[i++], w = atom(); v = o === '*' ? v * w : v / w; } return v; };
  const sum = () => { let v = prod(); while (toks[i] === '+' || toks[i] === '-') { const o = toks[i++], w = prod(); v = o === '+' ? v + w : v - w; } return v; };
  const v = sum();
  return i === toks.length && Number.isFinite(v) && v >= 0 ? Math.round(v * 100) : NaN;
}
function parseNum(v) {
  const s = String(v ?? '').replace(/\s/g, '').replace(',', '.');
  if (!s) return 0;
  const n = Number(s);
  return Number.isFinite(n) && n >= 0 ? n : NaN;
}
const money = c => ((c || 0) / 100).toLocaleString('de-DE', { style: 'currency', currency: 'EUR' });
const moneyIn = c => (c ? (c / 100).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '');
const numIn = n => (n ? String(n).replace('.', ',') : '');
const fmtDate = s => (s ? s.slice(0, 10).split('-').reverse().join('.') : '');
const fmtDT = s => (s ? fmtDate(s) + ' ' + s.slice(11, 16) : '');
const fmtTs = ts => new Date(ts).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const fmtSize = b => (b >= 1048576 ? (b / 1048576).toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB');

const { KA, isKm, isBew, betrag, projektOf, isAuslage, artName, zeitraum, sums, validate, inhalt, pruefsumme } = Calc; // Rechenregeln: calc.js
// Zeitraum zur Anzeige: Reise von Beginn bis Ende, Auslage aus den Belegdaten
function whenText(d) {
  const k = d.kopf;
  if (isAuslage(d)) { const z = zeitraum(d); return z ? fmtDate(z.von) + (z.bis !== z.von ? ' – ' + fmtDate(z.bis) : '') : 'ohne Beleg'; }
  return k.beginn ? fmtDate(k.beginn) + (k.ende && k.ende.slice(0, 10) !== k.beginn.slice(0, 10) ? ' – ' + fmtDate(k.ende) : '') : 'Datum offen';
}
const ZAHLUNG = { privat: 'privat', firmenkarte: 'Firmenkarte', bar: 'bar' };

/* ---------- Symbole ---------- */
const P = {
  plus: '<path d="M12 5v14M5 12h14"/>', back: '<path d="M15 6l-6 6 6 6"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>', file: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/>',
  clip: '<path d="M8 12.5l6.5-6.5a3 3 0 0 1 4.2 4.2L10 19a5 5 0 0 1-7-7l8-8"/>', warn: '<path d="M12 3l10 18H2z"/><path d="M12 10v4M12 17h.01"/>',
  check: '<path d="M5 12l5 5 9-10"/>', trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', pen: '<path d="M4 20h4L20 8l-4-4L4 16z"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17h.01"/>', lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  shield: '<path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/>', users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.2a6.5 6.5 0 0 1 3.5 5.8"/>',
  list: '<path d="M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'
};
const ic = n => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${P[n]}</svg>`;

/* ---------- Zustand der Oberfläche ---------- */
const UI = { ready: false, errors: null, pos: null, pendingRender: false };
const STATUS_CLASS = { 'Entwurf': 'st-draft', 'Zurückgewiesen': 'st-bad', 'Wird eingereicht': 'st-wait', 'Eingereicht': 'st-in', 'Geprüft': 'st-in', 'Freigegeben': 'st-ok', 'Ausgezahlt': 'st-ok', 'Storniert': 'st-bad', 'Wird verarbeitet': 'st-wait', 'Status ungültig': 'st-bad' };
const chip = s => `<span class="status ${STATUS_CLASS[s] || ''}">${esc(s)}</span>`;
const editable = d => d && (d.status === 'Entwurf' || d.status === 'Zurückgewiesen');

/* =====================================================================
   Ansichten
   ===================================================================== */
function route() { return (location.hash || '#/').slice(1).split('/').filter(Boolean); }

function render() {
  const v = $('#view');
  if (!UI.ready) { v.innerHTML = '<div class="page"><p class="muted">Lädt …</p></div>'; return; }
  const u = Data.user();
  $('#user-name').textContent = u?.name || '';
  $('#user-avatar').textContent = (u?.name || '?').split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase();
  const [r, id] = route();
  renderTabs(r);
  if (r === 'reise') {
    const d = Data.draft(id), c = !d && Data.claim(id);
    v.innerHTML = d ? tripView(d) : c ? Review.claimView(c)
      : Data.needsLogin() ? '<div class="page"><p>Die Anmeldung ist abgelaufen. Bitte oben rechts auf <b>Anmelden</b> klicken, dann erscheint die Abrechnung.</p></div>'
      : '<div class="page"><p>Diese Abrechnung gibt es auf diesem Gerät nicht (mehr). <a href="#/">Zur Übersicht</a></p></div>';
    if (c) Review.after(c);
  } else if (r === 'pruefung' || r === 'freigabe') v.innerHTML = Review.listView(r);
  else if (r === 'rollen') { v.innerHTML = Review.rolesView(); Review.loadRoles(); }
  else if (r === 'profil') v.innerHTML = profileView();
  else if (r === 'hilfe') v.innerHTML = helpView();
  else v.innerHTML = homeView();
  UI.pendingRender = false;
}
// Reiter für Prüfung, Freigabe und Rollen (nur wer eine Rolle hat)
function renderTabs(r) {
  const R = Data.roles(), nav = $('#tabs');
  const open = s => Data.inbox().filter(c => c.status === s && !Data.pendingFor(c).length).length;
  const tabs = [['', 'Meine Reisekosten', 'list', 0]];
  if (R.pruefung) tabs.push(['pruefung', 'Prüfung', 'shield', open('Eingereicht') + open('Freigegeben')]);
  if (R.freigabe) tabs.push(['freigabe', 'Freigabe', 'check', open('Geprüft')]);
  if (R.admin || R.pruefung) tabs.push(['rollen', 'Verwaltung', 'users', 0]); // Prüfung pflegt die Projektliste, Rollen nur der Administrator
  nav.hidden = tabs.length < 2;
  const cur = r === 'reise' ? UI.lastTab || '' : ['pruefung', 'freigabe', 'rollen'].includes(r) ? r : '';
  if (r !== 'reise') UI.lastTab = cur;
  nav.innerHTML = tabs.map(([k, l, i, n]) => `<a href="#/${k}" class="tab${k === cur ? ' on' : ''}">${ic(i)}<span>${l}</span>${n ? `<b class="cnt">${n}</b>` : ''}</a>`).join('');
}
// Neuaufbau nach Abgleich – nicht mitten in eine Eingabe hinein
function renderSoft() {
  const a = document.activeElement;
  if ($('#modal-root').childElementCount || (a && $('#view').contains(a) && /INPUT|TEXTAREA|SELECT/.test(a.tagName))) { UI.pendingRender = true; return; }
  render();
}
document.addEventListener('focusout', () => setTimeout(() => { if (UI.pendingRender) renderSoft(); }, 50));

const localBanner = () => Data.cloud
  ? (Data.problem() ? `<div class="banner bad">${ic('warn')}<div><b>Verbindung zu SharePoint gestört.</b> ${esc(Data.problem())} Ihre Eingaben bleiben auf diesem Gerät gespeichert.</div></div>` : '')
  : `<div class="banner info">${ic('help')}<div><b>Lokaler Testbetrieb.</b> Ohne Microsoft-365-Anbindung bleiben alle Daten nur auf diesem Gerät. Einreichen, Prüfung und Freigabe werden mit denselben Regeln nachgebildet wie später im Flow; Sie haben hier alle Rollen. Für das Vier-Augen-Prinzip vor der Freigabe unter <a href="#/profil">Profil</a> einen anderen Namen eintragen.</div></div>`;

function tripCard(d, { who = false } = {}) {
  const k = d.kopf, s = sums(d), busy = Data.pendingFor(d).length;
  const aus = isAuslage(d);
  const meta = [d.nr, who ? d.erstellerName : '', aus ? 'Auslage' : k.ort, whenText(d)].filter(Boolean).join(' · ');
  return `<a class="trip" href="#/reise/${esc(d.id)}">
    <div class="trip-main"><div class="trip-title">${esc(k.zweck || (aus ? 'Auslage ohne Zweck' : 'Ohne Reisezweck'))}</div>
      <div class="muted">${esc(meta)} · ${d.positionen.length} Position${d.positionen.length === 1 ? '' : 'en'}</div></div>
    <div class="trip-side"><b>${money(s.auszahlung)}</b>${busy ? chip('Wird verarbeitet') : chip(Data.valid(d) ? d.status : 'Status ungültig')}</div></a>`;
}
function homeView() {
  const drafts = Data.drafts(), claims = Data.claims(), card = d => tripCard(d);
  return `<div class="page">
    ${localBanner()}
    <div class="page-head"><h1>Meine Reisekosten</h1><span class="head-btns"><button class="btn ghost" data-action="new-auslage" title="Einzelne Ausgabe ohne Dienstreise, z. B. Material, Porto, Parkschein vor Ort">${ic('plus')} AUSLAGE</button>
      <button class="btn primary" data-action="new">${ic('plus')} NEUE REISE</button></span></div>
    <div class="home-tools"><button class="btn ghost small" data-action="import-pick">${ic('file')} Fahrten aus Excel übernehmen</button>
      <button class="link small" data-action="import-template">Excel-Vorlage für Fahrten herunterladen</button></div>
    ${drafts.length ? `<h2 class="sec">In Bearbeitung <span class="muted small">(zwischengespeichert, noch nicht eingereicht)</span></h2><div class="trips">${drafts.map(d => card(d)).join('')}</div>` : ''}
    ${claims.length ? `<h2 class="sec">Eingereicht</h2><div class="trips">${claims.map(c => card(c)).join('')}</div>` : ''}
    ${!drafts.length && !claims.length ? `<div class="empty"><p><b>Noch keine Reise erfasst.</b></p><p class="muted">Mit „Neue Reise“ anlegen, Kosten mit Beleg erfassen und zum Schluss unterschreiben und einreichen. Einzelne Ausgaben ohne Dienstreise (z. B. Material, Porto) über „Auslage“.</p></div>` : ''}
    <p class="foot"><a href="#/hilfe">${ic('help')} Hilfe</a></p>
  </div>`;
}

function field(label, key, value, { type = 'text', err, list, ph = '', mode, wide, proj } = {}) {
  return `<label class="fld${wide ? ' wide' : ''}${err ? ' err' : ''}"><span>${label}</span>
    <input type="${type}" data-k="${key}" value="${esc(value)}" placeholder="${esc(ph)}"${list ? ` list="${list}"` : ''}${mode ? ` inputmode="${mode}"` : ''} autocomplete="off">${proj ? projNameHTML(value) : ''}</label>`;
}
// Projekte: Auswahlliste mit Nummer und Bezeichnung; unter dem Feld die Bezeichnung des gewählten Projekts
const projNameHTML = v => `<small class="proj-name">${esc(Data.projektName(v))}</small>`;
const projLabel = v => { const n = Data.projektName(v); return v ? (n ? `${v} – ${n}` : v) : ''; };
// Projektauswahl als echte Liste (Nummer – Bezeichnung); ein Wert außerhalb der Liste bleibt sichtbar. Ohne Liste: freies Feld
function projField(attr, value, { err, dis = '' } = {}) {
  const list = Data.master().kostenstellen, v = String(value || '').trim();
  if (!list.length) return `<label class="fld${err ? ' err' : ''}"><span>Projekt / Kostenstelle</span><input ${attr} data-alt="${esc(v)}" value="${esc(v)}" placeholder="Projekt oder Kostenstelle" autocomplete="off"${dis}></label>`;
  const opt = x => `<option value="${esc(x)}"${x === v ? ' selected' : ''}>${esc(projLabel(x))}</option>`;
  return `<label class="fld${err ? ' err' : ''}"><span>Projekt / Kostenstelle</span><select ${attr} data-alt="${esc(v)}"${dis}><option value=""${v ? '' : ' selected'}>– bitte wählen –</option>
    ${v && !list.includes(v) ? `<option value="${esc(v)}" selected>${esc(v)} (nicht in der Projektliste)</option>` : ''}${list.map(opt).join('')}</select></label>`;
}
function updateProjName(el) { const s = el.closest('.fld')?.querySelector('.proj-name'); if (s) s.textContent = Data.projektName(el.value); }

// Datum + Uhrzeit: volle Stunden und Minuten in 5-Minuten-Schritten (Wert „JJJJ-MM-TTTHH:MM“)
function dtField(label, key, value, err) {
  const m = String(value || '').match(/^(\d{4}-\d{2}-\d{2})(?:T(\d{2})?:?(\d{2})?)?/) || [];
  const [, d = '', h = '', mi = ''] = m;
  const mins = ['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55'];
  if (mi && !mins.includes(mi)) mins.push(mi); // ältere Eingabe mit krummer Minute bleibt sichtbar
  const opt = (v, cur) => `<option value="${v}"${v === cur ? ' selected' : ''}>${v || '--'}</option>`;
  return `<div class="fld${err ? ' err' : ''}"><span>${label}</span><div class="dt-row">
    <input type="date" data-dt="${key}" data-part="d" value="${esc(d)}" aria-label="${label}: Datum">
    <select data-dt="${key}" data-part="h" aria-label="${label}: Stunde">${['', ...Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'))].map(v => opt(v, h)).join('')}</select>
    <span class="dt-sep">:</span>
    <select data-dt="${key}" data-part="m" aria-label="${label}: Minute">${mins.sort().map(v => opt(v, mi || '00')).join('')}</select>
    <span class="dt-uhr">Uhr</span></div></div>`;
}
function tripView(d) {
  const k = d.kopf, ro = !editable(d), errs = UI.errors?.id === d.id ? UI.errors.keys : new Set();
  const E = key => errs.has(key);
  const aus = isAuslage(d), title = aus ? 'Auslage' : 'Reise';
  const artSeg = `<div class="fld wide"><span>Art der Abrechnung</span><div class="seg">
      <button type="button" class="${aus ? '' : 'on'}" data-action="set-art" data-art="reise">Dienstreise</button>
      <button type="button" class="${aus ? 'on' : ''}" data-action="set-art" data-art="auslage">Auslage ohne Reise</button></div></div>`;
  const head = ro
    ? `<div class="card"><div class="card-head">${title}</div><div class="card-body">${readHead(d)}</div></div>`
    : `<div class="card"><div class="card-head">${title}</div><div class="card-body grid">
      ${artSeg}
      ${aus ? `${field('Wofür?', 'zweck', k.zweck, { err: E('zweck'), ph: 'z. B. Material für Baustelle Uniper', wide: true })}
      ${projField('data-k="kostenstelle"', k.kostenstelle, { err: E('kostenstelle') })}
      <p class="muted small wide" style="margin:0">Ohne Reiseziel, Beginn und Ende – Datum und Ort stehen bei den Belegen. Für Dienstreisen bitte „Dienstreise“ wählen.</p>`
    : `${field('Reisezweck', 'zweck', k.zweck, { err: E('zweck'), ph: 'z. B. Baubesprechung Neubau Uniper', wide: true })}
      ${projField('data-k="kostenstelle"', k.kostenstelle, { err: E('kostenstelle') })}
      ${field('Erhaltener Vorschuss (€)', 'vorschuss', moneyIn(k.vorschuss), { mode: 'decimal', ph: '0,00' })}
      ${field('Reiseziel (Ort)', 'ort', k.ort, { err: E('ort') })}
      ${field('Land', 'land', k.land, { err: E('land'), list: 'dl-land' })}
      ${dtField('Beginn', 'beginn', k.beginn, E('beginn'))}
      ${dtField('Ende', 'ende', k.ende, E('ende'))}`}
      <datalist id="dl-land">${['Deutschland', 'Österreich', 'Schweiz', 'Niederlande', 'Belgien', 'Luxemburg', 'Frankreich', 'Dänemark', 'Polen', 'Italien', 'Spanien', 'Vereinigtes Königreich'].map(x => `<option value="${x}">`).join('')}</datalist>
    </div></div>`;
  const rows = d.positionen.map((p, i) => posRow(d, p, i, errs.has('p:' + p.id), ro)).join('');
  const hint = (d.hinweis ? `<div class="banner bad">${ic('warn')}<div>${esc(d.hinweis)}</div></div>` : '')
    + (d.status === 'Zurückgewiesen' && d.rueckweisung ? `<div class="banner bad">${ic('warn')}<div><b>Zurückgewiesen${d.nr ? ' (' + esc(d.nr) + ')' : ''}:</b> ${esc(d.rueckweisung)}<br><span class="small">Bitte korrigieren und erneut unterschreiben und einreichen. Hinweise der Prüfung stehen bei den Positionen.</span></div></div>` : '')
    + (d.status === 'Wird eingereicht' ? `<div class="banner wait">${ic('lock')}<div><b>Wird eingereicht.</b> Die Abrechnung ist unterschrieben und gesperrt. Die Übernahme dauert meist ein bis fünf Minuten; danach erscheint sie mit Abrechnungsnummer.</div></div>` : '');
  return `<div class="page narrow">
    <div class="page-head"><a class="back" href="#/">${ic('back')} Übersicht</a>${pdfBtn(d)}</div>
    <div class="page-head"><h1 id="trip-title">${esc(k.zweck || (aus ? 'Neue Auslage' : 'Neue Reise'))}</h1>${chip(d.status)}</div>
    ${Data.cloud ? localBanner() : ''}${hint}
    ${UI.errors?.id === d.id ? `<div class="banner bad">${ic('warn')}<div>Vor dem Einreichen fehlen noch Angaben – die Felder sind rot markiert.</div></div>` : ''}
    ${head}
    <div class="card${E('positionen') ? ' err-card' : ''}"><div class="card-head">Kostenpositionen<span class="grow"></span>
      ${ro ? '' : `<button class="btn ghost small" data-action="bulk-pick" title="Mehrere Belege auf einmal: je Beleg eine Position (z. B. Monatsrechnungen eines Abos)">${ic('file')} Mehrere Belege</button>
        <button class="btn primary small" data-action="add-pos">${ic('plus')} Position</button>`}</div>
      ${UI.bulk?.id === d.id ? `<div class="banner wait bulk-run"><span class="spinner"></span><div>Belege werden gelesen: <b>${UI.bulk.done} von ${UI.bulk.total}</b> … Jeder Beleg wird eine eigene Position.</div></div>` : ''}
      <div class="pos-list">${rows || `<p class="muted pad">Noch keine Position. ${ro ? '' : 'Mit „+ Position“ Kosten erfassen – oder Belege einfach hierher ziehen. Mehrere Belege auf einmal (z. B. 10 Monatsrechnungen) über „Mehrere Belege“: je Beleg eine Position.'}</p>`}</div></div>
    <div class="card"><div class="card-head">Summen</div><div class="card-body" id="sums">${sumsHTML(d)}</div></div>
    ${ro ? '' : `<div class="actions">
      <button class="btn danger-ghost" data-action="del-draft">${ic('trash')} Entwurf löschen</button><span class="grow"></span>
      <span class="muted save-hint">Wird automatisch gespeichert</span>
      <button class="btn primary big" data-action="submit">${ic('pen')} UNTERSCHREIBEN UND EINREICHEN</button></div>`}
  </div>`;
}
// PDF der Abrechnung in jedem Status (E-01/E-02)
const pdfBtn = d => `<button class="btn ghost small" data-action="pdf" data-id="${esc(d.id)}" title="Abrechnung mit Belegen als PDF speichern">${ic('file')} PDF</button>`;
function readHead(d) {
  const k = d.kopf;
  const row = (l, v) => `<div class="rd"><span>${l}</span><b>${esc(v || '–')}</b></div>`;
  if (isAuslage(d)) return `<div class="rd-grid">${row('Art', artName(d))}${row('Wofür', k.zweck)}${row('Projekt / Kostenstelle', projLabel(k.kostenstelle))}
    ${row('Belegdatum', whenText(d))}${k.vorschuss ? row('Vorschuss', money(k.vorschuss)) : ''}</div>`;
  return `<div class="rd-grid">${row('Art', artName(d))}${row('Reisezweck', k.zweck)}${row('Projekt / Kostenstelle', projLabel(k.kostenstelle))}${row('Reiseziel', [k.ort, k.land].filter(Boolean).join(', '))}
    ${row('Beginn', fmtDT(k.beginn))}${row('Ende', fmtDT(k.ende))}${row('Vorschuss', money(k.vorschuss))}</div>`;
}
function posRow(d, p, i, err, ro) {
  const ka = KA(p.kostenart);
  const sub = isKm(p) ? `${esc(p.strecke || '')} · ${numIn(p.km)} km × ${money(p.kmSatz)}`
    : isBew(p) ? esc([p.bewirtung?.anlass, p.bemerkung].filter(Boolean).join(' · ')) : esc(p.bemerkung || '');
  const dig = p.belege.filter(b => b.digital).length;
  const bel = isKm(p) ? '' : p.belege.length ? `<span class="belcount">${ic('clip')}${p.belege.length}${dig ? ` · ${dig === p.belege.length ? 'digital' : dig + ' digital'}` : ''}</span>`
    : p.eigenbeleg ? '<span class="belcount eigen">Eigenbeleg</span>' : `<span class="belcount miss">${ic('warn')}kein Beleg</span>`;
  const proj = projektOf(d, p), projNote = proj && proj !== String(d.kopf.kostenstelle || '').trim() ? `<span class="pos-sub">Projekt: ${esc(projLabel(proj))}</span>` : '';
  const eigen = p.eigenbeleg && ro ? `<span class="pos-note warn">Eigenbeleg: ${esc(p.eigenbelegGrund || '')}</span>` : ''; // B-06: in der Prüfung sichtbar
  const note = (d.pruefung?.[p.id]?.kommentar ? `<span class="pos-note">Prüfung: ${esc(d.pruefung[p.id].kommentar)}</span>` : '')
    + (p.pruefen && !ro ? '<span class="pos-note warn">Aus mehreren Belegen angelegt – bitte öffnen, prüfen und speichern</span>' : '');
  return `<button class="pos-row${err ? ' err' : ''}" data-action="${ro ? 'view-pos' : 'edit-pos'}" data-id="${esc(p.id)}">
    <span class="pos-n">${i + 1}</span>
    <span class="pos-main"><b>${esc(ka.name)}</b> <span class="muted">${fmtDate(p.datum)}</span>${sub ? `<span class="pos-sub">${sub}</span>` : ''}${projNote}${eigen}${note}</span>
    <span class="pos-side"><b>${money(betrag(p))}</b><span class="muted small">${isKm(p) ? 'Kilometergeld' : esc(ZAHLUNG[p.zahlungsart] || '')}</span>${bel}</span></button>`;
}
function sumsHTML(d) {
  const s = sums(d);
  return `<table class="sums">
    <tr><td>Auslagen gesamt</td><td>${money(s.auslagen)}</td></tr>
    ${s.firmenkarte ? `<tr class="muted"><td>davon mit Firmenkarte bezahlt (wird nicht erstattet)</td><td>− ${money(s.firmenkarte)}</td></tr>` : ''}
    ${s.steuer ? `<tr class="muted"><td>darin enthaltene Umsatzsteuer (herausgerechnet)</td><td>${money(s.steuer)}</td></tr>` : ''}
    <tr><td>Kilometergeld</td><td>${money(s.km)}</td></tr>
    ${s.vorschuss ? `<tr><td>Erhaltener Vorschuss</td><td>− ${money(s.vorschuss)}</td></tr>` : ''}
    <tr class="total"><td>${s.auszahlung < 0 ? 'Rückzahlung an die Firma' : 'Auszahlungsbetrag'}</td><td>${money(Math.abs(s.auszahlung))}</td></tr></table>`;
}

function profileView() {
  const u = Data.user(), sig = localStorage.getItem(SIG_KEY);
  return `<div class="page narrow">
    <div class="page-head"><a class="back" href="#/">${ic('back')} Übersicht</a></div>
    <div class="page-head"><h1>Profil</h1></div>
    <div class="card"><div class="card-head">Benutzer</div><div class="card-body">
      ${Data.cloud ? `<p style="margin-top:0"><b>${esc(u?.name)}</b><br><span class="muted">${esc(u?.mail)}</span></p>
        <p class="muted">${esc(Data.statusText())}</p>
        <div class="row"><button class="btn ghost small" data-action="sync">Jetzt abgleichen</button><button class="btn ghost small" data-action="logout">Abmelden</button></div>`
      : `<label class="fld"><span>Name (Testbetrieb)</span><input data-action-input="local-name" value="${esc(u?.name)}"></label>`}
    </div></div>
    <div class="card"><div class="card-head">Hinterlegte Unterschrift</div><div class="card-body">
      <p class="muted" style="margin-top:0">Wird beim Einreichen als Unterschrift angeboten (P-01). Sie liegt nur auf diesem Gerät.</p>
      ${sig ? `<img class="sig-img" src="${sig}" alt="Hinterlegte Unterschrift">` : '<p>Keine Unterschrift hinterlegt.</p>'}
      <div class="row"><button class="btn ghost small" data-action="sig-draw">${ic('pen')} Unterschrift zeichnen</button>
        <button class="btn ghost small" data-action="sig-upload">${ic('file')} Bild hochladen (JPEG, PNG)</button>
        ${sig ? `<button class="btn danger-ghost small" data-action="sig-del">${ic('trash')} Entfernen</button>` : ''}</div>
    </div></div>
    <div class="card"><div class="card-head">Belegerkennung</div><div class="card-body">
      <label class="check" style="margin:0"><input type="checkbox" data-action-input="ocr-toggle"${Ocr.enabled() ? ' checked' : ''}> Belege automatisch auslesen (Kostenart, Betrag, Datum, Umsatzsteuer)</label>
      <p class="muted small" style="margin-bottom:0">Die Erkennung läuft auf diesem Gerät; Belege werden dafür nicht verschickt. Beim ersten Foto lädt sie einmalig einige Megabyte. Auf langsamen Geräten kann sie hier abgeschaltet werden.</p>
    </div></div>
    ${Teams.cardHTML()}
    <div class="card"><div class="card-head">Version ${esc(APP_VERSION)}</div><div class="card-body">
      ${APP_CHANGES.map(c => `<p style="margin:0 0 4px"><b>${esc(c.v)}</b> <span class="muted">(${esc(c.d)})</span></p><ul class="changes">${c.items.map(i => `<li>${esc(i)}</li>`).join('')}</ul>`).join('')}
    </div></div>
  </div>`;
}

function helpView() {
  return `<div class="page narrow">
    <div class="page-head"><a class="back" href="#/">${ic('back')} Übersicht</a></div>
    <div class="page-head"><h1>Hilfe</h1></div>
    <div class="card"><div class="card-body help">
      <h3>So rechnen Sie eine Reise ab</h3>
      <ol><li><b>Neue Reise</b> antippen und Reisezweck, Projekt, Ziel sowie Beginn und Ende eintragen.</li>
        <li>Für jede Ausgabe <b>+ Position</b>: am schnellsten zuerst den Beleg fotografieren – die App liest Kostenart, Betrag, Datum und Umsatzsteuer aus. Werte prüfen, speichern.</li>
        <li>Baustellenfahrten eines Monats: Startseite → <b>Excel-Vorlage für Fahrten herunterladen</b>, im Laufe des Monats je Fahrt eine Zeile mit Projekt ausfüllen, am Monatsende <b>Fahrten aus Excel übernehmen</b>.</li>
        <li>Fahrten mit dem eigenen Pkw als <b>Privat-Pkw (Kilometer)</b> erfassen – der Betrag wird aus den Kilometern berechnet, ein Beleg ist nicht nötig.</li>
        <li>Zum Schluss <b>Unterschreiben und einreichen</b>. Die App prüft vorher, ob alle Pflichtangaben vorhanden sind.</li></ol>
      <h3>Mehrere Abrechnungen, Belege sammeln</h3>
      <p>Sie können beliebig viele Abrechnungen gleichzeitig offen haben; alles wird zwischengespeichert, bis Sie einreichen. Belege über einen Zeitraum sammeln: z. B. eine Auslage „Belege Oktober“ anlegen und Belege dort erfassen. Gehört ein Beleg später zu einer Reise oder einem anderen Projekt, die Position öffnen → <b>Verschieben …</b> → Ziel wählen oder eine neue Abrechnung anlegen. Belege wandern mit.</p>
      <h3>Einzelne Ausgabe ohne Dienstreise</h3>
      <p>Material, Porto, ein Parkschein vor Ort und Ähnliches: Startseite → <b>Auslage</b>. Es genügen „Wofür?“ und das Projekt; Reiseziel, Beginn und Ende entfallen, Datum und Ort stehen beim Beleg. Belege, Unterschrift, Prüfung und Freigabe laufen wie bei einer Reise.</p>
      <h3>Gut zu wissen</h3>
      <ul><li>Alles wird automatisch gespeichert. Sie können am Smartphone anfangen und am PC weitermachen.</li>
        <li>Belege: PDF, JPG, PNG oder HEIC, höchstens 10 MB. Große Fotos verkleinert die App selbst.</li>
        <li>Beleg verloren? Bei der Position „Eigenbeleg“ ankreuzen und begründen.</li>
        <li>Rechnung nur digital erhalten (z. B. PDF per E-Mail)? Beim Beleg „digitales Original“ ankreuzen – dann wird kein Papier im Büro erwartet. Bei PDF-Dateien ist das vorbelegt.</li>
        <li>Der Betrag ist immer der Bruttobetrag laut Beleg. Die Umsatzsteuer ist darin enthalten; die App rechnet sie für die Buchhaltung heraus.</li>
        <li>Restaurant oder Hotel mit zwei Steuersätzen (Speisen 7 %, Getränke 19 %): Umsatzsteuersatz „gemischt“ wählen und den Anteil zu 7 % sowie ein Trinkgeld eintragen – den Rest rechnet die App zu 19 %. Steht auf dem Beleg eine Steuertabelle, übernimmt die Belegerkennung die Aufteilung selbst.</li>
        <li>Gehört eine Ausgabe zu einem anderen Projekt als die Reise, bei der Position das Projekt ändern.</li>
        <li>Bewirtungen brauchen Anlass, Teilnehmer und Ort.</li>
        <li>Mit Firmenkarte bezahlte Beträge werden mit abgerechnet, aber nicht an Sie ausgezahlt.</li>
        <li>Nach dem Einreichen kann die Abrechnung nicht mehr geändert werden. Die Originalbelege bitte im Büro abgeben.</li></ul>
    </div></div></div>`;
}

/* =====================================================================
   Position erfassen (Dialog)
   ===================================================================== */
function blankPos(d) {
  const last = d.positionen[d.positionen.length - 1];
  return {
    id: uid(), datum: last?.datum || (d.kopf.beginn || '').slice(0, 10) || todayStr(), kostenart: '', brutto: 0, ust: 19, zahlungsart: 'privat', bemerkung: '',
    km: 0, kmSatz: 0, strecke: '', projekt: last?.projekt || d.kopf.kostenstelle || '', bewirtung: { anlass: '', teilnehmer: '', ort: '' }, eigenbeleg: false, eigenbelegGrund: '', belege: []
  };
}
function openPos(d, p, ro = false) {
  const isNew = !p;
  const w = clone(p || blankPos(d));
  w.bewirtung = w.bewirtung || { anlass: '', teilnehmer: '', ort: '' };
  if (!ro && isBew(w) && !w.bewirtung.anlass) w.bewirtung.anlass = d.kopf.zweck || ''; // „Wofür?“ ist der Anlass
  if (w.projekt === undefined) w.projekt = d.kopf.kostenstelle || '';
  const teil = sz => w.ustSplit?.find(t => t.satz === sz)?.brutto || 0;
  UI.pos = {
    draftId: d.id, p: w, isNew, ro, added: [], removed: [], busy: 0, ocr: null, touched: {},
    mixed: !!w.ustSplit?.length, raw: { brutto: moneyIn(w.brutto), km: numIn(w.km), s7: moneyIn(teil(7)), s0: moneyIn(teil(0)) }
  };
  renderPos();
  if (isNew) setTimeout(() => $('.ka-grid button')?.focus(), 50);
}
// Gemischter Beleg: Anteil 7 % und Trinkgeld (ohne USt) eingeben, der Rest zählt zu 19 %
function mixParts(s) {
  const b = parseMoney(s.raw.brutto), a7 = parseMoney(s.raw.s7) || 0, a0 = parseMoney(s.raw.s0) || 0;
  return { b, a7, a0, a19: (Number.isNaN(b) ? 0 : b) - a7 - a0 };
}
// Umsatzsteuer ist im Bruttobetrag enthalten und wird herausgerechnet
function ustText(p, raw) {
  const net = (g, s) => Math.round(g / (1 + s / 100));
  const s = UI.pos;
  if (s?.mixed) {
    const m = mixParts(s);
    if (Number.isNaN(m.b) || !m.b) return '';
    if (m.a19 < 0) return 'Die Anteile sind größer als der Betrag – bitte prüfen.';
    const tax = [[7, m.a7], [19, m.a19]].filter(([, g]) => g > 0).map(([z, g]) => `${money(g - net(g, z))} zu ${z} %`);
    return `darin Umsatzsteuer ${tax.join(' und ') || '0,00 €'}${m.a0 ? `; ${money(m.a0)} ohne Umsatzsteuer` : ''}`;
  }
  const b = parseMoney(raw), z = Number(p.ust) || 0;
  if (Number.isNaN(b) || !b) return '';
  return z ? `darin ${money(b - net(b, z))} Umsatzsteuer (${z} %), netto ${money(net(b, z))}` : 'ohne Umsatzsteuer';
}
function mixHTML(s, dis) {
  if (!s.mixed) return '';
  const m = mixParts(s);
  const field = (f, label) => `<div class="fld"><span>${label}</span><div class="with-calc"><input data-p="${f}" value="${esc(s.raw[f])}" inputmode="decimal" placeholder="0,00"${dis}>
    ${dis ? '' : `<button type="button" class="btn ghost small" data-action="calc-open" data-f="${f}" title="Taschenrechner">${CALC_IC} Rechner</button>`}</div></div>`;
  return `<div class="sub-card mix"><div class="sub-title">Aufteilung nach Steuersatz</div><div class="grid">
    ${field('s7', 'davon zu 7 % (z. B. Speisen, Übernachtung)')}
    ${field('s0', 'davon ohne Umsatzsteuer (z. B. Trinkgeld, Parkentgelt)')}
    <div class="fld wide"><span>Rest zu 19 % (z. B. Getränke, Frühstück)</span><div class="calc" id="mix-19">${money(Math.max(0, m.a19))}</div></div></div>
    ${s.calc && !dis ? calcHTML(s) : ''}</div>`;
}
// Taschenrechner für die Anteile; erkannte Einzelpositionen vom Beleg lassen sich antippen
const CALC_IC = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h2M14 12h2M8 16h2M14 16h2"/></svg>';
const CALC_LABEL = { s7: 'Anteil zu 7 %', s0: 'Trinkgeld' };
function calcHTML(s) {
  const c = s.calc, r = calcMoney(c.expr || '0');
  const keys = ['7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '−', '0', ',', '⌫', '+', 'C', '(', ')'];
  return `<div class="calc-box" role="group" aria-label="Rechner">
    <div class="calc-head"><b>Rechner – ${CALC_LABEL[c.f]}</b><button type="button" class="icon-btn" data-action="calc-close" aria-label="Rechner schließen">${ic('x')}</button></div>
    <input class="calc-expr" data-calc value="${esc(c.expr)}" inputmode="decimal" placeholder="z. B. 13,90+13,40" autocomplete="off">
    <div class="calc-res" id="calc-res">= ${Number.isNaN(r) ? '…' : money(r)}</div>
    ${s.ocrItems?.length ? `<div class="calc-items"><span>Positionen vom Beleg antippen:</span>${s.ocrItems.map((it, i) => `<button type="button" class="chip${c.used?.includes(i) ? ' on' : ''}" data-action="calc-item" data-i="${i}">${esc(it.text)} <b>${moneyIn(it.brutto)}</b></button>`).join('')}</div>` : ''}
    <div class="calc-keys">${keys.map(k => `<button type="button" data-action="calc-key" data-k="${k}">${k}</button>`).join('')}
      <button type="button" class="btn primary" data-action="calc-ok"${Number.isNaN(r) ? ' disabled' : ''}>Übernehmen</button></div>
  </div>`;
}
function calcSet(expr) {
  const s = UI.pos; s.calc.expr = expr;
  const inp = $('.calc-expr'); if (inp && inp.value !== expr) inp.value = expr;
  const r = calcMoney(expr || '0');
  if ($('#calc-res')) $('#calc-res').textContent = '= ' + (Number.isNaN(r) ? '…' : money(r));
  const ok = $('[data-action="calc-ok"]'); if (ok) ok.disabled = Number.isNaN(r);
}
function belegeHTML(p, ro, s) {
  return `<div class="belege">
    ${p.belege.map(b => `<div class="bel"><button type="button" class="bel-open" data-action="bel-open" data-id="${esc(b.id)}" title="${esc(b.name)}">
      ${b.thumb ? `<img src="${b.thumb}" alt="">` : `<span class="bel-ic">${ic('file')}<small>${b.type === 'application/pdf' ? 'PDF' : 'Bild'}</small></span>`}</button>
      <span class="bel-name">${esc(b.name)} · ${fmtSize(b.size)}</span>
      ${ro ? (b.digital ? '<span class="bel-tag">digitales Original</span>' : '<span class="bel-tag paper">Papierbeleg</span>')
        : `<label class="bel-dig" title="Ankreuzen, wenn es keinen Papierbeleg gibt (z. B. Rechnung per E-Mail)"><input type="checkbox" data-dig="${esc(b.id)}"${b.digital ? ' checked' : ''}> digitales Original</label>
        <button type="button" class="bel-del" data-action="bel-del" data-id="${esc(b.id)}" aria-label="Beleg entfernen">${ic('x')}</button>`}</div>`).join('')}
    ${s.busy ? `<div class="bel busy"><span class="spinner"></span><span class="bel-name">wird verarbeitet …</span></div>` : ''}
    ${ro ? '' : `<button type="button" class="bel-add" data-action="bel-camera">${ic('camera')}<span>Foto aufnehmen</span></button>
      <button type="button" class="bel-add" data-action="bel-file">${ic('file')}<span>Datei wählen</span></button>
      <span class="drop-hint">oder Belege (Foto, PDF) hierher ziehen</span>`}
  </div>`;
}
function ocrHTML(s) {
  const o = s.ocr;
  if (!o) return '';
  if (o.state === 'run') return `<div class="ocr run"><span class="spinner"></span><div>Beleg wird gelesen …${o.first ? ' Beim ersten Mal lädt die Erkennung einmalig einige Megabyte.' : ''}</div></div>`;
  if (o.state === 'err') return `<div class="ocr bad">${ic('warn')}<div>Beleg konnte nicht gelesen werden: ${esc(o.msg)}</div></div>`;
  const f = o.found, parts = [];
  if (f.kostenart) parts.push(KA(f.kostenart).name);
  if (f.brutto) parts.push(money(f.brutto));
  if (f.datum) parts.push(fmtDate(f.datum));
  if (f.split) parts.push(f.split.map(t => `${money(t.brutto)} ${t.satz ? 'zu ' + t.satz + ' %' : 'ohne USt'}`).join(' + '));
  else if (f.ust != null) parts.push(f.ust + ' % USt');
  if (f.aussteller) parts.push(f.aussteller);
  if (f.ort) parts.push(f.ort);
  return `<div class="ocr ok">${ic('check')}<div>${parts.length ? 'Aus dem Beleg übernommen: <b>' + esc(parts.join(' · ')) + '</b>. Bitte prüfen.' : 'Auf dem Beleg wurden keine Angaben erkannt – bitte von Hand eintragen.'}
    <button type="button" class="link" data-action="ocr-run">erneut lesen</button>
    ${f.mixed ? '<br><b>Bitte ergänzen:</b> Der Beleg enthält 7 % und 19 % Umsatzsteuer. Unten bei „Aufteilung nach Steuersatz“ den Anteil zu 7 % (und ggf. das Trinkgeld) eintragen – mit „Rechner“ lassen sich die Positionen vom Beleg zusammenzählen.' : ''}</div></div>`;
}
function renderPos() {
  const s = UI.pos, p = s.p, ro = s.ro, ka = p.kostenart ? KA(p.kostenart) : null;
  const dis = ro ? ' disabled' : '';
  const inp = (label, f, val, extra = '') => `<label class="fld"><span>${label}</span><input data-p="${f}" value="${esc(val)}"${extra}${dis}></label>`;
  const kas = Data.master().kostenarten.filter(k => k.aktiv !== false || k.key === p.kostenart);
  const projekt = projField('data-p="projekt"', p.projekt, { dis });
  let body = '';
  // Neue Position ohne Kostenart: zuerst den Beleg erfassen, die App liest Kostenart, Betrag und Datum aus (B-12)
  if (!ka && !ro && Ocr.enabled()) body += `<div class="quick"><div class="quick-t">${ic('camera')}<span><b>Am schnellsten:</b> zuerst den Beleg fotografieren oder die Datei wählen – die App liest Kostenart, Betrag und Datum aus.</span></div>
    ${belegeHTML(p, ro, s)}${ocrHTML(s)}</div>`;
  // Kostenart: Tastenfeld zur Auswahl, danach eingeklappt (wenige Bedienschritte, N-08)
  body += ka && !s.pickKa
    ? `<div class="fld"><span>Kostenart</span><div class="ka-chosen"><b>${esc(ka.name)}</b>${ro ? '' : '<button type="button" class="link" data-action="pos-ka-change">ändern</button>'}</div></div>`
    : `<div class="fld"><span>Kostenart${!ro && !ka ? ' – oder ohne Beleg direkt wählen' : ''}</span><div class="ka-grid">${kas.map(k => `<button type="button" class="ka${k.key === p.kostenart ? ' on' : ''}" data-action="pos-ka" data-key="${esc(k.key)}"${dis}>${esc(k.name)}</button>`).join('')}</div></div>`;
  if (ka) {
    if (ka.art === 'km') {
      const satz = ro ? p.kmSatz : Data.kmSatz(p.datum), km = parseNum(s.raw.km);
      body += `<div class="grid">${inp('Strecke (von – nach)', 'strecke', p.strecke, ' placeholder="z. B. Düsseldorf – Essen und zurück"')}
        ${inp('Kilometer', 'km', s.raw.km, ' inputmode="decimal" placeholder="0"')}
        ${inp('Datum', 'datum', p.datum, ' type="date"')}
        <div class="fld"><span>Kilometergeld</span><div class="calc" id="km-calc">${Number.isNaN(km) ? 'Kilometer ungültig' : `${numIn(km) || 0} km × ${money(satz)} = <b>${money(Math.round(km * satz))}</b>`}</div></div>
        ${projekt}</div>`;
    } else {
      body += `<div class="grid">${inp('Betrag brutto (€)', 'brutto', s.raw.brutto, ' inputmode="decimal" placeholder="0,00" class="big-in"')}
        ${inp('Datum', 'datum', p.datum, ' type="date"')}</div>
        <p class="calc-line" id="ust-calc">${ustText(p, s.raw.brutto)}</p>
        <div class="fld"><span>Belege</span>${belegeHTML(p, ro, s)}</div>${ocrHTML(s)}
        <label class="check"><input type="checkbox" data-p="eigenbeleg"${p.eigenbeleg ? ' checked' : ''}${dis}> Eigenbeleg – der Originalbeleg ist verloren gegangen</label>
        ${p.eigenbeleg ? `<label class="fld"><span>Begründung für den Eigenbeleg</span><textarea data-p="eigenbelegGrund" rows="2"${dis}>${esc(p.eigenbelegGrund)}</textarea></label>` : ''}
        <div class="grid"><label class="fld"><span>Umsatzsteuersatz</span><select data-p="ust"${dis}>${[19, 7, 0].map(v => `<option value="${v}"${!s.mixed && Number(p.ust) === v ? ' selected' : ''}>${v} %</option>`).join('')}
          <option value="mix"${s.mixed ? ' selected' : ''}>gemischt (7 % / 19 % / ohne USt)</option></select></label>
        <div class="fld"><span>Zahlungsart</span><div class="seg">${Object.entries(ZAHLUNG).map(([k, l]) => `<button type="button" class="${p.zahlungsart === k ? 'on' : ''}" data-action="pos-pay" data-key="${k}"${dis}>${l}</button>`).join('')}</div></div>
        ${projekt}</div>${mixHTML(s, dis)}`;
      if (ka.art === 'bewirtung') body += `<div class="sub-card"><div class="sub-title">Bewirtung (Pflichtangaben)</div><div class="grid">
        ${inp('Anlass', 'bew.anlass', p.bewirtung.anlass)}${inp('Ort der Bewirtung', 'bew.ort', p.bewirtung.ort, ' placeholder="Name und Ort des Lokals"')}
        <label class="fld wide"><span>Teilnehmer (Name, Firma)</span><textarea data-p="bew.teilnehmer" rows="3"${dis}>${esc(p.bewirtung.teilnehmer)}</textarea></label></div></div>`;
    }
    body += `<label class="fld" style="margin-top:12px"><span>Bemerkung</span><input data-p="bemerkung" value="${esc(p.bemerkung)}"${dis}></label>`;
  }
  const scroll = $('.modal-body')?.scrollTop || 0;
  $('#modal-root').innerHTML = `<div class="modal-back"><div class="modal sheet" role="dialog" aria-label="Position">
    <div class="modal-head"><h2>${ro ? 'Position' : s.isNew ? 'Neue Position' : 'Position bearbeiten'}</h2><button class="icon-btn" data-action="pos-cancel" aria-label="Schließen">${ic('x')}</button></div>
    <div class="modal-body">${body}</div>
    <div class="modal-foot">${ro ? '<span class="grow"></span><button class="btn ghost" data-action="pos-cancel">Schließen</button>'
      : `${s.isNew ? '' : `<button class="btn danger-ghost" data-action="pos-delete">${ic('trash')} Löschen</button>`}
      <button class="btn ghost" data-action="pos-move" title="Position mit Belegen in eine andere Abrechnung verschieben"${s.busy || !p.kostenart ? ' disabled' : ''}>Verschieben …</button><span class="grow"></span>
      <button class="btn ghost" data-action="pos-cancel">Abbrechen</button><button class="btn primary" data-action="pos-save"${s.busy || !p.kostenart ? ' disabled' : ''}>Speichern</button>`}</div>
  </div></div>`;
  $('.modal-body').scrollTop = scroll;
}
function posInput(el) {
  const s = UI.pos, p = s.p, f = el.dataset.p;
  if (f === 'eigenbeleg') { p.eigenbeleg = el.checked; renderPos(); return; }
  if (f === 'brutto' || f === 'km' || f === 's7' || f === 's0') {
    s.raw[f] = el.value;
    if (f === 'km') { const km = parseNum(el.value), satz = Data.kmSatz(p.datum); $('#km-calc').innerHTML = Number.isNaN(km) ? 'Kilometer ungültig' : `${numIn(km) || 0} km × ${money(satz)} = <b>${money(Math.round(km * satz))}</b>`; }
    else {
      if ($('#ust-calc')) $('#ust-calc').textContent = ustText(p, s.raw.brutto);
      if ($('#mix-19')) $('#mix-19').textContent = money(Math.max(0, mixParts(s).a19));
    }
    return;
  }
  if (f === 'ust') { // „gemischt“ blendet die Aufteilung ein
    s.touched.ust = true; s.ocrUst = undefined;
    s.mixed = el.value === 'mix';
    if (!s.mixed) p.ust = Number(el.value);
    renderPos(); return;
  }
  if (f.startsWith('bew.')) { p.bewirtung[f.slice(4)] = el.value; return; }
  if (f === 'projekt') updateProjName(el);
  p[f] = f === 'ust' ? Number(el.value) : el.value;
  if (f === 'datum' || f === 'ust') s.touched[f] = true; // von Hand gesetzt: Belegerkennung überschreibt das nicht
  if (f === 'ust' && $('#ust-calc')) $('#ust-calc').textContent = ustText(p, s.raw.brutto);
  if (f === 'datum' && isKm(p)) posInput($('[data-p="km"]'));
}
/* Stapel: mehrere Belege → je Beleg eine Position, Werte aus der Belegerkennung (z. B. Monatsrechnungen eines Abos) */
function fillFromOcr(d, p, f) {
  const k = f.kostenart ? KA(f.kostenart) : null;
  if (k && k.art !== 'km') { p.kostenart = k.key; p.ust = k.ust; }
  if (f.brutto) p.brutto = f.brutto;
  if (f.datum) p.datum = f.datum;
  if (f.ust != null) p.ust = f.ust;
  if (f.split?.length > 1 && f.split.reduce((s, t) => s + t.brutto, 0) === p.brutto) { p.ustSplit = f.split.map(t => ({ satz: t.satz, brutto: t.brutto })); p.ust = 19; }
  p.bemerkung = [f.aussteller, f.ort].filter(Boolean).join(', ');
  if (isBew(p)) p.bewirtung.ort = p.bemerkung;
}
async function bulkAdd(d, files) {
  if (!editable(d) || !files.length || UI.bulk) return;
  const known = new Set([...Data.drafts(), ...Data.claims()].flatMap(x => x.positionen.flatMap(p => p.belege.map(b => b.sha256))));
  const fallback = Data.master().kostenarten.find(k => k.key === 'sonstiges' && k.aktiv !== false)?.key || '';
  const neu = [], fehler = []; let doppelt = 0;
  UI.bulk = { id: d.id, total: files.length, done: 0 }; render();
  for (const f of files) {
    try {
      const r = await Media.prepare(f), id = uid();
      await Media.put(id, r.blob);
      if (known.has(r.sha256)) doppelt++;
      known.add(r.sha256);
      const p = blankPos(d);
      p.belege = [{ id, name: r.name, type: r.type, size: r.size, sha256: r.sha256, thumb: r.thumb, uploaded: false, digital: r.type === 'application/pdf' }];
      p.pruefen = true; // aus dem Stapel: bis zum ersten Speichern als „bitte prüfen“ markiert
      if (Ocr.enabled()) { try { fillFromOcr(d, p, await Ocr.recognize(r.blob)); } catch { /* ohne Erkennung weiter */ } }
      if (!p.kostenart) p.kostenart = fallback;
      neu.push(p);
    } catch (e) { fehler.push(`${f.name}: ${e.message}`); }
    UI.bulk.done++; renderSoft();
  }
  neu.sort((a, b) => String(a.datum).localeCompare(String(b.datum)));
  d.positionen.push(...neu);
  UI.bulk = null;
  Data.touch(d); render();
  toast(`${neu.length} Position${neu.length === 1 ? '' : 'en'} angelegt – bitte jede kurz prüfen (Betrag, Datum, Kostenart).`
    + (doppelt ? ` Hinweis: ${doppelt} Beleg${doppelt === 1 ? ' ist' : 'e sind'} bereits erfasst.` : '')
    + (fehler.length ? ` Nicht übernommen: ${fehler.join('; ')}` : ''), 9000);
}
async function addFiles(files) {
  const s = UI.pos;
  if (!s) return;
  const all = [...Data.drafts(), ...Data.claims()].flatMap(d => d.positionen.flatMap(p => p.belege.map(b => ({ b, d }))));
  let neu = null;
  for (const f of files) {
    s.busy++; renderPos();
    try {
      const r = await Media.prepare(f), id = uid();
      await Media.put(id, r.blob);
      const dup = all.find(x => x.b.sha256 === r.sha256) || s.p.belege.find(b => b.sha256 === r.sha256);
      // PDF kommt meist per E-Mail: dann ist die Datei selbst das Original (kein Papierbeleg)
      neu = { id, name: r.name, type: r.type, size: r.size, sha256: r.sha256, thumb: r.thumb, uploaded: false, digital: r.type === 'application/pdf' };
      s.p.belege.push(neu);
      s.added.push(id);
      if (dup) toast(`Hinweis: Diese Datei ist bereits als Beleg erfasst${dup.d ? ` (Reise „${dup.d.kopf.zweck || 'ohne Zweck'}“)` : ''}. Bitte prüfen, ob sie doppelt abgerechnet wird.`, 7000); // B-10
      else if (r.converted) toast(`Foto verkleinert auf ${fmtSize(r.size)}.`);
    } catch (e) { toast(e.message, 8000); }
    finally { if (UI.pos === s) { s.busy--; renderPos(); } }
  }
  // Belegerkennung, solange noch kein Betrag eingetragen ist
  if (neu && UI.pos === s && Ocr.enabled() && !parseMoney(s.raw.brutto)) runOcr(neu, false);
}
async function runOcr(b, force) {
  const s = UI.pos;
  if (!s || !b) return;
  const d = Data.draft(s.draftId) || Data.claim(s.draftId);
  s.ocr = { state: 'run', first: !Ocr.ready() && b.type !== 'application/pdf' };
  renderPos();
  try {
    const blob = (await Media.get(b.id).catch(() => null)) || (d && await Data.fileOf(d, b));
    if (!blob) throw new Error('Datei nicht gefunden.');
    const f = await Ocr.recognize(blob);
    if (UI.pos !== s) return;
    const p = s.p, used = {};
    if (f.kostenart && (!p.kostenart || force)) { const k = KA(f.kostenart); if (k.art !== 'km') { p.kostenart = k.key; p.ust = k.ust; used.kostenart = k.key; } }
    if (f.brutto && (!parseMoney(s.raw.brutto) || force)) { s.raw.brutto = moneyIn(f.brutto); used.brutto = f.brutto; }
    if (f.datum && (!s.touched.datum || force)) { p.datum = f.datum; used.datum = f.datum; }
    if (f.ust != null && (!s.touched.ust || force)) { p.ust = f.ust; used.ust = f.ust; s.ocrUst = f.ust; } // bleibt erhalten, wenn danach die Kostenart gewählt wird
    if (f.ort) used.ort = f.ort;
    const wer = [f.aussteller, f.ort].filter(Boolean).join(', ');
    if (wer && (!p.bemerkung || force)) { p.bemerkung = wer; if (f.aussteller) used.aussteller = f.aussteller; }
    if (f.ort && d && editable(d) && !isAuslage(d) && !String(d.kopf.ort || '').trim()) { d.kopf.ort = f.ort; Data.touch(d); } // Reiseziel noch leer
    // Aufteilung nach Steuersätzen (z. B. Speisen 7 %, Getränke 19 %, Trinkgeld ohne USt)
    if (!s.touched.ust || force) {
      const teil = sz => f.split?.find(t => t.satz === sz)?.brutto || 0;
      if (f.split) { s.mixed = true; s.raw.s7 = moneyIn(teil(7)); s.raw.s0 = moneyIn(teil(0)); used.split = f.split; }
      else if (f.mixed) { s.mixed = true; s.raw.s7 = ''; s.raw.s0 = ''; used.mixed = true; }
      else if (f.ust != null) s.mixed = false;
      else if (isBew(p)) s.mixed = true; // Bewirtung ohne erkennbaren Satz: Aufteilung anbieten
    }
    if (isBew(p) && (!p.bewirtung.ort || p.bewirtung.ort === d?.kopf.ort || force)) p.bewirtung.ort = [f.aussteller, f.ort || d?.kopf.ort].filter(Boolean).join(', ');
    if (isBew(p) && !p.bewirtung.anlass) p.bewirtung.anlass = d?.kopf.zweck || ''; // „Wofür?“ ist der Anlass
    s.ocrBew = [f.aussteller, f.ort].filter(Boolean).join(', '); // falls Bewirtung erst danach gewählt wird
    s.ocrItems = f.items || []; // Einzelpositionen für den Rechner
    s.ocr = { state: 'ok', found: used };
  } catch (e) {
    if (UI.pos === s) s.ocr = { state: 'err', msg: e.message };
  }
  if (UI.pos === s) renderPos();
}
function closePos() { $('#modal-root').innerHTML = ''; UI.pos = null; if (UI.pendingRender) render(); }
function savePos() { if (applyPos()) { closePos(); render(); } }
// Kostenstelle der Positionen → Hauptblatt: wenn dort noch keine steht (erste aus den Positionen), oder wenn alle Positionen
// gemeinsam auf eine andere gewechselt sind; eine abweichende Kostenstelle einzelner Positionen ändert das Hauptblatt nicht
function kopfProjekt(d, vorher = '') {
  const alle = [...new Set(d.positionen.map(p => String(p.projekt || '').trim()).filter(Boolean))];
  const kopf = String(d.kopf.kostenstelle || '').trim();
  if (!alle.length) return;
  if (!kopf) d.kopf.kostenstelle = alle[0];
  else if (vorher && kopf === vorher && alle.length === 1) d.kopf.kostenstelle = alle[0];
}
// Eingaben der geöffneten Position prüfen und in den Entwurf übernehmen; liefert { d, p } oder null
function applyPos() {
  const s = UI.pos, d = Data.draft(s.draftId), p = s.p;
  if (!d || s.busy) return null;
  p.projekt = String(p.projekt || '').trim() || String(d.kopf.kostenstelle || '').trim();
  if (isKm(p)) {
    const km = parseNum(s.raw.km);
    if (Number.isNaN(km)) return toast('Bitte die Kilometer als Zahl eintragen.');
    Object.assign(p, { km, kmSatz: Data.kmSatz(p.datum), zahlungsart: 'privat', ust: 0, eigenbeleg: false, eigenbelegGrund: '' });
    for (const b of p.belege) s.removed.push(b);
    p.belege = []; p.brutto = betrag(p);
  } else {
    const c = parseMoney(s.raw.brutto);
    if (Number.isNaN(c)) return toast('Bitte den Betrag als Zahl eintragen, z. B. 12,50.');
    Object.assign(p, { brutto: c, km: 0, kmSatz: 0, strecke: '' });
    delete p.ustSplit;
    if (s.mixed) {
      const m = mixParts(s);
      if (Number.isNaN(parseMoney(s.raw.s7)) || Number.isNaN(parseMoney(s.raw.s0))) return toast('Bitte die Anteile als Zahl eintragen, z. B. 59,10.');
      if (m.a19 < 0) return toast('Die Anteile zu 7 % und das Trinkgeld sind zusammen größer als der Betrag.');
      const parts = [{ satz: 7, brutto: m.a7 }, { satz: 19, brutto: m.a19 }, { satz: 0, brutto: m.a0 }].filter(t => t.brutto > 0);
      if (parts.length > 1) { p.ustSplit = parts; p.ust = 19; }
      else p.ust = parts[0]?.satz ?? 19; // nur ein Satz übrig: normale Position
    }
  }
  if (!isBew(p)) p.bewirtung = { anlass: '', teilnehmer: '', ort: '' };
  delete p.pruefen; // vom Mitarbeiter geprüft
  const i = d.positionen.findIndex(x => x.id === p.id);
  // Anlass der Bewirtung → „Wofür?“/Reisezweck: nur wenn dort noch nichts steht oder der bisherige Anlass dieser Position
  const anlass = String(p.bewirtung.anlass || '').trim(), zweck = String(d.kopf.zweck || '').trim();
  if (anlass && (!zweck || zweck === String(d.positionen[i]?.bewirtung?.anlass || '').trim())) d.kopf.zweck = anlass;
  const projVorher = i >= 0 ? String(d.positionen[i].projekt || '').trim() : '';
  if (i >= 0) d.positionen[i] = p; else d.positionen.push(p);
  kopfProjekt(d, projVorher);
  dropFiles(d, s.removed); s.removed = [];
  Data.touch(d);
  return { d, p };
}
/* Position mit Belegen in eine andere (oder neue) Abrechnung verschieben – z. B. aus einer Belegsammlung */
async function movePos(src, p, dst) {
  const belege = [];
  for (const b of p.belege) {
    const blob = await Data.fileOf(src, b); // liegt danach auf dem Gerät und wird mit der Ziel-Abrechnung hochgeladen
    if (!blob) throw new Error(`Beleg „${b.name}“ ist nicht verfügbar (offline?). Bitte später erneut versuchen.`);
    belege.push({ ...b, uploaded: false, datei: undefined });
  }
  for (const b of p.belege) if (b.uploaded && b.datei) (src.removed = src.removed || []).push(b.datei); // Anlage an der alten Abrechnung entfernen
  const projAlt = String(src.kopf.kostenstelle || '').trim();
  const q = { ...clone(p), belege };
  if (!q.projekt || q.projekt === projAlt) q.projekt = String(dst.kopf.kostenstelle || '').trim() || q.projekt; // Projekt der Ziel-Abrechnung übernehmen
  src.positionen = src.positionen.filter(x => x.id !== p.id);
  dst.positionen.push(q);
  Data.touch(src); Data.touch(dst);
}
const draftTitle = d => d.kopf.zweck || (isAuslage(d) ? 'Auslage ohne Zweck' : 'Reise ohne Zweck');
// Auswahl in eigenem Fenster (wie ask); liefert den gewählten Wert oder null
function choose(title, items) {
  return new Promise(done => {
    const w = document.createElement('div');
    w.className = 'modal-back ask-back';
    w.innerHTML = `<div class="modal ask" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="modal-body"><p><b>${esc(title)}</b></p>
      <div class="choose-list">${items.map((it, i) => `<button type="button" class="choose-item" data-i="${i}"><b>${esc(it.label)}</b>${it.sub ? `<span class="muted small">${esc(it.sub)}</span>` : ''}</button>`).join('')}</div></div>
      <div class="modal-foot"><span class="grow"></span><button class="btn ghost" data-i="-1">Abbrechen</button></div></div>`;
    const end = v => { w.remove(); document.removeEventListener('keydown', key, true); done(v); };
    const key = e => { if (e.key === 'Escape') { e.stopPropagation(); end(null); } };
    w.addEventListener('click', e => { e.stopPropagation(); const b = e.target.closest('[data-i]'); if (b) end(b.dataset.i === '-1' ? null : items[Number(b.dataset.i)].value); else if (e.target === w) end(null); });
    document.addEventListener('keydown', key, true);
    document.body.appendChild(w);
  });
}
function dropFiles(d, belege) {
  for (const b of belege) {
    if (b.uploaded && b.datei) (d.removed = d.removed || []).push(b.datei);
    Media.del(b.id).catch(() => {});
  }
}

/* ---------- Belegvorschau (B-05) ---------- */
let previewUrl = null, previewBlob = null;
// Datei speichern: Download; in Teams zusätzlich in neuem Fenster öffnen (Teams lässt Downloads aus Apps nicht immer zu)
function saveFile(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  if (Data.inTeams?.()) setTimeout(() => window.open(url, '_blank'), 300);
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
async function preview(b, d) {
  const box = document.createElement('div');
  box.className = 'preview';
  box.innerHTML = `<div class="preview-bar"><span class="grow">${esc(b.name)}</span><span class="pv-dl"></span><button class="icon-btn" data-action="preview-close" aria-label="Schließen">${ic('x')}</button></div><div class="preview-body"><span class="spinner"></span></div>`;
  document.body.appendChild(box);
  try {
    const blob = (await Media.get(b.id).catch(() => null)) || (d && await Data.fileOf(d, b));
    if (!blob) throw new Error('Die Datei ist auf diesem Gerät nicht vorhanden.');
    if (!box.isConnected) return;
    previewUrl = URL.createObjectURL(blob);
    previewBlob = { blob, name: b.name };
    const spUrl = Data.fileUrl?.(d, b);
    $('.pv-dl', box).innerHTML = `<button type="button" class="btn small pv-btn" data-action="preview-save">${ic('file')} Datei speichern</button>
      ${spUrl ? `<a class="btn small pv-btn" href="${esc(spUrl)}" target="_blank" rel="noopener" title="Originaldatei aus SharePoint im Browser öffnen – dort speichern oder drucken">In SharePoint öffnen</a>` : ''}`;
    const body = $('.preview-body', box);
    if (b.type !== 'application/pdf' && blob.type !== 'application/pdf') { body.innerHTML = `<img src="${previewUrl}" alt="${esc(b.name)}">`; return; }
    // PDF selbst zeichnen (pdf.js): Teams sperrt den eingebauten PDF-Betrachter in eingebetteten Apps
    const doc = await Ocr.pdfDoc(blob);
    body.innerHTML = '<div class="pdf-pages"></div>'; body.classList.add('pdf');
    const pages = $('.pdf-pages', body), width = Math.min(body.clientWidth - 24, 1000);
    for (let n = 1; n <= doc.numPages && box.isConnected; n++) {
      const page = await doc.getPage(n), base = page.getViewport({ scale: 1 });
      const scale = width / base.width, ratio = Math.min(2, window.devicePixelRatio || 1), vp = page.getViewport({ scale: scale * ratio });
      const c = document.createElement('canvas');
      c.width = Math.round(vp.width); c.height = Math.round(vp.height);
      c.style.width = Math.round(vp.width / ratio) + 'px';
      c.setAttribute('aria-label', `${b.name}, Seite ${n} von ${doc.numPages}`);
      pages.appendChild(c);
      await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
    }
  } catch (e) { $('.preview-body', box).innerHTML = `<p>${esc(e.message)}</p>`; }
}
function closePreview() { $('.preview')?.remove(); if (previewUrl) URL.revokeObjectURL(previewUrl); previewUrl = null; previewBlob = null; }

/* =====================================================================
   Einreichen mit Unterschrift (F-11, P-01)
   ===================================================================== */
function startSubmit(d) {
  const errs = validate(d);
  if (errs.length) {
    UI.errors = { id: d.id, keys: new Set(errs.map(e => e.key)) };
    render();
    $('#modal-root').innerHTML = `<div class="modal-back"><div class="modal" role="dialog">
      <div class="modal-head"><h2>Noch nicht vollständig</h2><button class="icon-btn" data-action="modal-close">${ic('x')}</button></div>
      <div class="modal-body"><p style="margin-top:0">Bitte vor dem Einreichen ergänzen:</p><ul class="errlist">
        ${errs.map(e => `<li><button class="link" data-action="goto-err" data-key="${esc(e.key)}" data-pos="${esc(e.pos || '')}">${esc(e.msg)}</button></li>`).join('')}</ul></div>
      <div class="modal-foot"><span class="grow"></span><button class="btn primary" data-action="modal-close">Zur Abrechnung</button></div></div></div>`;
    return;
  }
  UI.errors = null;
  signSubmit(d);
}
let pad_ = null, signJob = null;
// Unterschriftsdialog für Ersteller, Prüfung und Freigabe (P-01, P-04)
function openSign({ title, d, confirm, note = '', button, extra = '', run }) {
  signJob = run;
  const s = sums(d), stored = localStorage.getItem(SIG_KEY), mode = stored ? 'stored' : 'draw';
  $('#modal-root').innerHTML = `<div class="modal-back"><div class="modal" role="dialog" aria-label="${esc(title)}">
    <div class="modal-head"><h2>${esc(title)}</h2><button class="icon-btn" data-action="modal-close">${ic('x')}</button></div>
    <div class="modal-body">
      <div class="sum-box"><div><b>${esc(d.nr ? d.nr + ' · ' : '')}${esc(d.kopf.zweck)}</b><br><span class="muted">${esc(d.erstellerName ? d.erstellerName + ' · ' : '')}${isAuslage(d) ? 'Auslage · ' + esc(whenText(d)) : `${fmtDT(d.kopf.beginn)} – ${fmtDT(d.kopf.ende)}`} · ${d.positionen.length} Positionen</span></div>
        <div class="sum-amt"><span class="muted small">${s.auszahlung < 0 ? 'Rückzahlung' : 'Auszahlung'}</span><b>${money(Math.abs(s.auszahlung))}</b></div></div>
      ${extra}
      ${stored ? `<div class="seg sig-mode"><button type="button" class="on" data-action="sig-mode" data-mode="stored">Hinterlegte Unterschrift</button><button type="button" data-action="sig-mode" data-mode="draw">Hier unterschreiben</button></div>` : ''}
      <div id="sig-stored"${mode === 'stored' ? '' : ' hidden'}>${stored ? `<img class="sig-img" src="${stored}" alt="Hinterlegte Unterschrift">` : ''}</div>
      <div id="sig-draw"${mode === 'draw' ? '' : ' hidden'}><div class="sig-wrap"><canvas id="sig-canvas"></canvas><span class="sig-line">Unterschrift</span></div>
        <button type="button" class="link" data-action="sig-clear">Unterschrift löschen</button></div>
      <label class="check strong"><input type="checkbox" id="sig-ok"> ${esc(confirm)}</label>
      ${note ? `<p class="muted small">${esc(note)}</p>` : ''}
    </div>
    <div class="modal-foot"><span class="grow"></span><button class="btn ghost" data-action="modal-close">Abbrechen</button>
      <button class="btn primary" id="sig-go" data-action="sign" data-mode="${mode}" disabled>${esc(button)}</button></div></div></div>`;
  pad_ = Media.signaturePad($('#sig-canvas'), signReady);
  $('#sig-ok').addEventListener('change', signReady);
}
function signReady() {
  const go = $('#sig-go');
  if (!go) return;
  go.disabled = !($('#sig-ok').checked && (go.dataset.mode === 'stored' || pad_?.hasInk()));
}
async function doSign() {
  const go = $('#sig-go');
  const sig = go.dataset.mode === 'stored' ? localStorage.getItem(SIG_KEY) : pad_.image();
  if (!sig || !signJob) return;
  const label = go.textContent;
  go.disabled = true; go.innerHTML = '<span class="spinner"></span> Wird übermittelt …';
  try { await signJob(sig); $('#modal-root').innerHTML = ''; render(); }
  catch (e) { toast(e.message, 8000); go.disabled = false; go.textContent = label; }
}
function signSubmit(d) {
  openSign({
    title: 'Unterschreiben und einreichen', d, confirm: 'Die Angaben sind vollständig und richtig.', button: 'Unterschreiben und einreichen',
    note: 'Nach dem Einreichen ist die Abrechnung gesperrt. Bitte die Originalbelege im Büro abgeben.',
    run: async sig => {
      const aenderungen = Calc.diff(d.vorher, inhalt(d)); // F-17: Abweichungen zum zuletzt eingereichten Stand
      const r = await Data.act('Einreichen', d, { pruefsumme: await pruefsumme(d), unterschrift: sig, bestaetigt: 'Die Angaben sind vollständig und richtig.', aenderungen });
      if (r.local) { toast(`Eingereicht als ${d.nr}.`); location.hash = '#/reise/' + d.id; }
      else { toast('Unterschrieben. Die Abrechnung wird jetzt übernommen – das dauert meist ein bis fünf Minuten.', 6000); location.hash = '#/'; }
    }
  });
}
// Unterschrift im Profil zeichnen
function openSigDraw() {
  $('#modal-root').innerHTML = `<div class="modal-back"><div class="modal" role="dialog">
    <div class="modal-head"><h2>Unterschrift hinterlegen</h2><button class="icon-btn" data-action="modal-close">${ic('x')}</button></div>
    <div class="modal-body"><div class="sig-wrap"><canvas id="sig-canvas"></canvas><span class="sig-line">Unterschrift</span></div>
      <button type="button" class="link" data-action="sig-clear">Unterschrift löschen</button></div>
    <div class="modal-foot"><span class="grow"></span><button class="btn ghost" data-action="modal-close">Abbrechen</button><button class="btn primary" data-action="sig-store">Übernehmen</button></div></div></div>`;
  pad_ = Media.signaturePad($('#sig-canvas'));
}

/* =====================================================================
   Ereignisse
   ===================================================================== */
let kopfTimer = null;
const current = () => { const [r, id] = route(); return r === 'reise' ? Data.draft(id) : null; };

const ACTIONS = {
  nav: el => { location.hash = el.dataset.to; },
  new: () => { const d = Data.newDraft(); location.hash = '#/reise/' + d.id; },
  pdf: async el => {
    const d = Data.draft(el.dataset.id) || Data.claim(el.dataset.id);
    if (!d || el.disabled) return;
    el.disabled = true; const old = el.innerHTML; el.innerHTML = '<span class="spinner"></span> PDF wird erstellt …';
    try { toast('Gespeichert: ' + await Pdf.save(d), 5000); }
    catch (e) { toast('PDF konnte nicht erstellt werden: ' + e.message, 8000); }
    finally { el.disabled = false; el.innerHTML = old; }
  },
  'new-auslage': () => { const d = Data.newDraft(); d.kopf.art = 'auslage'; Data.touch(d); location.hash = '#/reise/' + d.id; },
  'set-art': el => { // Dienstreise ↔ Auslage; Reiseangaben bleiben erhalten, zählen bei Auslagen aber nicht
    const d = current(); if (!d || !editable(d)) return;
    if (el.dataset.art === 'auslage') d.kopf.art = 'auslage'; else delete d.kopf.art;
    if (UI.errors?.id === d.id) UI.errors = null;
    Data.touch(d); render();
  },
  sync: () => Data.cloud ? (Data.signedIn() && !Data.needsLogin() ? Data.sync() : Data.login()) : null, // Anmeldung abgelaufen: neu anmelden statt nur abgleichen
  login: () => Data.login(),
  logout: () => Data.logout(),
  'add-pos': () => { const d = current(); if (editable(d)) openPos(d); },
  'edit-pos': el => { const d = current(); if (d) openPos(d, d.positionen.find(p => p.id === el.dataset.id), !editable(d)); },
  'view-pos': el => { const [, id] = route(); const d = Data.draft(id) || Data.claim(id); if (d) openPos(d, d.positionen.find(p => p.id === el.dataset.id), true); },
  'pos-ka': el => {
    const s = UI.pos, p = s.p, ka = KA(el.dataset.key);
    // Steuersatz: vom Beleg erkannt oder von Hand gesetzt hat Vorrang vor dem Standard der Kostenart
    p.kostenart = ka.key; p.ust = s.ocrUst ?? (s.touched.ust ? p.ust : ka.ust); s.pickKa = false;
    // Bewirtung: Speisen 7 %, Getränke 19 % – daher standardmäßig „gemischt“, sofern nichts anderes erkannt oder gewählt
    if (ka.art === 'bewirtung' && s.ocrUst == null && !s.touched.ust) s.mixed = true;
    else if (ka.art === 'km') s.mixed = false;
    if (ka.art === 'km') p.zahlungsart = 'privat';
    if (ka.art === 'bewirtung' && !p.bewirtung.ort) { const d = Data.draft(s.draftId); p.bewirtung.ort = s.ocrBew || d?.kopf.ort || ''; } // vom Beleg, sonst Ort der Reise
    if (ka.art === 'bewirtung' && !p.bewirtung.anlass) p.bewirtung.anlass = Data.draft(s.draftId)?.kopf.zweck || ''; // „Wofür?“ ist der Anlass
    renderPos();
    setTimeout(() => $(ka.art === 'km' ? '[data-p="strecke"]' : '[data-p="brutto"]')?.focus(), 30);
  },
  'pos-ka-change': () => { UI.pos.pickKa = true; renderPos(); },
  'pos-pay': el => { UI.pos.p.zahlungsart = el.dataset.key; renderPos(); },
  'calc-open': el => { const s = UI.pos, f = el.dataset.f; s.calc = { f, expr: String(s.raw[f] || '').trim(), used: [] }; renderPos(); setTimeout(() => $('.calc-box')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 30); },
  'calc-close': () => { UI.pos.calc = null; renderPos(); },
  'calc-key': el => {
    const k = el.dataset.k, e = UI.pos.calc.expr || '';
    const op = { '÷': '/', '×': '*', '−': '-' }[k] || k;
    calcSet(k === 'C' ? '' : k === '⌫' ? e.slice(0, -1) : e + op);
  },
  'calc-item': el => {
    const c = UI.pos.calc, i = Number(el.dataset.i), it = UI.pos.ocrItems[i], e = c.expr || '';
    calcSet(e && !/[-+*/(]$/.test(e) ? `${e}+${moneyIn(it.brutto)}` : e + moneyIn(it.brutto));
    if (!c.used.includes(i)) c.used.push(i);
    el.classList.add('on');
  },
  'calc-ok': () => {
    const s = UI.pos, c = s.calc, r = calcMoney(c.expr || '0');
    if (Number.isNaN(r)) return;
    s.raw[c.f] = moneyIn(r); s.calc = null; renderPos();
  },
  'pos-save': savePos,
  'pos-move': async () => {
    const s = UI.pos, src = Data.draft(s?.draftId);
    if (!s || s.ro || !src) return;
    const others = Data.drafts().filter(x => x !== src && editable(x));
    const items = [
      ...others.map(x => ({ value: x.id, label: draftTitle(x), sub: [artName(x), projLabel(x.kopf.kostenstelle), whenText(x), `${x.positionen.length} Pos.`].filter(Boolean).join(' · ') })),
      { value: 'neu-auslage', label: '+ Neue Auslage (ohne Reise)', sub: 'z. B. für ein anderes Projekt oder eine größere Ausgabe' },
      { value: 'neu-reise', label: '+ Neue Dienstreise', sub: '' }
    ];
    const ziel = await choose('Position verschieben nach …', items);
    if (!ziel || UI.pos !== s) return;
    const r = applyPos(); // Eingaben zuerst übernehmen
    if (!r) return;
    let dst = Data.draft(ziel);
    if (!dst) { dst = Data.newDraft(); if (ziel === 'neu-auslage') dst.kopf.art = 'auslage'; dst.kopf.kostenstelle = r.p.projekt || ''; }
    try {
      await movePos(r.d, r.p, dst);
      closePos(); location.hash = '#/reise/' + dst.id;
      toast(`Position verschoben nach „${draftTitle(dst)}“.`, 5000);
    } catch (e) { closePos(); render(); toast(e.message, 8000); }
  },
  'pos-cancel': () => { if (UI.pos && !UI.pos.ro) for (const id of UI.pos.added) Media.del(id).catch(() => {}); closePos(); },
  'pos-delete': async () => {
    const s = UI.pos, d = Data.draft(s.draftId);
    if (!await ask('Diese Position löschen?', 'Löschen', true) || UI.pos !== s) return;
    const orig = d.positionen.find(p => p.id === s.p.id);
    d.positionen = d.positionen.filter(p => p.id !== s.p.id);
    dropFiles(d, [...(orig?.belege || []), ...s.p.belege.filter(b => s.added.includes(b.id))]);
    Data.touch(d); closePos(); render();
  },
  'ocr-run': () => { const s = UI.pos; if (s?.p.belege.length) runOcr(s.p.belege[s.p.belege.length - 1], true); },
  'bel-camera': () => $('#pick-camera').click(),
  'bel-file': () => $('#pick-file').click(),
  'bulk-pick': () => { const d = current(); if (editable(d) && !UI.bulk) $('#pick-file').click(); }, // ohne offene Position: Stapel (siehe change)
  'bel-del': el => {
    const s = UI.pos, b = s.p.belege.find(x => x.id === el.dataset.id);
    s.p.belege = s.p.belege.filter(x => x !== b);
    if (s.added.includes(b.id)) { Media.del(b.id).catch(() => {}); s.added = s.added.filter(x => x !== b.id); } else s.removed.push(b);
    renderPos();
  },
  'bel-open': el => { const s = UI.pos; preview(s.p.belege.find(b => b.id === el.dataset.id), Data.draft(s.draftId) || Data.claim(s.draftId)); },
  'preview-close': closePreview,
  'preview-save': () => { if (previewBlob) { saveFile(previewBlob.blob, previewBlob.name); toast('Gespeichert: ' + previewBlob.name, 4000); } },
  'del-draft': async () => { const d = current(); if (d && await ask('Diesen Entwurf mit allen Positionen und Belegen löschen?', 'Löschen', true)) { await Data.removeDraft(d); location.hash = '#/'; toast('Entwurf gelöscht.'); } },
  submit: () => {
    const d = current(); if (!editable(d)) return;
    if (!String(d.kopf.kostenstelle || '').trim()) { kopfProjekt(d); if (d.kopf.kostenstelle) { Data.touch(d); render(); } } // ältere Entwürfe
    startSubmit(d);
  },
  'modal-close': () => { $('#modal-root').innerHTML = ''; if (UI.pendingRender) render(); },
  'goto-err': el => {
    $('#modal-root').innerHTML = '';
    const d = current();
    if (el.dataset.pos) { openPos(d, d.positionen.find(p => p.id === el.dataset.pos)); return; }
    const inp = $(`[data-k="${el.dataset.key}"]`);
    if (inp) { inp.focus(); inp.scrollIntoView({ block: 'center' }); }
    else if (el.dataset.key === 'positionen') ACTIONS['add-pos']();
  },
  'sig-mode': el => {
    $$('.sig-mode button').forEach(b => b.classList.toggle('on', b === el));
    $('#sig-stored').hidden = el.dataset.mode !== 'stored'; $('#sig-draw').hidden = el.dataset.mode !== 'draw';
    $('#sig-go').dataset.mode = el.dataset.mode;
    if (el.dataset.mode === 'draw') pad_ = Media.signaturePad($('#sig-canvas'), signReady);
    signReady();
  },
  'sig-clear': () => { pad_?.clear(); signReady(); },
  sign: () => doSign(),
  'sig-draw': openSigDraw,
  'sig-store': () => {
    const img = pad_?.image();
    if (!img) return toast('Bitte zuerst im Feld unterschreiben.');
    localStorage.setItem(SIG_KEY, img); $('#modal-root').innerHTML = ''; render(); toast('Unterschrift hinterlegt.');
  },
  'sig-upload': () => $('#pick-signature').click(),
  'teams-package': () => Teams.download(),
  'sig-del': async () => { if (await ask('Hinterlegte Unterschrift entfernen?', 'Entfernen', true)) { localStorage.removeItem(SIG_KEY); render(); } }
};
Object.assign(ACTIONS, Review.actions, Import.actions); // Prüfung, Freigabe, Verwaltung (review.js), Fahrtenimport (import.js)

document.addEventListener('click', e => {
  const el = e.target.closest('[data-action]');
  if (!el || el.disabled) return;
  const fn = ACTIONS[el.dataset.action];
  if (fn) { e.preventDefault(); fn(el); }
});
document.addEventListener('input', e => {
  const el = e.target;
  if (el.dataset.people) return Review.onPeopleInput(el);
  if (el.dataset.calc !== undefined && UI.pos?.calc) { const v = el.value; calcSet(v); return; }
  if (el.dataset.p !== undefined && UI.pos) return posInput(el);
  if ((el.dataset.rv !== undefined || el.dataset.rf !== undefined) && el.type !== 'checkbox' && el.tagName !== 'SELECT') { if (el.dataset.rv !== 'datum') Review.onInput(el); return; }
  if (el.dataset.actionInput === 'ocr-toggle') { Ocr.setEnabled(el.checked); toast(el.checked ? 'Belegerkennung eingeschaltet.' : 'Belegerkennung ausgeschaltet.'); return; }
  if (el.dataset.dig && UI.pos) { const b = UI.pos.p.belege.find(x => x.id === el.dataset.dig); if (b) b.digital = el.checked; return; }
  if (el.dataset.actionInput === 'local-name') { Data.setLocalName(el.value); $('#user-name').textContent = el.value; return; }
  if (el.dataset.dt) { // Datum/Stunde/Minute zu einem Wert zusammensetzen; unvollständig = Pflichtprüfung meldet „Uhrzeit fehlt“
    const d = current();
    if (!editable(d)) return;
    const row = el.closest('.dt-row'), part = p => row.querySelector(`[data-part="${p}"]`).value;
    const dd = part('d'), h = part('h'), m = part('m');
    d.kopf[el.dataset.dt] = dd ? `${dd}T${h}:${m}` : '';
    el.closest('.fld')?.classList.remove('err');
    clearTimeout(kopfTimer);
    kopfTimer = setTimeout(() => Data.touch(d), 500);
    return;
  }
  if (el.dataset.k) {
    const d = current();
    if (!editable(d)) return;
    const k = el.dataset.k;
    if (k === 'vorschuss') { const c = parseMoney(el.value); if (!Number.isNaN(c)) d.kopf.vorschuss = c; }
    else d.kopf[k] = el.value;
    if (k === 'zweck') $('#trip-title').textContent = el.value || (isAuslage(d) ? 'Neue Auslage' : 'Neue Reise');
    if (k === 'kostenstelle') updateProjName(el);
    el.closest('.fld')?.classList.remove('err');
    $('#sums').innerHTML = sumsHTML(d);
    clearTimeout(kopfTimer);
    kopfTimer = setTimeout(() => Data.touch(d), 500);
  }
});
document.addEventListener('change', async e => {
  const el = e.target;
  if (el.dataset.p !== undefined && UI.pos) {
    if (el.dataset.p === 'datum' || el.dataset.p === 'eigenbeleg') return;
    if (el.tagName === 'SELECT') return posInput(el);
  }
  if ((el.dataset.rv !== undefined && el.type === 'checkbox') || el.dataset.rf === 'status') return Review.onInput(el);
  if (el.dataset.proj) return Review.toggleProject(el);
  if (el.dataset.projBez) return Review.renameProject(el);
  if (el.dataset.k === 'vorschuss') { const d = current(); if (d) el.value = moneyIn(d.kopf.vorschuss); }
  if (el.dataset.k === 'kostenstelle') { // Positionen mit dem bisherigen Projekt des Kopfes wechseln mit; abweichend gesetzte bleiben
    const d = current(), alt = String(el.dataset.alt || '').trim(), neu = el.value.trim();
    el.dataset.alt = el.value;
    if (d && editable(d) && neu && alt !== neu) {
      const mit = d.positionen.filter(p => String(p.projekt || '').trim() === alt);
      mit.forEach(p => { p.projekt = neu; });
      if (mit.length) { Data.touch(d); renderSoft(); toast(`${mit.length} Position${mit.length === 1 ? '' : 'en'} auf „${projLabel(neu)}“ umgestellt.`, 5000); }
    }
  }
  if (el.id === 'pick-camera' || el.id === 'pick-file') {
    const files = [...el.files]; el.value = '';
    if (UI.pos) await addFiles(files);
    else { const d = current(); if (d) await bulkAdd(d, files); } // „Mehrere Belege“ auf der Reise
  }
  if (el.id === 'pick-import') { const f = el.files[0]; el.value = ''; if (f) await Import.onFile(f); }
  if (el.id === 'pick-signature') {
    const f = el.files[0]; el.value = '';
    if (!f) return;
    try { localStorage.setItem(SIG_KEY, await Media.signatureFromFile(f)); render(); toast('Unterschrift hinterlegt.'); }
    catch (err) { toast(err.message, 6000); }
  }
});
/* Belege per Drag & Drop: in die geöffnete Position, oder auf eine Reise im Entwurf (öffnet eine neue Position) */
const hasFiles = e => [...(e.dataTransfer?.types || [])].includes('Files');
function dropTarget() {
  if (UI.pos) return UI.pos.ro ? null : 'pos';
  const d = /^#\/reise\//.test(location.hash) ? current() : null;
  return d && editable(d) && !$('#modal-root').childElementCount ? 'trip' : null;
}
let dragDepth = 0;
document.addEventListener('dragenter', e => { if (!hasFiles(e)) return; dragDepth++; if (dropTarget()) document.body.classList.add('drop-on'); });
document.addEventListener('dragleave', e => { if (!hasFiles(e)) return; if (--dragDepth <= 0) { dragDepth = 0; document.body.classList.remove('drop-on'); } });
document.addEventListener('dragover', e => { if (!hasFiles(e)) return; e.preventDefault(); e.dataTransfer.dropEffect = dropTarget() ? 'copy' : 'none'; });
document.addEventListener('drop', async e => {
  if (!hasFiles(e)) return;
  e.preventDefault(); // sonst öffnet der Browser die Datei und verlässt die App
  dragDepth = 0; document.body.classList.remove('drop-on');
  const files = [...e.dataTransfer.files], where = dropTarget();
  if (!files.length || !where) return;
  if (where === 'trip' && files.length > 1) return bulkAdd(current(), files); // mehrere Belege auf die Reise: je Beleg eine Position
  if (where === 'trip') { const d = current(); openPos(d); }
  await addFiles(files);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if ($('.preview')) closePreview(); else if (UI.pos) ACTIONS['pos-cancel'](); else if ($('#modal-root').childElementCount) ACTIONS['modal-close'](); }
});
window.addEventListener('hashchange', () => { closePreview(); $('#modal-root').innerHTML = ''; UI.pos = null; window.scrollTo(0, 0); render(); });
window.addEventListener('beforeunload', () => { clearTimeout(kopfTimer); const d = current(); if (d && editable(d)) Data.persist(); });

/* ---------- Meldungen, Anmeldung ---------- */
let toastTimer = null;
function toast(msg, ms = 3500) {
  const t = $('#toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), ms);
}
// Eigene Rückfrage statt confirm(): Teams blockiert confirm() in der eingebetteten App (liefert sofort „Abbrechen“)
function ask(msg, okLabel = 'OK', danger = false) {
  return new Promise(done => {
    const w = document.createElement('div');
    w.className = 'modal-back ask-back';
    w.innerHTML = `<div class="modal ask" role="alertdialog" aria-modal="true"><div class="modal-body"><p>${esc(msg)}</p></div>
      <div class="modal-foot"><span class="grow"></span><button class="btn ghost" data-ask="0">Abbrechen</button>
      <button class="btn ${danger ? 'danger' : 'primary'}" data-ask="1">${esc(okLabel)}</button></div></div>`;
    const end = v => { w.remove(); document.removeEventListener('keydown', key, true); done(v); };
    const key = e => { if (e.key === 'Escape') { e.stopPropagation(); end(false); } };
    w.addEventListener('click', e => { e.stopPropagation(); const b = e.target.closest('[data-ask]'); if (b) end(b.dataset.ask === '1'); else if (e.target === w) end(false); });
    document.addEventListener('keydown', key, true);
    document.body.appendChild(w);
    w.querySelector('[data-ask="1"]').focus();
  });
}
function showLogin(teams, url) {
  if ($('#login-screen')) return;
  const d = document.createElement('div');
  d.id = 'login-screen';
  d.innerHTML = `<div class="login-card">
    <picture><source media="(prefers-color-scheme: dark)" srcset="icons/logo-quer-weiss.png"><img class="login-brand" src="icons/logo-quer-schwarz.png" alt="MH3 Ingenieure"></picture>
    <h1>Reisekosten</h1><p>Bitte mit Ihrem Microsoft-365-Firmenkonto anmelden.</p>
    <button class="btn primary" data-action="login">MIT MICROSOFT ANMELDEN</button>
    ${teams ? `<p class="muted" style="margin:14px 0 0">Klappt die Anmeldung in Teams nicht? <a href="${esc(url)}" target="_blank" rel="noopener">Im Browser öffnen</a></p>` : ''}</div>`;
  document.body.appendChild(d);
}

window.App = {
  ready: () => { UI.ready = true; render(); },
  renderSoft, toast, showLogin, hideLogin: () => $('#login-screen')?.remove()
};
// Kurzzugriff für Tests
window.RK = { validate, sums, pruefsumme, inhalt, parseMoney };

if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
render();
Data.init();
