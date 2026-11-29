/* Matemática Passo a Passo — separadores "Tutor" e "Gráficos".
 * Tutor: a IA explica e propõe exercícios; o motor (SymPy) resolve e corrige.
 * Gráficos: várias funções, parâmetros com deslizadores, zoom/arrastar, zeros, extremos e interseções.
 */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const M = () => window.MAT;
  const esc = (s) => M().esc(s);
  const guardar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const ler = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };

  /* =====================================================================
   * TUTOR
   * ===================================================================== */
  const TEMAS = [
    { id: 'derivadas', nome: 'Derivadas', tipo: 'derivada' },
    { id: 'integrais', nome: 'Integrais', tipo: 'integral' },
    { id: 'limites', nome: 'Limites', tipo: 'limite' },
    { id: 'equacoes', nome: 'Equações', tipo: 'equacao' },
    { id: 'edo', nome: 'Equações diferenciais', tipo: 'edo' },
    { id: 'estat', nome: 'Estatística', tipo: 'estat' },
    { id: 'prob', nome: 'Probabilidades e combinatória', tipo: 'numerico' },
  ];
  const NIVEIS = [['base', 'Base'], ['medio', 'Médio'], ['teste', 'Tipo teste']];
  const T = Object.assign({ tema: 'derivadas', nivel: 'medio', stats: {} }, ler('mat-tutor', {}));
  const E = { explic: '', aEsperar: '', erro: '', ex: null, msg: '', pista: '', tentativas: 0, resolvido: false };
  const gravarT = () => guardar('mat-tutor', { tema: T.tema, nivel: T.nivel, stats: T.stats });
  const tema = () => TEMAS.find(t => t.id === T.tema) || TEMAS[0];

  function argsResolver(ex) {
    const t = ex.tipo;
    if (t === 'derivada') return [t, ex.expressao, 'x', '1'];
    if (t === 'integral') return [t, ex.expressao, 'x', ex.a || '', ex.b || ''];
    if (t === 'limite') return [t, ex.expressao, 'x', ex.a || '0', ''];
    if (t === 'equacao') return [t, ex.expressao, 'x'];
    if (t === 'edo') return [t, ex.expressao, ex.a || ''];
    if (t === 'estat') return [t, ex.expressao, ex.a === 'pares' ? 'pares' : 'uma'];
    return null;
  }
  function linkSolver(ex) {
    const q = new URLSearchParams({ tipo: ex.tipo, a: ex.expressao || '' });
    if (ex.tipo === 'integral') { if (ex.a) q.set('b', ex.a); if (ex.b) q.set('c', ex.b); }
    if (ex.tipo === 'limite' || ex.tipo === 'edo') q.set('b', ex.a || '');
    if (ex.tipo === 'estat') q.set('c', ex.a === 'pares' ? 'pares' : 'uma');
    return '#solver?' + q.toString();
  }
  function pergunta(ex) {
    const t = ex.tipo;
    return t === 'derivada' ? 'Calcula a derivada.' : t === 'integral' ? (ex.a ? 'Calcula o integral definido.' : 'Calcula a primitiva (o +C é opcional).') :
      t === 'limite' ? 'Calcula o limite.' : t === 'equacao' ? 'Resolve a equação (várias soluções separadas por ;).' :
      t === 'edo' ? (ex.a ? 'Resolve a EDO com as condições dadas.' : 'Escreve a solução geral (usa C1 e C2).') :
      t === 'estat' ? (ex.a === 'pares' ? 'Calcula o declive b da reta de regressão.' : 'Calcula a média.') : 'Escreve o resultado (número; frações e decimais servem).';
  }

  /* Exercício sem IA: um exemplo do site com os números trocados. */
  function exercicioLocal() {
    const tm = tema();
    if (tm.tipo === 'numerico') { E.erro = 'Para probabilidades os exercícios vêm da IA. Escolhe a IA em Definições.'; return desenharTutor(); }
    const lista = M().EXEMPLOS[tm.tipo] || [];
    const base = lista[Math.floor(Math.random() * lista.length)];
    let expressao = Array.isArray(base) ? base[0] : base, a = Array.isArray(base) ? base[1] : '';
    try { const r = M().chamar('parecido', tm.tipo, expressao); if (r.ok) expressao = r.expressao; } catch (e) {}
    if (tm.tipo === 'limite' && !a) a = '0';
    prepararExercicio({ tipo: tm.tipo, expressao, a, enunciado: '' });
  }

  function prepararExercicio(ex) {
    E.erro = ''; E.msg = ''; E.pista = ''; E.tentativas = 0; E.resolvido = false;
    if (ex.tipo !== 'numerico') {
      const r = M().chamar('resolver', ...argsResolver(ex));
      if (!r.ok) { E.erro = 'Este exercício saiu mal formado (' + r.erro + '). Pede outro.'; E.ex = null; return desenharTutor(); }
      ex.latex = r.enunciado; ex.resultado = r.resultado;
    }
    E.ex = ex;
    desenharTutor();
    setTimeout(() => { const i = $('#tut-resp'); if (i) i.focus(); }, 30);
  }

  async function exercicioIA() {
    const tm = tema();
    const formato = {
      derivada: '"expressao": função de x (ex.: "x^2*sin(3x)")',
      integral: '"expressao": função de x; "a" e "b": limites de integração se for definido, senão ""',
      limite: '"expressao": função de x; "a": ponto para onde x tende (ex.: "0", "2", "oo")',
      equacao: '"expressao": equação com "=" (ex.: "x^2-5x+6=0")',
      edo: "\"expressao\": EDO com y, y', y'' e x (ex.: \"y'' + 4y = 0\"); \"a\": condições iniciais (ex.: \"y(0)=1, y'(0)=0\") ou \"\"",
      estat: '"expressao": 6 a 10 dados separados por espaços (ou, para regressão, um par "x y" por linha separado por \\n); "a": "uma" (pedir a média) ou "pares" (pedir o declive b)',
      numerico: '"resposta": o resultado numérico exato (fração ou decimal); "resolucao": a resolução passo a passo em Markdown com $…$',
    }[tm.tipo];
    E.aEsperar = 'ex'; E.erro = ''; desenharTutor();
    try {
      const j = await IA.pedirJson({
        sistema: 'Crias exercícios de matemática para um estudante do 1.º ano de engenharia (ISEP, Portugal). Português de Portugal. Expressões na sintaxe de calculadora: ^ potência, * multiplicação, sin cos tan ln sqrt exp, pi, oo.',
        prompt: `Tema: ${tm.nome}. Nível: ${NIVEIS.find(n => n[0] === T.nivel)[1]} (base = direto; médio = 2 a 3 passos; tipo teste = como nos testes de Matemática 1 do ensino superior).
Cria UM exercício novo e diferente dos anteriores (${(T.stats[tm.id]?.ultimos || []).join(' | ') || 'nenhum'}).
Responde só com JSON: {"enunciado": "frase curta em português, com $…$", ${formato}}`,
        maxTokens: 1500,
      });
      const ex = { tipo: tm.tipo, enunciado: j.enunciado || '', expressao: String(j.expressao || '').trim(), a: String(j.a ?? '').trim(), b: String(j.b ?? '').trim(), resposta: j.resposta, resolucao: j.resolucao };
      if (tm.tipo !== 'numerico' && !ex.expressao) throw new Error('A IA não devolveu a expressão. Pede outro.');
      if (tm.tipo === 'numerico' && (ex.resposta === undefined || ex.resposta === '')) throw new Error('A IA não devolveu a resposta. Pede outro.');
      const st = T.stats[tm.id] = T.stats[tm.id] || { tent: 0, certos: 0 };
      st.ultimos = [...(st.ultimos || []), ex.expressao || ex.enunciado.slice(0, 60)].slice(-5); gravarT();
      E.aEsperar = '';
      prepararExercicio(ex);
    } catch (e) { E.aEsperar = ''; E.erro = e.semChave ? 'Falta escolher a IA em Definições (o Gemini é gratuito). Entretanto, usa “Exercício sem IA”.' : e.message; desenharTutor(); }
  }

  function verificar() {
    const ex = E.ex, resp = ($('#tut-resp')?.value || '').trim();
    if (!ex || !resp) return;
    let certo = false;
    if (ex.tipo === 'numerico') {
      try {
        const num = (v) => { const r = M().chamar('numero', String(v)); return r.ok ? r.valor : NaN; };
        const a = num(resp), b = num(ex.resposta);
        certo = isFinite(a) && isFinite(b) && Math.abs(a - b) <= 1e-3 * Math.max(1, Math.abs(b));
      } catch (e) { certo = false; }
    } else {
      M().chamar('resolver', ...argsResolver(ex)); // repõe o "último exercício" do motor
      const r = M().chamar('verificar', resp);
      if (!r.ok) { E.msg = '<span class="erro-msg">' + esc(r.erro) + '</span>'; return desenharTutor(); }
      certo = r.certo;
    }
    E.tentativas++;
    const st = T.stats[T.tema] = T.stats[T.tema] || { tent: 0, certos: 0 };
    if (!E.resolvido) { st.tent++; if (certo) st.certos++; gravarT(); }
    if (certo) E.resolvido = true;
    E.msg = certo ? '<p class="ok-msg">✔ Certo! Pede o próximo.</p>' : `<p class="erro-msg">✘ Ainda não. ${E.tentativas >= 2 ? 'Pede uma pista ou vê a resolução.' : 'Revê as contas e tenta outra vez.'}</p>`;
    desenharTutor();
  }

  async function pista() {
    const ex = E.ex; if (!ex) return;
    const resp = ($('#tut-resp')?.value || '').trim();
    E.aEsperar = 'pista'; desenharTutor();
    try {
      const t = await IA.pedir({
        sistema: 'És um explicador de matemática paciente (português de Portugal). Nunca dás a resposta final: dás UMA pista curta (máx. 60 palavras) que ajude o aluno a dar o próximo passo. Matemática em $…$.',
        prompt: `Exercício: ${ex.enunciado || ''} ${ex.latex ? '$' + ex.latex + '$' : ''}\nResposta correta (não a reveles): ${ex.resultado || ex.resposta}\nO aluno respondeu: ${resp || '(ainda nada)'}\nDá uma pista sobre o próximo passo ou sobre onde pode estar o erro.`,
        maxTokens: 400,
      });
      E.pista = t.trim();
    } catch (e) {
      E.pista = e.semChave ? 'Sem IA: abre a resolução no solver e usa "Um passo de cada vez".' : e.message;
    }
    E.aEsperar = ''; desenharTutor();
  }

  async function explicar() {
    const tm = tema();
    E.aEsperar = 'explic'; E.erro = ''; desenharTutor();
    try {
      E.explic = (await IA.pedir({
        sistema: 'És um explicador de matemática para um estudante do 1.º ano de engenharia que aprende melhor de forma visual e com exercícios. Português de Portugal. Matemática em LaTeX entre $…$.',
        prompt: `Explica o essencial de «${tm.nome}» (nível: ${NIVEIS.find(n => n[0] === T.nivel)[1]}) em Markdown, no máximo 220 palavras:
## A ideia (uma imagem mental ou esquema)
## Regras que vais usar (lista curta de fórmulas)
## Exemplo resolvido (curto, passo a passo)
## Erro mais comum
Não escrevas mais nada.`,
        maxTokens: 1500,
      })).trim();
    } catch (e) { E.erro = e.semChave ? 'Falta escolher a IA em Definições (o Gemini é gratuito).' : e.message; }
    E.aEsperar = ''; desenharTutor();
  }

  function desenharTutor() {
    const box = $('#tutor-app'); if (!box) return;
    const tm = tema(), st = T.stats[tm.id] || { tent: 0, certos: 0 };
    const pronto = M().motorPronto();
    const valorResp = $('#tut-resp')?.value || '';
    box.innerHTML = `
      <div class="cartao">
        <div class="tipos" id="tut-temas">${TEMAS.map(t => `<button data-t="${t.id}" class="${t.id === T.tema ? 'ativo' : ''}">${esc(t.nome)}</button>`).join('')}</div>
        <div class="linha">
          <div class="campo"><label>Nível</label><select id="tut-nivel">${NIVEIS.map(n => `<option value="${n[0]}" ${n[0] === T.nivel ? 'selected' : ''}>${n[1]}</option>`).join('')}</select></div>
          <div class="campo grande"><label>Progresso em ${esc(tm.nome)}</label><div class="tut-prog"><div class="barra"><i style="width:${st.tent ? st.certos / st.tent * 100 : 0}%"></i></div><span>${st.certos} certos em ${st.tent}</span></div></div>
        </div>
        <div class="botoes">
          <button class="btn sec" id="tut-explicar" ${E.aEsperar ? 'disabled' : ''}>${E.aEsperar === 'explic' ? 'A preparar…' : '📖 Explica-me o essencial'}</button>
          <button class="btn" id="tut-ex-ia" ${E.aEsperar || !pronto ? 'disabled' : ''}>${E.aEsperar === 'ex' ? 'A criar…' : '🎯 Dá-me um exercício'}</button>
          <button class="btn cinza" id="tut-ex-local" ${!pronto || tm.tipo === 'numerico' ? 'disabled' : ''}>Exercício sem IA</button>
          ${pronto ? '' : '<span class="ajuda">O motor matemático ainda está a carregar…</span>'}
        </div>
        ${E.erro ? `<div class="aviso" style="margin-top:10px">${esc(E.erro)}</div>` : ''}
      </div>
      ${E.explic ? `<div class="cartao md-ia" id="tut-explic">${IA.markdown(E.explic)}</div>` : ''}
      ${E.ex ? `<div class="cartao">
        <h3 style="margin-top:0">Exercício</h3>
        ${E.ex.enunciado ? `<p id="tut-enun">${esc(E.ex.enunciado)}</p>` : ''}
        ${E.ex.latex ? `<div class="tut-latex">${M().tex(E.ex.latex, true)}</div>` : ''}
        <p class="ajuda">${esc(pergunta(E.ex))}</p>
        <div class="linha"><div class="campo grande"><input id="tut-resp" autocomplete="off" spellcheck="false" placeholder="a tua resposta"></div>
          <button class="btn" id="tut-verificar">Verificar</button></div>
        <div class="previa" id="tut-previa"></div>
        <div id="tut-msg">${E.msg}</div>
        <div class="botoes">
          <button class="btn sec peq" id="tut-pista" ${E.aEsperar ? 'disabled' : ''}>${E.aEsperar === 'pista' ? 'A pensar…' : '💡 Pista'}</button>
          ${E.ex.tipo !== 'numerico' ? `<a class="btn cinza peq" href="${linkSolver(E.ex)}">Ver a resolução passo a passo</a>` : `<button class="btn cinza peq" id="tut-ver-res">Ver a resolução</button>`}
          ${E.resolvido ? '<button class="btn peq" id="tut-proximo">Próximo exercício →</button>' : ''}
        </div>
        ${E.pista ? `<div class="pista" id="tut-pista-box">💡 ${IA.markdown(E.pista)}</div>` : ''}
        ${E.verRes && E.ex.resolucao ? `<div class="md-ia" id="tut-res">${IA.markdown(E.ex.resolucao)}<p><b>Resultado:</b> ${esc(E.ex.resposta)}</p></div>` : ''}
      </div>` : ''}`;
    $$('#tut-temas button', box).forEach(b => b.onclick = () => { T.tema = b.dataset.t; gravarT(); E.ex = null; E.explic = ''; E.erro = ''; desenharTutor(); });
    $('#tut-nivel', box).onchange = (e) => { T.nivel = e.target.value; gravarT(); };
    $('#tut-explicar', box).onclick = explicar;
    $('#tut-ex-ia', box).onclick = () => IA.pronto() ? exercicioIA() : (E.erro = 'Falta escolher a IA em Definições (o Gemini é gratuito). Entretanto, usa “Exercício sem IA”.', desenharTutor());
    $('#tut-ex-local', box).onclick = exercicioLocal;
    const inp = $('#tut-resp', box);
    if (inp) {
      inp.value = valorResp;
      inp.oninput = () => { try { const r = M().chamar('previsualizar', inp.value); $('#tut-previa').innerHTML = r.latex ? M().tex(r.latex) : ''; } catch (e) {} };
      inp.onkeydown = (e) => { if (e.key === 'Enter') verificar(); };
      $('#tut-verificar', box).onclick = verificar;
      $('#tut-pista', box).onclick = () => IA.pronto() ? pista() : (E.pista = 'Sem IA: abre a resolução passo a passo e usa "Um passo de cada vez" com 💡 Pista.', desenharTutor());
      const p = $('#tut-proximo', box); if (p) p.onclick = () => (IA.pronto() ? exercicioIA() : exercicioLocal());
      const vr = $('#tut-ver-res', box); if (vr) vr.onclick = () => { E.verRes = true; E.resolvido = true; desenharTutor(); };
    }
    M().renderMathIn(box);
  }

  /* =====================================================================
   * GRÁFICOS
   * ===================================================================== */
  const CORES = ['#2563eb', '#dc2626', '#16a34a', '#9333ea', '#ea580c', '#0891b2'];
  const G = Object.assign({ funcs: ['x^2 - 4', 'a*sin(x)'], params: { a: 2 }, xmin: -10, xmax: 10, ymin: '', ymax: '', analisar: true }, ler('mat-graficos', {}));
  let gr = null, ultimo = null, tAnalise = null, pedido = 0, selecionado = null;
  const gravarG = () => guardar('mat-graficos', { funcs: G.funcs, params: G.params, xmin: G.xmin, xmax: G.xmax, ymin: G.ymin, ymax: G.ymax, analisar: G.analisar });

  function montarGraficos() {
    const box = $('#graficos-app'); if (!box || box.dataset.montado) return;
    box.dataset.montado = '1';
    box.innerHTML = `
      <div class="graf-layout">
        <div class="cartao graf-lado">
          <div id="g-funcs"></div>
          <button class="btn sec peq" id="g-mais">＋ Função</button>
          <div id="g-params"></div>
          <div class="linha" style="margin-top:12px">
            <div class="campo"><label>x mín.</label><input id="g-xmin" inputmode="decimal"></div>
            <div class="campo"><label>x máx.</label><input id="g-xmax" inputmode="decimal"></div>
          </div>
          <div class="linha">
            <div class="campo"><label>y mín. (vazio = auto)</label><input id="g-ymin" inputmode="decimal"></div>
            <div class="campo"><label>y máx.</label><input id="g-ymax" inputmode="decimal"></div>
          </div>
          <label class="interruptor" style="margin-top:10px"><input type="checkbox" id="g-analisar"><span class="t"></span> Marcar zeros, extremos e interseções</label>
        </div>
        <div class="cartao graf-principal">
          <div class="botoes graf-barra">
            <button class="btn sec peq" id="g-zoom-in" title="Aproximar">＋</button>
            <button class="btn sec peq" id="g-zoom-out" title="Afastar">−</button>
            <button class="btn cinza peq" id="g-repor">Repor vista</button>
            <span class="ajuda" id="g-leitura"></span>
            <button class="btn cinza peq" id="g-png" style="margin-left:auto">Descarregar imagem</button>
          </div>
          <div id="g-canvas" class="g-canvas"></div>
          <div id="g-pontos"></div>
        </div>
      </div>`;
    $('#g-mais').onclick = () => { if (G.funcs.length < 6) { G.funcs.push(''); desenharFuncs(); setTimeout(() => $('#g-f' + (G.funcs.length - 1))?.focus(), 20); } };
    $('#g-analisar').checked = G.analisar;
    $('#g-analisar').onchange = (e) => { G.analisar = e.target.checked; gravarG(); atualizar(true); };
    ['xmin', 'xmax', 'ymin', 'ymax'].forEach(k => {
      const i = $('#g-' + k); i.value = G[k];
      i.onchange = () => {
        const v = i.value.trim().replace(',', '.');
        if (k === 'xmin' || k === 'xmax') { const n = parseFloat(v); if (isFinite(n)) G[k] = n; }
        else G[k] = v === '' || !isFinite(parseFloat(v)) ? '' : parseFloat(v);
        if (G.xmax <= G.xmin) G.xmax = G.xmin + 1;
        gravarG(); atualizar(true);
      };
    });
    const zoom = (f, cx) => {
      const c = cx ?? (G.xmin + G.xmax) / 2;
      G.xmin = c - (c - G.xmin) * f; G.xmax = c + (G.xmax - c) * f;
      if (G.ymin !== '' && G.ymax !== '') { const cy = (G.ymin + G.ymax) / 2; G.ymin = cy - (cy - G.ymin) * f; G.ymax = cy + (G.ymax - cy) * f; }
      gravarG(); sincronizarJanela(); atualizar(false); agendarAnalise();
    };
    const sincronizarJanela = () => ['xmin', 'xmax', 'ymin', 'ymax'].forEach(k => { $('#g-' + k).value = G[k] === '' ? '' : +(+G[k]).toFixed(3); });
    $('#g-zoom-in').onclick = () => zoom(0.6);
    $('#g-zoom-out').onclick = () => zoom(1 / 0.6);
    $('#g-repor').onclick = () => { G.xmin = -10; G.xmax = 10; G.ymin = ''; G.ymax = ''; gravarG(); sincronizarJanela(); atualizar(true); };
    $('#g-png').onclick = () => { const a = document.createElement('a'); a.href = $('#g-canvas canvas').toDataURL('image/png'); a.download = 'grafico.png'; a.click(); };

    gr = new Grafico('#g-canvas', { altura: 440, ratoVertical: true, aoMover: (xv) => leitura(xv) });
    const cv = gr.canvas;
    cv.style.touchAction = 'none'; cv.style.cursor = 'grab';
    let arrasto = null;
    cv.addEventListener('pointerdown', (e) => { arrasto = { x: e.clientX, y: e.clientY, xmin: G.xmin, xmax: G.xmax, ymin: gr.Y0, ymax: gr.Y1 }; cv.setPointerCapture(e.pointerId); cv.style.cursor = 'grabbing'; });
    cv.addEventListener('pointermove', (e) => {
      if (!arrasto) return;
      const dx = (e.clientX - arrasto.x) / gr.W * (arrasto.xmax - arrasto.xmin);
      G.xmin = arrasto.xmin - dx; G.xmax = arrasto.xmax - dx;
      if (G.ymin !== '' && G.ymax !== '') { const dy = (e.clientY - arrasto.y) / gr.H * (arrasto.ymax - arrasto.ymin); G.ymin = arrasto.ymin + dy; G.ymax = arrasto.ymax + dy; }
      pedirDesenho(false);
    });
    const fim = () => { if (arrasto) { arrasto = null; cv.style.cursor = 'grab'; gravarG(); sincronizarJanela(); agendarAnalise(); } };
    cv.addEventListener('pointerup', fim); cv.addEventListener('pointercancel', fim);
    cv.addEventListener('wheel', (e) => { e.preventDefault(); const r = cv.getBoundingClientRect(); zoom(e.deltaY > 0 ? 1.15 : 1 / 1.15, gr.px2x(e.clientX - r.left)); }, { passive: false });
    desenharFuncs();
  }

  function desenharFuncs() {
    const box = $('#g-funcs');
    box.innerHTML = G.funcs.map((f, i) => `
      <div class="g-func"><i style="background:${CORES[i % CORES.length]}"></i><span>f${i + 1}(x) =</span>
        <input id="g-f${i}" value="${esc(f)}" placeholder="ex.: a*x^2 + b" autocomplete="off" spellcheck="false">
        <button class="btn cinza peq" data-rem="${i}" title="Tirar">×</button></div>
      <div class="g-erro" id="g-e${i}"></div>`).join('');
    G.funcs.forEach((_, i) => {
      const inp = $('#g-f' + i);
      inp.oninput = () => { G.funcs[i] = inp.value; gravarG(); pedirDesenho(false); agendarAnalise(); };
    });
    $$('[data-rem]', box).forEach(b => b.onclick = () => { G.funcs.splice(+b.dataset.rem, 1); if (!G.funcs.length) G.funcs.push(''); gravarG(); desenharFuncs(); });
    atualizar(true);
  }

  function desenharParams(nomes) {
    const box = $('#g-params');
    const atual = $$('input[type=range]', box).map(r => r.dataset.p).join(',');
    if (atual === nomes.join(',')) return;
    box.innerHTML = nomes.length ? '<h4 style="margin:14px 0 4px">Parâmetros</h4>' + nomes.map(p => {
      const v = G.params[p] ?? 1;
      return `<div class="g-param"><b>${p}</b><input type="range" min="-10" max="10" step="0.1" value="${v}" data-p="${p}"><input class="g-pv" data-pv="${p}" value="${v}" inputmode="decimal"></div>`;
    }).join('') : '';
    $$('input[type=range]', box).forEach(r => r.oninput = () => {
      G.params[r.dataset.p] = parseFloat(r.value); $(`[data-pv="${r.dataset.p}"]`, box).value = r.value; gravarG(); pedirDesenho(false); agendarAnalise();
    });
    $$('.g-pv', box).forEach(i => i.onchange = () => {
      const v = parseFloat(i.value.replace(',', '.')); if (!isFinite(v)) return;
      G.params[i.dataset.pv] = v; $(`[data-p="${i.dataset.pv}"]`, box).value = v; gravarG(); atualizar(true);
    });
  }

  let rafPendente = false;
  function pedirDesenho(analisar) {
    if (rafPendente) return; rafPendente = true;
    requestAnimationFrame(() => { rafPendente = false; atualizar(analisar); });
  }
  function agendarAnalise() { clearTimeout(tAnalise); tAnalise = setTimeout(() => atualizar(true), 350); }

  function atualizar(analisar) {
    if (!gr) return;
    if (!M().motorPronto()) { $('#g-pontos').innerHTML = '<p class="ajuda">O motor matemático ainda está a carregar…</p>'; return; }
    const meu = ++pedido;
    let r;
    try { r = M().chamar('graficos', JSON.stringify(G.funcs), JSON.stringify(G.params), String(G.xmin), String(G.xmax), analisar && G.analisar ? '1' : '0'); }
    catch (e) { return; }
    if (meu !== pedido || !r.ok) return;
    ultimo = r;
    desenharParams(r.parametros || []);
    gr.op.xmin = G.xmin; gr.op.xmax = G.xmax;
    gr.op.ymin = G.ymin === '' ? null : G.ymin; gr.op.ymax = G.ymax === '' ? null : G.ymax;
    gr.limpar();
    r.curvas.forEach((c, i) => {
      const e = $('#g-e' + i); if (e) e.textContent = c && c.erro ? c.erro : '';
      if (c && c.pontos) gr.amostra(c.pontos, { cor: CORES[i % CORES.length], nome: 'f' + (i + 1) });
    });
    if (analisar && G.analisar) {
      (r.pontos || []).forEach((p, k) => gr.ponto(p.x, p.y, { cor: p.cor, raio: selecionado === k ? 7 : 4, rotulo: selecionado === k ? `(${fmt(p.x)}; ${fmt(p.y)})` : '' }));
      listaPontos(r.pontos || []);
    } else if (!G.analisar) $('#g-pontos').innerHTML = '';
    gr.desenhar();
  }
  const fmt = (v) => (Math.abs(v) < 5e-10 ? 0 : +v.toFixed(4)).toString().replace('.', ',');
  function listaPontos(pts) {
    const box = $('#g-pontos');
    if (!pts.length) { box.innerHTML = '<p class="ajuda">Sem zeros, extremos nem interseções nesta janela.</p>'; return; }
    const nome = (p) => Array.isArray(p.f) ? `f${p.f[0] + 1} e f${p.f[1] + 1}` : `f${p.f + 1}`;
    box.innerHTML = `<table class="g-tabela"><thead><tr><th>Ponto</th><th>Função</th><th>x</th><th>y</th></tr></thead><tbody>${pts.map((p, k) =>
      `<tr data-k="${k}" class="${selecionado === k ? 'sel' : ''}"><td><i style="background:${p.cor}"></i>${esc(p.tipo)}</td><td>${nome(p)}</td><td>${fmt(p.x)}</td><td>${fmt(p.y)}</td></tr>`).join('')}</tbody></table>`;
    $$('tr[data-k]', box).forEach(tr => tr.onclick = () => { selecionado = selecionado === +tr.dataset.k ? null : +tr.dataset.k; atualizar(true); });
  }
  function leitura(xv) {
    if (!ultimo || xv === null) return;
    const partes = ultimo.curvas.map((c, i) => {
      if (!c || !c.pontos) return null;
      const pts = c.pontos, h = (pts[pts.length - 1][0] - pts[0][0]) / (pts.length - 1), k = Math.round((xv - pts[0][0]) / h);
      const p = pts[Math.max(0, Math.min(pts.length - 1, k))];
      return p && p[1] !== null ? `f${i + 1} = ${fmt(p[1])}` : null;
    }).filter(Boolean);
    $('#g-leitura').textContent = `x = ${fmt(xv)}  ·  ` + partes.join('  ·  ');
  }

  /* ---------- ligação ao app.js ---------- */
  window.MAT_EXTRAS = {
    aoMostrar(vista) {
      if (vista === 'tutor') { desenharTutor(); M().aoMotor(desenharTutor); }
      if (vista === 'graficos') { montarGraficos(); M().aoMotor(() => atualizar(true)); setTimeout(() => atualizar(true), 30); }
    },
  };
})();
