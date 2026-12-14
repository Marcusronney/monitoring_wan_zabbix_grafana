const NS = window.__extnoc = window.__extnoc || {};
NS.node = htmlNode;
NS.API = '/api/datasources/uid/ff0c9851-3e76-4a55-8101-b75eb2ec5f34/resources/zabbix-api';
NS.z = async function (method, params) {
  const r = await fetch(NS.API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ datasourceId: 0, method: method, params: params }) });
  const j = await r.json();
  if (j.error) throw new Error(j.error.data || j.error.message || 'erro Zabbix');
  return j.result;
};
NS.$ = function (s) { return NS.node.querySelector(s); };
NS.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
NS.num = function (v) { const n = parseFloat(v); return isNaN(n) ? null : n; };
NS.ms = function (sec) { if (sec == null) return '—'; const m = sec * 1000; return (m < 10 ? m.toFixed(1) : Math.round(m)) + ' ms'; };
NS.rate = function (v, units) {
  v = NS.num(v); if (v == null) return '—';
  if (/B/.test(units || '')) v = v * 8;
  const u = ['bps', 'Kbps', 'Mbps', 'Gbps']; let i = 0;
  while (v >= 1000 && i < u.length - 1) { v /= 1000; i++; }
  return (v >= 100 ? Math.round(v) : v.toFixed(1)) + ' ' + u[i];
};
NS.ago = function (ts) { const s = Math.floor(Date.now() / 1000 - ts); if (s < 90) return s + ' s'; if (s < 5400) return Math.round(s / 60) + ' min'; if (s < 172800) return Math.round(s / 3600) + ' h'; return Math.round(s / 86400) + ' d'; };
NS.SEV = ['Não class.', 'Info', 'Atenção', 'Média', 'Alta', 'Desastre'];
NS.PROV = ['Operacional', 'Informativo', 'Degradado', 'Interrupção'];
NS.load = async function () {
  const now = Math.floor(Date.now() / 1000);
  const groups = ['74', '55', '67'];
  const res = await Promise.all([
    NS.z('item.get', { groupids: groups, output: ['itemid', 'hostid', 'name', 'key_', 'lastvalue', 'lastclock', 'units'], selectHosts: ['name'], filter: { status: 0 }, monitored: true }),
    NS.z('problem.get', { groupids: groups, output: ['eventid', 'name', 'severity', 'clock'], recent: false, sortfield: ['eventid'], sortorder: 'DESC', limit: 40 }),
    NS.z('item.get', { search: { key_: 'sefaz.svrs' }, output: ['key_', 'lastvalue'] })
  ]);
  const items = res[0], probs = res[1], sefaz = res[2];
  const H = {};
  items.forEach(function (i) { const h = H[i.hostid] = H[i.hostid] || { id: i.hostid, name: i.hosts[0].name, k: {} }; h.k[i.key_] = i; });
  const hosts = Object.values(H);
  const D = { hosts: hosts, probs: probs, sefaz: {} };
  sefaz.forEach(function (i) { D.sefaz[i.key_] = i.lastvalue; });
  D.health = hosts.find(function (h) { return h.k['internet.saude.tcp']; }) || { k: {} };
  D.status = hosts.find(function (h) { return Object.keys(h.k).some(function (k) { return k.indexOf('status.code[') === 0; }); }) || { k: {} };
  D.targets = hosts.filter(function (h) { return /^Internet - /.test(h.name) && (h.k['icmpping'] || h.k['net.tcp.service[tcp,,{$INET.PORT}]']); }).sort(function (a, b) { return a.name.localeCompare(b.name); });
  D.links = hosts.filter(function (h) { return /^(Link|Google)/.test(h.name) && h.k['icmpping']; }).sort(function (a, b) { return a.name.localeCompare(b.name); });
  D.speed = hosts.filter(function (h) { return /^Speed_test/.test(h.name); });
  D.mtr = hosts.filter(function (h) { return /^MTR - /.test(h.name) && h.k['mtr.destination.avg']; }).sort(function (a, b) { return NS.num(b.k['mtr.destination.avg'].lastvalue) - NS.num(a.k['mtr.destination.avg'].lastvalue); });
  const lp = D.links.map(function (h) { return h.k['icmppingloss'] && h.k['icmppingloss'].itemid; }).filter(Boolean);
  const ll = D.links.map(function (h) { return h.k['icmppingsec'] && h.k['icmppingsec'].itemid; }).filter(Boolean);
  const tt = D.targets.map(function (h) { return h.k['net.tcp.service[tcp,,{$INET.PORT}]'] && h.k['net.tcp.service[tcp,,{$INET.PORT}]'].itemid; }).filter(Boolean);
  const tr = await Promise.all([
    lp.length ? NS.z('trend.get', { itemids: lp, time_from: now - 7 * 86400, output: ['itemid', 'clock', 'value_max', 'value_avg'] }) : [],
    ll.length ? NS.z('trend.get', { itemids: ll, time_from: now - 48 * 3600, output: ['itemid', 'clock', 'value_avg'] }) : [],
    tt.length ? NS.z('history.get', { history: 3, itemids: tt, time_from: now - 24 * 3600, output: ['itemid', 'value'] }) : []
  ]);
  D.tUp = {}; tr[0].forEach(function (t) { (D.tUp[t.itemid] = D.tUp[t.itemid] || []).push(t); });
  D.tLat = {}; tr[1].forEach(function (t) { (D.tLat[t.itemid] = D.tLat[t.itemid] || []).push(t); });
  D.tAv = {}; tr[2].forEach(function (t) { const a = D.tAv[t.itemid] = D.tAv[t.itemid] || { s: 0, n: 0 }; a.s += (+t.value); a.n += 1; });
  return D;
};
NS.v = function (h, key) { const i = h && h.k[key]; return i ? i.lastvalue : null; };
NS.ring = function (pct, label) {
  const p = Math.max(0, Math.min(100, pct || 0)), r = 34, c = 2 * Math.PI * r;
  const col = p >= 80 ? 'var(--ok)' : p >= 50 ? 'var(--warn)' : 'var(--bad)';
  return '<div class="ring"><svg viewBox="0 0 84 84"><circle cx="42" cy="42" r="' + r + '" class="rbg"/><circle cx="42" cy="42" r="' + r + '" class="rfg" style="stroke:' + col + ';stroke-dasharray:' + (c * p / 100).toFixed(1) + ' ' + c.toFixed(1) + '"/></svg><b style="color:' + col + '">' + Math.round(p) + '%</b><i>' + label + '</i></div>';
};
NS.timeline = function (rows) {
  const now = Math.floor(Date.now() / 3600000) * 3600, start = now - 167 * 3600, by = {};
  (rows || []).forEach(function (t) { by[t.clock] = t; });
  let s = '', down = 0, part = 0;
  for (let i = 0; i < 168; i++) {
    const ts = start + i * 3600, t = by[ts];
    let cls = 'nd', tip = 'sem dado';
    if (t) { const mx = +t.value_max, av = +t.value_avg; if (mx < 50) { cls = 'up'; tip = mx > 0 ? 'OK (perda ocasional de 1 pacote)' : 'OK, sem perda'; } else if (av >= 90) { cls = 'dn'; tip = 'FORA (perda média ' + av.toFixed(0) + '%)'; down++; } else if (mx >= 100) { cls = 'pt'; tip = 'caiu por ~' + Math.max(1, Math.round(av / 100 * 60)) + ' min nesta hora'; part++; } else { cls = 'lo'; tip = 'perda de pacotes (máx ' + mx.toFixed(0) + '%)'; } }
    const dt = new Date(ts * 1000);
    s += '<i class="' + cls + '" title="' + dt.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' }) + ' ' + String(dt.getHours()).padStart(2, '0') + 'h – ' + tip + '"></i>';
  }
  return { html: '<div class="tl">' + s + '</div>', down: down, part: part };
};
NS.spark = function (rows) {
  if (!rows || rows.length < 2) return '<svg class="sp"></svg>';
  rows = rows.slice().sort(function (a, b) { return a.clock - b.clock; });
  const v = rows.map(function (r) { return +r.value_avg * 1000; }), mx = Math.max.apply(null, v) * 1.15 || 1, w = 160, h = 34;
  const pts = v.map(function (y, i) { return (i * w / (v.length - 1)).toFixed(1) + ',' + (h - y / mx * h).toFixed(1); }).join(' ');
  return '<svg class="sp" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none"><polyline points="0,' + h + ' ' + pts + ' ' + w + ',' + h + '" class="spa"/><polyline points="' + pts + '" class="spl"/></svg>';
};
NS.render = function (D) {
  const hh = D.health, st = D.status;
  const tcp = NS.num(NS.v(hh, 'internet.saude.tcp')), icmp = NS.num(NS.v(hh, 'internet.saude.icmp'));
  const org = NS.v(hh, 'internet.publico.org') || '—', ip = NS.v(hh, 'internet.publico.ip') || '—';
  const dns = function (srv) { const v = NS.num(NS.v(hh, 'net.dns.perf[' + srv + ',www.google.com,A,2,2]')); return v == null ? '<span class="mut">—</span>' : v === 0 ? '<span class="bad">FALHA</span>' : '<span class="' + (v > 0.5 ? 'warn' : 'ok') + '">' + NS.ms(v) + '</span>'; };
  const sef = NS.num(D.sefaz['sefaz.svrs.code']);
  const sefTxt = sef == null ? '—' : ['Disponível', '', 'Instável', 'Indisponível'][sef];
  const high = D.probs.filter(function (p) { return +p.severity >= 4; }).length;
  let h = '';
  h += '<section class="kpis">';
  h += '<div class="card hero">' + NS.ring(tcp, 'porta 443') + NS.ring(icmp, 'ping') + '<div class="herot"><small>Destinos externos respondendo</small><div class="big ' + ((tcp || 0) >= 80 ? 'ok' : (tcp || 0) >= 50 ? 'warn' : 'bad') + '">' + ((tcp || 0) >= 80 ? 'Internet OK' : (tcp || 0) >= 50 ? 'Instável' : 'Internet FORA') + '</div><small class="mut">abaixo de 50% = problema no link da 3F</small></div></div>';
  h += '<div class="card"><small>Link ativo agora</small><div class="big acc">' + NS.esc(org.replace(/^AS\d+\s*/, '')) + '</div><div class="mono mut">' + NS.esc(ip) + ' · ' + NS.esc((org.match(/^AS\d+/) || [''])[0]) + '</div></div>';
  h += '<div class="card"><small>DNS interno → internet</small><div class="dns"><span>SRV-DC</span>' + dns('192.168.1.14') + '<span>SRV-DC02</span>' + dns('192.168.1.15') + '<span>Google</span>' + dns('8.8.8.8') + '<span>Cloudflare</span>' + dns('1.1.1.1') + '</div></div>';
  h += '<div class="card"><small>Sefaz NF-e (SVRS)</small><div class="big ' + (sef === 0 ? 'ok' : sef === 2 ? 'warn' : sef === 3 ? 'bad' : 'mut') + '">' + sefTxt + '</div><div class="mut tiny">' + NS.esc(D.sefaz['sefaz.svrs.text'] || '') + '</div></div>';
  h += '<div class="card"><small>Problemas ativos (internet, links, MTR)</small><div class="big ' + (high ? 'bad' : D.probs.length ? 'warn' : 'ok') + '">' + D.probs.length + '</div><div class="mut tiny">' + high + ' de severidade alta</div></div>';
  h += '</section>';
  const pk = Object.keys(st.k).filter(function (k) { return k.indexOf('status.code[') === 0; });
  h += '<h2>Status oficial dos provedores <small>passe o mouse para ver o incidente</small></h2><section class="prov">';
  pk.forEach(function (k) {
    const it = st.k[k], c = NS.num(it.lastvalue), name = it.name.replace(/^Status oficial – /, '').replace(/: situação$/, '');
    const tk = k.replace('status.code', 'status.text'), txt = st.k[tk] ? st.k[tk].lastvalue : '';
    h += '<div class="pv s' + c + '" title="' + NS.esc(txt) + '"><b>' + NS.esc(name) + '</b><span>' + (NS.PROV[c] || '—') + '</span></div>';
  });
  h += '</section>';
  h += '<h2>Links e IPs públicos <small>últimos 7 dias · 1 quadrado = 1 hora · passe o mouse para detalhes · <b style="color:#ff4d6d">■</b> fora · <b style="color:#ffb547">■</b> caiu alguns minutos · <b style="color:#d6e36b">■</b> perda de pacotes</small></h2><section class="links">';
  D.links.forEach(function (l) {
    const up = NS.num(NS.v(l, 'icmpping')), lat = NS.num(NS.v(l, 'icmppingsec')), loss = NS.num(NS.v(l, 'icmppingloss'));
    const t = NS.timeline(l.k['icmppingloss'] ? D.tUp[l.k['icmppingloss'].itemid] : null);
    const lid = l.k['icmppingsec'] && l.k['icmppingsec'].itemid;
    h += '<div class="lk"><div class="lkh"><span class="dot ' + (up ? 'ok' : 'bad') + '"></span><b>' + NS.esc(l.name.replace(/^Link /, '')) + '</b><span class="mono">' + NS.ms(lat) + '</span><span class="mono ' + ((loss || 0) > 5 ? 'bad' : (loss || 0) > 0 ? 'warn' : 'mut') + '">perda ' + (loss == null ? '—' : loss.toFixed(0) + '%') + '</span><span class="tag ' + (t.down ? 'bad' : t.part ? 'warn' : 'ok') + '">' + (t.down ? t.down + ' h fora' + (t.part ? ' · ' + t.part + ' quedas' : '') : t.part ? t.part + ' quedas curtas' : 'sem quedas') + '</span></div>' + t.html + '<div class="lkf"><span class="mut tiny">latência 48 h</span>' + NS.spark(D.tLat[lid]) + '</div></div>';
  });
  h += '</section>';
  h += '<div class="cols"><div><h2>Destinos externos <small>ping · porta · página (HTTPS) · disponibilidade 24 h</small></h2><table class="tb"><thead><tr><th>Destino</th><th>Ping</th><th>Latência</th><th>Perda</th><th>Porta</th><th>Conexão</th><th>Página</th><th>24 h</th></tr></thead><tbody>';
  D.targets.forEach(function (t) {
    const p = t.k['icmpping'] ? NS.num(t.k['icmpping'].lastvalue) : null;
    const lat = NS.num(NS.v(t, 'icmppingsec')), loss = NS.num(NS.v(t, 'icmppingloss'));
    const tcpk = t.k['net.tcp.service[tcp,,{$INET.PORT}]'], tcpv = tcpk ? NS.num(tcpk.lastvalue) : null;
    const perf = NS.num(NS.v(t, 'net.tcp.service.perf[tcp,,{$INET.PORT}]'));
    const http = NS.num(NS.v(t, 'http.app.status'));
    const av = tcpk && D.tAv[tcpk.itemid] && D.tAv[tcpk.itemid].n ? D.tAv[tcpk.itemid].s / D.tAv[tcpk.itemid].n * 100 : null;
    const pill = function (ok, txt) { return '<span class="pl ' + (ok == null ? 'na' : ok ? 'ok' : 'bad') + '">' + txt + '</span>'; };
    h += '<tr><td>' + NS.esc(t.name.replace(/^Internet - /, '')) + '</td><td>' + (p == null ? pill(null, 'sem ICMP') : pill(p === 1, p === 1 ? 'OK' : 'FORA')) + '</td><td class="mono">' + NS.ms(lat) + '</td><td class="mono ' + ((loss || 0) > 5 ? 'bad' : (loss || 0) > 0 ? 'warn' : '') + '">' + (loss == null ? '—' : loss.toFixed(0) + '%') + '</td><td>' + (tcpv == null ? pill(null, '—') : pill(tcpv === 1, tcpv === 1 ? 'OK' : 'FORA')) + '</td><td class="mono ' + ((perf || 0) > 0.5 ? 'warn' : '') + '">' + NS.ms(perf) + '</td><td>' + (http == null ? pill(null, '—') : pill(http < 500, String(http))) + '</td><td class="mono ' + (av == null ? '' : av >= 99.9 ? 'ok' : av >= 99 ? 'warn' : 'bad') + '">' + (av == null ? '—' : av.toFixed(2) + '%') + '</td></tr>';
  });
  h += '</tbody></table></div><div><h2>Velocidade dos links <small>último speedtest</small></h2><section class="spd">';
  D.speed.forEach(function (s) {
    const dl = Object.values(s.k).find(function (i) { return /Download Speed/.test(i.name); }), ul = Object.values(s.k).find(function (i) { return /Upload Speed/.test(i.name); });
    const isp = Object.values(s.k).find(function (i) { return /ISP Provider/.test(i.name); });
    h += '<div class="card sp2"><b>' + (/Frionline/.test(s.name) ? 'Teste Frionline' : 'Teste Openlink') + '</b><span class="mut tiny">saiu pela operadora: <b class="acc">' + NS.esc(isp ? isp.lastvalue : '—') + '</b></span><div><span class="mut tiny">⬇ download</span><span class="big2">' + (dl ? NS.rate(dl.lastvalue, dl.units) : '—') + '</span></div><div><span class="mut tiny">⬆ upload</span><span class="big2">' + (ul ? NS.rate(ul.lastvalue, ul.units) : '—') + '</span></div><div class="mut tiny">medido há ' + (dl ? NS.ago(dl.lastclock) : '—') + '</div></div>';
  });
  h += '</section><h2>Problemas ativos</h2><div class="probs">' + (D.probs.length ? D.probs.slice(0, 12).map(function (p) { return '<div class="pr sv' + p.severity + '"><span>' + NS.SEV[+p.severity] + '</span><b>' + NS.esc(p.name) + '</b><i>' + NS.ago(+p.clock) + '</i></div>'; }).join('') : '<div class="mut">Nenhum problema ativo</div>') + '</div></div></div>';
  const mx = Math.max.apply(null, D.mtr.map(function (m) { return NS.num(m.k['mtr.destination.worst'] && m.k['mtr.destination.worst'].lastvalue) || 0; }).concat([1]));
  h += '<h2>MTR – caminho até cada destino <small>barra: melhor → pior · traço branco = média · perda, saltos e onde a perda começa</small></h2><table class="tb mtr"><thead><tr><th>Destino</th><th>IP</th><th style="width:34%">Latência</th><th>Média</th><th>Jitter</th><th>Perda</th><th>Saltos</th><th>Primeiro salto com perda</th></tr></thead><tbody>';
  D.mtr.forEach(function (m) {
    const g = function (k) { return NS.num(NS.v(m, k)); };
    const b = g('mtr.destination.best'), a = g('mtr.destination.avg'), w = g('mtr.destination.worst'), sd = g('mtr.destination.stdev'), ls = g('mtr.destination.loss'), hp = g('mtr.hops');
    const fl = NS.v(m, 'mtr.hop.firstpersistentloss') || '—';
    const pc = function (x) { return ((x || 0) / mx * 100).toFixed(1); };
    h += '<tr><td>' + NS.esc(m.name.replace(/^MTR - /, '')) + '</td><td class="mono mut">' + NS.esc(NS.v(m, 'mtr.destination.host') || '') + '</td><td><div class="rng"><i style="left:' + pc(b) + '%;width:' + Math.max(0.6, pc(w) - pc(b)) + '%"></i><em style="left:' + pc(a) + '%"></em></div></td><td class="mono ' + ((a || 0) > 150 ? 'bad' : (a || 0) > 80 ? 'warn' : 'ok') + '">' + (a == null ? '—' : a.toFixed(1) + ' ms') + '</td><td class="mono ' + ((sd || 0) > 30 ? 'bad' : (sd || 0) > 10 ? 'warn' : '') + '">' + (sd == null ? '—' : sd.toFixed(1)) + '</td><td><span class="pl ' + ((ls || 0) >= 5 ? 'bad' : (ls || 0) > 0 ? 'warn' : 'ok') + '">' + (ls == null ? '—' : ls.toFixed(1) + '%') + '</span></td><td class="mono">' + (hp == null ? '—' : hp) + '</td><td class="' + (/Nenhuma/.test(fl) ? 'ok' : 'warn') + '">' + (/Nenhuma/.test(fl) ? '✓ sem perda' : NS.esc(fl)) + '</td></tr>';
  });
  h += '</tbody></table>';
  NS.$('#body').innerHTML = h;
  NS.$('#upd').textContent = 'atualizado ' + new Date().toLocaleTimeString('pt-BR');
};
NS.tick = async function () {
  const u = NS.$('#upd');
  try { if (u) u.textContent = 'atualizando…'; NS.render(await NS.load()); }
  catch (e) { if (u) u.textContent = 'erro: ' + e.message; }
};
NS.clock = function () { const c = NS.$('#clk'); if (c) c.textContent = new Date().toLocaleString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }); };
NS.init = function () {
  if (NS.t1) clearInterval(NS.t1); if (NS.t2) clearInterval(NS.t2);
  NS.clock(); NS.tick();
  NS.t1 = setInterval(NS.tick, 60000); NS.t2 = setInterval(NS.clock, 15000);
};
NS.init();
