'use strict';

/* ========== 1. CONFIGURAÇÕES E DADOS INICIAIS ========== */

const CHAVE = 'meus-treinos:v1';   // nome da "gaveta" onde os dados ficam no aparelho
const REP_MIN = 8, REP_MAX = 12;   // faixa de repetições da progressão
const GRUPOS = ['Peito', 'Tríceps', 'Ombro', 'Costas', 'Bíceps', 'Pernas', 'Panturrilha', 'Abdômen'];

function dadosIniciais() {
  // [código, nome, grupo, aumento mínimo em kg, carga inicial]
  const ex = [
    ['sup-reto', 'Supino reto', 'Peito', 2], ['sup-incl', 'Supino inclinado', 'Peito', 2],
    ['voador', 'Voador na máquina', 'Peito', 5], ['sup-maq', 'Supino na máquina', 'Peito', 5],
    ['crucifixo', 'Crucifixo com halteres', 'Peito', 2],
    ['tri-cross', 'Tríceps no crossover', 'Tríceps', 5], ['tri-testa', 'Tríceps testa deitado', 'Tríceps', 2],
    ['tri-corda', 'Tríceps com corda', 'Tríceps', 5], ['tri-frances', 'Tríceps francês com halter', 'Tríceps', 2],
    ['desenv-maq', 'Desenvolvimento na máquina', 'Ombro', 5], ['elev-front', 'Elevação frontal com anilha', 'Ombro', 5, 10],
    ['elev-lat', 'Elevação lateral com halteres', 'Ombro', 2], ['desenv-halt', 'Desenvolvimento com halteres', 'Ombro', 2],
    ['puxada', 'Puxada alta', 'Costas', 5], ['rem-halter', 'Remada com halter alternada no banco', 'Costas', 2],
    ['rem-baixa', 'Remada baixa', 'Costas', 5], ['rem-maq', 'Remada na máquina', 'Costas', 5],
    ['scott', 'Rosca Scott com barra', 'Bíceps', 2], ['rosca-direta', 'Rosca direta com barra', 'Bíceps', 2],
    ['rosca-conc', 'Rosca concentrada alternada', 'Bíceps', 2], ['martelo', 'Rosca martelo', 'Bíceps', 2],
    ['flexora', 'Cadeira flexora', 'Pernas', 5], ['extensora', 'Cadeira extensora', 'Pernas', 5],
    ['leg', 'Leg press', 'Pernas', 10], ['agacha', 'Agachamento com barra', 'Pernas', 2],
    ['pant-pe', 'Panturrilha em pé na máquina', 'Panturrilha', 5], ['pant-sent', 'Panturrilha sentado', 'Panturrilha', 5],
    ['abd-maq', 'Abdominal na máquina', 'Abdômen', 5], ['abd-polia', 'Abdominal na polia', 'Abdômen', 5],
    ['inverso', 'Crucifixo inverso na máquina', 'Ombro', 5], ['lat-polia', 'Elevação lateral na polia', 'Ombro', 5],
    ['stiff', 'Stiff com halteres', 'Pernas', 2],
  ].map(([id, nome, grupo, passo, inicio = 0]) => ({ id, nome, grupo, passo, inicio, arquivado: false }));
  const t = (id, ...itens) => ({ id, nome: 'Treino ' + id, itens });
  const i = (ex, series) => ({ ex, series });
  return {
    app: 'meus-treinos', versao: 1, exercicios: ex,
    treinos: [
      t('A', i('sup-reto', 4), i('sup-incl', 3), i('voador', 4), i('tri-cross', 4), i('tri-testa', 3), i('desenv-maq', 4), i('elev-front', 3)),
      t('B', i('puxada', 4), i('rem-halter', 4), i('scott', 4), i('rosca-direta', 4), i('rosca-conc', 3)),
      // Item sem exercício = "a definir": só guarda o grupo muscular
      t('C', i('flexora', 3), { ex: null, grupo: 'Panturrilha', series: 3 }, { ex: null, grupo: 'Abdômen', series: 3 }),
    ],
    registros: [], sessao: null,
    suplementos: [{ id: 'creatina', nome: 'Creatina' }, { id: 'whey', nome: 'Whey' }],
    tomados: {}, ultimaCopia: null,
    biblioteca: 2, perfil: { dias: 5, foco: ['Tríceps', 'Ombro', 'Bíceps', 'Abdômen'] }, anterior: null,
  };
}

/* ========== 2. FERRAMENTAS PEQUENAS ========== */

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const limitar = (n, min, max) => Math.min(max, Math.max(min, n));
const kgOk = n => Math.round(limitar(n, 0, 999) * 100) / 100;
const repOk = n => Math.round(limitar(n, 0, 99));
const num = n => n.toLocaleString('pt-BR', { maximumFractionDigits: 2, useGrouping: false });
const lerNum = s => { const t = String(s).trim().replace(',', '.'); return t === '' || !isFinite(t) ? null : Number(t); };
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const mesmoNome = (a, b) => a.trim().localeCompare(b.trim(), 'pt-BR', { sensitivity: 'base' }) === 0;

function dataLocal(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
const comoData = s => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d, 12); };
const dataBonita = s => s === dataLocal() ? 'Hoje' : comoData(s).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' });

const HALTER = '<svg class="halter" viewBox="0 0 120 60" aria-hidden="true"><rect x="22" y="26" width="76" height="8" rx="2"/><rect x="24" y="6" width="13" height="48" rx="4"/><rect x="10" y="15" width="10" height="30" rx="4"/><rect x="83" y="6" width="13" height="48" rx="4"/><rect x="100" y="15" width="10" height="30" rx="4"/></svg>';

let relogioAviso;
function aviso(texto) {
  $('#aviso').textContent = texto;
  $('#aviso').classList.add('visivel');
  clearTimeout(relogioAviso);
  relogioAviso = setTimeout(() => $('#aviso').classList.remove('visivel'), 3500);
}

/* ========== 3. SALVAR E LER NO APARELHO ========== */

let dados = carregar();
let ui = { aba: 'treino', aberto: 0, hist: null, editar: null, lista: false, dia: dataLocal(), plano: false, calendario: false, mes: dataLocal().slice(0, 7), diaCal: null, grafico: 'carga' };

function carregar() {
  let texto = null;
  try {
    texto = localStorage.getItem(CHAVE);
    if (texto) return conferir(JSON.parse(texto));
  } catch (e) {
    // Dados com defeito: guarda uma cópia antes de recomeçar, para não perder nada
    try { if (texto) localStorage.setItem(CHAVE + ':defeito', texto); } catch (_) { /* sem espaço */ }
    setTimeout(() => aviso('Não consegui ler os dados salvos. Importe sua última cópia em Ajustes.'), 300);
  }
  return dadosIniciais();
}

function salvar() {
  try { localStorage.setItem(CHAVE, JSON.stringify(dados)); return true; }
  catch (e) { aviso('Atenção: não foi possível salvar. Exporte uma cópia em Ajustes.'); return false; }
}

// Confere e limpa os dados (usado ao abrir o app e ao importar uma cópia)
function conferir(d) {
  const falha = () => { throw new Error('formato inválido'); };
  if (!d || d.app !== 'meus-treinos' || d.versao !== 1) falha();
  for (const k of ['exercicios', 'treinos', 'registros', 'suplementos']) if (!Array.isArray(d[k])) falha();
  const txt = v => (typeof v === 'string' && v.trim() ? v.trim().slice(0, 80) : falha());
  const n = v => (typeof v === 'number' && isFinite(v) ? v : falha());
  const dia = v => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : falha());
  const qtd = v => limitar(Math.round(n(v)), 1, 12);
  const exercicios = d.exercicios.map(e => ({
    id: txt(e.id), nome: txt(e.nome), grupo: GRUPOS.includes(e.grupo) ? e.grupo : falha(),
    passo: n(e.passo) > 0 ? kgOk(e.passo) : falha(), inicio: kgOk(n(e.inicio)), arquivado: !!e.arquivado,
  }));
  const ids = new Set(exercicios.map(e => e.id));
  if (ids.size !== exercicios.length) falha();
  const ref = v => (ids.has(v) ? v : falha());
  const series = l => (Array.isArray(l) ? l.map(s => ({ kg: kgOk(n(s.kg)), reps: repOk(n(s.reps)), ...(s.feita ? { feita: true } : {}) })) : falha());
  const lerTreinos = l => l.map(t => ({
    id: txt(t.id), nome: txt(t.nome),
    itens: t.itens.map(i => i.ex ? { ex: ref(i.ex), series: qtd(i.series) }
      : { ex: null, grupo: GRUPOS.includes(i.grupo) ? i.grupo : falha(), series: qtd(i.series) }),
  }));
  const treinos = lerTreinos(d.treinos);
  if (!treinos.length) falha();
  const padrao = dadosIniciais();
  // Quem vem da versão 1 recebe os exercícios novos, sem repetir os que já existem
  if (d.biblioteca !== 2) for (const e of padrao.exercicios) {
    if (['inverso', 'lat-polia', 'stiff'].includes(e.id) && !ids.has(e.id) && !exercicios.some(x => mesmoNome(x.nome, e.nome))) exercicios.push(e);
  }
  const tomados = {};
  for (const [k, v] of Object.entries(d.tomados || {})) tomados[dia(k)] = Array.isArray(v) ? v.map(txt) : falha();
  const s = d.sessao;
  return {
    app: 'meus-treinos', versao: 1, exercicios, treinos,
    registros: d.registros.map(r => ({ id: txt(r.id), ex: ref(r.ex), data: dia(r.data), hora: n(r.hora), treino: txt(r.treino), planejadas: n(r.planejadas), series: series(r.series) })),
    sessao: s ? {
      treino: treinos.some(t => t.id === s.treino) ? s.treino : falha(), data: dia(s.data), hora: n(s.hora),
      itens: s.itens.map(i => ({ ex: ref(i.ex), planejadas: n(i.planejadas), series: series(i.series), ...(i.aumentou ? { aumentou: true } : {}) })),
    } : null,
    suplementos: d.suplementos.map(x => ({ id: txt(x.id), nome: txt(x.nome) })),
    tomados, ultimaCopia: d.ultimaCopia ? dia(d.ultimaCopia) : null,
    biblioteca: 2, anterior: Array.isArray(d.anterior) && d.anterior.length ? lerTreinos(d.anterior) : null,
    perfil: d.perfil && MODELOS[d.perfil.dias] && Array.isArray(d.perfil.foco)
      ? { dias: d.perfil.dias, foco: GRUPOS.filter(g => d.perfil.foco.includes(g)) } : padrao.perfil,
  };
}

/* ========== 4. REGRAS DO TREINO ========== */

const exer = id => dados.exercicios.find(e => e.id === id);
const treino = id => dados.treinos.find(t => t.id === id);
const depois = (a, b) => (b.data + String(b.hora).padStart(15, '0')).localeCompare(a.data + String(a.hora).padStart(15, '0'));
const historico = id => dados.registros.filter(r => r.ex === id).sort(depois);

// Progressão: fez todas as séries planejadas, todas com 12 ou mais repetições?
function sugestao(id) {
  const r = historico(id)[0];
  if (!r || r.series.length < r.planejadas || !r.series.every(s => s.reps >= REP_MAX && s.kg > 0)) return null;
  const passo = exer(id).passo;
  const cargas = r.series.map(s => kgOk(s.kg + passo));
  const igual = cargas.every(c => c === cargas[0]);
  return { cargas, texto: igual ? `Usar ${num(cargas[0])} kg` : `Usar +${num(passo)} kg em cada série` };
}

function itemDeSessao(id, series) {
  const r = historico(id)[0];
  const lista = Array.from({ length: series }, (_, i) => {
    const s = r && (r.series[i] || r.series[r.series.length - 1]);
    return s ? { kg: s.kg, reps: s.reps } : { kg: exer(id).inicio, reps: REP_MIN };
  });
  return { ex: id, planejadas: series, series: lista };
}

const feitas = item => item.series.filter(s => s.feita).length;
const resumo = series => series.map(s => `${num(s.kg)} kg × ${s.reps}`).join('  ·  ');

// Passa as séries marcadas para o histórico e encerra o treino
function gravarSessao() {
  const s = dados.sessao, aumentos = [], novos = [];
  let total = 0;
  for (const item of s.itens) {
    const prontas = item.series.filter(x => x.feita).map(x => ({ kg: x.kg, reps: x.reps }));
    if (!prontas.length) continue;
    total += prontas.length;
    const registro = { id: novoId(), ex: item.ex, data: s.data, hora: Date.now(), treino: treino(s.treino).nome, planejadas: item.planejadas, series: prontas };
    dados.registros.push(registro);
    if (bateuRecorde(item.ex, registro)) { const m = melhorSerie(registro); novos.push({ nome: exer(item.ex).nome, texto: `${num(m.kg)} kg × ${m.reps}` }); }
    const sug = sugestao(item.ex);
    if (sug) aumentos.push({ nome: exer(item.ex).nome, texto: sug.texto });
  }
  dados.sessao = null;
  salvar();
  return { total, aumentos, novos };
}

// Se um treino de outro dia ficou aberto e parado, guarda o que foi feito
function fecharEsquecido() {
  const s = dados.sessao;
  if (!s || s.data === dataLocal() || Date.now() - s.hora < 4 * 3600 * 1000) return;
  const { total } = gravarSessao();
  if (total) aviso('O treino anterior ficou aberto. Guardei as séries marcadas no histórico.');
}

/* ========== 5. TELAS ========== */

function mostrar(irAoTopo = false) {
  const telas = { treino: telaTreino, historico: telaHistorico, suplementos: telaSuplementos, ajustes: telaAjustes };
  $('#tela').innerHTML = telas[ui.aba]();
  document.querySelectorAll('#abas button').forEach(b => {
    if (b.dataset.id === ui.aba) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
  if (irAoTopo) scrollTo(0, 0);
}

function telaTreino() {
  if (ui.plano) return telaPlano();
  if (dados.sessao) return telaSessao();
  const info = t => {
    const ultimo = dados.registros.filter(r => r.treino === t.nome).sort(depois)[0];
    return { grupos: [...new Set(t.itens.map(i => i.ex ? exer(i.ex).grupo : i.grupo))].join(', ') || 'Sem exercícios', ultimo: ultimo ? 'Último: ' + dataBonita(ultimo.data) : 'Ainda não registrado' };
  };
  // O próximo treino é o seguinte ao último registrado
  const recente = [...dados.registros].sort(depois)[0];
  const prox = dados.treinos[(dados.treinos.findIndex(t => recente && t.nome === recente.treino) + 1) % dados.treinos.length], p = info(prox);
  const hoje = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  return `<p class="data">${hoje}</p><h1>Pronto para treinar?</h1>${cartaoSemana()}
    <section class="destaque">${HALTER}<span class="etiqueta">Próximo treino</span><h2>${esc(prox.nome)}</h2><p>${p.grupos}</p>
      <p class="suave">${plural(prox.itens.length, 'exercício', 'exercícios')} · ${plural(prox.itens.reduce((n, i) => n + i.series, 0), 'série', 'séries')} · ${p.ultimo}</p>
      <button class="principal largo" data-a="comecar" data-id="${esc(prox.id)}">Começar treino</button></section>
    <h2>Outros treinos</h2>` + dados.treinos.filter(t => t !== prox).map(t => { const x = info(t); return `<button class="item" data-a="comecar" data-id="${esc(t.id)}"><span><b>${esc(t.nome)}</b>
      <span class="suave">${x.grupos}</span><span class="suave">${x.ultimo}</span></span><span aria-hidden="true">›</span></button>`; }).join('') +
    `<button class="item contorno" data-a="abrirPlano"><span><b>Sugestão de treino</b><span class="suave">Veja o equilíbrio dos grupos e um treino para o seu foco</span></span><span aria-hidden="true">›</span></button>`;
}

function telaSessao() {
  const s = dados.sessao, t = treino(s.treino);
  const total = s.itens.reduce((n, i) => n + i.series.length, 0), prontas = s.itens.reduce((n, i) => n + feitas(i), 0);
  const vagas = t.itens.map((i, p) => ({ ...i, p })).filter(i => !i.ex);
  return `<h1>${esc(t.nome)}</h1><div class="andamento"><span><strong>${prontas}</strong> de ${plural(total, 'série feita', 'séries feitas')}</span><span class="trilho"><i style="width:${total ? prontas / total * 100 : 0}%"></i></span></div>` +
    s.itens.map(cartaoExercicio).join('') +
    vagas.map(v => `<button class="item tracejado" data-a="definirVaga" data-p="${v.p}"><span>Escolher exercício<span class="suave">${v.grupo}: a definir</span></span><span aria-hidden="true">+</span></button>`).join('') +
    `<button class="principal largo" data-a="concluir">Concluir treino</button>
     <button class="largo perigo" data-a="descartar">Cancelar treino</button>`;
}

function cartaoExercicio(item, i) {
  const e = exer(item.ex), n = feitas(item), aberto = ui.aberto === i;
  const topo = `<button class="topo" data-a="abrir" data-i="${i}" aria-expanded="${aberto}"><span><h3>${esc(e.nome)}</h3><span class="suave">${e.grupo}</span></span>
    <span class="anel ${n === item.series.length ? 'completo' : ''}"><svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="19"/><circle class="arco" cx="22" cy="22" r="19" pathLength="100" stroke-dasharray="${n / item.series.length * 100} 100"/></svg><span>${n}/${item.series.length}</span></span></button>`;
  if (!aberto) return `<section class="cartao" id="ex-${i}">${topo}</section>`;
  const ant = historico(item.ex)[0], sug = sugestao(item.ex);
  return `<section class="cartao" id="ex-${i}">${topo}
    <p class="suave">${ant ? `Última vez (${dataBonita(ant.data)}): ${resumo(ant.series)}` : 'Primeira vez: ajuste a carga que você vai usar.'}</p>
    ${sug && n < item.series.length ? `<div class="sugestao"><p>${item.aumentou ? 'Carga aumentada. Tente pelo menos ' + REP_MIN + ' repetições.' : 'Você fez ' + REP_MAX + ' em todas as séries. Hora de aumentar!'}</p>
      ${item.aumentou ? '' : `<button class="principal" data-a="aumentar" data-i="${i}">${sug.texto}</button>`}</div>` : ''}
    ${item.series.map((s, j) => cartaoSerie(s, i, j)).join('')}
    <div class="dupla"><button data-a="menosSerie" data-i="${i}" ${item.series.length < 2 || item.series[item.series.length - 1].feita ? 'disabled' : ''}>− Série</button>
    <button data-a="maisSerie" data-i="${i}" ${item.series.length >= 12 ? 'disabled' : ''}>+ Série</button><button data-a="trocar" data-i="${i}">Trocar</button></div></section>`;
}

function cartaoSerie(s, i, j) {
  if (s.feita) return `<div class="serie feita"><button data-a="feita" data-i="${i}" data-j="${j}" aria-pressed="true" aria-label="Série ${j + 1} feita, ${num(s.kg)} kg, ${s.reps} repetições. Tocar para corrigir"><span class="marca" aria-hidden="true">✓</span><span>Série ${j + 1}</span><strong>${num(s.kg)} kg × ${s.reps}</strong><span class="suave">Corrigir</span></button></div>`;
  const campo = (k, nome, passo) => `<div class="ajuste">
    <button data-a="mudar" data-i="${i}" data-j="${j}" data-k="${k}" data-v="${-passo}" aria-label="Diminuir ${nome}, série ${j + 1}">−</button>
    <label>${k === 'kg' ? 'kg' : 'reps'}<input aria-label="${nome}, série ${j + 1}" id="v-${i}-${j}-${k}" data-i="${i}" data-j="${j}" data-k="${k}" type="text" inputmode="${k === 'kg' ? 'decimal' : 'numeric'}" autocomplete="off" value="${num(s[k])}"></label>
    <button data-a="mudar" data-i="${i}" data-j="${j}" data-k="${k}" data-v="${passo}" aria-label="Aumentar ${nome}, série ${j + 1}">+</button></div>`;
  const atual = ses(i).series.findIndex(x => !x.feita) === j;
  return `<div class="serie ${atual ? 'atual' : ''}"><div class="serie-topo"><b>Série ${j + 1}</b>
    <button data-a="feita" data-i="${i}" data-j="${j}" aria-pressed="false" aria-label="Marcar série ${j + 1} como feita">Marcar feita</button></div>
    <div class="dupla">${campo('kg', 'kg', exer(dados.sessao.itens[i].ex).passo)}${campo('reps', 'repetições', 1)}</div></div>`;
}

function telaHistorico() {
  if (ui.hist) {
    const e = exer(ui.hist), lista = historico(e.id), sug = sugestao(e.id);
    return `<button class="voltar" data-a="verHist" data-id="">‹ Histórico</button><h1>${esc(e.nome)}</h1>
      ${sug ? `<div class="sugestao">Próxima vez: ${sug.texto.toLowerCase()}</div>` : ''}${blocoEvolucao(e.id)}<h2>Registros</h2>
      ${lista.map(r => `<button class="item" data-a="editarReg" data-id="${esc(r.id)}"><span><b>${dataBonita(r.data)}</b> <span class="suave">${esc(r.treino)}</span>${resumo(r.series)}</span><span class="suave">Editar</span></button>`).join('') || '<p>Nenhum registro.</p>'}`;
  }
  const com = dados.exercicios.map(e => ({ e, h: historico(e.id) })).filter(x => x.h.length);
  const topo = `<h1>Histórico</h1><div class="opcoes"><button data-a="verExercicios" aria-pressed="${!ui.calendario}">Exercícios</button><button data-a="verCalendario" aria-pressed="${ui.calendario}">Calendário</button></div>`;
  if (ui.calendario) return topo + telaCalendario();
  return topo + (com.length ? GRUPOS.map(g => {
    const l = com.filter(x => x.e.grupo === g);
    return l.length ? `<h2>${g}</h2>` + l.map(({ e, h }) => `<button class="item" data-a="verHist" data-id="${esc(e.id)}"><span>${esc(e.nome)}<span class="suave">${dataBonita(h[0].data)}: ${resumo(h[0].series)}</span></span><span aria-hidden="true">›</span></button>`).join('') : '';
  }).join('') : '<p>Seus exercícios aparecem aqui depois que você concluir o primeiro treino.</p>');
}

function telaSuplementos() {
  const tomou = dados.tomados[ui.dia] || [], hoje = ui.dia === dataLocal();
  return `<h1>Suplementos</h1>
    <div class="dias"><button data-a="dia" data-v="-1" aria-label="Dia anterior">‹</button><b>${dataBonita(ui.dia)}</b><button data-a="dia" data-v="1" aria-label="Próximo dia" ${hoje ? 'disabled' : ''}>›</button></div>
    ${dados.suplementos.map(s => { const ok = tomou.includes(s.id); return `<button class="item ${ok ? 'tomado' : ''}" data-a="tomei" data-id="${esc(s.id)}" aria-pressed="${ok}"><span>${esc(s.nome)}<span class="suave">${ok ? 'Tomei' : 'Toque para marcar'}</span></span><span class="marca" aria-hidden="true">${ok ? '✓' : ''}</span></button>`; }).join('') || '<p>Sua lista está vazia.</p>'}
    <button class="largo" data-a="editarSups">Editar lista</button>`;
}

function telaAjustes() {
  if (ui.editar) return telaEditarTreino();
  if (ui.lista) return `<button class="voltar" data-a="verLista" data-v="">‹ Ajustes</button><h1>Exercícios</h1>
    <button class="principal largo" data-a="formEx" data-id="">Cadastrar exercício</button>` +
    GRUPOS.map(g => { const l = dados.exercicios.filter(e => e.grupo === g && !e.arquivado); return l.length ? `<h2>${g}</h2>` + l.map(e => `<button class="item" data-a="formEx" data-id="${esc(e.id)}"><span>${esc(e.nome)}<span class="suave">Aumenta de ${num(e.passo)} em ${num(e.passo)} kg</span></span><span class="suave">Editar</span></button>`).join('') : ''; }).join('');
  return `<h1>Ajustes</h1><h2>Treinos</h2>
    ${dados.treinos.map(t => `<button class="item" data-a="editarTreino" data-id="${esc(t.id)}"><span>${esc(t.nome)}<span class="suave">${plural(t.itens.length, 'exercício', 'exercícios')}</span></span><span aria-hidden="true">›</span></button>`).join('')}
    <h2>Exercícios</h2><button class="item" data-a="verLista" data-v="1"><span>Ver e editar exercícios<span class="suave">Nome, grupo e aumento de carga</span></span><span aria-hidden="true">›</span></button>
    <h2>Cópia de segurança</h2><p class="suave">${dados.ultimaCopia ? 'Última cópia: ' + dataBonita(dados.ultimaCopia) + '.' : 'Você ainda não exportou uma cópia.'} Seus dados ficam só neste aparelho. Exporte de vez em quando e guarde o arquivo no iCloud Drive.</p>
    <button class="principal largo" data-a="exportar">Exportar cópia</button><button class="largo" data-a="importar">Importar cópia</button>`;
}

function telaEditarTreino() {
  const t = treino(ui.editar);
  return `<button class="voltar" data-a="editarTreino" data-id="">‹ Ajustes</button><h1>${esc(t.nome)}</h1>
    ${dados.sessao && dados.sessao.treino === t.id ? '<p class="sugestao">Este treino está em andamento. As mudanças valem a partir da próxima vez.</p>' : ''}
    ${t.itens.map((i, p) => { const nome = esc(i.ex ? exer(i.ex).nome : i.grupo + ': a definir'); return `<section class="cartao"><h3>${nome}</h3>
      <div class="mini"><button data-a="seriesT" data-p="${p}" data-v="-1" aria-label="Menos séries, ${nome}" ${i.series < 2 ? 'disabled' : ''}>−</button><span>${plural(i.series, 'série', 'séries')}</span><button data-a="seriesT" data-p="${p}" data-v="1" aria-label="Mais séries, ${nome}" ${i.series > 11 ? 'disabled' : ''}>+</button>
      <button data-a="mover" data-p="${p}" data-v="-1" aria-label="Subir ${nome}" ${p ? '' : 'disabled'}>↑</button><button data-a="mover" data-p="${p}" data-v="1" aria-label="Descer ${nome}" ${p < t.itens.length - 1 ? '' : 'disabled'}>↓</button></div>
      <div class="mini"><button data-a="trocarT" data-p="${p}">${i.ex ? 'Trocar' : 'Escolher'}</button><button class="perigo" data-a="tirar" data-p="${p}">Remover</button></div></section>`; }).join('') || '<p>Este treino está vazio.</p>'}
    <button class="principal largo" data-a="adicionarT">Adicionar exercício</button><button class="largo" data-a="renomear">Mudar nome do treino</button>`;
}

/* ========== 6. JANELAS (sobem de baixo) ========== */

const folha = $('#folha');
let escolha = null;     // o que fazer quando um exercício for escolhido
let aoConfirmar = null;

function abrirFolha(html) { folha.innerHTML = html; if (!folha.open) folha.showModal(); folha.scrollTop = 0; }
function fecharFolha() { if (folha.open) folha.close(); }
const erro = t => { $('#erro').textContent = t; };
const botoesForm = (acao, texto = 'Salvar') => `<p id="erro" class="perigo" role="alert"></p><button class="principal largo" data-a="${acao}">${texto}</button><button class="largo" data-a="fechar">Voltar</button>`;

function confirmar(titulo, texto, botao, fn, perigo = false) {
  aoConfirmar = fn;
  abrirFolha(`<h3>${esc(titulo)}</h3><p>${esc(texto)}</p><button class="largo ${perigo ? 'perigo' : 'principal'}" data-a="sim">${esc(botao)}</button><button class="largo" data-a="fechar">Voltar</button>`);
}

/* escolha = { titulo, grupo (null = todos), fora: ids já usados, duracao: mostra "só hoje / sempre", fn(id, sempre) } */
function abrirEscolha(e) { escolha = { sempre: false, ...e }; desenharEscolha(); }
function desenharEscolha() {
  const { titulo, grupo, fora, duracao, sempre } = escolha;
  const secoes = (grupo ? [grupo] : GRUPOS).map(g => {
    const l = dados.exercicios.filter(e => e.grupo === g && !e.arquivado && !fora.includes(e.id));
    return (grupo ? '' : l.length ? `<h2>${g}</h2>` : '') + l.map(e => { const h = historico(e.id)[0]; return `<button class="item" data-a="escolher" data-id="${esc(e.id)}"><span>${esc(e.nome)}<span class="suave">${h ? 'Última vez: ' + resumo(h.series) : 'Sem histórico'}</span></span></button>`; }).join('');
  }).join('');
  abrirFolha(`<h3>${esc(titulo)}</h3>
    ${duracao ? `<div class="opcoes"><button data-a="duracao" data-v="" aria-pressed="${!sempre}">Só hoje</button><button data-a="duracao" data-v="1" aria-pressed="${sempre}">Sempre</button></div>` : ''}
    ${secoes || '<p>Nenhum outro exercício deste grupo. Cadastre um novo.</p>'}
    <button class="principal largo" data-a="formEx" data-id="" data-escolha="1">Cadastrar novo</button><button class="largo" data-a="fechar">Voltar</button>`);
}

function formExercicio(id, paraEscolha) {
  const e = id ? exer(id) : { nome: '', grupo: (paraEscolha && escolha.grupo) || 'Peito', passo: 2 };
  const travado = paraEscolha && escolha.grupo;
  abrirFolha(`<h3>${id ? 'Editar exercício' : 'Novo exercício'}</h3>
    <label class="campo">Nome<input id="f-nome" maxlength="80" autocomplete="off" value="${esc(e.nome)}"></label>
    <label class="campo">Grupo muscular<select id="f-grupo" ${travado ? 'disabled' : ''}>${GRUPOS.map(g => `<option ${g === e.grupo ? 'selected' : ''}>${g}</option>`).join('')}</select></label>
    <label class="campo">Menor aumento de carga (kg)<input id="f-passo" inputmode="decimal" autocomplete="off" value="${num(e.passo)}"></label>
    <p class="suave">É a diferença entre um peso e o próximo. Exemplo: halteres de 10 e 12 kg, aumento de 2.</p>
    <p id="erro" class="perigo" role="alert"></p>
    <button class="principal largo" data-a="salvarEx" data-id="${esc(id || '')}" data-escolha="${paraEscolha ? 1 : ''}">Salvar</button>
    ${id ? `<button class="largo perigo" data-a="excluirEx" data-id="${esc(id)}">Excluir exercício</button>` : ''}<button class="largo" data-a="fechar">Voltar</button>`);
}

function folhaSuplementos() {
  abrirFolha(`<h3>Editar suplementos</h3>${dados.suplementos.map(s => `<div class="item"><span>${esc(s.nome)}</span><button class="perigo" data-a="tirarSup" data-id="${esc(s.id)}" aria-label="Remover ${esc(s.nome)}">Remover</button></div>`).join('')}
    <label class="campo">Novo suplemento<input id="f-nome" maxlength="80" autocomplete="off"></label>${botoesForm('salvarSup', 'Adicionar')}`);
}

/* ========== 7. O QUE CADA BOTÃO FAZ ========== */

const ses = i => dados.sessao.itens[i];
function tudo(topo) { salvar(); mostrar(topo); }
function irPara(i) { requestAnimationFrame(() => { const el = $('#ex-' + i); if (el) scrollTo(0, el.getBoundingClientRect().top + scrollY - 12); }); }

// Muda um valor; a carga nova vale também para as próximas séries que tinham a mesma carga
function definirValor(i, j, k, v) {
  const series = ses(i).series, antes = series[j][k];
  series[j][k] = v;
  if (k === 'kg') for (let x = j + 1; x < series.length && !series[x].feita && series[x].kg === antes; x++) {
    series[x].kg = v;
    $(`#v-${i}-${x}-kg`).value = num(v);
  }
  dados.sessao.hora = Date.now();
  salvar();
}

const acoes = {
  aba({ id }) { Object.assign(ui, { aba: id, hist: null, editar: null, lista: false, dia: dataLocal(), plano: false, calendario: false }); mostrar(true); },
  fechar: fecharFolha,
  sim() { const fn = aoConfirmar; fecharFolha(); fn(); },

  /* Treino */
  comecar({ id }) {
    dados.sessao = { treino: id, data: dataLocal(), hora: Date.now(), itens: treino(id).itens.filter(i => i.ex).map(i => itemDeSessao(i.ex, i.series)) };
    ui.aberto = 0; tudo(true);
  },
  abrir({ i }) { ui.aberto = ui.aberto === +i ? -1 : +i; mostrar(); if (ui.aberto >= 0) irPara(i); },
  mudar({ i, j, k, v }) {
    const atual = ses(i).series[j][k], novo = (k === 'kg' ? kgOk : repOk)(atual + Number(v));
    definirValor(+i, +j, k, novo);
    $(`#v-${i}-${j}-${k}`).value = num(novo);
  },
  feita({ i, j }) {
    const item = ses(i), s = item.series[j];
    if (!s.feita && s.reps < 1) return aviso('Informe pelo menos 1 repetição.');
    if (s.feita) delete s.feita; else s.feita = true;
    dados.sessao.hora = Date.now();
    let proximo = -1;
    if (feitas(item) === item.series.length) proximo = dados.sessao.itens.findIndex(x => feitas(x) < x.series.length);
    if (proximo >= 0) ui.aberto = proximo;
    tudo();
    if (proximo >= 0) irPara(proximo);
  },
  aumentar({ i }) {
    const item = ses(i), { cargas } = sugestao(item.ex);
    item.series.forEach((s, j) => { if (!s.feita) { s.kg = cargas[j] ?? cargas[cargas.length - 1]; s.reps = REP_MIN; } });
    item.aumentou = true; tudo();
  },
  maisSerie({ i }) { const it = ses(i), u = it.series[it.series.length - 1]; it.series.push({ kg: u.kg, reps: u.reps }); it.planejadas = it.series.length; tudo(); },
  menosSerie({ i }) { const it = ses(i); it.series.pop(); it.planejadas = it.series.length; tudo(); },
  trocar({ i }) {
    i = +i;
    const atual = exer(ses(i).ex);
    abrirEscolha({ titulo: `Trocar ${atual.nome}`, grupo: atual.grupo, fora: dados.sessao.itens.map(x => x.ex), duracao: true, fn(id, sempre) {
      const item = ses(i), n = feitas(item);
      const novo = itemDeSessao(id, Math.max(1, item.series.length - n));
      if (n) { // já fez séries do exercício antigo: mantém as feitas e põe o novo logo abaixo
        item.series = item.series.filter(s => s.feita);
        dados.sessao.itens.splice(i + 1, 0, novo);
        ui.aberto = i + 1;
      } else dados.sessao.itens[i] = novo;
      let texto = 'Exercício trocado só hoje.';
      if (sempre) {
        const itens = treino(dados.sessao.treino).itens, p = itens.findIndex(x => x.ex === atual.id);
        if (p >= 0 && !itens.some(x => x.ex === id)) { itens[p] = { ex: id, series: itens[p].series }; texto = 'Exercício trocado também nos próximos treinos.'; }
        else texto = 'Troca feita hoje. O treino salvo não mudou: esse exercício já está nele ou o antigo não está.';
      }
      tudo(); irPara(ui.aberto); aviso(texto);
    } });
  },
  definirVaga({ p }) {
    const t = treino(dados.sessao.treino), v = t.itens[p];
    abrirEscolha({ titulo: `${v.grupo}: escolha o exercício`, grupo: v.grupo, fora: [...dados.sessao.itens, ...t.itens].map(x => x.ex), fn(id) {
      t.itens[p] = { ex: id, series: v.series };
      ui.aberto = dados.sessao.itens.push(itemDeSessao(id, v.series)) - 1;
      tudo(); irPara(ui.aberto); aviso(`Adicionado ao ${t.nome}.`);
    } });
  },
  concluir() {
    const s = dados.sessao, faltam = s.itens.reduce((n, i) => n + i.series.length - feitas(i), 0), prontas = s.itens.reduce((n, i) => n + feitas(i), 0);
    if (!prontas) return aviso('Marque pelo menos uma série como feita.');
    const fim = () => {
      const { total, aumentos, novos } = gravarSessao();
      mostrar(true);
      abrirFolha(`<h3>Treino salvo</h3><p>${plural(total, 'série registrada', 'séries registradas')}.</p>
        ${novos.length ? `<p><b>Recorde pessoal!</b></p>${novos.map(a => `<div class="item recorde"><span>${esc(a.nome)}<span class="suave">${a.texto}</span></span><span aria-hidden="true">★</span></div>`).join('')}` : ''}
        ${aumentos.length ? `<p><b>Na próxima vez, aumente a carga:</b></p>${aumentos.map(a => `<div class="item"><span>${esc(a.nome)}<span class="suave">${a.texto}</span></span></div>`).join('')}` : ''}<button class="principal largo" data-a="fechar">Ok</button>`);
    };
    if (faltam) confirmar('Concluir treino?', `${plural(faltam, 'série não foi marcada e não será salva', 'séries não foram marcadas e não serão salvas')}.`, 'Concluir assim mesmo', fim);
    else fim();
  },
  descartar() { confirmar('Cancelar treino?', 'As séries marcadas neste treino serão apagadas. O histórico anterior continua salvo.', 'Cancelar e apagar', () => { dados.sessao = null; tudo(true); }, true); },

  /* Escolher e cadastrar exercício */
  duracao({ v }) { escolha.sempre = !!v; desenharEscolha(); },
  escolher({ id }) { const { fn, sempre } = escolha; fecharFolha(); fn(id, sempre); },
  formEx({ id, escolha: e }) { formExercicio(id, !!e); },
  salvarEx({ id, escolha: e }) {
    const nome = $('#f-nome').value.trim(), grupo = $('#f-grupo').value, passo = lerNum($('#f-passo').value);
    if (!nome) return erro('Escreva o nome do exercício.');
    if (passo === null || kgOk(passo) <= 0) return erro('O aumento precisa ser maior que zero.');
    const igual = dados.exercicios.find(x => x.id !== id && mesmoNome(x.nome, nome));
    if (igual && !igual.arquivado) return erro(`Já existe um exercício com esse nome em ${igual.grupo}.`);
    if (igual && id) return erro('Esse nome é de um exercício excluído. Use outro nome.');
    let alvo = id ? exer(id) : igual;     // recadastrar um excluído recupera o histórico dele
    if (!alvo) { alvo = { id: novoId(), inicio: 0 }; dados.exercicios.push(alvo); }
    Object.assign(alvo, { nome, grupo, passo: kgOk(passo), arquivado: false });
    salvar(); fecharFolha();
    if (e) escolha.fn(alvo.id, escolha.sempre); else { mostrar(); aviso('Exercício salvo.'); }
  },
  excluirEx({ id }) {
    if (dados.sessao && dados.sessao.itens.some(x => x.ex === id)) return erro('Ele está no treino em andamento. Conclua o treino antes de excluir.');
    confirmar(`Excluir ${exer(id).nome}?`, 'Ele sai das listas e dos treinos. O histórico já registrado continua salvo.', 'Excluir', () => {
      [...dados.treinos, ...(dados.anterior || [])].forEach(t => { t.itens = t.itens.filter(x => x.ex !== id); });
      if (historico(id).length) exer(id).arquivado = true; else dados.exercicios = dados.exercicios.filter(x => x.id !== id);
      tudo();
    }, true);
  },

  /* Histórico */
  verHist({ id }) { ui.hist = id || null; mostrar(true); },
  editarReg({ id }) {
    const r = dados.registros.find(x => x.id === id);
    abrirFolha(`<h3>${dataBonita(r.data)}</h3>${r.series.map((s, j) => `<div class="linha-reg"><span>Série ${j + 1}</span><label>kg<input class="r-kg" inputmode="decimal" value="${num(s.kg)}"></label><label>repetições<input class="r-reps" inputmode="numeric" value="${s.reps}"></label></div>`).join('')}
      <p id="erro" class="perigo" role="alert"></p><button class="principal largo" data-a="salvarReg" data-id="${esc(id)}">Salvar</button><button class="largo perigo" data-a="apagarReg" data-id="${esc(id)}">Apagar registro</button><button class="largo" data-a="fechar">Voltar</button>`);
  },
  salvarReg({ id }) {
    const kg = [...document.querySelectorAll('.r-kg')].map(x => lerNum(x.value)), reps = [...document.querySelectorAll('.r-reps')].map(x => lerNum(x.value));
    if (kg.some(v => v === null || v < 0) || reps.some(v => v === null || v < 1)) return erro('Preencha a carga e pelo menos 1 repetição em cada série.');
    dados.registros.find(x => x.id === id).series = kg.map((v, j) => ({ kg: kgOk(v), reps: repOk(reps[j]) }));
    fecharFolha(); tudo(); aviso('Registro corrigido.');
  },
  apagarReg({ id }) { confirmar('Apagar registro?', 'Esse dia sai do histórico deste exercício. Não dá para desfazer.', 'Apagar', () => { dados.registros = dados.registros.filter(x => x.id !== id); tudo(); }, true); },

  /* Suplementos */
  dia({ v }) { const d = comoData(ui.dia); d.setDate(d.getDate() + Number(v)); ui.dia = dataLocal(d); mostrar(); },
  tomei({ id }) {
    const l = dados.tomados[ui.dia] || [];
    dados.tomados[ui.dia] = l.includes(id) ? l.filter(x => x !== id) : [...l, id];
    tudo();
  },
  editarSups: folhaSuplementos,
  salvarSup() {
    const nome = $('#f-nome').value.trim();
    if (!nome) return erro('Escreva o nome do suplemento.');
    if (dados.suplementos.some(s => mesmoNome(s.nome, nome))) return erro('Esse suplemento já está na lista.');
    dados.suplementos.push({ id: novoId(), nome }); tudo(); folhaSuplementos();
  },
  tirarSup({ id }) { dados.suplementos = dados.suplementos.filter(s => s.id !== id); tudo(); folhaSuplementos(); },

  /* Ajustes: treinos */
  verLista({ v }) { ui.lista = !!v; mostrar(true); },
  editarTreino({ id }) { ui.editar = id || null; mostrar(true); },
  seriesT({ p, v }) { const i = treino(ui.editar).itens[p]; i.series = limitar(i.series + Number(v), 1, 12); tudo(); },
  mover({ p, v }) { const l = treino(ui.editar).itens, a = +p, b = a + Number(v); [l[a], l[b]] = [l[b], l[a]]; tudo(); },
  tirar({ p }) {
    const l = treino(ui.editar).itens, i = l[p];
    confirmar('Remover do treino?', `${i.ex ? exer(i.ex).nome : i.grupo} sai deste treino. O histórico continua salvo.`, 'Remover', () => { l.splice(p, 1); tudo(); }, true);
  },
  trocarT({ p }) {
    const l = treino(ui.editar).itens, i = l[p], grupo = i.ex ? exer(i.ex).grupo : i.grupo;
    abrirEscolha({ titulo: `Escolher exercício de ${grupo}`, grupo, fora: l.map(x => x.ex), fn(id) { l[p] = { ex: id, series: i.series }; tudo(); } });
  },
  adicionarT() {
    const l = treino(ui.editar).itens;
    abrirEscolha({ titulo: 'Adicionar exercício', grupo: null, fora: l.map(x => x.ex), fn(id) { l.push({ ex: id, series: 3 }); tudo(); } });
  },
  renomear() { abrirFolha(`<h3>Nome do treino</h3><label class="campo">Nome<input id="f-nome" maxlength="80" autocomplete="off" value="${esc(treino(ui.editar).nome)}"></label>${botoesForm('salvarNome')}`); },
  salvarNome() {
    const nome = $('#f-nome').value.trim(), t = treino(ui.editar);
    if (!nome) return erro('Escreva um nome.');
    if (dados.treinos.some(x => x !== t && mesmoNome(x.nome, nome))) return erro('Outro treino já usa esse nome.');
    dados.registros.forEach(r => { if (r.treino === t.nome) r.treino = nome; });
    t.nome = nome; fecharFolha(); tudo();
  },

  /* Cópia de segurança */
  async exportar() {
    const antes = dados.ultimaCopia;
    dados.ultimaCopia = dataLocal();
    const arq = new File([JSON.stringify(dados, null, 1)], `meus-treinos-${dataLocal()}.json`, { type: 'application/json' });
    let feito = false;
    // No iPhone, abre o menu Compartilhar, onde fica "Salvar em Arquivos"
    if (navigator.maxTouchPoints > 0 && navigator.canShare && navigator.canShare({ files: [arq] })) {
      try { await navigator.share({ files: [arq] }); feito = true; }
      catch (e) { if (e.name === 'AbortError') { dados.ultimaCopia = antes; return; } }
    }
    if (!feito) {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(arq); a.download = arq.name;
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    }
    tudo(); aviso('Cópia criada.');
  },
  importar() { $('#arquivo').click(); },
};

Object.assign(acoes, acoesPlano, acoesEvolucao);

document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-a]');
  if (b && !b.disabled) acoes[b.dataset.a](b.dataset);
  else if (ev.target === folha) fecharFolha();   // toque fora da janela
});

// Digitar direto no campo de kg ou repetições
$('#tela').addEventListener('input', ev => {
  const { i, j, k } = ev.target.dataset, v = lerNum(ev.target.value);
  if (k && v !== null) definirValor(+i, +j, k, (k === 'kg' ? kgOk : repOk)(v));
});
$('#tela').addEventListener('change', ev => {
  const { i, j, k } = ev.target.dataset;
  if (k) ev.target.value = num(ses(i).series[j][k]);
});
$('#tela').addEventListener('focusin', ev => { if (ev.target.matches('input')) ev.target.select(); });

$('#arquivo').addEventListener('change', async ev => {
  const arq = ev.target.files[0];
  ev.target.value = '';
  if (!arq) return;
  let novo;
  try { novo = conferir(JSON.parse(await arq.text())); }
  catch (e) { return aviso('Este arquivo não é uma cópia válida do app. Nada foi alterado.'); }
  confirmar('Importar esta cópia?', `Ela tem ${plural(novo.registros.length, 'registro', 'registros')} de exercício. Tudo o que está no app agora será substituído.`, 'Substituir pelos dados da cópia', () => {
    const antigo = dados;
    dados = novo;
    if (!salvar()) { dados = antigo; return; }
    fecharEsquecido(); mostrar(true); aviso('Cópia importada.');
  });
});

/* ========== 8. LIGAR O APP ========== */

let diaAberto = dataLocal();
document.addEventListener('visibilitychange', () => {
  if (document.hidden || folha.open) return;
  fecharEsquecido();
  if (diaAberto !== dataLocal()) { diaAberto = dataLocal(); ui.dia = diaAberto; }
  mostrar();
});

fecharEsquecido();
mostrar();
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
