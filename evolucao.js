'use strict';
/* EVOLUÇÃO: recordes, gráfico, semana e calendário. */

/* ----- Recordes ----- */
const melhorSerie = r => r.series.reduce((a, s) => s.kg > a.kg || (s.kg === a.kg && s.reps > a.reps) ? s : a);
const volume = r => r.series.reduce((n, s) => n + s.kg * s.reps, 0);

function recordes(id) {
  const h = historico(id);
  if (!h.length) return null;
  const carga = h.reduce((a, r) => { const x = melhorSerie(r), y = melhorSerie(a); return x.kg > y.kg || (x.kg === y.kg && x.reps >= y.reps) ? r : a; });
  return { carga: melhorSerie(carga), dataCarga: carga.data, volume: h.reduce((a, r) => volume(r) >= volume(a) ? r : a) };
}

// O registro mais novo bateu o recorde? (a primeira vez não conta)
function bateuRecorde(id, novo) {
  const antes = historico(id).filter(r => r.id !== novo.id);
  if (!antes.length) return false;
  const n = melhorSerie(novo);
  return antes.every(r => { const m = melhorSerie(r); return n.kg > m.kg || (n.kg === m.kg && n.reps > m.reps); });
}

function blocoEvolucao(id) {
  const r = recordes(id);
  if (!r) return '';
  return `<div class="dupla placar"><div class="cartao"><span class="suave">Maior carga</span><strong>${num(r.carga.kg)} <small>kg × ${r.carga.reps}</small></strong><span class="suave">${dataBonita(r.dataCarga)}</span></div>
    <div class="cartao"><span class="suave">Maior volume</span><strong>${num(volume(r.volume))} <small>kg</small></strong><span class="suave">${dataBonita(r.volume.data)}</span></div></div>
    <section class="cartao"><div class="opcoes"><button data-a="tipoGrafico" data-v="carga" aria-pressed="${ui.grafico !== 'volume'}">Carga</button><button data-a="tipoGrafico" data-v="volume" aria-pressed="${ui.grafico === 'volume'}">Volume</button></div>${grafico(id)}
    <p class="suave nota">${ui.grafico === 'volume' ? 'Volume é a soma de carga × repetições de todas as séries do dia.' : 'Maior carga usada em cada dia.'}</p></section>`;
}

/* ----- Gráfico de linha ----- */
let pontos = [];
const dataCurta = s => comoData(s).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });

function grafico(id) {
  const porDia = new Map(), vol = ui.grafico === 'volume';
  for (const r of historico(id)) porDia.set(r.data, vol ? (porDia.get(r.data) || 0) + volume(r) : Math.max(porDia.get(r.data) || 0, melhorSerie(r).kg));
  const v = [...porDia].sort((a, b) => a[0] < b[0] ? -1 : 1);
  pontos = [];
  if (v.length < 2) return '<p class="vazio">O gráfico aparece no segundo dia de registro.</p>';
  const L = 340, A = 170, esq = 8, dir = 46, topo = 14, base = 26;
  let min = Math.min(...v.map(x => x[1])), max = Math.max(...v.map(x => x[1]));
  if (min === max) { min = Math.max(0, min - 5); max += 5; }
  const t0 = +comoData(v[0][0]), t1 = +comoData(v[v.length - 1][0]);
  const x = d => esq + 6 + (comoData(d) - t0) / (t1 - t0) * (L - esq - dir - 12), y = n => topo + (max - n) / (max - min) * (A - topo - base);
  pontos = v.map(([d, n]) => ({ d, n, x: x(d), y: y(n) }));
  const u = pontos[pontos.length - 1], linha = pontos.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('');
  return `<p class="leitura" id="leitura">${leitura(u)}</p><svg class="grafico" id="grafico" viewBox="0 0 ${L} ${A}" role="img" aria-label="Evolução: de ${num(v[0][1])} kg em ${dataCurta(v[0][0])} para ${num(u.n)} kg em ${dataCurta(u.d)}">
    ${[max, (max + min) / 2, min].map(n => `<line class="grade" x1="${esq}" x2="${L - dir}" y1="${y(n)}" y2="${y(n)}"/><text x="${L}" y="${y(n) + 4}" text-anchor="end">${num(Math.round(n * 10) / 10)}</text>`).join('')}
    <line class="mira" id="mira" x1="${u.x}" x2="${u.x}" y1="${topo}" y2="${A - base}"/><path class="linha" d="${linha}"/>
    ${pontos.length <= 15 ? pontos.map(p => `<circle class="ponto" cx="${p.x}" cy="${p.y}" r="4"/>`).join('') : ''}<circle class="ponto atual" id="alvo" cx="${u.x}" cy="${u.y}" r="6"/>
    <text x="${esq}" y="${A - 5}">${dataCurta(v[0][0])}</text><text x="${L - dir}" y="${A - 5}" text-anchor="end">${dataCurta(u.d)}</text></svg>`;
}
const leitura = p => `<b>${num(p.n)} kg</b> <span class="suave">${dataBonita(p.d)}</span>`;

// Tocar ou arrastar no gráfico mostra o valor do dia mais próximo
function lerGrafico(ev) {
  const g = ev.target.closest('#grafico');
  if (!g || !pontos.length) return;
  const c = g.getBoundingClientRect(), px = (ev.clientX - c.left) / c.width * 340;
  const p = pontos.reduce((a, b) => Math.abs(b.x - px) < Math.abs(a.x - px) ? b : a);
  $('#leitura').innerHTML = leitura(p);
  $('#mira').setAttribute('x1', p.x); $('#mira').setAttribute('x2', p.x);
  $('#alvo').setAttribute('cx', p.x); $('#alvo').setAttribute('cy', p.y);
}
document.addEventListener('pointerdown', lerGrafico);
document.addEventListener('pointermove', lerGrafico);

/* ----- Semana e calendário ----- */
const LETRAS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const diasTreinados = () => new Set(dados.registros.map(r => r.data));
const somaDias = (s, n) => { const d = comoData(s); d.setDate(d.getDate() + n); return dataLocal(d); };

function cartaoSemana() {
  const hoje = dataLocal(), inicio = somaDias(hoje, -comoData(hoje).getDay()), feitos = diasTreinados();
  const dias = LETRAS.map((l, i) => ({ l, d: somaDias(inicio, i) })), n = dias.filter(x => feitos.has(x.d)).length, meta = dados.perfil.dias;
  return `<button class="cartao semana" data-a="verCalendario"><span class="semana-topo"><b>Nesta semana</b><span><strong>${n}</strong> de ${plural(meta, 'dia', 'dias')} ›</span></span>
    <span class="trilho"><i style="width:${Math.min(100, n / meta * 100)}%"></i></span>
    <span class="bolinhas">${dias.map(x => `<span class="${feitos.has(x.d) ? 'foi' : ''} ${x.d === hoje ? 'hoje' : ''}"><small>${x.l}</small><i>${feitos.has(x.d) ? '✓' : ''}</i><small>${+x.d.slice(8)}</small></span>`).join('')}</span></button>`;
}

function telaCalendario() {
  const [a, m] = ui.mes.split('-').map(Number), total = new Date(a, m, 0).getDate(), vazios = new Date(a, m - 1, 1).getDay(), feitos = diasTreinados(), hoje = dataLocal();
  const dias = Array.from({ length: total }, (_, i) => `${ui.mes}-${String(i + 1).padStart(2, '0')}`), n = dias.filter(d => feitos.has(d)).length;
  const nome = new Date(a, m - 1, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  const doDia = dados.registros.filter(r => r.data === ui.diaCal);
  return `<div class="dias"><button data-a="mes" data-v="-1" aria-label="Mês anterior">‹</button><b>${nome}</b><button data-a="mes" data-v="1" aria-label="Próximo mês" ${ui.mes >= hoje.slice(0, 7) ? 'disabled' : ''}>›</button></div>
    <section class="cartao"><p><strong class="grande">${n}</strong> ${n === 1 ? 'dia de treino' : 'dias de treino'} no mês</p>
    <div class="calendario">${LETRAS.map(l => `<small>${l}</small>`).join('')}${'<span></span>'.repeat(vazios)}${dias.map((d, i) => `<button data-a="diaCal" data-v="${d}" class="${feitos.has(d) ? 'foi' : ''} ${d === hoje ? 'hoje' : ''}" aria-pressed="${ui.diaCal === d}" aria-label="Dia ${i + 1}${feitos.has(d) ? ', treinou' : ''}">${i + 1}</button>`).join('')}</div></section>
    ${ui.diaCal ? `<h2>${dataBonita(ui.diaCal)}</h2>` + (doDia.map(r => `<button class="item" data-a="verHist" data-id="${esc(r.ex)}"><span>${esc(exer(r.ex).nome)}<span class="suave">${esc(r.treino)}</span><span class="suave">${resumo(r.series)}</span></span><span aria-hidden="true">›</span></button>`).join('') || '<p class="suave">Sem treino registrado.</p>') : '<p class="suave">Toque em um dia para ver o treino.</p>'}`;
}

const acoesEvolucao = {
  tipoGrafico({ v }) { ui.grafico = v; mostrar(); },
  verCalendario() { Object.assign(ui, { aba: 'historico', hist: null, calendario: true, mes: dataLocal().slice(0, 7), diaCal: null }); mostrar(true); },
  verExercicios() { ui.calendario = false; mostrar(true); },
  mes({ v }) { const [a, m] = ui.mes.split('-').map(Number); ui.mes = dataLocal(new Date(a, m - 1 + Number(v), 1, 12)).slice(0, 7); ui.diaCal = null; mostrar(); },
  diaCal({ v }) { ui.diaCal = v; mostrar(); },
};
