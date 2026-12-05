/**
 * API de la invitación de boda · Liliana & Evin
 * Va pegado en: Hoja de cálculo → Extensiones → Apps Script.
 *
 * Pasos (una sola vez):
 * 1. Cambia los PIN dentro de configurarPINs(), elige esa función arriba y presiona "Ejecutar".
 *    Acepta los permisos que pide Google.
 * 2. Implementar → Nueva implementación → tipo "Aplicación web".
 *    Ejecutar como: Yo.  Quién tiene acceso: Cualquier persona.
 * 3. Copia la URL que termina en /exec y pásala para ponerla en la invitación (API_URL).
 * Si cambias este código: Implementar → Gestionar implementaciones → editar → Nueva versión.
 */

const HOJA_INV = 'Invitados';
const HOJA_RESP = 'Respuestas';
const HOJA_TXT = 'Textos';
const JSON_KEYS = ['ev', 'caps', 'fotos'];
const SOLO_ADMIN = ['wa', 'sitio'];
const RESP = { si: 'Asistirá', no: 'No asistirá' };

function configurarPINs() {
  PropertiesService.getScriptProperties().setProperties({
    PIN_NOVIOS: '3001',   // ← cámbialo
    PIN_ADMIN: '0130'     // ← cámbialo
  });
}

function doGet() {
  return out({ ok: 1, msg: 'API de la invitación activa' });
}

function doPost(e) {
  let d;
  try { d = JSON.parse((e && e.postData && e.postData.contents) || '{}'); }
  catch (err) { return out({ error: 'json' }); }

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    if (d.action === 'load') return out({ cfg: readCfg(), guest: publicGuest(d.id) });
    if (d.action === 'rsvp') return out(rsvp(d));

    const role = roleOf(d.pin);
    if (!role) return out({ error: 'pin' });
    if (d.action === 'login') return out({ role: role, cfg: readCfg(), guests: readGuests() });
    if (d.action === 'saveGuests') { saveGuests(d.guests || []); return out({ ok: 1 }); }
    if (d.action === 'saveCfg') { saveCfg(d.cfg || {}, role); return out({ ok: 1 }); }
    return out({ error: 'accion' });
  } catch (err) {
    return out({ error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function out(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

/* ---------- PIN con freno a intentos ---------- */
function roleOf(pin) {
  const cache = CacheService.getScriptCache();
  const fails = Number(cache.get('fails') || 0);
  if (fails >= 10) return null;                       // 10 errores = pausa de 10 minutos
  const p = PropertiesService.getScriptProperties();
  pin = String(pin || '');
  if (pin && pin === p.getProperty('PIN_ADMIN')) return 'admin';
  if (pin && pin === p.getProperty('PIN_NOVIOS')) return 'novios';
  cache.put('fails', String(fails + 1), 600);
  return null;
}

/* ---------- utilidades ---------- */
const sh = n => SpreadsheetApp.getActive().getSheetByName(n);
function clean(v, max) {
  let s = String(v == null ? '' : v).slice(0, max || 300).trim();
  if (/^[=+\-@]/.test(s)) s = "'" + s;               // evita fórmulas inyectadas
  return s;
}
function lastRow(s) {
  const v = s.getRange('A:A').getValues();
  for (let i = v.length - 1; i >= 1; i--) if (v[i][0] !== '') return i + 1;
  return 1;
}

/* ---------- textos ---------- */
function readCfg() {
  const s = sh(HOJA_TXT), n = lastRow(s);
  const cfg = {};
  if (n < 2) return cfg;
  s.getRange(2, 1, n - 1, 2).getDisplayValues().forEach(r => {
    const k = r[0];
    if (!k) return;
    cfg[k] = JSON_KEYS.indexOf(k) > -1 ? safeJson(r[1]) : r[1];
  });
  return cfg;
}
function safeJson(t) { try { return JSON.parse(t); } catch (e) { return []; } }

function saveCfg(cfg, role) {
  const s = sh(HOJA_TXT), n = lastRow(s);
  const keys = n > 1 ? s.getRange(2, 1, n - 1, 1).getValues().map(r => r[0]) : [];
  Object.keys(cfg).forEach(k => {
    if (!/^[a-zA-Z0-9]+$/.test(k)) return;
    if (SOLO_ADMIN.indexOf(k) > -1 && role !== 'admin') return;
    let v = JSON_KEYS.indexOf(k) > -1 ? JSON.stringify(cfg[k]) : String(cfg[k]).slice(0, 3000);
    const i = keys.indexOf(k);
    if (i > -1) s.getRange(i + 2, 2).setNumberFormat('@').setValue(v);
    else { s.appendRow([k, v, 'Agregado desde el panel']); keys.push(k); }
  });
}

/* ---------- invitados ----------
   A ID | B Invitado | C Pases | D WhatsApp | E Enlace (fórmula) | F Enviada | G Fecha de envío
   H Respuesta | I Asistirán | J Mensaje | K Fecha de respuesta | L Notas */
function rows() {
  const s = sh(HOJA_INV), n = lastRow(s);
  return n < 2 ? [] : s.getRange(2, 1, n - 1, 12).getValues();
}
function readGuests() {
  return rows().filter(r => r[0] !== '').map(r => ({
    id: String(r[0]), n: r[1], p: Number(r[2]) || 1, t: String(r[3] || ''), sent: r[5] === true ? 1 : 0,
    r: r[7] === RESP.si ? { a: 'si', q: Number(r[8]) || 0, m: r[9] } :
       r[7] === RESP.no ? { a: 'no', q: 0, m: r[9] } : null
  }));
}
function publicGuest(id) {
  if (!id) return null;
  const r = rows().find(x => String(x[0]) === String(id));
  return r ? { id: String(r[0]), n: r[1], p: Number(r[2]) || 1 } : null;
}

function saveGuests(list) {
  const s = sh(HOJA_INV);
  const data = rows();
  const ids = data.map(r => String(r[0]));
  const keep = {};
  list.forEach(g => {
    const id = clean(g.id, 12).replace(/[^a-zA-Z0-9]/g, '');
    if (!id) return;
    keep[id] = 1;
    const n = clean(g.n, 120), p = Math.max(1, Math.min(10, Number(g.p) || 1)), t = clean(g.t, 20);
    const i = ids.indexOf(id);
    if (i > -1) {
      const row = i + 2;
      s.getRange(row, 2, 1, 3).setValues([[n, p, t]]);
      if (g.sent && data[i][5] !== true) s.getRange(row, 6, 1, 2).setValues([[true, new Date()]]);
    } else {
      const row = lastRow(s) + 1;
      s.getRange(row, 1, 1, 4).setValues([[id, n, p, t]]);
      s.getRange(row, 6, 1, 1).setValue(!!g.sent);
      if (g.sent) s.getRange(row, 7).setValue(new Date());
      s.getRange(row, 8).setValue('Pendiente');
      ids.push(id); data.push([id]);
    }
  });
  for (let i = data.length - 1; i >= 0; i--) {
    const id = String(data[i][0]);
    if (id && !keep[id]) s.deleteRow(i + 2);
  }
}

/* ---------- confirmaciones ---------- */
function rsvp(d) {
  const a = d.a === 'si' ? 'si' : d.a === 'no' ? 'no' : null;
  if (!a) return { error: 'respuesta' };
  const m = clean(d.m, 500);
  let name = clean(d.n, 120), q = a === 'si' ? Math.max(1, Number(d.q) || 1) : 0, origen = 'Enlace general';
  if (d.id) {
    const data = rows();
    const i = data.findIndex(r => String(r[0]) === String(d.id));
    if (i > -1) {
      const p = Number(data[i][2]) || 1;
      q = Math.min(q, p);
      name = data[i][1];
      origen = 'Enlace personal';
      sh(HOJA_INV).getRange(i + 2, 8, 1, 4).setValues([[RESP[a], a === 'si' ? q : 0, m, new Date()]]);
    }
  }
  if (origen === 'Enlace general') q = Math.min(q, 10);
  sh(HOJA_RESP).appendRow([new Date(), d.id || '', name, RESP[a], q, m, origen]);
  return { ok: 1 };
}
