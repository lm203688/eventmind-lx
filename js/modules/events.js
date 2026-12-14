/* EventMind business module: local-first wedding / event planning.
   Flow: add vendors (venue, caterer, photographer, florist, dj, other) with a quote and a
   score -> compare them side by side -> split a budget by category -> add tasks -> BYOK
   draft of invitation copy, a checklist or a day-of timeline. v1 does not take a vendor
   commission, does not sell services or bookings, and is not a subscription.
   Factory module contract: MODULE = { id, title, order, init(ctx), render(el) }.
   Limits are soft (localStorage, resettable by clearing storage). */
import { makeLimit } from './limit.js';

export const MODULE = {
  id: 'events',
  title: 'Plan',
  order: 70,
  async init(ctx) {
    const api = makeEventMind(ctx.config, ctx);
    ctx.events = api;
    return api;
  },
  render(el) { el.__api.render(el); }
};

const CATS = ['Venue', 'Caterer', 'Photographer', 'Florist', 'DJ', 'Other'];
const TASKS = ['invitation', 'checklist', 'timeline'];

export function makeEventMind(config, ctx) {
  const cfg = config || {};
  const vendorLimit = makeLimit({ prefix: cfg.vendorLimitPrefix || 'eventmind_vendor_', max: cfg.vendorMax || 5 });
  const aiLimit = (ctx && ctx.limit) || makeLimit({ prefix: 'eventmind_ai_', max: 20 });

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function nowIso() { return new Date().toISOString(); }
  function ts(v) { const n = Number(v); return isFinite(n) ? n : (Date.parse(String(v || '')) || 0); }
  function money(v) { return '$' + (Number(v) || 0).toFixed(2); }

  /* ---------- vendors ---------- */

  async function listVendors() {
    const rows = await ctx.db.getAll('vendors');
    return rows.sort((a, b) => (a.category || '').localeCompare(b.category || '') || ts(b.updatedAt) - ts(a.updatedAt));
  }

  async function addVendor(rec) {
    const name = String(rec.name || '').trim();
    if (!name) return { ok: false, error: 'Enter a vendor name.' };
    if (Number(vendorLimit.remaining()) <= 0) {
      return { ok: false, error: 'Vendor limit reached for this month (up to ' + vendorLimit.max + '). Pro removes the limit.' };
    }
    const row = {
      category: CATS.includes(rec.category) ? rec.category : 'Other',
      name,
      quote: Number(rec.quote) || 0,
      score: Number(rec.score) || 0,
      notes: String(rec.notes || ''),
      createdAt: nowIso(),
      updatedAt: nowIso()
    };
    const id = await ctx.db.add('vendors', row);
    vendorLimit.recordUsage();
    return { ok: true, id };
  }

  async function removeVendor(id) { return ctx.db.remove('vendors', id); }

  /* ---------- budget ---------- */

  async function listBudget() {
    const rows = await ctx.db.getAll('budget');
    return rows.sort((a, b) => (a.category || '').localeCompare(b.category || ''));
  }

  async function setBudget(category, amount) {
    const cat = String(category || '').trim();
    const amt = Number(amount) || 0;
    if (!cat) return { ok: false, error: 'Pick a category.' };
    const rows = await listBudget();
    const existing = rows.find((r) => r.category === cat);
    if (existing) { await ctx.db.update('budget', existing.id, { amount: amt, updatedAt: nowIso() }); return { ok: true }; }
    await ctx.db.add('budget', { category: cat, amount: amt, createdAt: nowIso(), updatedAt: nowIso() });
    return { ok: true };
  }

  async function removeBudget(id) { return ctx.db.remove('budget', id); }

  /* ---------- tasks ---------- */

  async function listTasks() {
    const rows = await ctx.db.getAll('tasks');
    return rows.sort((a, b) => ts(a.due) - ts(b.due) || (a.done ? 1 : 0) - (b.done ? 1 : 0));
  }

  async function addTask(rec) {
    const title = String(rec.title || '').trim();
    if (!title) return { ok: false, error: 'Enter a task.' };
    const row = {
      title,
      due: String(rec.due || ''),
      done: false,
      createdAt: nowIso(),
      updatedAt: nowIso()
    };
    const id = await ctx.db.add('tasks', row);
    return { ok: true, id };
  }

  async function toggleTask(id) {
    const cur = await ctx.db.get('tasks', id);
    if (!cur) return;
    await ctx.db.update('tasks', id, { done: !cur.done, updatedAt: nowIso() });
  }

  async function removeTask(id) { return ctx.db.remove('tasks', id); }

  /* ---------- AI ---------- */

  async function generate(kind, brief) {
    if (!ctx.settings || !ctx.gemini) return { ok: false, error: 'AI is not configured.' };
    const key = ctx.settings.getKey() || '';
    if (!key) return { ok: false, error: 'No API key. Add your key in settings.' };
    if (!ctx.pro.isPro() && !aiLimit.canUse()) {
      return { ok: false, error: 'AI limit reached for this month (up to ' + aiLimit.max + '). Pro removes the limit.' };
    }
    const vendors = await listVendors();
    const vendorLine = vendors.length
      ? vendors.slice(0, 6).map((v) => v.category + ': ' + v.name + ' (' + money(v.quote) + ')').join('; ')
      : 'none yet';
    const input = 'Task: ' + (kind || 'invitation') + '. Event brief: ' + (brief || 'our event') +
      '. Budget: ' + (await listBudget()).map((b) => b.category + ' ' + money(b.amount)).join('; ') + '. Vendors: ' + vendorLine;
    const r = await ctx.gemini.extract(input, { apiKey: key, provider: 'gemini' });
    if (!r.ok) return { ok: false, error: r.error };
    aiLimit.recordUsage();
    return { ok: true, data: r.data };
  }

  /* ---------- UI ---------- */

  function download(name, content, type) {
    const url = URL.createObjectURL(new Blob([content], { type: type || 'text/plain' }));
    const a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function exportCsv() {
    const rows = await listVendors();
    if (!rows.length) return 0;
    const header = 'category,name,quote,score,notes';
    const body = rows.map((r) => [r.category, '"' + String(r.name || '').replace(/"/g, '""') + '"', r.quote, r.score, '"' + String(r.notes || '').replace(/"/g, '""') + '"'].join(',')).join('\n');
    download('eventmind-vendors.csv', header + '\n' + body, 'text/csv');
    return rows.length;
  }

  function renderLimits(el) {
    const node = el.querySelector('[data-x="limits"]');
    if (node) node.textContent = 'Free limits this month \u2014 vendors: ' + vendorLimit.remaining() + '/' + vendorLimit.max +
      ' \u00b7 AI: ' + aiLimit.remaining() + '/' + aiLimit.max + '.';
  }

  async function renderVendors(el) {
    const rows = await listVendors();
    const box = el.querySelector('[data-x="vendors"]');
    if (!rows.length) { box.innerHTML = '<p class="empty">No vendors yet. Add one to compare.</p>'; return; }
    box.innerHTML = rows.map((r) =>
      '<div class="add-form" data-v="' + r.id + '">' +
        '<div class="row between"><span><strong>' + esc(r.name) + '</strong> <span class="chip">' + esc(r.category) + '</span></span>' +
        '<span class="muted small">' + money(r.quote) + ' \u00b7 score ' + (r.score || 0) + '/10</span></div>' +
        (r.notes ? '<p class="muted small">' + esc(r.notes) + '</p>' : '') +
        '<div class="row"><button class="ghost" data-vdel="' + r.id + '">Delete</button></div>' +
      '</div>').join('');
    box.querySelectorAll('[data-vdel]').forEach((b) => b.addEventListener('click', async () => {
      if (!confirm('Delete this vendor?')) return;
      await removeVendor(Number(b.dataset.vdel));
      renderVendors(el);
      renderLimits(el);
    }));
  }

  async function renderBudget(el) {
    const rows = await listBudget();
    const box = el.querySelector('[data-x="budget"]');
    if (!rows.length) { box.innerHTML = '<p class="empty">No budget lines yet. Set a plan per category.</p>'; return; }
    const total = rows.reduce((s, r) => s + (Number(r.amount) || 0), 0);
    box.innerHTML = rows.map((r) =>
      '<span class="chip">' + esc(r.category) + ' ' + money(r.amount) + ' <button class="ghost tiny" data-bdel="' + r.id + '">x</button></span>').join('') +
      '<p class="muted small">Total plan: ' + money(total) + '.</p>';
    box.querySelectorAll('[data-bdel]').forEach((b) => b.addEventListener('click', async () => {
      await removeBudget(Number(b.dataset.bdel));
      renderBudget(el);
    }));
  }

  async function renderTasks(el) {
    const rows = await listTasks();
    const box = el.querySelector('[data-x="tasks"]');
    if (!rows.length) { box.innerHTML = '<p class="empty">No tasks yet.</p>'; return; }
    box.innerHTML = rows.map((r) =>
      '<div class="row between"><span><input type="checkbox" data-tdone="' + r.id + '"' + (r.done ? ' checked' : '') + ' /> <span' + (r.done ? ' class="muted"' : '') + '>' + esc(r.title) + '</span></span>' +
      '<span class="muted small">' + esc(r.due || '') + ' <button class="ghost tiny" data-tdel="' + r.id + '">x</button></span></div>').join('');
    box.querySelectorAll('[data-tdone]').forEach((b) => b.addEventListener('change', async () => {
      await toggleTask(Number(b.dataset.tdone));
      renderTasks(el);
    }));
    box.querySelectorAll('[data-tdel]').forEach((b) => b.addEventListener('click', async () => {
      await removeTask(Number(b.dataset.tdel));
      renderTasks(el);
    }));
  }

  function render(el) {
    el.innerHTML =
      '<div class="panel narrow">' +
        '<h2>Plan</h2>' +
        '<div class="row between"><p class="muted small" data-x="limits"></p>' +
        '<button class="ghost" data-x="upgrade">Upgrade to Pro ($19.99)</button></div>' +
      '</div>' +
      '<div class="panel narrow add-form">' +
        '<h3>Add vendor</h3>' +
        '<div class="grid2">' +
          '<label><span>Name</span><input data-x="vname" placeholder="Riverside Hall" /></label>' +
          '<label><span>Category</span><select data-x="vcat">' + CATS.map((c) => '<option>' + c + '</option>').join('') + '</select></label>' +
        '</div>' +
        '<div class="grid2">' +
          '<label><span>Quote ($)</span><input data-x="vquote" type="number" step="0.01" placeholder="2500" /></label>' +
          '<label><span>Score (0-10)</span><input data-x="vscore" type="number" min="0" max="10" step="0.5" placeholder="8" /></label>' +
        '</div>' +
        '<label><span>Notes</span><textarea data-x="vnotes" rows="2" placeholder="Availability, deposit, what is included"></textarea></label>' +
        '<div class="row"><button class="primary" data-x="vadd">Add vendor</button>' +
        '<button class="ghost" data-x="vexport">Export CSV</button></div>' +
        '<p class="muted small" data-x="vstatus"></p>' +
      '</div>' +
      '<div class="panel narrow add-form">' +
        '<h3>Budget</h3>' +
        '<div class="grid2">' +
          '<label><span>Category</span><select data-x="bcat">' + CATS.map((c) => '<option>' + c + '</option>').join('') + '</select></label>' +
          '<label><span>Plan ($)</span><input data-x="bamt" type="number" step="0.01" placeholder="5000" /></label>' +
        '</div>' +
        '<div class="row"><button class="ghost" data-x="bset">Set budget line</button></div>' +
        '<div class="row wrap" data-x="budget"></div>' +
      '</div>' +
      '<div class="panel narrow add-form">' +
        '<h3>Tasks</h3>' +
        '<div class="grid2">' +
          '<label><span>Task</span><input data-x="ttitle" placeholder="Book the photographer" /></label>' +
          '<label><span>Due</span><input data-x="tdue" type="date" /></label>' +
        '</div>' +
        '<div class="row"><button class="ghost" data-x="tadd">Add task</button></div>' +
        '<div data-x="tasks"></div>' +
      '</div>' +
      '<div class="panel narrow add-form">' +
        '<h3>Generate with your key</h3>' +
        '<div class="grid2">' +
          '<label><span>What</span><select data-x="gkind">' + TASKS.map((t) => '<option>' + t + '</option>').join('') + '</select></label>' +
          '<label><span>Brief</span><input data-x="gbrief" placeholder="Our wedding, 80 guests, spring" /></label>' +
        '</div>' +
        '<div class="row"><button class="ghost" data-x="ggen">Generate</button></div>' +
        '<textarea data-x="gout" rows="5" placeholder="Your draft appears here."></textarea>' +
        '<p class="muted small" data-x="gstatus"></p>' +
      '</div>' +
      '<div class="panel narrow"><h3>Vendors</h3><div data-x="vendors"></div></div>';

    const q = (x) => el.querySelector('[data-x="' + x + '"]');
    const upgradeBtn = el.querySelector('[data-x="upgrade"]');
    if (upgradeBtn) upgradeBtn.addEventListener('click', () => ctx.pro && ctx.pro.openCheckout());

    q('vadd').addEventListener('click', async () => {
      const status = q('vstatus');
      const res = await addVendor({
        name: q('vname').value,
        category: q('vcat').value,
        quote: q('vquote').value,
        score: q('vscore').value,
        notes: q('vnotes').value
      });
      if (!res.ok) { status.textContent = res.error; return; }
      q('vname').value = ''; q('vquote').value = ''; q('vscore').value = ''; q('vnotes').value = '';
      status.textContent = 'Vendor added.';
      renderLimits(el);
      renderVendors(el);
    });

    q('vexport').addEventListener('click', async () => {
      const n = await exportCsv();
      q('vstatus').textContent = n ? ('Exported ' + n + ' vendor' + (n === 1 ? '' : 's') + '.') : 'No vendors to export.';
    });

    q('bset').addEventListener('click', async () => {
      const res = await setBudget(q('bcat').value, q('bamt').value);
      if (!res.ok) { q('bstatus') && (q('bstatus').textContent = res.error); }
      renderBudget(el);
    });

    q('tadd').addEventListener('click', async () => {
      const res = await addTask({ title: q('ttitle').value, due: q('tdue').value });
      if (!res.ok) return;
      q('ttitle').value = ''; q('tdue').value = '';
      renderTasks(el);
    });

    q('ggen').addEventListener('click', async () => {
      const status = q('gstatus');
      status.textContent = 'Generating\u2026';
      const r = await generate(q('gkind').value, q('gbrief').value);
      if (!r.ok) { status.textContent = r.error; return; }
      q('gout').value = (r.data.title || '') + '\n\n' + (r.data.body || '');
      status.textContent = 'Draft ready.';
      renderLimits(el);
    });

    renderLimits(el);
    renderVendors(el);
    renderBudget(el);
    renderTasks(el);
  }

  return { listVendors, addVendor, removeVendor, listBudget, setBudget, removeBudget, listTasks, addTask, toggleTask, removeTask, generate, exportCsv, renderLimits, renderVendors, renderBudget, renderTasks, render };
}
