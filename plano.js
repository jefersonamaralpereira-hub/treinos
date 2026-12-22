'use strict';
/* SUGESTÃO DE TREINO: regras simples, sem internet e sem IA. */

// Séries diretas por semana consideradas adequadas para ganhar massa: [mínimo, máximo]
const FAIXA = { Panturrilha: [6, 16], 'Abdômen': [6, 16] };
const faixa = g => FAIXA[g] || [10, 20];

/* Modelos por dias na semana. Cada vaga: [é o exercício principal?, 1ª opção, outras opções].
   Se a 1ª opção estiver parada há várias sessões, o app usa a seguinte. */
const MODELOS = {
  3: [
    ['A · Peito, ombro e tríceps', [1, 'sup-reto', 'sup-maq'], [0, 'sup-incl', 'crucifixo', 'voador'], [0, 'desenv-maq', 'desenv-halt'], [0, 'elev-lat', 'lat-polia'], [0, 'tri-cross', 'tri-corda'], [0, 'abd-maq', 'abd-polia']],
    ['B · Costas, bíceps e panturrilha', [1, 'puxada', 'rem-maq'], [0, 'rem-halter', 'rem-baixa'], [0, 'inverso', 'lat-polia'], [0, 'rosca-direta', 'martelo'], [0, 'scott', 'rosca-conc'], [0, 'pant-pe', 'pant-sent']],
    ['C · Pernas, ombro e braços', [1, 'leg', 'agacha'], [0, 'flexora', 'stiff'], [0, 'extensora', 'agacha'], [0, 'lat-polia', 'elev-lat'], [0, 'martelo', 'rosca-conc'], [0, 'tri-testa', 'tri-frances'], [0, 'abd-polia', 'abd-maq']],
  ],
  4: [
    ['A · Peito, ombro e tríceps', [1, 'sup-reto', 'sup-maq'], [0, 'sup-incl', 'crucifixo', 'voador'], [0, 'desenv-maq', 'desenv-halt'], [0, 'elev-lat', 'lat-polia'], [0, 'tri-cross', 'tri-corda'], [0, 'abd-maq', 'abd-polia']],
    ['B · Costas, bíceps e panturrilha', [1, 'puxada', 'rem-maq'], [0, 'rem-halter', 'rem-baixa'], [0, 'inverso', 'lat-polia'], [0, 'rosca-direta', 'martelo'], [0, 'pant-sent', 'pant-pe']],
    ['C · Pernas e abdômen', [1, 'leg', 'agacha'], [0, 'extensora', 'agacha'], [0, 'flexora', 'stiff'], [0, 'stiff', 'flexora'], [0, 'pant-pe', 'pant-sent'], [0, 'abd-polia', 'abd-maq']],
    ['D · Ombro, braços e revisão', [0, 'voador', 'sup-maq', 'crucifixo'], [0, 'rem-baixa', 'rem-maq'], [0, 'lat-polia', 'elev-lat'], [0, 'scott', 'rosca-conc'], [0, 'tri-testa', 'tri-frances'], [0, 'martelo', 'rosca-conc'], [0, 'tri-corda', 'tri-cross']],
  ],
  5: [
    ['A · Peito, ombro e tríceps', [1, 'sup-reto', 'sup-maq'], [0, 'sup-incl', 'crucifixo'], [0, 'desenv-maq', 'desenv-halt'], [0, 'elev-lat', 'lat-polia'], [0, 'tri-cross', 'tri-corda'], [0, 'pant-sent', 'pant-pe']],
    ['B · Costas, bíceps e abdômen', [1, 'puxada', 'rem-maq'], [0, 'rem-halter', 'rem-baixa'], [0, 'inverso', 'lat-polia'], [0, 'rosca-direta', 'martelo'], [0, 'abd-polia', 'abd-maq']],
    ['C · Pernas e abdômen', [1, 'leg', 'agacha'], [0, 'extensora', 'agacha'], [0, 'flexora', 'stiff'], [0, 'pant-pe', 'pant-sent'], [0, 'abd-maq', 'abd-polia']],
    ['D · Ombro e braços', [0, 'lat-polia', 'elev-lat'], [0, 'desenv-halt', 'desenv-maq'], [0, 'scott', 'rosca-direta'], [0, 'tri-testa', 'tri-frances'], [0, 'rosca-conc', 'martelo'], [0, 'tri-corda', 'tri-cross']],
    ['E · Corpo todo', [0, 'voador', 'sup-maq', 'crucifixo'], [0, 'rem-baixa', 'rem-maq'], [0, 'stiff', 'leg'], [0, 'martelo', 'rosca-conc'], [0, 'tri-frances', 'tri-cross'], [0, 'abd-polia', 'abd-maq']],
  ],
};

// Força estimada de um registro: junta carga e repetições em um número só
const forca = r => Math.max(...r.series.map(s => s.kg * (1 + s.reps / 30)));

// Parado: pelo menos 5 registros, e os 3 últimos não superaram os anteriores
function parado(id) {
  const h = historico(id);
  const antes = Math.max(...h.slice(3).map(forca));
  return h.length >= 5 && exer(id).passo > 0 && antes > 0 && Math.max(...h.slice(0, 3).map(forca)) <= antes;   // sem carga ou com aumento 0, não conta
}

// Evolução média (%) dos exercícios de um grupo; null = ainda faltam registros
function evolucaoGrupo(g) {
  const v = dados.exercicios.filter(e => e.grupo === g).map(e => historico(e.id)).filter(h => h.length >= 4 && forca(h[h.length - 1]) > 0 && forca(h[0]) > 0)
    .map(h => (forca(h[0]) / forca(h[h.length - 1]) - 1) * 100);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
}

// Séries por semana de cada grupo, supondo que os treinos se revezam
function seriesSemana(treinos, dias) {
  const r = Object.fromEntries(GRUPOS.map(g => [g, 0]));
  for (const t of treinos) for (const i of t.itens) if (i.ex) r[exer(i.ex).grupo] += i.series;
  for (const g of GRUPOS) r[g] = Math.round(r[g] * dias / Math.max(1, treinos.length));
  return r;
}

function gerarPlano({ dias, foco }) {
  const base = dadosIniciais().exercicios;
  const achar = id => exer(id) || dados.exercicios.find(e => mesmoNome(e.nome, base.find(b => b.id === id).nome));
  return MODELOS[dias].map(([nome, ...vagas], n) => {
    const usados = new Set(), reforcados = new Set(), itens = [];
    for (const [principal, ...ids] of vagas) {
      const grupo = base.find(b => b.id === ids[0]).grupo;
      const livres = [...ids.map(achar), ...dados.exercicios.filter(e => e.grupo === grupo)].filter(e => e && !e.arquivado && !usados.has(e.id));
      const e = livres.find(x => !parado(x.id)) || livres[0];
      if (!e) continue;
      usados.add(e.id);
      const reforco = foco.includes(grupo) && !reforcados.has(grupo);   // 1 série a mais por dia nos grupos em foco
      if (reforco) reforcados.add(grupo);
      itens.push({ ex: e.id, series: principal || reforco ? 4 : 3 });
    }
    return { id: 'p' + dias + n, nome, itens };
  });
}

const idsDe = treinos => [...new Set(treinos.flatMap(t => t.itens.map(i => i.ex)).filter(Boolean))];

function observacoes(atual, novo, planoNovo) {
  const { foco } = dados.perfil, l = [];
  const pouco = GRUPOS.filter(g => atual[g] < faixa(g)[0]), muito = GRUPOS.filter(g => atual[g] > faixa(g)[1]);
  const junta = a => a.length > 1 ? a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1] : a[0];
  if (pouco.length) l.push(['Precisa de mais', `${junta(pouco)}: menos séries do que a faixa de referência.`]);
  if (muito.length) l.push(['Pode reduzir', `${junta(muito)}: acima da faixa de referência.`]);
  const ev = GRUPOS.map(g => [g, evolucaoGrupo(g)]).filter(x => x[1] !== null).sort((a, b) => b[1] - a[1]);
  if (ev.length) {
    l.push(['Evoluindo melhor', `${ev[0][0]}: ${ev[0][1] >= 0 ? '+' : ''}${num(Math.round(ev[0][1]))}% desde o primeiro registro.`]);
    if (ev.length > 1) l.push(['Evoluindo menos', `${ev[ev.length - 1][0]}: ${ev[ev.length - 1][1] >= 0 ? '+' : ''}${num(Math.round(ev[ev.length - 1][1]))}%.`]);
  } else l.push(['Pontos fortes e fracos', 'Ainda faltam registros. A análise de evolução aparece após 4 registros do mesmo exercício.']);
  const trav = idsDe(dados.treinos).filter(parado);
  if (trav.length) l.push(['Parados', `${junta(trav.map(i => exer(i).nome))}: sem melhora nos últimos 3 registros.`]);
  if (foco.length) l.push(['Seu foco', `${junta(foco)}: 1 série extra em cada dia em que aparecem.`]);
  const menos = GRUPOS.filter(g => novo[g] < atual[g]);
  if (menos.length) l.push(['Menos séries que hoje', `${junta(menos)}. É a troca para caberem os outros grupos sem alongar demais o treino.`]);
  const a = idsDe(dados.treinos), b = idsDe(planoNovo), entram = b.filter(x => !a.includes(x)), saem = a.filter(x => !b.includes(x));
  if (entram.length) l.push(['Entram', junta(entram.map(i => exer(i).nome)) + '.']);
  if (saem.length) l.push(['Saem', junta(saem.map(i => exer(i).nome)) + '.' + (saem.includes('elev-front') ? ' A frente do ombro já trabalha nos supinos e no desenvolvimento.' : '')]);
  return l;
}

function telaPlano() {
  const p = dados.perfil, plano = gerarPlano(p), atual = seriesSemana(dados.treinos, p.dias), novo = seriesSemana(plano, p.dias);
  const situacao = (g, n) => n < faixa(g)[0] ? 'pouco' : n > faixa(g)[1] ? 'muito' : 'bom';
  const barra = (n, classe) => `<i class="${classe}" style="width:${Math.min(100, n * 4)}%"></i>`;
  return `<button class="voltar" data-a="fecharPlano">‹ Treino</button><h1>Sugestão de treino</h1>
    <p class="suave">Para ganhar massa, com base nos seus treinos salvos e nas suas escolhas abaixo.</p>
    <h2>Dias por semana</h2><div class="opcoes">${[3, 4, 5].map(d => `<button data-a="planoDias" data-v="${d}" aria-pressed="${p.dias === d}">${d}</button>`).join('')}</div>
    <h2>Grupos em foco</h2><div class="fichas">${GRUPOS.map(g => `<button data-a="planoFoco" data-v="${g}" aria-pressed="${p.foco.includes(g)}">${g}</button>`).join('')}</div>
    <h2>Séries por semana</h2><section class="cartao"><div class="legenda"><span><i class="antes"></i>Atual</span><span><i class="depois"></i>Sugerido</span></div>
      ${GRUPOS.map(g => `<div class="grupo"><span>${g}</span><div class="barras">${barra(atual[g], 'antes')}${barra(novo[g], 'depois')}</div><b>${atual[g]} → ${novo[g]}<small>${situacao(g, novo[g])}</small></b></div>`).join('')}
      <p class="suave nota">Referência: 10 a 20 séries por grupo; 6 a 16 para panturrilha e abdômen. Só conta o músculo principal: costas também trabalham o bíceps, e supinos, o tríceps.</p></section>
    <h2>O que o app percebeu</h2><section class="cartao">${observacoes(atual, novo, plano).map(([t, x]) => `<p class="obs"><b>${t}</b>${esc(x)}</p>`).join('')}</section>
    <h2>Treinos sugeridos</h2>${plano.map(t => `<details class="cartao"><summary><span><b>${esc(t.nome)}</b><span class="suave">${t.itens.length} exercícios, ${t.itens.reduce((n, i) => n + i.series, 0)} séries</span></span></summary>
      <ul class="lista">${t.itens.map(i => `<li><span>${esc(exer(i.ex).nome)}</span><b>${i.series}x</b></li>`).join('')}</ul></details>`).join('')}
    <p class="suave">Siga a ordem. Se faltar um dia, continue de onde parou na próxima vez. Seu histórico não muda.</p>
    <button class="principal largo" data-a="usarPlano">Usar este treino</button>
    ${dados.anterior ? '<button class="largo" data-a="voltarPlano">Voltar aos treinos anteriores</button>' : ''}`;
}

const acoesPlano = {
  abrirPlano() { ui.plano = true; mostrar(true); },
  fecharPlano() { ui.plano = false; mostrar(true); },
  planoDias({ v }) { dados.perfil.dias = +v; tudo(); },
  planoFoco({ v }) { const f = dados.perfil.foco; dados.perfil.foco = GRUPOS.filter(g => g === v ? !f.includes(g) : f.includes(g)); tudo(); },
  usarPlano() {
    if (dados.sessao) return aviso('Conclua o treino em andamento antes de mudar.');
    confirmar('Usar este treino?', 'Ele entra no lugar dos treinos atuais, que ficam guardados para você voltar se quiser. O histórico não muda.', 'Usar este treino', () => {
      dados.anterior = dados.treinos; dados.treinos = gerarPlano(dados.perfil); ui.plano = false; tudo(true); aviso('Treino novo pronto. Você pode ajustar tudo em Ajustes.');
    });
  },
  voltarPlano() {
    if (dados.sessao) return aviso('Conclua o treino em andamento antes de mudar.');
    confirmar('Voltar aos treinos anteriores?', 'Os treinos atuais ficam guardados no lugar deles. O histórico não muda.', 'Voltar', () => {
      [dados.anterior, dados.treinos] = [dados.treinos, dados.anterior]; ui.plano = false; tudo(true); aviso('Treinos anteriores de volta.');
    });
  },
};
