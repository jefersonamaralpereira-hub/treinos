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
const repOk = n => Math.round(limitar(n, 0, 600));
const num = n => n.toLocaleString('pt-BR', { maximumFractionDigits: 2, useGrouping: false });
const lerNum = s => { const t = String(s).trim().replace(',', '.'); return t === '' || !isFinite(t) ? null : Number(t); };
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const mesmoNome = (a, b) => a.trim().localeCompare(b.trim(), 'pt-BR', { sensitivity: 'base' }) === 0;

function dataLocal(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
const comoData = s => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d, 12); };
const dataBonita = s => s === dataLocal() ? 'Hoje' : comoData(s).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' });

// Cada treino ganha a imagem do seu primeiro grupo muscular
const IMAGENS = { Peito: 'halter', Costas: 'anilha', Pernas: 'kettlebell', Panturrilha: 'kettlebell', 'Abdômen': 'kettlebell' };
const imagem = t => { const i = t.itens[0]; return (i && IMAGENS[i.ex ? exer(i.ex).grupo : i.grupo]) || 'halter'; };
const titulo = t => { const [a, ...b] = t.nome.split(' · '); return b.length ? { sigla: 'Treino ' + a, nome: b.join(' · ') } : { sigla: '', nome: t.nome }; };

let relogioAviso;
function aviso(texto) {
  $('#aviso').textContent = texto;
  $('#aviso').classList.add('visivel');
  clearTimeout(relogioAviso);
  relogioAviso = setTimeout(() => $('#aviso').classList.remove('visivel'), 3500);
}

/* ========== 3. SALVAR E LER NO APARELHO ========== */

let dados = carregar();
let ui = { aba: 'treino', aberto: null, hist: null, editar: null, lista: false, dia: dataLocal(), plano: false, calendario: false, mes: dataLocal().slice(0, 7), diaCal: null, grafico: 'carga', foco: null };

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
    passo: n(e.passo) >= 0 ? kgOk(e.passo) : falha(), inicio: kgOk(n(e.inicio)), arquivado: !!e.arquivado,
    ...(e.tempo ? { tempo: true } : {}),   // registrado em segundos, como a prancha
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

/* ----- Biblioteca: liga os exercícios do app aos 145 da biblioteca ----- */

const GRUPO_DE = {
  peito: 'Peito', 'tríceps': 'Tríceps', ombro: 'Ombro', 'trapézio': 'Ombro', costas: 'Costas', lombar: 'Costas', 'bíceps': 'Bíceps', 'antebraço': 'Bíceps',
  'abdômen': 'Abdômen', 'quadríceps': 'Pernas', 'posteriores de coxa': 'Pernas', 'glúteos': 'Pernas', adutores: 'Pernas', panturrilha: 'Panturrilha',
};
// Exercícios que já vinham no app e o nome deles na biblioteca
const NA_BIBLIOTECA = {
  'sup-reto': 'supino_reto_barra', 'sup-incl': 'supino_inclinado_barra', voador: 'crucifixo_maquina', 'sup-maq': 'supino_reto_maquina', crucifixo: 'crucifixo_reto_halteres',
  'tri-cross': 'triceps_pulley_barra', 'tri-testa': 'triceps_testa_barra', 'tri-corda': 'triceps_corda', 'tri-frances': 'triceps_frances_halter',
  'desenv-maq': 'desenvolvimento_maquina', 'elev-front': 'elevacao_frontal_anilha', 'elev-lat': 'elevacao_lateral_halteres', 'desenv-halt': 'desenvolvimento_halteres',
  puxada: 'puxada_frontal_aberta', 'rem-halter': 'remada_unilateral_halter', 'rem-baixa': 'remada_baixa_triangulo', 'rem-maq': 'remada_maquina',
  scott: 'rosca_scott_barra', 'rosca-direta': 'rosca_direta_barra', 'rosca-conc': 'rosca_concentrada', martelo: 'rosca_martelo',
  flexora: 'cadeira_flexora', extensora: 'cadeira_extensora', leg: 'leg_press_45', agacha: 'agachamento_livre', 'pant-pe': 'panturrilha_em_pe', 'pant-sent': 'panturrilha_sentado',
  'abd-maq': 'abdominal_maquina', 'abd-polia': 'abdominal_polia', inverso: 'crucifixo_inverso_maquina', 'lat-polia': 'elevacao_lateral_polia', stiff: 'stiff_halteres',
};
const simples = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const porId = new Map(), porNome = new Map();
for (const b of BIBLIOTECA) { porId.set(b.id, b); for (const n of [b.nome, ...b.outros]) porNome.set(simples(n), b); }
const naBiblioteca = e => porId.get(NA_BIBLIOTECA[e.id] || e.id) || porNome.get(simples(e.nome));

// Traz um exercício da biblioteca para a lista do app (ou recupera, se já existiu)
function adotar(b) {
  let e = dados.exercicios.find(x => naBiblioteca(x) === b);
  if (e) e.arquivado = false;
  else { e = { id: b.id, nome: b.nome, grupo: GRUPO_DE[b.musculo], passo: b.passo, inicio: 0, arquivado: false, ...(b.tempo ? { tempo: true } : {}) }; dados.exercicios.push(e); }
  return e.id;
}

// Progressão: fez todas as séries planejadas, todas com 12 ou mais repetições?
// Aumento 0 desliga a sugestão naquele exercício
function sugestao(id) {
  const r = historico(id)[0];
  if (!exer(id).passo || exer(id).tempo) return null;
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
    return s ? { kg: s.kg, reps: s.reps } : { kg: exer(id).inicio, reps: exer(id).tempo ? 30 : REP_MIN };
  });
  return { ex: id, planejadas: series, series: lista };
}

const feitas = item => item.series.filter(s => s.feita).length;
// Uma série por escrito: "20 kg × 12", "12 repetições" (sem carga) ou "45 s" (por tempo)
const escrita = (s, id) => exer(id).tempo ? `${s.kg ? num(s.kg) + ' kg × ' : ''}${s.reps} s` : s.kg ? `${num(s.kg)} kg × ${s.reps}` : plural(s.reps, 'repetição', 'repetições');
const resumo = (series, id) => series.length > 1 && !series.some(s => s.kg) ? series.map(s => s.reps).join(' · ') + (exer(id).tempo ? ' s' : ' repetições') : series.map(s => escrita(s, id)).join('  ·  ');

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
    if (bateuRecorde(item.ex, registro)) { const m = melhorSerie(registro); novos.push({ nome: exer(item.ex).nome, texto: escrita(m, item.ex) }); }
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
  seguem = null;
  $('#tela').innerHTML = telas[ui.aba]();
  document.querySelectorAll('.regua').forEach(centrar);
  document.querySelectorAll('#abas button').forEach(b => {
    if (b.dataset.id === ui.aba) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
  document.body.className = ui.aba === 'treino' && !ui.plano && !dados.sessao ? 'inicio' : '';
  if (irAoTopo) {
    scrollTo(0, 0);
    const t = $('#tela'); t.classList.remove('entra'); void t.offsetWidth; t.classList.add('entra');
  }
}

const SETA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>', CERTO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>';
const foto = t => `<img src="${imagem(t)}.webp" alt="" width="1000" height="1000">`;

function telaTreino() {
  if (ui.plano) return telaPlano();
  if (dados.sessao) return telaSessao();
  const info = t => {
    const ultimo = dados.registros.filter(r => r.treino === t.nome).sort(depois)[0];
    return { grupos: [...new Set(t.itens.map(i => i.ex ? exer(i.ex).grupo : i.grupo))].join(', ') || 'Sem exercícios', ultimo: ultimo ? 'Último: ' + dataBonita(ultimo.data) : 'Ainda não feito' };
  };
  // O próximo treino é o seguinte ao último registrado
  const recente = [...dados.registros].sort(depois)[0];
  const prox = dados.treinos[(dados.treinos.findIndex(t => recente && t.nome === recente.treino) + 1) % dados.treinos.length];
  const nomeProx = titulo(prox), outros = dados.treinos.filter(t => t !== prox);
  return `<section class="palco">${foto(prox)}<div class="palco-texto"><p class="medio">${esc(nomeProx.sigla) || info(prox).grupos}</p><h1>${esc(nomeProx.nome)}</h1>
      <button class="partida" data-a="comecar" data-id="${esc(prox.id)}" aria-label="Começar ${esc(prox.nome)}"><span class="medio">${plural(prox.itens.length, 'exercício', 'exercícios')}<br>${plural(prox.itens.reduce((n, i) => n + i.series, 0), 'série', 'séries')}</span><span class="redondo">${SETA}</span></button>
      ${graficoSemana()}</div></section>
    <div class="bloco resumos">${linhaSemana()}${linhaRecorde()}${linhaSuplementos()}</div>
    ${outros.length ? `<h2>Outros treinos</h2><div class="galeria">${outros.map(t => { const x = info(t), n = titulo(t); return `<button data-a="comecar" data-id="${esc(t.id)}">${foto(t)}<span class="suave">${esc(n.sigla) || x.grupos}</span><b>${esc(n.nome)}</b><span class="suave">${x.ultimo}</span></button>`; }).join('')}</div>` : ''}
    <h2>Seu plano</h2><div class="bloco"><button class="item" data-a="abrirPlano"><span>Sugestão de treino<span class="suave">Equilíbrio entre os grupos e seu foco</span></span><span aria-hidden="true">›</span></button></div>`;
}

// Um exercício por vez no alto; os outros ficam na lista de baixo
function telaSessao() {
  const s = dados.sessao, t = treino(s.treino), qtd = s.itens.length;
  const total = s.itens.reduce((n, i) => n + i.series.length, 0), prontas = s.itens.reduce((n, i) => n + feitas(i), 0);
  const vagas = t.itens.map((i, p) => ({ ...i, p })).filter(i => !i.ex);
  if (ui.aberto === null) ui.aberto = Math.max(0, s.itens.findIndex(x => feitas(x) < x.series.length));
  ui.aberto = limitar(ui.aberto, 0, Math.max(0, qtd - 1));
  const nome = qtd ? exer(s.itens[ui.aberto].ex).nome : t.nome;
  return `<header class="cena">${foto(t)}<p class="suave">${qtd ? `${ui.aberto + 1} de ${qtd}` : 'Em andamento'}</p><h1 class="${nome.length > 24 ? 'longo' : ''}">${esc(nome)}</h1></header>
    ${qtd ? cartaoExercicio(s.itens[ui.aberto], ui.aberto) : ''}
    <h2>Neste treino</h2><div class="bloco">${s.itens.map((x, i) => i === ui.aberto ? '' : `<button class="item" data-a="abrir" data-i="${i}"><span class="${feitas(x) === x.series.length ? 'pronto' : ''}">${esc(exer(x.ex).nome)}</span><span class="medio">${feitas(x) === x.series.length ? '✓' : `${feitas(x)} de ${x.series.length}`}</span></button>`).join('')}
    ${vagas.map(v => `<button class="item" data-a="definirVaga" data-p="${v.p}"><span>${v.grupo}<span class="suave">Escolher exercício</span></span><span aria-hidden="true">+</span></button>`).join('')}
    <button class="item" data-a="incluir"><b>Incluir exercício</b><span aria-hidden="true">+</span></button></div>
    <p class="suave contagem">${prontas} de ${plural(total, 'série feita', 'séries feitas')}</p><button class="principal largo" data-a="concluir">Concluir treino</button>
    <button class="largo discreto" data-a="descartar">Cancelar treino</button>`;
}

function cartaoExercicio(item, i) {
  const n = feitas(item), ant = historico(item.ex)[0], sug = sugestao(item.ex), iguais = ant && ant.series.every(s => s.kg === ant.series[0].kg && s.reps === ant.series[0].reps);
  const antes = n ? '' : `<div class="serie"><p class="medio">Última vez</p><p>${ant ? (iguais ? `${resumo(ant.series.slice(0, 1), item.ex)}, ${plural(ant.series.length, 'série', 'séries')}` : resumo(ant.series, item.ex)) : 'Ainda não feito'}</p></div>`;
  const aumento = !sug || n === item.series.length ? '' : item.aumentou ? `<div class="serie"><p class="medio">Carga aumentada</p><p>Pelo menos ${REP_MIN} repetições</p></div>`
    : `<button class="serie" data-a="aumentar" data-i="${i}"><span class="medio">Hora de aumentar</span><b>${sug.texto} ›</b></button>`;
  return `<section class="exercicio">${antes}${aumento}${item.series.map((s, j) => cartaoSerie(s, i, j)).join('')}
    <div class="dupla opcoes-ex"><button data-a="menosSerie" data-i="${i}" ${item.series.length < 2 || item.series[item.series.length - 1].feita ? 'disabled' : ''}>− Série</button>
    <button data-a="maisSerie" data-i="${i}" ${item.series.length >= 12 ? 'disabled' : ''}>+ Série</button><button data-a="trocar" data-i="${i}">Trocar</button></div>
    <div class="dupla opcoes-ex">${naBiblioteca(exer(item.ex)) ? `<button data-a="comoFazer" data-id="${esc(item.ex)}">Como fazer</button>` : ''}<button data-a="tirarHoje" data-i="${i}" ${n ? 'disabled' : ''}>Tirar de hoje</button></div></section>`;
}

function cartaoSerie(s, i, j) {
  const { ex } = ses(i), { tempo } = exer(ex), unidade = tempo ? 'segundos' : 'repetições';
  if (s.feita) return `<button class="serie feita" data-a="feita" data-i="${i}" data-j="${j}" aria-label="Série ${j + 1} feita, ${escrita(s, ex)}. Tocar para corrigir"><span class="medio">Série ${j + 1}</span><span>${escrita(s, ex)}  ✓</span></button>`;
  const livre = ses(i).series.findIndex(x => !x.feita), foco = ui.foco && ui.foco.i === i && ses(i).series[ui.foco.j] && !ses(i).series[ui.foco.j].feita ? ui.foco.j : livre;
  if (j !== foco) return `<button class="serie espera" data-a="focar" data-i="${i}" data-j="${j}" aria-label="Ajustar série ${j + 1}"><span class="medio">Série ${j + 1}</span><span class="medio" id="p-${i}-${j}">${escrita(s, ex)}</span></button>`;
  const campo = (k, nome) => `<input aria-label="${nome}, série ${j + 1}" id="v-${i}-${j}-${k}" data-i="${i}" data-j="${j}" data-k="${k}" type="text" inputmode="${k === 'kg' ? 'decimal' : 'numeric'}" autocomplete="off" value="${num(s[k])}">`;
  return `<div class="atual"><p class="qual">Série ${j + 1} <span class="medio">de ${ses(i).series.length}</span></p>
    <label class="carga" data-l="${num(s.kg).length}"><span class="medida"><span aria-hidden="true">${num(s.kg)}</span>${campo('kg', 'kg')}</span><small>kg</small></label>
    <div class="trilho">${regua('kg', i, j)}</div>
    <div class="trilho reps ${tempo ? 'tempo' : ''}">${regua('reps', i, j)}${campo('reps', unidade)}</div><p class="suave">${unidade}</p>
    <button class="redondo" data-a="feita" data-i="${i}" data-j="${j}" aria-label="Concluir série ${j + 1}">${CERTO}</button></div>`;
}

/* ----- Régua: desliza para escolher a carga e as repetições ----- */

// Valores da régua. Na carga, a régua para de um em um aumento do exercício, contado a partir da carga atual
const passoRegua = i => exer(ses(i).ex).passo || 1;   // sem aumento definido, a régua anda de 1 em 1 kg
function valores(k, i, j) {
  const v = ses(i).series[j][k];
  if (k === 'reps' && exer(ses(i).ex).tempo) return [...new Set([v, ...Array.from({ length: Math.ceil(Math.max(180, v + 60) / 5) }, (_, n) => 5 + n * 5)])].sort((a, b) => a - b);
  if (k === 'reps') { const a = Math.min(1, v); return Array.from({ length: Math.max(30, v + 5) - a + 1 }, (_, n) => a + n); }
  const p = passoRegua(i), abaixo = Math.min(200, Math.floor(v / p + 1e-9)), ini = v - abaixo * p;
  return Array.from({ length: abaixo + 61 }, (_, n) => kgOk(ini + n * p)).filter((x, n, l) => !n || x > l[n - 1]);
}
// Riscos a cada 10 pontos da tela; um número a cada 100, sempre com o valor atual numerado
function riscos(k, i, j) {
  const l = valores(k, i, j);
  if (k === 'reps') return l.map(v => `<i data-v="${v}">${v}</i>`).join('');
  const p = passoRegua(i), casa = (p >= 2 && p <= 5 && Number.isInteger(p) ? p : p > 2 ? 5 : 2) * 10, cada = Math.round(100 / casa), meio = l.indexOf(ses(i).series[j].kg);
  return l.map((v, n) => `<i data-v="${v}" style="flex-basis:${casa}px"${(n - meio) % cada ? (casa === 50 ? ' class="maior"' : '') + '>' : ` class="maior"><span>${num(v)}</span>`}</i>`).join('');
}
const regua = (k, i, j) => `<div class="regua" data-i="${i}" data-j="${j}" data-k="${k}" tabindex="-1" aria-hidden="true">${riscos(k, i, j)}</div>`;

// Deixa o valor atual no centro
function centrar(el) {
  const { i, j, k } = el.dataset, v = ses(i).series[j][k], casa = el.children[0].offsetWidth;
  el.style.setProperty('--casa', casa + 'px');
  el.n = Math.max(0, [...el.children].findIndex(x => +x.dataset.v === v));
  el.scrollLeft = el.n * casa;
  marcar(el);
}
function marcar(el) { const a = el.querySelector('.sel'); if (a) a.classList.remove('sel'); el.children[el.n].classList.add('sel'); }
// O número grande ocupa só o espaço do que está escrito, para o "kg" ficar encostado
function medir(c) { const m = c.closest('.carga'); if (m) { m.dataset.l = c.value.length; c.previousElementSibling.textContent = c.value || '0'; } }
function escrever(i, j, k, v) { const c = $(`#v-${i}-${j}-${k}`); c.value = num(v); medir(c); }

function telaHistorico() {
  if (ui.hist) return telaExercicio(ui.hist);
  const com = dados.exercicios.map(e => ({ e, h: historico(e.id) })).filter(x => x.h.length);
  const topo = `<h1>Histórico</h1><div class="opcoes"><button data-a="verExercicios" aria-pressed="${!ui.calendario}">Exercícios</button><button data-a="verCalendario" aria-pressed="${ui.calendario}">Calendário</button></div>`;
  if (ui.calendario) return topo + telaCalendario();
  return topo + (com.length ? GRUPOS.map(g => {
    const l = com.filter(x => x.e.grupo === g);
    return l.length ? `<h2>${g}</h2><div class="bloco">` + l.map(({ e, h }) => { const m = melhorSerie(h[0]); return `<button class="item" data-a="verHist" data-id="${esc(e.id)}"><span>${esc(e.nome)}<span class="suave">${diaCurto(h[0].data)}</span></span><span>${escrita(m, e.id)}</span></button>`; }).join('') + '</div>' : '';
  }).join('') : '<p>Seus exercícios aparecem aqui depois que você concluir o primeiro treino.</p>');
}

function telaSuplementos() {
  const tomou = dados.tomados[ui.dia] || [], hoje = ui.dia === dataLocal();
  const n = dados.suplementos.filter(s => tomou.includes(s.id)).length;
  return `<h1>Suplementos</h1>
    <div class="dias"><button data-a="dia" data-v="-1" aria-label="Dia anterior">‹</button><b>${dataBonita(ui.dia)}</b><button data-a="dia" data-v="1" aria-label="Próximo dia" ${hoje ? 'disabled' : ''}>›</button></div>
    <div class="painel">${anelGrande(n, dados.suplementos.length)}<p class="suave">${n && n === dados.suplementos.length ? 'Tudo tomado' : 'Tomados no dia'}</p></div><div class="bloco">
    ${dados.suplementos.map(s => { const ok = tomou.includes(s.id); return `<button class="item ${ok ? 'tomado' : ''}" data-a="tomei" data-id="${esc(s.id)}" aria-pressed="${ok}"><span>${esc(s.nome)}<span class="suave">${ok ? 'Tomei' : 'Toque para marcar'}</span></span><span class="marca" aria-hidden="true">${ok ? '✓' : ''}</span></button>`; }).join('') || '<p>Sua lista está vazia.</p>'}</div>
    <button class="largo" data-a="editarSups">Editar lista</button>`;
}

function telaAjustes() {
  if (ui.editar) return telaEditarTreino();
  if (ui.lista) return `<button class="voltar" data-a="verLista" data-v="">‹ Ajustes</button><h1>Exercícios</h1>
    <button class="principal largo" data-a="formEx" data-id="">Cadastrar exercício</button>` +
    GRUPOS.map(g => { const l = dados.exercicios.filter(e => e.grupo === g && !e.arquivado); return l.length ? `<h2>${g}</h2><div class="bloco">` + l.map(e => `<button class="item" data-a="formEx" data-id="${esc(e.id)}"><span>${esc(e.nome)}<span class="suave">${e.passo && !e.tempo ? `Aumenta de ${num(e.passo)} em ${num(e.passo)} kg` : 'Sem sugestão de aumento'}</span></span><span class="suave">Editar</span></button>`).join('') + '</div>' : ''; }).join('');
  return `<h1>Ajustes</h1><h2>Treinos</h2><div class="bloco">
    ${dados.treinos.map(t => `<button class="item" data-a="editarTreino" data-id="${esc(t.id)}"><span>${esc(t.nome)}<span class="suave">${plural(t.itens.length, 'exercício', 'exercícios')}</span></span><span aria-hidden="true">›</span></button>`).join('')}</div>
    <h2>Exercícios</h2><button class="item solto" data-a="verLista" data-v="1"><span>Ver e editar exercícios<span class="suave">Nome, grupo e aumento de carga</span></span><span aria-hidden="true">›</span></button>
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

/* escolha = { titulo, grupo (null = todos), de: exercício que será trocado, fora: ids já usados, duracao: mostra "só hoje / sempre", fn(id, sempre) } */
function abrirEscolha(e) { escolha = { sempre: false, busca: '', ...e }; desenharEscolha(); }
function desenharEscolha() {
  const { titulo, grupo, duracao, sempre, busca } = escolha;
  abrirFolha(`<h3>${esc(titulo)}</h3>
    ${duracao ? `<div class="opcoes"><button data-a="duracao" data-v="" aria-pressed="${!sempre}">Só hoje</button><button data-a="duracao" data-v="1" aria-pressed="${sempre}">Sempre</button></div>` : ''}
    <input class="busca" id="f-busca" type="search" autocomplete="off" placeholder="Buscar nome ou aparelho" aria-label="Buscar exercício" value="${esc(busca)}">
    <div class="fichas rolo">${GRUPOS.map(g => `<button data-a="grupoEscolha" data-v="${g}" aria-pressed="${g === grupo}">${g}</button>`).join('')}</div>
    <div id="achados">${listaEscolha()}</div>
    <button class="principal largo" data-a="formEx" data-id="" data-escolha="1">Cadastrar novo</button><button class="largo" data-a="fechar">Voltar</button>`);
  const f = folha.querySelector('.rolo'), a = f.querySelector('[aria-pressed="true"]');
  if (a) f.scrollLeft = a.offsetLeft - f.offsetLeft - 60;
}

// Seus exercícios e os da biblioteca. Cada opção: { e: exercício do app (se já existe), b: ficha da biblioteca (se existe) }
function listaEscolha() {
  const { grupo, fora, de, busca } = escolha, palavras = simples(busca).split(/\s+/).filter(Boolean);
  const seus = dados.exercicios.filter(e => !e.arquivado).map(e => ({ e, b: naBiblioteca(e) })), ja = new Set(seus.map(x => x.b));
  const todas = [...seus, ...BIBLIOTECA.filter(b => !ja.has(b)).map(b => ({ b }))].filter(x => !x.e || !fora.includes(x.e.id));
  const nome = x => x.e ? x.e.nome : x.b.nome, grupoDe = x => x.e ? x.e.grupo : GRUPO_DE[x.b.musculo];
  const linha = x => {
    const h = x.e && historico(x.e.id)[0];
    return `<button class="item" data-a="escolher" ${x.e ? `data-id="${esc(x.e.id)}"` : `data-b="${x.b.id}"`}><span>${esc(nome(x))}<span class="suave">${h ? 'Última vez: ' + resumo(h.series, x.e.id) : x.b ? esc(x.b.aparelho) : 'Sem histórico'}</span></span></button>`;
  };
  const secao = (t, l) => l.length ? `<h2>${t}</h2>${l.map(linha).join('')}` : '';
  if (palavras.length) {   // a busca olha todos os grupos
    const l = todas.filter(x => { const t = simples([nome(x), grupoDe(x), ...(x.b ? [x.b.nome, ...x.b.outros, x.b.aparelho, x.b.musculo] : [])].join(' ')); return palavras.every(p => t.includes(p)); });
    return GRUPOS.map(g => secao(g, l.filter(x => grupoDe(x) === g))).join('') || '<p class="vazio">Nada encontrado. Você pode cadastrar um novo.</p>';
  }
  if (!grupo) return GRUPOS.map(g => secao(g, todas.filter(x => x.e && x.e.grupo === g))).join('');
  const doGrupo = todas.filter(x => grupoDe(x) === grupo || (x.b && GRUPO_DE[x.b.musculo] === grupo));
  const atual = de && naBiblioteca(exer(de)), iguais = atual && GRUPO_DE[atual.musculo] === grupo ? atual.subs.map(id => todas.find(x => x.b && x.b.id === id)).filter(Boolean) : [];
  const resto = doGrupo.filter(x => !iguais.includes(x));
  return (secao('Equivalentes', iguais) + secao('Seus exercícios', resto.filter(x => x.e)) + secao('Da biblioteca', resto.filter(x => !x.e))) || '<p class="vazio">Nenhum outro exercício deste grupo.</p>';
}

function formExercicio(id, paraEscolha) {
  const e = id ? exer(id) : { nome: paraEscolha ? escolha.busca.trim() : '', grupo: (paraEscolha && escolha.grupo) || 'Peito', passo: 2 };
  abrirFolha(`<h3>${id ? 'Editar exercício' : 'Novo exercício'}</h3>
    <label class="campo">Nome<input id="f-nome" maxlength="80" autocomplete="off" value="${esc(e.nome)}"></label>
    <label class="campo">Grupo muscular<select id="f-grupo">${GRUPOS.map(g => `<option ${g === e.grupo ? 'selected' : ''}>${g}</option>`).join('')}</select></label>
    <label class="campo">Menor aumento de carga (kg)<input id="f-passo" inputmode="decimal" autocomplete="off" value="${num(e.passo)}"></label>
    <p class="suave">É a diferença entre um peso e o próximo. Exemplo: halteres de 10 e 12 kg, aumento de 2. Com 0, o app não sugere aumentar.</p>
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
const irPara = () => scrollTo(0, 0);

// Muda um valor; a carga nova vale também para as próximas séries que tinham a mesma carga.
// "seguem" é decidido no começo do movimento, para não arrastar séries com outra carga no caminho
let seguem = null;
function definirValor(i, j, k, v) {
  const series = ses(i).series, chave = `${i}-${j}-${k}`;
  if (!seguem || seguem.chave !== chave) {
    seguem = { chave, lista: [] };
    if (k === 'kg') for (let x = j + 1; x < series.length && !series[x].feita && series[x].kg === series[j].kg; x++) seguem.lista.push(x);
  }
  series[j][k] = v;
  for (const x of seguem.lista) {
    series[x].kg = v;
    const texto = $(`#p-${i}-${x}`);
    if (texto) texto.textContent = escrita(series[x], ses(i).ex);
  }
  dados.sessao.hora = Date.now();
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
  abrir({ i }) { ui.aberto = +i; ui.foco = null; mostrar(true); },
  feita({ i, j }) {
    const item = ses(i), s = item.series[j];
    if (!s.feita && s.reps < 1) return aviso(`Informe pelo menos 1 ${exer(item.ex).tempo ? 'segundo' : 'repetição'}.`);
    if (s.feita) { delete s.feita; ui.foco = { i: +i, j: +j }; } else { s.feita = true; ui.foco = null; }
    dados.sessao.hora = Date.now();
    let proximo = -1;
    if (feitas(item) === item.series.length) proximo = dados.sessao.itens.findIndex(x => feitas(x) < x.series.length);
    if (proximo >= 0) ui.aberto = proximo;
    const altura = () => { const b = $('.atual .redondo'); return b && b.getBoundingClientRect().top; }, antes = altura();
    tudo();
    if (proximo >= 0) mostrar(true);
    else if (antes && altura()) scrollBy(0, altura() - antes);   // o botão de concluir fica no mesmo lugar
  },
  focar({ i, j }) { ui.foco = { i: +i, j: +j }; mostrar(); },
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
    abrirEscolha({ titulo: `Trocar ${atual.nome}`, grupo: atual.grupo, de: atual.id, fora: dados.sessao.itens.map(x => x.ex), duracao: true, fn(id, sempre) {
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
  // Exercício a mais: entra no fim do treino de hoje e, se quiser, também no treino salvo
  incluir() {
    abrirEscolha({ titulo: 'Incluir exercício', grupo: null, fora: dados.sessao.itens.map(x => x.ex), duracao: true, fn(id, sempre) {
      const { itens } = treino(dados.sessao.treino);
      ui.aberto = dados.sessao.itens.push(itemDeSessao(id, 3)) - 1; ui.foco = null;
      if (sempre && !itens.some(x => x.ex === id)) itens.push({ ex: id, series: 3 });
      tudo(true); aviso(sempre ? 'Incluído também nos próximos treinos.' : 'Incluído só hoje.');
    } });
  },
  tirarHoje({ i }) {
    dados.sessao.itens.splice(+i, 1); ui.aberto = null; ui.foco = null;
    tudo(true); aviso('Tirado só do treino de hoje.');
  },
  comoFazer({ id }) {
    const e = exer(id), b = naBiblioteca(e);
    abrirFolha(`<h3>${esc(e.nome)}</h3><p>${esc(b.como)}</p>
      <h2>Evite</h2><ul class="lista">${b.erros.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
      <h2>Músculos e aparelho</h2><ul class="lista"><li><span>Principal</span><b>${esc(b.musculo)}</b></li>${b.tambem.length ? `<li><span>Também</span><b>${esc(b.tambem.join(', '))}</b></li>` : ''}<li><span>Aparelho</span><b>${esc(b.aparelho)}</b></li></ul>
      <button class="principal largo" data-a="fechar">Ok</button>`);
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
  grupoEscolha({ v }) { escolha.grupo = escolha.grupo === v && !escolha.busca ? null : v; escolha.busca = ''; desenharEscolha(); },
  escolher({ id, b }) { const { fn, sempre } = escolha; fecharFolha(); fn(b ? adotar(porId.get(b)) : id, sempre); },
  formEx({ id, escolha: e }) { formExercicio(id, !!e); },
  salvarEx({ id, escolha: e }) {
    const nome = $('#f-nome').value.trim(), grupo = $('#f-grupo').value, passo = lerNum($('#f-passo').value);
    if (!nome) return erro('Escreva o nome do exercício.');
    if (passo === null || passo < 0) return erro('Escreva o aumento em kg. Pode ser 0.');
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
    abrirFolha(`<h3>${dataBonita(r.data)}</h3>${r.series.map((s, j) => `<div class="linha-reg"><span>Série ${j + 1}</span><label>kg<input class="r-kg" inputmode="decimal" value="${num(s.kg)}"></label><label>${exer(r.ex).tempo ? 'segundos' : 'repetições'}<input class="r-reps" inputmode="numeric" value="${s.reps}"></label></div>`).join('')}
      <p id="erro" class="perigo" role="alert"></p><button class="principal largo" data-a="salvarReg" data-id="${esc(id)}">Salvar</button><button class="largo perigo" data-a="apagarReg" data-id="${esc(id)}">Apagar registro</button><button class="largo" data-a="fechar">Voltar</button>`);
  },
  salvarReg({ id }) {
    const kg = [...document.querySelectorAll('.r-kg')].map(x => lerNum(x.value)), reps = [...document.querySelectorAll('.r-reps')].map(x => lerNum(x.value));
    if (kg.some(v => v === null || v < 0) || reps.some(v => v === null || v < 1)) return erro('Preencha os dois números em cada série. A carga pode ser 0.');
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
    abrirEscolha({ titulo: i.ex ? `Trocar ${exer(i.ex).nome}` : 'Escolher exercício', grupo, de: i.ex, fora: l.map(x => x.ex), fn(id) { l[p] = { ex: id, series: i.series }; tudo(); } });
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

// Buscar exercício: só a lista muda, para o teclado continuar aberto
folha.addEventListener('input', ev => {
  if (ev.target.id !== 'f-busca') return;
  escolha.busca = ev.target.value;
  $('#achados').innerHTML = listaEscolha();
  folha.querySelectorAll('.rolo button').forEach(b => b.setAttribute('aria-pressed', !escolha.busca.trim() && b.dataset.v === escolha.grupo));
});

// Digitar direto no campo de kg ou repetições
$('#tela').addEventListener('input', ev => {
  const { i, j, k } = ev.target.dataset, v = lerNum(ev.target.value);
  if (!k) return;
  medir(ev.target);
  if (v !== null) { definirValor(+i, +j, k, (k === 'kg' ? kgOk : repOk)(v)); salvar(); }
});
$('#tela').addEventListener('change', ev => {
  const { i, j, k } = ev.target.dataset;
  if (!k || !dados.sessao || !ev.target.isConnected) return;
  seguem = null;
  escrever(i, j, k, ses(i).series[j][k]);
  const r = $(`.regua[data-k="${k}"]`);
  r.innerHTML = riscos(k, i, j); centrar(r);   // a régua recomeça no valor digitado
});

// Deslizar a régua: o valor acompanha o dedo e é salvo quando ela para
let relogioRegua;
$('#tela').addEventListener('scroll', ev => {
  const r = ev.target;
  if (!r.classList || !r.classList.contains('regua') || r.n === undefined) return;
  const n = limitar(Math.round(r.scrollLeft / r.children[0].offsetWidth), 0, r.children.length - 1);
  if (n === r.n) return;
  r.n = n; marcar(r);
  const { i, j, k } = r.dataset, v = +r.children[n].dataset.v;
  definirValor(+i, +j, k, v); escrever(i, j, k, v);
  clearTimeout(relogioRegua);
  relogioRegua = setTimeout(() => { seguem = null; salvar(); }, 250);
}, true);
// Tocar na régua: na carga, anda um risco para o lado tocado; nas repetições, vai até o número
$('#tela').addEventListener('click', ev => {
  const r = ev.target.closest('.regua');
  if (!r) return;
  const c = r.getBoundingClientRect(), meio = ev.clientX - c.left - c.width / 2, larg = r.children[0].offsetWidth;
  const passos = r.dataset.k === 'kg' ? Math.sign(meio) : Math.round(meio / larg);
  if (r.dataset.k === 'reps' && !passos) return r.parentNode.querySelector('input').focus();
  r.scrollTo({ left: (r.n + passos) * larg, behavior: 'smooth' });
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
