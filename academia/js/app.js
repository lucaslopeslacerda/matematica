/* Academia — interface (Hoje, tarefa a decorrer, Mapa, Progresso, Definições) */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const C = window.ACADEMIA_CURSO, Mo = window.ACADEMIA_MOTOR;
  const T = Mo.mapa(C);
  const CHAVE = 'academia:v1';
  let py = null, acad = null, eng = null;

  // ---------------------------------------------------------------- estado guardado
  function carregar() {
    try { const e = JSON.parse(localStorage.getItem(CHAVE)); if (e && e.topicos) return Mo.migrar(e, C); } catch (e) {}
    return Mo.novoEstado(C);
  }
  let E = carregar();
  const gravar = () => { try { localStorage.setItem(CHAVE, JSON.stringify(E)); } catch (e) {} };
  const hoje = () => Mo.hojeDia();

  // ---------------------------------------------------------------- utilitários
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function tex(l, d = false) { try { return katex.renderToString(l, { displayMode: d, throwOnError: false, strict: false }); } catch (e) { return `<code>${esc(l)}</code>`; } }
  function mat(el) {
    if (window.renderMathInElement) renderMathInElement(el, { delimiters: [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false }], throwOnError: false });
    else setTimeout(() => mat(el), 200);
  }
  const area = (t) => C.areas[t.area] || { nome: t.area, cor: '#64748b' };
  const tag = (t) => `<span class="tag" style="background:${area(t).cor}">${esc(area(t).nome)}</span>`;
  const semente = () => Math.floor(Math.random() * 1e9);
  const embaralhar = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // ---------------------------------------------------------------- motor (Pyodide + SymPy)
  let prontoMotor = false, aEspera = [];
  async function arrancar() {
    const est = $('#estado');
    try {
      py = await loadPyodide({ indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.27.7/full/' });
      est.querySelector('span').textContent = 'A carregar o SymPy…';
      await py.loadPackage(['sympy']);
      py.FS.writeFile('/home/pyodide/engine.py', window.ENGINE_SRC);
      py.FS.writeFile('/home/pyodide/academia.py', window.ACADEMIA_SRC);
      eng = py.pyimport('engine');
      acad = py.pyimport('academia');
      prontoMotor = true;
      est.classList.add('pronto');
      est.querySelector('span').textContent = 'Motor pronto';
      const l = aEspera; aEspera = []; l.forEach(f => f());
    } catch (e) {
      est.querySelector('span').textContent = 'Erro a carregar o motor (precisas de internet na 1.ª vez)';
      console.error(e);
    }
  }
  const quandoPronto = (f) => { if (prontoMotor) f(); else aEspera.push(f); };
  function chamar(fn, ...args) { return JSON.parse(acad[fn](...args.map(a => a == null ? '' : String(a)))); }

  /* gera um exercício sem bloquear a página (mostra "a gerar" primeiro) */
  function gerar(gen, seed, cb) {
    quandoPronto(() => setTimeout(() => {
      let ex;
      try { ex = chamar('gerar', gen, seed); } catch (e) { ex = { ok: false, erro: String(e) }; }
      cb(ex);
    }, 30));
  }

  // ---------------------------------------------------------------- navegação
  const VISTAS = ['hoje', 'tarefa', 'mapa', 'progresso', 'definicoes'];
  let R = null; // tarefa a decorrer
  function mostrar() {
    let v = location.hash.replace('#', '') || 'hoje';
    if (!VISTAS.includes(v)) v = 'hoje';
    if (v === 'tarefa' && !R) { location.hash = 'hoje'; return; }
    $$('.vista').forEach(s => s.classList.toggle('ativa', s.id === 'v-' + v));
    $$('.nav a[data-vista]').forEach(a => a.classList.toggle('ativo', a.dataset.vista === v || (v === 'tarefa' && a.dataset.vista === 'hoje')));
    ({ hoje: vHoje, tarefa: () => {}, mapa: vMapa, progresso: vProgresso, definicoes: vDefinicoes })[v]();
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', mostrar);
  window.addEventListener('beforeunload', (e) => { if (R && R.tipo !== 'fim' && !R.terminado) { e.preventDefault(); e.returnValue = ''; } });

  // ================================================================ HOJE
  function vHoje() {
    const h = hoje(), r = Mo.resumo(E, C, h), plano = Mo.planoDoDia(E, C, h);
    const pct = Math.min(100, Math.round(100 * r.xpHoje / r.meta));
    const icone = { licao: '📘', revisao: '🔁', quiz: '⏱️' };
    const nomeTipo = { licao: 'Lição', revisao: 'Revisão', quiz: 'Quiz' };
    const cartao = (p, i) => {
      const t = p.id ? T[p.id] : null;
      const sub = p.tipo === 'quiz' ? '6 perguntas misturadas de tudo o que já aprendeste · sem ajuda · 12 min'
        : p.tipo === 'licao' ? `${t.kps.length} passos · ${tag(t)}${p.cobre && p.cobre.length ? ' · também revê: ' + p.cobre.map(c => esc(T[c].nome)).join(', ') : ''}`
          : `3 perguntas · ${tag(t)}${p.extra ? ' · opcional (ainda não venceu)' : E.topicos[p.id].cond ? ' · confirma o diagnóstico' : ''}`;
      return `<button class="tarefa ${i === 0 ? 'primeira' : ''}" data-i="${i}">
        <span class="ic ${p.tipo}">${icone[p.tipo]}</span>
        <span class="meio"><b>${nomeTipo[p.tipo]}${t ? ': ' + esc(t.nome) : ''}</b><small>${sub}</small></span>
        <span class="xp">${p.xp} XP</span></button>`;
    };
    const semDiag = !E.diagnostico && r.aprendidos === 0;
    const opcoesAlvo = C.topicos.map(t => `<option value="${t.id}" ${E.alvo && E.alvo.id === t.id ? 'selected' : ''}>${esc(t.nome)}</option>`).join('');
    const ultSim = (E.simulados || []).slice(-3).reverse();
    $('#v-hoje').innerHTML = `
      <h1>Hoje</h1>
      <p class="sub">Faz as tarefas pela ordem. O sistema escolhe o que te dá mais aprendizagem por minuto: lições novas quando estás pronto, revisões antes de esqueceres, quizzes de vez em quando.</p>
      ${semDiag ? `<div class="chamada"><b>Primeira vez aqui?</b> Faz o <b>diagnóstico</b> (10 a 20 perguntas): o sistema descobre o que já sabes e salta isso. Ou começa do zero, pelas bases.
        <div class="botoes"><button class="btn" id="b-diag">Fazer o diagnóstico</button><button class="btn sec" id="b-zero">Começar do zero</button></div></div>` : ''}
      <div class="ac-grelha">
        <div>
          ${plano.length ? `<div class="tarefas">${plano.map(cartao).join('')}</div>` : `<div class="cartao">Não há tarefas por agora: aprendeste tudo o que está no curso e não há revisões vencidas. Volta amanhã, ou acrescenta tópicos em <code>academia/js/curso.js</code>.</div>`}
          ${r.xpHoje >= r.meta ? '<p class="info" style="margin-top:12px">✅ Meta de hoje cumprida. Podes continuar, mas parar aqui também está ótimo: o espaçamento faz o resto.</p>' : ''}
        </div>
        <aside>
          <div class="cartao">
            <b>XP de hoje</b> <span style="float:right"><b>${r.xpHoje}</b> / ${r.meta}</span>
            <div class="barra-xp ${pct >= 100 ? 'feita' : ''}"><i style="width:${pct}%"></i></div>
            <div class="ajuda">1 XP ≈ 1 minuto de esforço focado.</div>
            <div class="numeros" style="margin-top:12px">
              <div><b>${r.aprendidos}/${r.total}</b>tópicos</div>
              <div><b>${r.vencidas}</b>revisões vencidas</div>
              <div><b>${r.streak}</b>dias seguidos</div>
            </div>
            ${r.diasPrevistos ? `<p class="ajuda" style="margin-top:10px">Ao teu ritmo dos últimos 14 dias, acabas o curso em cerca de <b>${r.diasPrevistos} dias</b>.</p>` : ''}
          </div>
          <div class="cartao">
            <b>Preparar para</b> <span class="ajuda">(opcional)</span>
            <p class="ajuda" style="margin:4px 0 8px">O sistema dá prioridade à matéria desse teste (e às bases de que ela precisa).</p>
            <select id="alvo" style="width:100%;padding:8px;border-radius:9px;border:1.5px solid var(--linha)"><option value="">— sem alvo —</option>
              <optgroup label="Testes"><option value="t:1" ${E.alvo && E.alvo.teste === 1 ? 'selected' : ''}>1.º teste (funções, derivadas, primitivas)</option><option value="t:2" ${E.alvo && E.alvo.teste === 2 ? 'selected' : ''}>2.º teste (integrais e séries)</option><option value="t:exame" ${E.alvo && E.alvo.teste === 'exame' ? 'selected' : ''}>Exame (tudo)</option></optgroup>
              <optgroup label="Um tópico">${opcoesAlvo}</optgroup></select>
            <div style="display:flex;gap:8px;align-items:center;margin-top:8px"><label class="ajuda" style="margin:0">Data do teste</label><input type="date" id="alvo-data" value="${E.alvo && E.alvo.data || ''}" style="flex:1;padding:6px;border-radius:8px;border:1.5px solid var(--linha)"></div>
            ${E.alvo && r.alvoFalta != null ? `<p class="ajuda" style="margin-top:8px">Faltam ~<b>${r.alvoFalta} XP</b> de lições para ${E.alvo.id ? esc(T[E.alvo.id].nome) : E.alvo.teste === 'exame' ? 'o exame' : 'o ' + E.alvo.teste + '.º teste'}${E.alvo.data ? ` (${diasAte(E.alvo.data)} dias até ao teste: ~${Math.ceil(r.alvoFalta * 1.4 / Math.max(1, diasAte(E.alvo.data)))} XP/dia)` : ''}.</p>` : ''}
          </div>
          <div class="cartao">
            <b>Simular teste</b>
            <p class="ajuda" style="margin:4px 0 8px">Perguntas da matéria toda do teste (mesmo a que ainda não estudaste), com o tempo real e sem ajudas. No fim tens uma nota estimada em 20.</p>
            <div class="botoes" style="margin-top:0"><button class="btn sec peq" data-sim="1">1.º teste · 60 min</button><button class="btn sec peq" data-sim="2">2.º teste · 60 min</button><button class="btn sec peq" data-sim="exame">Exame · 120 min</button></div>
            ${ultSim.length ? `<p class="ajuda" style="margin-top:8px">Últimas: ${ultSim.map(s => `${s.modo === 'exame' ? 'Exame' : s.modo + '.º teste'} <b>${s.nota.toFixed(1)}</b>`).join(' · ')}</p>` : ''}
          </div>
        </aside>
      </div>`;
    $$('[data-sim]', $('#v-hoje')).forEach(b => b.onclick = () => iniciarSimulado(b.dataset.sim === 'exame' ? 'exame' : +b.dataset.sim));
    $$('.tarefa', $('#v-hoje')).forEach(b => b.onclick = () => iniciar(plano[+b.dataset.i]));
    if (semDiag) {
      $('#b-diag').onclick = () => iniciarDiagnostico();
      $('#b-zero').onclick = () => { E.diagnostico = { feito: false, saltado: true }; gravar(); vHoje(); };
    }
    $('#alvo').onchange = $('#alvo-data').onchange = () => {
      const v = $('#alvo').value, data = $('#alvo-data').value || null;
      E.alvo = !v ? null : v.startsWith('t:') ? { teste: v === 't:exame' ? 'exame' : +v.slice(2), data } : { id: v, data };
      gravar(); vHoje();
    };
  }
  function diasAte(iso) { return Math.max(0, Math.round((Date.parse(iso) / 864e5) - hoje())); }

  // ================================================================ TAREFAS
  function iniciar(p) {
    if (p.tipo === 'licao') R = { tipo: 'licao', id: p.id, kp: 0, certasKP: 0, errosKP: 0, certas: 0, total: 0, fase: 'explica' };
    else if (p.tipo === 'revisao') {
      const kps = T[p.id].kps;
      const ordem = embaralhar(kps.map((_, i) => i)).slice(0, 3);
      while (ordem.length < 3) ordem.push(kps.length - 1);
      R = { tipo: 'revisao', id: p.id, ordem, i: 0, certas: 0, total: 3 };
    } else if (p.tipo === 'quiz') R = novoQuiz();
    location.hash = 'tarefa';
    if (location.hash === '#tarefa') mostrar();
    desenhar();
  }

  function novoQuiz() {
    const h = hoje();
    const aprend = C.topicos.filter(t => E.topicos[t.id].estado === 'aprendido');
    // mais peso a quem tem memória mais baixa; sem repetir tópicos
    const pesos = aprend.map(t => ({ t, w: 1.2 - Mo.memoria(E.topicos[t.id], t, h) + Math.random() * 0.6 }));
    pesos.sort((a, b) => b.w - a.w);
    const escolhidos = pesos.slice(0, 6).map(p => p.t);
    while (escolhidos.length < 6 && aprend.length) escolhidos.push(aprend[Math.floor(Math.random() * aprend.length)]);
    const perguntas = embaralhar(escolhidos).map(t => {
      const s = E.topicos[t.id];
      const k = Math.min(t.kps.length - 1, Math.max(0, Math.floor(s.rep) - 1 + Math.floor(Math.random() * 2)));
      return { id: t.id, gen: t.kps[k].gen };
    });
    return { tipo: 'quiz', perguntas, i: 0, respostas: [], inicio: Date.now(), limite: 12 * 60 * 1000 };
  }

  /* Simulação de teste: a estrutura segue os testes reais de 2024/25 e 2025/26 */
  const POOLS = {
    1: [[['invdom', 'invfun', 'inveq', 'invval'], 2], [['dominio', 'param'], 1], [['tang', 'derarc'], 1], [['difer'], 1], [['dercomp', 'derinv', 'derpar'], 2], [['primcomp', 'primarc'], 1], [['primtrig', 'primfrac1', 'primfrac2'], 1], [['pvi'], 1]],
    2: [[['primpartes'], 1], [['primsub', 'intdefsub'], 1], [['area'], 1], [['intdef'], 1], [['sergeo', 'sertel'], 2], [['serriem', 'sercrit'], 1], [['serpot'], 1], [['mac'], 1], [['serpar', 'limsuc'], 1]],
  };
  function iniciarSimulado(modo) {
    const escolher = (pools, fator = 1) => pools.flatMap(([ids, k]) => embaralhar(ids.filter(id => T[id])).slice(0, Math.max(1, Math.round(k * fator))));
    let ids = modo === 'exame' ? [...escolher(POOLS[1], 0.7), ...escolher(POOLS[2], 0.7)] : escolher(POOLS[modo]);
    const perguntas = ids.map(id => { const t = T[id]; const k = t.kps.length > 1 ? 1 + Math.floor(Math.random() * (t.kps.length - 1)) : 0; return { id, gen: t.kps[k].gen }; });
    R = { tipo: 'simulado', modo, perguntas, i: 0, respostas: [], inicio: Date.now(), limite: (modo === 'exame' ? 120 : 60) * 60 * 1000 };
    location.hash = 'tarefa';
    if (location.hash === '#tarefa') mostrar();
    desenhar();
  }

  function iniciarDiagnostico() {
    Mo.iniciarDiagnostico(E, C);
    R = { tipo: 'diagnostico', n: 0, atual: Mo.proximaDiagnostico(E, C) };
    location.hash = 'tarefa';
    if (location.hash === '#tarefa') mostrar();
    desenhar();
  }

  const cab = (titulo, extra = '') => `<div class="cab-tarefa"><h1>${titulo}</h1>${extra}<button class="btn cinza peq" id="b-sair">Sair</button></div>`;
  function ligarSair() {
    const b = $('#b-sair'); if (!b) return;
    b.onclick = () => {
      if (R && !R.terminado && !confirm('Sair desta tarefa? O progresso desta tarefa perde-se (não conta como falha).')) return;
      R = null; location.hash = 'hoje';
    };
  }

  function desenhar() {
    const el = $('#v-tarefa');
    if (!R) return;
    if (R.tipo === 'licao') return desenharLicao(el);
    if (R.tipo === 'revisao') return desenharRevisao(el);
    if (R.tipo === 'quiz' || R.tipo === 'simulado') return desenharQuiz(el);
    if (R.tipo === 'diagnostico') return desenharDiagnostico(el);
  }

  // ---------------------------------------------------------------- blocos comuns
  function htmlPassos(ex) {
    return `<div class="lista-passos">${(ex.passos || []).map(p => `<div class="p"><div class="t">${p.titulo}</div>${p.latex ? `<div class="l">${tex(p.latex, true)}</div>` : ''}${p.porque ? `<div class="q">${p.porque}</div>` : ''}</div>`).join('')}</div>`;
  }
  function linkSolver(ex) {
    if (!ex.solver) return '';
    const q = new URLSearchParams(ex.solver);
    return ` <a class="btn sec peq" target="_blank" href="../index.html#solver?${q.toString()}">Abrir no solver ↗</a>`;
  }
  function htmlEnunciado(ex) {
    return `<div class="enunciado-ex">${esc(ex.enunciado).replace(/\$([^$]+)\$/g, (m, l) => tex(l))}<div class="grande">${tex(ex.latex, true)}</div></div>`;
  }
  const PREF = { expr: '', valor: '', solucoes: 'x =', primitiva: '', fatorizado: '', simplificado: '', intervalo: '', ponto: '', natureza: '', soma: 'S =', aprox: '≈' };
  const AJUDA_TIPO = {
    solucoes: 'Várias soluções: separa com <code>;</code>.',
    fatorizado: 'Escreve como produto de fatores.',
    intervalo: 'Intervalos à portuguesa: <code>[1; 3[</code>, <code>]-oo; 2]</code>, reunião com <code>U</code>, ex. <code>]-oo; 2[ U ]3; oo[</code>; sem pontos: <code>R\\{1; 2}</code>. Podes separar os extremos com <code>;</code> ou <code>,</code>.',
    ponto: 'Ponto: <code>(x; y)</code> ou <code>(x, y)</code>.',
    natureza: 'Escreve <code>converge</code> ou <code>diverge</code>.',
    soma: 'Se a série não tiver soma, escreve <code>diverge</code>.',
    aprox: 'Podes dar o valor exato (fração, com pi) ou um decimal com 3 casas.',
    primitiva: 'O <code>+ C</code> é opcional. Usa <code>arctan</code>, <code>arcsin</code>, <code>arccot</code>, <code>sec</code>, <code>cosec</code>, <code>cot</code>.',
  };

  /* pergunta com caixa de resposta. opts: {aoResponder(certo, resp, ex), ajuda: bool (pistas IA), naoSei: bool} */
  function montarPergunta(cont, ex, opts) {
    if (R) R.exAtual = ex;
    const id = 'r' + Math.random().toString(36).slice(2, 8);
    cont.innerHTML = `${htmlEnunciado(ex)}
      <div class="caixa-resposta"><span class="pre">${esc(ex.prefixo || PREF[ex.tipo] || '')}</span><input id="${id}" autocomplete="off" spellcheck="false" placeholder="${esc(ex.pergunta && ex.pergunta !== ex.prefixo ? ex.pergunta : 'A tua resposta')}"></div>
      <div class="previa-resp" id="${id}-p"></div>
      <div class="ajuda">Escreve como numa calculadora: <code>^</code>, <code>*</code>, <code>sqrt</code>, <code>ln</code>, <code>e^x</code>, <code>pi</code>, <code>oo</code> = ∞; frações com <code>/</code>; funções: <code>arcsin</code>, <code>arccos</code>, <code>arctan</code>, <code>arccot</code>, <code>sec</code>, <code>cosec</code>, <code>cot</code>. ${AJUDA_TIPO[ex.tipo] || ''}</div>
      <div class="botoes"><button class="btn" id="${id}-v">Verificar</button>${opts.naoSei ? `<button class="btn cinza" id="${id}-n">Não sei</button>` : ''}${opts.ajuda ? `<button class="btn sec" id="${id}-a">🤖 Pista (sem dar a resposta)</button>` : ''}</div>
      <div id="${id}-ia"></div>`;
    mat(cont);
    const inp = $('#' + id), prev = $('#' + id + '-p');
    inp.focus();
    let tm = null;
    inp.oninput = () => {
      clearTimeout(tm);
      tm = setTimeout(() => {
        if (!eng || !inp.value.trim() || ['intervalo', 'ponto', 'natureza'].includes(ex.tipo) || (ex.tipo === 'soma' && /^\s*div/i.test(inp.value))) { prev.innerHTML = ''; return; }
        try {
          const partes = inp.value.split(';').map(s => s.trim()).filter(Boolean);
          prev.innerHTML = partes.map(s => { const r = JSON.parse(eng.previsualizar(s.replace(/^\s*(y|x|f'\(x\))\s*=/, ''))); return r.latex ? tex(r.latex) : ''; }).join(' ; ');
        } catch (e) { prev.innerHTML = ''; }
      }, 250);
    };
    const responder = (naoSei) => {
      const resp = naoSei ? '' : inp.value.trim();
      if (!naoSei && !resp) { inp.focus(); return; }
      let certo = false, nota = '';
      if (!naoSei) {
        try { const v = chamar('verificar', ex.tipo, resp, ex.certo, ex.var || 'x'); if (v.ok === false) { prev.innerHTML = `<span class="erro-msg">${esc(v.erro)}</span>`; return; } certo = !!v.certo; nota = v.nota || ''; }
        catch (e) { prev.innerHTML = `<span class="erro-msg">Não consegui ler a resposta.</span>`; return; }
      }
      opts.aoResponder(certo, resp, ex, nota);
    };
    $('#' + id + '-v').onclick = () => responder(false);
    inp.onkeydown = (e) => { if (e.key === 'Enter') responder(false); };
    if (opts.naoSei) $('#' + id + '-n').onclick = () => responder(true);
    if (opts.ajuda) $('#' + id + '-a').onclick = () => pistaIA(ex, inp.value, $('#' + id + '-ia'));
  }

  async function pistaIA(ex, tentativa, saida) {
    saida.innerHTML = '<div class="carregar">A pedir uma pista…</div>';
    try {
      const txt = await IA.pedir({
        sistema: 'És um tutor de matemática socrático para um estudante de engenharia (ISEP, Portugal). Português de Portugal. NUNCA dês a resposta final nem faças a conta toda: dá UMA pista curta (2 a 4 frases) que leve o aluno ao próximo passo, de preferência como pergunta. Usa $…$ para matemática.',
        prompt: `Exercício: ${ex.enunciado}\n$$${ex.latex}$$\nTentativa do aluno (pode estar vazia): ${tentativa || '(nenhuma)'}\nPrimeiro passo da resolução (só para ti, não o reveles inteiro): ${(ex.passos && ex.passos[0] && ex.passos[0].titulo) || ''}`,
        maxTokens: 400,
      });
      saida.innerHTML = `<div class="pista">${IA.markdown ? IA.markdown(txt) : esc(txt)}</div>`;
      mat(saida);
    } catch (e) {
      saida.innerHTML = `<div class="aviso">${e.semChave ? 'Para pistas da IA escolhe uma IA nas Definições do site (o Gemini é gratuito).' : esc(e.message)}</div>`;
    }
  }

  function htmlFeedback(certo, ex, nota, abrir) {
    return `<div class="feedback ${certo ? 'certo' : 'errado'}">
      <div class="titulo">${certo ? '✓ Certo!' : '✗ Ainda não.'}</div>
      ${nota ? `<div>${esc(nota)}</div>` : ''}
      ${certo ? '' : ['natureza', 'soma'].includes(ex.tipo) && /convergente|divergente/.test(ex.certo_latex) ? `<div class="resposta-final">Resposta: <b>${/divergente/.test(ex.certo_latex) ? 'diverge' : 'converge'}</b></div>` : `<div class="resposta-final">Resposta: ${tex((ex.prefixo ? ex.prefixo.replace('=', '') + '= ' : ex.tipo === 'solucoes' ? 'x \\in \\{' : '') + ex.certo_latex + (ex.tipo === 'solucoes' && !ex.prefixo ? '\\}' : '') + (ex.tipo === 'primitiva' ? ' + C' : ''))}</div>`}
      <details ${abrir ? 'open' : ''} style="margin-top:8px"><summary><b>Resolução passo a passo</b></summary>${htmlPassos(ex)}${linkSolver(ex)}</details>
    </div>`;
  }

  // ---------------------------------------------------------------- LIÇÃO
  function desenharLicao(el) {
    const t = T[R.id], kp = t.kps[R.kp];
    const pontos = `<div class="pontos-kp">${t.kps.map((_, i) => `<span class="${i < R.kp ? 'feito' : i === R.kp ? 'atual' : ''}"></span>`).join('')}</div>`;
    if (R.fase === 'explica') {
      el.innerHTML = cab(`📘 ${esc(t.nome)}`, pontos) + `<div class="cartao">
        <div class="etiqueta">Passo ${R.kp + 1} de ${t.kps.length}</div>
        <h2 style="margin:6px 0 8px">${esc(kp.titulo)}</h2>
        <div class="explicacao">${kp.explica}</div>
        <div class="exemplo-resolvido"><div class="cab">Exemplo resolvido</div><div class="corpo" id="exemplo"><div class="carregar">A preparar o exemplo…</div></div></div>
        <div class="botoes"><button class="btn" id="b-tentar">Percebi, vou tentar →</button></div></div>`;
      mat(el); ligarSair();
      $('#b-tentar').onclick = () => { R.fase = 'pergunta'; desenhar(); };
      gerar(kp.gen, 1000 + R.kp, (ex) => {
        const c = $('#exemplo'); if (!c) return;
        if (ex.ok === false) { c.innerHTML = `<div class="aviso">${esc(ex.erro)}</div>`; return; }
        c.innerHTML = htmlEnunciado(ex) + htmlPassos(ex) + `<div class="resposta-final"><b>Resposta:</b> ${tex(ex.certo_latex + (ex.tipo === 'primitiva' ? ' + C' : ''))}</div>`;
        mat(c);
      });
      return;
    }
    if (R.fase === 'pergunta') {
      const precisa = 2 - R.certasKP;
      el.innerHTML = cab(`📘 ${esc(t.nome)}`, pontos) + `<div class="cartao">
        <div class="etiqueta">Passo ${R.kp + 1}: ${esc(kp.titulo)}</div>
        <p class="ajuda">Faltam <b>${precisa}</b> resposta${precisa > 1 ? 's' : ''} certa${precisa > 1 ? 's' : ''} neste passo · erros: ${R.errosKP}/3 · <a href="#" id="l-rever">rever explicação</a></p>
        <div id="perg"><div class="carregar">A gerar um exercício…</div></div><div id="fb"></div></div>`;
      ligarSair();
      $('#l-rever').onclick = (e) => { e.preventDefault(); R.fase = 'explica'; desenhar(); };
      gerar(kp.gen, semente(), (ex) => {
        const c = $('#perg'); if (!c) return;
        if (ex.ok === false) { c.innerHTML = `<div class="aviso">Este exercício saiu mal (${esc(ex.erro)}).</div><button class="btn" id="b-outro">Outro</button>`; $('#b-outro').onclick = desenhar; return; }
        montarPergunta(c, ex, { ajuda: true, naoSei: true, aoResponder: (certo, resp, ex, nota) => respostaLicao(certo, ex, nota) });
      });
    }
  }
  function respostaLicao(certo, ex, nota) {
    const t = T[R.id];
    R.total++;
    if (certo) { R.certas++; R.certasKP++; } else R.errosKP++;
    $$('#perg button, #perg input').forEach(b => b.disabled = true);
    $('#fb').innerHTML = htmlFeedback(certo, ex, nota, !certo) + `<div class="botoes"><button class="btn" id="b-cont">Continuar →</button></div>`;
    mat($('#fb'));
    const b = $('#b-cont'); b.focus();
    b.onclick = () => {
      if (R.errosKP >= 3) return fimLicao(false);
      if (R.certasKP >= 2) {
        if (R.kp + 1 >= t.kps.length) return fimLicao(true);
        R.kp++; R.certasKP = 0; R.errosKP = 0; R.fase = 'explica';
      }
      desenhar();
    };
  }
  function fimLicao(passou) {
    const t = T[R.id], h = hoje();
    const xp = Math.max(1, Math.round(t.xp * R.certas / Math.max(1, R.total)) + (passou && R.certas === R.total ? 2 : 0));
    const antes = new Set(C.topicos.filter(x => E.topicos[x.id].estado === 'disponivel').map(x => x.id));
    let remediar = [];
    if (passou) Mo.concluirLicao(E, C, R.id, h, R.certas, R.total, xp);
    else remediar = Mo.falharLicao(E, C, R.id, h, R.certas, R.total, Math.round(xp / 2));
    gravar();
    const novos = C.topicos.filter(x => E.topicos[x.id].estado === 'disponivel' && !antes.has(x.id));
    R.terminado = true;
    $('#v-tarefa').innerHTML = cab(`📘 ${esc(t.nome)}`) + `<div class="cartao resumo-final">
      ${passou ? `<div class="grande">✓ Lição concluída</div><p>${R.certas} certas em ${R.total} · <b>+${xp} XP</b></p>
        ${novos.length ? `<p>Desbloqueaste: ${novos.map(n => `<b>${esc(n.nome)}</b>`).join(', ')}</p>` : ''}
        <p class="ajuda">A primeira revisão deste tópico aparece daqui a 1 a 3 dias.</p>`
        : `<div class="grande">Paramos aqui por agora</div><p>Muitos erros seguidos num passo. Isto é normal: o sistema vai pôr-te noutra coisa e voltas a este tópico depois${E.topicos[R.id].falhas >= 2 ? '' : ' (amanhã ou mais tarde hoje)'}.</p>
        ${remediar.length ? `<p>Como é a segunda vez, marquei revisões de: ${remediar.map(id => `<b>${esc(T[id].nome)}</b>`).join(', ')}. Normalmente o problema está num pré-requisito.</p>` : ''}<p><b>+${Math.round(xp / 2)} XP</b></p>`}
      <div class="botoes" style="justify-content:center"><button class="btn" id="b-volta">Próxima tarefa →</button></div></div>`;
    ligarSair();
    $('#b-volta').onclick = () => { R = null; location.hash = 'hoje'; };
  }

  // ---------------------------------------------------------------- REVISÃO
  function desenharRevisao(el) {
    const t = T[R.id];
    const k = R.ordem[R.i];
    el.innerHTML = cab(`🔁 Revisão: ${esc(t.nome)}`, `<div class="pontos-kp">${R.ordem.map((_, i) => `<span class="${i < R.i ? 'feito' : i === R.i ? 'atual' : ''}"></span>`).join('')}</div>`) +
      `<div class="cartao"><p class="ajuda">Pergunta ${R.i + 1} de ${R.total}. Tenta sem ajuda: é a recordação que fixa.</p><div id="perg"><div class="carregar">A gerar um exercício…</div></div><div id="fb"></div></div>`;
    ligarSair();
    gerar(t.kps[k].gen, semente(), (ex) => {
      const c = $('#perg'); if (!c) return;
      if (ex.ok === false) { c.innerHTML = `<div class="aviso">${esc(ex.erro)}</div>`; return; }
      montarPergunta(c, ex, { ajuda: false, naoSei: true, aoResponder: (certo, resp, ex, nota) => {
        if (certo) R.certas++;
        $$('#perg button, #perg input').forEach(b => b.disabled = true);
        $('#fb').innerHTML = htmlFeedback(certo, ex, nota, !certo) + `<div class="botoes"><button class="btn" id="b-cont">Continuar →</button></div>`;
        mat($('#fb'));
        $('#b-cont').focus();
        $('#b-cont').onclick = () => { R.i++; if (R.i >= R.total) fimRevisao(); else desenhar(); };
      } });
    });
  }
  function fimRevisao() {
    const t = T[R.id], h = hoje();
    const xp = Math.max(1, Math.round(Mo.XP_REVISAO * R.certas / R.total));
    const passou = Mo.concluirRevisao(E, C, R.id, h, R.certas, R.total, xp);
    gravar();
    const dias = Mo.diasAteRevisao(E.topicos[R.id], t, h);
    R.terminado = true;
    $('#v-tarefa').innerHTML = cab(`🔁 Revisão: ${esc(t.nome)}`) + `<div class="cartao resumo-final">
      <div class="grande">${passou ? '✓ Revisão feita' : 'Revisão a repetir'}</div>
      <p>${R.certas} de ${R.total} certas · <b>+${xp} XP</b></p>
      <p class="ajuda">${passou ? `Próxima revisão daqui a cerca de ${dias} dia${dias === 1 ? '' : 's'} (os intervalos vão crescendo).` : 'Este tópico volta em breve. Os tópicos que dependem dele também foram marcados como mais fracos.'}</p>
      <div class="botoes" style="justify-content:center"><button class="btn" id="b-volta">Próxima tarefa →</button></div></div>`;
    ligarSair();
    $('#b-volta').onclick = () => { R = null; location.hash = 'hoje'; };
  }

  // ---------------------------------------------------------------- QUIZ
  let relogio = null;
  function desenharQuiz(el) {
    clearInterval(relogio);
    const q = R.perguntas[R.i];
    const sim = R.tipo === 'simulado';
    el.innerHTML = cab(sim ? `📝 Simulação: ${R.modo === 'exame' ? 'exame' : R.modo + '.º teste'}` : `⏱️ Quiz`, `<span class="relogio" id="relogio"></span>`) +
      `<div class="cartao"><p class="ajuda">Pergunta ${R.i + 1} de ${R.perguntas.length}${sim ? ` · ${tag(T[q.id])} ${esc(T[q.id].nome)}` : ''} · sem pistas e sem correção até ao fim · não sabes? carrega em "Não sei" e segue.</p><div id="perg"><div class="carregar">A gerar…</div></div></div>`;
    ligarSair();
    const tick = () => {
      const resta = R.limite - (Date.now() - R.inicio);
      const r = $('#relogio'); if (!r) { clearInterval(relogio); return; }
      const m = Math.max(0, Math.floor(resta / 60000)), s = Math.max(0, Math.floor(resta / 1000) % 60);
      r.textContent = `${m}:${String(s).padStart(2, '0')}`;
      r.classList.toggle('pouco', resta < 120000);
      if (resta <= 0) { clearInterval(relogio); fimQuiz(); }
    };
    tick(); relogio = setInterval(tick, 1000);
    gerar(q.gen, semente(), (ex) => {
      const c = $('#perg'); if (!c || (R.tipo !== 'quiz' && R.tipo !== 'simulado')) return;
      if (ex.ok === false) { R.respostas.push({ id: q.id, certo: true, ex: null, anulada: true }); R.i++; return R.i >= R.perguntas.length ? fimQuiz() : desenhar(); }
      montarPergunta(c, ex, { ajuda: false, naoSei: true, aoResponder: (certo, resp) => {
        R.respostas.push({ id: q.id, certo, ex, resp });
        R.i++;
        if (R.i >= R.perguntas.length) fimQuiz(); else desenhar();
      } });
    });
  }
  function fimQuiz() {
    clearInterval(relogio);
    if (R.terminado) return;
    for (let i = R.respostas.length; i < R.perguntas.length; i++) R.respostas.push({ id: R.perguntas[i].id, certo: false, ex: null, resp: '(sem tempo)' });
    const validas = R.respostas.filter(r => !r.anulada);
    const certas = validas.filter(r => r.certo).length;
    const sim = R.tipo === 'simulado';
    const minutos = Math.round((Date.now() - R.inicio) / 60000);
    const xp = sim ? Math.max(5, Math.min(R.limite / 60000, minutos)) : Math.max(2, Math.round(Mo.XP_QUIZ * certas / Math.max(1, validas.length)));
    const aprendidas = validas.filter(r => E.topicos[r.id] && E.topicos[r.id].estado === 'aprendido');
    Mo.concluirQuiz(E, C, aprendidas.map(r => ({ id: r.id, certo: r.certo })), hoje(), xp);
    const nota = 20 * certas / Math.max(1, validas.length);
    if (sim) { E.simulados = E.simulados || []; E.simulados.push({ dia: hoje(), modo: R.modo, nota, certas, total: validas.length, minutos }); }
    gravar();
    R.terminado = true;
    const pct = Math.round(100 * certas / Math.max(1, validas.length));
    const fracos = sim ? [...new Set(validas.filter(r => !r.certo).map(r => r.id))] : [];
    $('#v-tarefa').innerHTML = cab(sim ? '📝 Simulação' : '⏱️ Quiz') + `<div class="cartao resumo-final">
      <div class="grande">${sim ? `${nota.toFixed(1)} / 20` : `${certas}/${validas.length} (${pct}%)`}</div><p>${sim ? `${certas} de ${validas.length} certas · ${minutos} min · ` : ''}<b>+${xp} XP</b></p>
      <p class="ajuda">${sim ? 'Estimativa grosseira: nos testes reais há cotações diferentes, justificações e escolha múltipla com desconto. Serve para ver a tendência e os temas fracos.' : 'O quiz está calibrado para ~80%. Cada erro marca uma revisão imediata desse tópico.'}</p>
      ${fracos.length ? `<p>A trabalhar: ${fracos.map(id => `<b>${esc(T[id].nome)}</b>`).join(', ')}</p>` : ''}
      <div class="res-quiz">${validas.map((r, i) => `<details><summary>${r.certo ? '✓' : '✗'} ${esc(T[r.id].nome)}${r.resp ? ` · a tua resposta: <code>${esc(r.resp)}</code>` : ''}</summary>${r.ex ? htmlEnunciado(r.ex) + `<div class="resposta-final">Resposta: ${tex(r.ex.certo_latex)}</div>` + htmlPassos(r.ex) : '<p class="ajuda">Não chegaste a esta pergunta.</p>'}</details>`).join('')}</div>
      <div class="botoes" style="justify-content:center"><button class="btn" id="b-volta">Próxima tarefa →</button></div></div>`;
    mat($('#v-tarefa'));
    ligarSair();
    $('#b-volta').onclick = () => { R = null; location.hash = 'hoje'; };
  }

  // ---------------------------------------------------------------- DIAGNÓSTICO
  function desenharDiagnostico(el) {
    const D = E.diagnostico;
    if (!R.atual) return fimDiagnostico();
    const t = T[R.atual];
    el.innerHTML = cab('🧭 Diagnóstico', `<span class="ajuda">pergunta ${R.n + 1} (máx. ${D.max})</span>`) +
      `<div class="cartao"><p class="ajuda">Responde ao que souberes. Se não sabes, carrega em <b>"Não sei"</b>: adivinhar faz o sistema saltar matéria que te faz falta. Tema: ${tag(t)} ${esc(t.nome)}</p><div id="perg"><div class="carregar">A gerar…</div></div></div>`;
    ligarSair();
    gerar(t.kps[t.kps.length - 1].gen, semente(), (ex) => {
      const c = $('#perg'); if (!c) return;
      if (ex.ok === false) { Mo.respostaDiagnostico(E, C, R.atual, false); R.n++; R.atual = Mo.proximaDiagnostico(E, C); return desenhar(); }
      montarPergunta(c, ex, { ajuda: false, naoSei: true, aoResponder: (certo) => {
        Mo.respostaDiagnostico(E, C, R.atual, certo);
        R.n++; R.atual = Mo.proximaDiagnostico(E, C);
        gravar();
        desenhar();
      } });
    });
  }
  function fimDiagnostico() {
    const r = Mo.terminarDiagnostico(E, C, hoje());
    gravar();
    R.terminado = true;
    $('#v-tarefa').innerHTML = cab('🧭 Diagnóstico') + `<div class="cartao resumo-final">
      <div class="grande">Feito em ${r.perguntas} perguntas</div>
      <p>Já sabes <b>${r.sabe}</b> tópicos · por aprender: <b>${r.nao}</b></p>
      <p class="ajuda">Os tópicos que já sabes ficam "condicionais": a primeira revisão (daqui a 1 dia) confirma. Se falhares, o sistema recua sozinho.</p>
      <div class="botoes" style="justify-content:center"><button class="btn" id="b-volta">Ver as tarefas de hoje →</button><a class="btn sec" href="#mapa">Ver o mapa</a></div></div>`;
    ligarSair();
    $('#b-volta').onclick = () => { R = null; location.hash = 'hoje'; };
  }

  // ================================================================ MAPA
  let selecionado = null;
  let filtroMapa = null;
  function vMapa() {
    const h = hoje();
    if (!filtroMapa) {                         // abre no capítulo da próxima lição
      const prox = Mo.prioridadeLicoes(E, C, h)[0];
      filtroMapa = prox ? prox.area : 'tudo';
    }
    const noFiltro = (t) => filtroMapa === 'tudo' || t.area === filtroMapa;
    const fantasmas = new Set();
    if (filtroMapa !== 'tudo') C.topicos.filter(noFiltro).forEach(t => t.pre.forEach(p => { if (!noFiltro(T[p])) fantasmas.add(p); }));
    const visiveis = C.topicos.filter(t => noFiltro(t) || fantasmas.has(t.id));
    const vis = new Set(visiveis.map(t => t.id));
    const prof = {};
    const pf = (id) => prof[id] ?? (prof[id] = fantasmas.has(id) ? 0 : (T[id].pre.filter(p => vis.has(p)).length ? 1 + Math.max(...T[id].pre.filter(p => vis.has(p)).map(pf)) : 0));
    visiveis.forEach(t => pf(t.id));
    const niveis = [];
    visiveis.forEach(t => (niveis[prof[t.id]] = niveis[prof[t.id]] || []).push(t));
    const W = 168, H = 50, GX = 22, GY = 44, PAD = 20;
    const maxN = Math.max(...niveis.map(n => n.length));
    const larg = PAD * 2 + maxN * W + (maxN - 1) * GX, alt = PAD * 2 + niveis.length * H + (niveis.length - 1) * GY;
    const pos = {};
    const colocar = () => niveis.forEach((n, i) => {
      const w = n.length * W + (n.length - 1) * GX, x0 = (larg - w) / 2;
      n.forEach((t, j) => { pos[t.id] = { x: x0 + j * (W + GX), y: PAD + i * (H + GY) }; });
    });
    niveis.forEach(n => n.sort((a, b) => Object.keys(C.areas).indexOf(a.area) - Object.keys(C.areas).indexOf(b.area)));
    colocar();
    for (let volta = 0; volta < 4; volta++) {           // ordenar cada nível pela média dos pré-requisitos (menos cruzamentos)
      niveis.forEach((n, i) => { if (!i) return; const bc = (t) => { const ps = t.pre.filter(p => pos[p]); return ps.length ? ps.reduce((a, p) => a + pos[p].x, 0) / ps.length : pos[t.id].x; }; n.sort((a, b) => bc(a) - bc(b)); });
      colocar();
    }
    const linhas = visiveis.flatMap(t => t.pre.filter(p => vis.has(p) && !(fantasmas.has(p) && fantasmas.has(t.id))).map(p => {
      const a = pos[p], b = pos[t.id];
      const x1 = a.x + W / 2, y1 = a.y + H, x2 = b.x + W / 2, y2 = b.y, ym = (y1 + y2) / 2;
      const ativo = selecionado && (selecionado === t.id || selecionado === p);
      return `<path d="M${x1} ${y1} C${x1} ${ym} ${x2} ${ym} ${x2} ${y2 - 4}" fill="none" stroke="${ativo ? '#4f46e5' : '#cbd5e1'}" stroke-width="${ativo ? 2.2 : 1.2}" marker-end="url(#seta${ativo ? 'A' : ''})"/>`;
    })).join('');
    const quebra = (s) => { const p = s.split(' '); let l1 = '', l2 = ''; for (const w of p) { if ((l1 + ' ' + w).trim().length <= 22 && !l2) l1 = (l1 + ' ' + w).trim(); else l2 = (l2 + ' ' + w).trim(); } return [l1, l2.length > 24 ? l2.slice(0, 23) + '…' : l2]; };
    const nos = visiveis.map(t => {
      const s = E.topicos[t.id], p = pos[t.id], cor = area(t).cor;
      const venc = Mo.vencido(s, t, h);
      const mem = Mo.memoria(s, t, h);
      const fill = s.estado === 'aprendido' ? cor : '#fff';
      const op = s.estado === 'aprendido' ? (0.25 + 0.55 * Math.min(1, s.rep / 5)) : 1;
      const [l1, l2] = quebra(t.nome);
      const txtCor = s.estado === 'bloqueado' ? '#94a3b8' : '#1f2937';
      return `<g class="no" data-id="${t.id}" ${fantasmas.has(t.id) ? 'opacity="0.45"' : ''}>
        <rect x="${p.x}" y="${p.y}" width="${W}" height="${H}" rx="10" fill="${fill}" fill-opacity="${op}" stroke="${venc ? '#f59e0b' : s.estado === 'bloqueado' ? '#cbd5e1' : cor}" stroke-width="${venc || selecionado === t.id ? 3 : 1.5}" ${s.estado === 'bloqueado' ? 'stroke-dasharray="5 4"' : ''}/>
        <text x="${p.x + W / 2}" y="${p.y + (l2 ? 21 : 29)}" text-anchor="middle" font-size="12" font-weight="600" fill="${txtCor}">${esc(l1)}</text>
        ${l2 ? `<text x="${p.x + W / 2}" y="${p.y + 37}" text-anchor="middle" font-size="12" font-weight="600" fill="${txtCor}">${esc(l2)}</text>` : ''}
        ${E.alvo && E.alvo.id === t.id ? `<text x="${p.x + W - 6}" y="${p.y + 14}" text-anchor="end" font-size="12">🎯</text>` : ''}
        ${s.cond ? `<text x="${p.x + 6}" y="${p.y + 14}" font-size="11">?</text>` : ''}
      </g>`;
    }).join('');
    $('#v-mapa').innerHTML = `<h1>Mapa do curso</h1>
      <p class="sub">Cada caixa é um tópico; as setas vão do pré-requisito para o tópico que precisa dele. Quanto mais escura, mais repetições acumuladas (memória mais estável). Clica num tópico.</p>
      <div class="tipos" id="filtro-mapa">${[['tudo', 'Tudo'], ...Object.entries(C.areas).map(([k, a]) => [k, a.nome])].map(([k, n]) => `<button data-f="${k}" class="${filtroMapa === k ? 'ativo' : ''}">${esc(n)} ${k === 'tudo' ? '' : `<small>${C.topicos.filter(t => t.area === k && E.topicos[t.id].estado === 'aprendido').length}/${C.topicos.filter(t => t.area === k).length}</small>`}</button>`).join('')}</div>
      ${filtroMapa !== 'tudo' ? '<p class="ajuda">As caixas transparentes são pré-requisitos de outros capítulos.</p>' : ''}
      <div class="legenda-mapa">
        ${Object.values(C.areas).map(a => `<span><i style="background:${a.cor};border-color:${a.cor}"></i>${esc(a.nome)}</span>`).join('')}
        <span><i style="background:#fff;border-color:#4f46e5"></i>disponível</span>
        <span><i style="background:#fff;border-style:dashed"></i>bloqueado</span>
        <span><i style="background:#fff;border:3px solid #f59e0b"></i>revisão vencida</span>
      </div>
      <div>
        <div class="mapa-wrap"><svg viewBox="0 0 ${larg} ${alt}" style="width:100%;min-width:${Math.round(larg * (filtroMapa === 'tudo' ? 0.8 : 0.62))}px;height:auto" role="img" aria-label="Mapa do curso">
          <defs><marker id="seta" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#cbd5e1"/></marker>
          <marker id="setaA" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#4f46e5"/></marker></defs>
          ${linhas}${nos}</svg></div>
        ${selecionado ? `<aside class="painel-topico" id="painel">${painelTopico()}</aside>` : ''}
      </div>`;
    $$('.no', $('#v-mapa')).forEach(g => g.onclick = () => { selecionado = g.dataset.id; vMapa(); });
    $$('#filtro-mapa button').forEach(b => b.onclick = () => { filtroMapa = b.dataset.f; vMapa(); });
    ligarPainel();
  }
  function painelTopico() {
    if (!selecionado) return '<div class="cartao ajuda">Clica num tópico para ver o estado, a próxima revisão e o que precisa.</div>';
    const t = T[selecionado], s = E.topicos[t.id], h = hoje();
    const dias = Mo.diasAteRevisao(s, t, h);
    const estado = s.estado === 'aprendido' ? (Mo.vencido(s, t, h) ? 'vencido' : 'aprendido') : s.estado;
    const nomeEst = { aprendido: 'aprendido', vencido: 'revisão vencida', disponivel: 'pronto a aprender', bloqueado: 'bloqueado' }[estado];
    const falta = t.pre.filter(p => E.topicos[p].estado !== 'aprendido');
    const depende = C.topicos.filter(x => x.pre.includes(t.id));
    return `<div class="cartao">
      ${tag(t)} <span class="estado-pill ${estado}">${nomeEst}</span>
      <h3 style="margin:8px 0 4px">${esc(t.nome)}</h3>
      ${s.estado === 'aprendido' ? `<p class="ajuda">Repetições: <b>${s.rep.toFixed(1)}</b> · próxima revisão: <b>${dias === 0 ? 'já' : 'daqui a ' + dias + ' dia' + (dias === 1 ? '' : 's')}</b> · velocidade ${s.speed.toFixed(2)}×${s.cond ? ' · condicional (diagnóstico)' : ''}</p>` : ''}
      <p class="ajuda"><b>Passos:</b> ${t.kps.map(k => esc(k.titulo)).join(' → ')}</p>
      <p class="ajuda"><b>Precisa de:</b> ${t.pre.length ? t.pre.map(p => `${E.topicos[p].estado === 'aprendido' ? '✓' : '·'} ${esc(T[p].nome)}`).join(', ') : 'nada'}</p>
      ${depende.length ? `<p class="ajuda"><b>Abre:</b> ${depende.map(x => esc(x.nome)).join(', ')}</p>` : ''}
      ${Object.keys(t.enc || {}).length ? `<p class="ajuda"><b>Pratica também:</b> ${Object.entries(t.enc).map(([k, w]) => `${esc(T[k].nome)} (${Math.round(w * 100)}%)`).join(', ')}</p>` : ''}
      <div class="botoes">
        <button class="btn cinza peq fechar" data-acao="fechar" title="Fechar">✕</button>
        ${s.estado === 'disponivel' ? `<button class="btn" data-acao="licao">Estudar agora</button>` : ''}
        ${s.estado === 'aprendido' ? `<button class="btn sec" data-acao="revisao">Rever agora</button>` : ''}
        ${s.estado === 'bloqueado' && falta.length ? `<span class="ajuda">Falta aprender: ${falta.map(p => esc(T[p].nome)).join(', ')}</span>` : ''}
        <button class="btn cinza" data-acao="alvo">${E.alvo && E.alvo.id === t.id ? 'Tirar alvo' : '🎯 Definir como alvo'}</button>
      </div></div>`;
  }
  function ligarPainel() {
    $$('#painel [data-acao]').forEach(b => b.onclick = () => {
      const a = b.dataset.acao, t = T[selecionado];
      if (a === 'fechar') { selecionado = null; vMapa(); return; }
      if (a === 'alvo') { E.alvo = E.alvo && E.alvo.id === t.id ? null : { id: t.id, data: E.alvo && E.alvo.data || null }; gravar(); vMapa(); return; }
      iniciar({ tipo: a, id: t.id, xp: a === 'licao' ? t.xp : Mo.XP_REVISAO });
    });
  }

  // ================================================================ PROGRESSO
  function vProgresso() {
    const h = hoje(), r = Mo.resumo(E, C, h);
    const max = Math.max(r.meta, ...r.xp14.map(d => d.xp));
    const linhas = C.topicos.map(t => {
      const s = E.topicos[t.id];
      const venc = Mo.vencido(s, t, h);
      const est = s.estado === 'aprendido' ? (venc ? 'vencido' : 'aprendido') : s.estado;
      const d = Mo.diasAteRevisao(s, t, h);
      return `<tr><td>${tag(t)} ${esc(t.nome)}</td><td><span class="estado-pill ${est}">${{ aprendido: 'aprendido', vencido: 'rever', disponivel: 'disponível', bloqueado: 'bloqueado' }[est]}</span></td>
        <td>${s.estado === 'aprendido' ? s.rep.toFixed(1) : ''}</td><td>${d === null ? '' : d === 0 ? 'já' : d + ' d'}</td><td>${s.estado === 'aprendido' ? s.speed.toFixed(2) + '×' : ''}</td></tr>`;
    }).join('');
    const nomes = { licao: 'Lição', 'licao-falhada': 'Lição (parada)', revisao: 'Revisão', quiz: 'Quiz / simulação' };
    const log = E.log.slice(-25).reverse().map(l => `<tr><td>${Mo.diaTxt(l.dia)}</td><td>${nomes[l.tipo] || l.tipo}</td><td>${l.id ? esc(T[l.id] ? T[l.id].nome : l.id) : ''}</td><td>${l.certas}/${l.total}</td><td>+${l.xp}</td></tr>`).join('');
    $('#v-progresso').innerHTML = `<h1>Progresso</h1>
      <div class="cartao"><b>XP por dia (últimos 14 dias)</b> <span class="ajuda">· meta ${r.meta} XP · média ${r.mediaDia.toFixed(0)} XP/dia</span>
        <div class="barras">${r.xp14.map(d => `<div class="${d.xp >= r.meta ? 'meta-ok' : ''}" style="height:${Math.round(100 * d.xp / max)}%"><span>${d.xp || ''}</span></div>`).join('')}</div>
        <div class="barras-rot">${r.xp14.map(d => `<span>${d.dia.slice(8)}</span>`).join('')}</div></div>
      <div class="cartao"><b>Tópicos</b> <span class="ajuda">· repetições = repetições espaçadas acumuladas; velocidade &gt; 1 = aprendes este tópico mais depressa que o normal</span>
        <div style="overflow-x:auto"><table class="tabela tabela-topicos"><tr><th>Tópico</th><th>Estado</th><th>Repetições</th><th>Próx. revisão</th><th>Velocidade</th></tr>${linhas}</table></div></div>
      ${(E.simulados || []).length ? `<div class="cartao"><b>Simulações de teste</b><div style="overflow-x:auto"><table class="tabela tabela-topicos"><tr><th>Dia</th><th>Prova</th><th>Nota estimada</th><th>Certas</th><th>Tempo</th></tr>${E.simulados.slice().reverse().map(s => `<tr><td>${Mo.diaTxt(s.dia)}</td><td>${s.modo === 'exame' ? 'Exame' : s.modo + '.º teste'}</td><td><b>${s.nota.toFixed(1)}</b></td><td>${s.certas}/${s.total}</td><td>${s.minutos} min</td></tr>`).join('')}</table></div></div>` : ''}
      <div class="cartao"><b>Últimas atividades</b>${log ? `<div style="overflow-x:auto"><table class="tabela tabela-topicos"><tr><th>Dia</th><th>Tarefa</th><th>Tópico</th><th>Certas</th><th>XP</th></tr>${log}</table></div>` : '<p class="ajuda">Ainda nada.</p>'}</div>`;
  }

  // ================================================================ DEFINIÇÕES
  function vDefinicoes() {
    $('#v-definicoes').innerHTML = `<h1>Definições</h1>
      <div class="cartao"><b>Meta diária</b>
        <p class="ajuda">1 XP ≈ 1 minuto de esforço focado. Com 1h30 livre por dia, 45 a 60 XP é realista.</p>
        <div style="display:flex;gap:12px;align-items:center"><input type="range" id="meta" min="15" max="120" step="5" value="${E.metaXP}" style="flex:1"><b id="meta-v">${E.metaXP} XP</b></div></div>
      <div class="cartao"><b>Diagnóstico</b>
        <p class="ajuda">${E.diagnostico && E.diagnostico.feito ? `Feito a ${Mo.diaTxt(E.diagnostico.dia)}: ${E.diagnostico.sabe} tópicos já sabidos em ${E.diagnostico.perguntas} perguntas.` : 'Ainda não fizeste.'} Refazer só acrescenta tópicos que mostres saber; não apaga nada.</p>
        <button class="btn sec" id="b-diag2">Fazer diagnóstico</button></div>
      <div class="cartao"><b>Guardar e passar para outro dispositivo</b>
        <p class="ajuda">O progresso fica só neste browser. Exporta um ficheiro para ter cópia ou para continuar noutro computador/telemóvel.</p>
        <div class="botoes"><button class="btn sec" id="b-exp">Exportar progresso</button><label class="btn sec" for="f-imp">Importar progresso</label><input type="file" id="f-imp" accept="application/json" hidden></div>
        <p class="ajuda" id="msg-imp"></p></div>
      <div class="cartao"><b>Inteligência artificial (pistas)</b><p class="ajuda">Usa a mesma configuração do resto do site.</p><div id="ia-def"></div></div>
      <div class="cartao"><b>Recomeçar</b><p class="ajuda">Apaga todo o progresso da Academia neste browser (o resto do site não é afetado). Exporta antes se quiseres guardar.</p><button class="btn cinza" id="b-reset">Apagar progresso</button></div>`;
    const m = $('#meta');
    m.oninput = () => { $('#meta-v').textContent = m.value + ' XP'; };
    m.onchange = () => { E.metaXP = +m.value; gravar(); };
    $('#b-diag2').onclick = () => iniciarDiagnostico();
    $('#b-exp').onclick = () => {
      const blob = new Blob([JSON.stringify(E, null, 1)], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `academia-progresso-${Mo.diaTxt(hoje())}.json`; a.click();
    };
    $('#f-imp').onchange = async (e) => {
      const f = e.target.files[0]; if (!f) return;
      try {
        const novo = JSON.parse(await f.text());
        if (!novo.topicos) throw new Error('ficheiro inválido');
        if (!confirm('Substituir o progresso deste browser pelo do ficheiro?')) return;
        E = Mo.migrar(novo, C); gravar(); $('#msg-imp').textContent = 'Progresso importado.';
      } catch (err) { $('#msg-imp').textContent = 'Não consegui importar: ' + err.message; }
    };
    $('#b-reset').onclick = () => { if (confirm('Apagar todo o progresso da Academia? Não dá para desfazer.')) { E = Mo.novoEstado(C); gravar(); location.hash = 'hoje'; } };
    if (window.IA && IA.montarDefinicoes) IA.montarDefinicoes($('#ia-def'));
  }

  // ---------------------------------------------------------------- arranque
  if (/[?&]teste\b/.test(location.search)) window.ACADEMIA_DEBUG = { estado: () => E, tarefa: () => R, chamar: (...a) => chamar(...a) };
  mostrar();
  arrancar();
})();
