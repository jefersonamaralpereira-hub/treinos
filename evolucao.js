'use strict';
/* EVOLUÇÃO: recordes, gráfico, semana e calendário. */

/* ----- Recordes ----- */
const melhorSerie = r => r.series.reduce((a, s) => s.kg > a.kg || (s.kg === a.kg && s.reps > a.reps) ? s : a);
const volume = r => r.series.reduce((n, s) => n + s.kg * s.reps, 0);
// O que o gráfico mede: kg, segundos (prancha) ou repetições (quando nunca houve carga)
const unidadeDe = id => exer(id).tempo ? 'segundos' : historico(id).some(r => melhorSerie(r).kg) ? 'kg' : 'repetições';
const melhorValor = (r, un) => un === 'kg' ? melhorSerie(r).kg : Math.max(...r.series.map(s => s.reps));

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

const mesCurto = s => { const d = comoData(s), m = d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''); return `${d.getDate()} ${m}${d.getFullYear() === new Date().getFullYear() ? '' : ' ' + d.getFullYear()}`; };
const diaCurto = s => s === dataLocal() ? 'Hoje' : mesCurto(s);

/* ----- Tela de um exercício ----- */
function telaExercicio(id) {
  const e = exer(id), lista = historico(id), sug = sugestao(id), r = recordes(id), un = unidade = unidadeDe(id), vol = un === 'kg' && ui.grafico === 'volume';
  const iguais = x => x.series.every(s => s.kg === x.series[0].kg && s.reps === x.series[0].reps);
  return `<header class="cena simples"><button class="voltar" data-a="verHist" data-id="">‹ Histórico</button><h1 class="${e.nome.length > 24 ? 'longo' : ''}">${esc(e.nome)}</h1></header>
    ${r ? `<section class="evolucao">${un === 'kg' ? `<div class="escolha-grafico"><button data-a="tipoGrafico" data-v="carga" aria-pressed="${!vol}">Carga</button><button data-a="tipoGrafico" data-v="volume" aria-pressed="${vol}">Volume</button></div>` : ''}
      <div id="leitura">${leitura('Recorde', vol ? volume(r.volume) : Math.max(...lista.map(x => melhorValor(x, un))))}</div>${grafico(id)}${vol ? '<p class="suave">Volume é a soma de carga × repetições do dia.</p>' : ''}</section>` : ''}
    <div class="bloco">${sug ? `<div class="item"><span class="medio">Próxima vez</span><b>${sug.texto}</b></div>` : ''}
    ${lista.map(x => `<button class="item registro" data-a="editarReg" data-id="${esc(x.id)}" aria-label="Editar ${dataBonita(x.data)}, ${resumo(x.series, id)}"><span class="medio">${diaCurto(x.data)}</span><span>${iguais(x) ? `${x.series.length > 1 ? `<span class="medio">${x.series.length} séries  </span>` : ''}${resumo(x.series.slice(0, 1), id)}` : resumo(x.series, id)}</span></button>`).join('') || '<p>Nenhum registro.</p>'}</div>`;
}

/* ----- Gráfico de linha ----- */
let pontos = [], unidade = 'kg';

function grafico(id) {
  const porDia = new Map(), vol = unidade === 'kg' && ui.grafico === 'volume';
  for (const r of historico(id)) porDia.set(r.data, vol ? (porDia.get(r.data) || 0) + volume(r) : Math.max(porDia.get(r.data) || 0, melhorValor(r, unidade)));
  const v = [...porDia].sort((a, b) => a[0] < b[0] ? -1 : 1);
  pontos = [];
  if (v.length < 2) return '<p class="vazio">O gráfico aparece no segundo dia de registro.</p>';
  const L = 350, A = 170, topo = 10, base = 40;
  let min = Math.min(...v.map(x => x[1])), max = Math.max(...v.map(x => x[1]));
  if (min === max) { min = Math.max(0, min - 5); max += 5; }
  const t0 = +comoData(v[0][0]), t1 = +comoData(v[v.length - 1][0]);
  const x = d => (comoData(d) - t0) / (t1 - t0) * (L - 7), y = n => topo + (max - n) / (max - min) * (A - topo - base);
  pontos = v.map(([d, n]) => ({ d, n, x: x(d), y: y(n) }));
  const u = pontos[pontos.length - 1], linha = pontos.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('');
  return `<svg class="grafico" id="grafico" viewBox="0 0 ${L} ${A}" role="img" aria-label="Evolução: de ${num(v[0][1])} ${unidade} em ${diaCurto(v[0][0])} para ${num(u.n)} ${unidade} em ${diaCurto(u.d)}">
    <defs><linearGradient id="sombra" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#fff" stop-opacity=".24"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
    <path class="area" d="${linha}L${u.x.toFixed(1)} ${A}L0 ${A}Z"/><line class="mira" id="mira" x1="${u.x}" x2="${u.x}" y1="${topo}" y2="${A}"/><path class="linha" d="${linha}"/><circle class="ponto" id="alvo" cx="${u.x}" cy="${u.y}" r="6"/></svg>
    <p class="suave datas"><span>${diaCurto(v[0][0])}</span><span>${diaCurto(u.d)}</span></p>`;
}
const leitura = (nome, n) => { const t = num(ui.grafico === 'volume' ? Math.round(n) : n); return `<p class="medio">${nome}</p><p class="carga" data-l="${t.length}">${t}<small>${unidade}</small></p>`; };

// Tocar ou arrastar no gráfico mostra o valor do dia mais próximo no número grande
function lerGrafico(ev) {
  const g = ev.target.closest && ev.target.closest('#grafico');
  if (!g || !pontos.length) return;
  const c = g.getBoundingClientRect(), px = (ev.clientX - c.left) / c.width * 350;
  const p = pontos.reduce((a, b) => Math.abs(b.x - px) < Math.abs(a.x - px) ? b : a);
  $('#leitura').innerHTML = leitura(diaCurto(p.d), p.n);
  g.classList.add('lendo');
  $('#mira').setAttribute('x1', p.x); $('#mira').setAttribute('x2', p.x);
  $('#alvo').setAttribute('cx', p.x); $('#alvo').setAttribute('cy', p.y);
}
document.addEventListener('pointerdown', lerGrafico);
document.addEventListener('pointermove', lerGrafico);

/* ----- Semana e calendário ----- */
const LETRAS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const diasTreinados = () => new Set(dados.registros.map(r => r.data));
const somaDias = (s, n) => { const d = comoData(s); d.setDate(d.getDate() + n); return dataLocal(d); };

const anelGrande = (n, total) => `<span class="anel"><svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="20"/>${n ? `<circle class="arco" cx="22" cy="22" r="20" pathLength="100" stroke-dasharray="${Math.min(100, n / Math.max(1, total) * 100)} 100"/>` : ''}</svg><span><strong>${n}</strong>/${total}</span></span>`;

function semana() {
  const hoje = dataLocal(), inicio = somaDias(hoje, -comoData(hoje).getDay());
  return LETRAS.map((l, i) => { const d = somaDias(inicio, i); return { l, hoje: d === hoje, s: dados.registros.filter(r => r.data === d).reduce((t, r) => t + r.series.length, 0) }; });
}
// Cada barra é um dia; a altura é o número de séries feitas
function graficoSemana() {
  const dias = semana(), maior = Math.max(20, ...dias.map(x => x.s));
  return `<button class="colunas" data-a="verCalendario" aria-label="Séries por dia nesta semana. Abrir calendário">${dias.map(x => `<span class="${x.s ? 'foi' : ''} ${x.hoje ? 'hoje' : ''}"><i style="height:${x.s ? Math.round(10 + x.s / maior * 44) : 5}px"></i>${x.l}</span>`).join('')}</button>`;
}
function linhaSemana() {
  const n = semana().filter(x => x.s).length, meta = dados.perfil.dias;
  return `<button class="item" data-a="verCalendario"><span class="medio">Nesta semana</span><span>${n} de ${meta} dias</span></button>`;
}
// Recorde mais recente entre os exercícios com pelo menos dois registros
function linhaRecorde() {
  const l = dados.exercicios.filter(e => historico(e.id).length > 1).map(e => ({ e, r: recordes(e.id) })).sort((a, b) => a.r.dataCarga < b.r.dataCarga ? 1 : -1)[0];
  if (!l) return '';
  return `<button class="item" data-a="abrirRecorde" data-id="${esc(l.e.id)}"><span class="medio">Recorde<span class="suave">${esc(l.e.nome)}</span></span><span>${escrita(l.r.carga, l.e.id)}</span></button>`;
}
function linhaSuplementos() {
  const t = dados.tomados[dataLocal()] || [], n = dados.suplementos.filter(s => t.includes(s.id)).length;
  return `<button class="item" data-a="aba" data-id="suplementos"><span class="medio">Suplementos</span><span>${n} de ${dados.suplementos.length} hoje</span></button>`;
}

function telaCalendario() {
  const [a, m] = ui.mes.split('-').map(Number), total = new Date(a, m, 0).getDate(), vazios = new Date(a, m - 1, 1).getDay(), feitos = diasTreinados(), hoje = dataLocal();
  const dias = Array.from({ length: total }, (_, i) => `${ui.mes}-${String(i + 1).padStart(2, '0')}`), n = dias.filter(d => feitos.has(d)).length;
  const nome = new Date(a, m - 1, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  const doDia = dados.registros.filter(r => r.data === ui.diaCal);
  return `<div class="dias"><button data-a="mes" data-v="-1" aria-label="Mês anterior">‹</button><b>${nome}</b><button data-a="mes" data-v="1" aria-label="Próximo mês" ${ui.mes >= hoje.slice(0, 7) ? 'disabled' : ''}>›</button></div>
    <p class="carga" data-l="2">${n}<small>${n === 1 ? 'dia de treino' : 'dias de treino'}</small></p>
    <div class="calendario">${LETRAS.map(l => `<small>${l}</small>`).join('')}${'<span></span>'.repeat(vazios)}${dias.map((d, i) => `<button data-a="diaCal" data-v="${d}" class="${feitos.has(d) ? 'foi' : ''} ${d === hoje ? 'hoje' : ''}" aria-pressed="${ui.diaCal === d}" aria-label="Dia ${i + 1}${feitos.has(d) ? ', treinou' : ''}">${i + 1}</button>`).join('')}</div>
    ${ui.diaCal ? `<h2>${dataBonita(ui.diaCal)}</h2>` + (doDia.length ? `<div class="bloco">${doDia.map(r => `<button class="item" data-a="verHist" data-id="${esc(r.ex)}"><span>${esc(exer(r.ex).nome)}<span class="suave">${resumo(r.series, r.ex)}</span></span><span aria-hidden="true">›</span></button>`).join('')}</div>` : '<p class="suave">Sem treino registrado.</p>') : ''}`;
}

const acoesEvolucao = {
  abrirRecorde({ id }) { Object.assign(ui, { aba: 'historico', calendario: false, hist: id, grafico: 'carga' }); mostrar(true); },
  tipoGrafico({ v }) { ui.grafico = v; mostrar(); },
  verCalendario() { Object.assign(ui, { aba: 'historico', hist: null, calendario: true, mes: dataLocal().slice(0, 7), diaCal: null }); mostrar(true); },
  verExercicios() { ui.calendario = false; mostrar(true); },
  mes({ v }) { const [a, m] = ui.mes.split('-').map(Number); ui.mes = dataLocal(new Date(a, m - 1 + Number(v), 1, 12)).slice(0, 7); ui.diaCal = null; mostrar(); },
  diaCal({ v }) { ui.diaCal = v; mostrar(); },
};
