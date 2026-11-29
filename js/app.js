/* Matemática Passo a Passo — lógica da página principal */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  let py = null, motor = null;

  // ---------------------------------------------------------------- KaTeX
  function tex(latex, display = false) {
    try { return katex.renderToString(latex, { displayMode: display, throwOnError: false, strict: false }); }
    catch (e) { return `<code>${esc(latex)}</code>`; }
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
  function renderMathIn(el) {
    if (window.renderMathInElement) renderMathInElement(el, { delimiters: [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false }, { left: '\\(', right: '\\)', display: false }], throwOnError: false });
  }

  // ---------------------------------------------------------------- Motor (Pyodide)
  async function arrancarMotor() {
    const est = $('#estado');
    try {
      py = await loadPyodide({ indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.27.7/full/' });
      est.querySelector('span').textContent = 'A carregar o SymPy…';
      await py.loadPackage(['sympy']);
      py.FS.writeFile('/home/pyodide/engine.py', window.ENGINE_SRC);
      motor = py.pyimport('engine');
      est.classList.add('pronto');
      est.querySelector('span').textContent = 'Motor pronto';
      $('#btn-resolver').disabled = false;
      atualizarPrevia();
      if (pendente) { const p = pendente; pendente = null; p(); }
    } catch (e) {
      est.querySelector('span').textContent = 'Erro a carregar o motor (precisas de internet na 1.ª vez)';
      console.error(e);
    }
  }
  function chamar(fn, ...args) {
    if (!motor) throw new Error('O motor ainda está a carregar.');
    return JSON.parse(motor[fn](...args.map(a => a === undefined || a === null ? '' : String(a))));
  }
  let pendente = null;

  // ---------------------------------------------------------------- Navegação
  function mostrarVista() {
    const h = location.hash.replace('#', '') || 'solver';
    const [nome, query] = h.split('?');
    const vista = ['solver', 'cas', 'tutor', 'graficos', 'definicoes'].includes(nome) ? nome : 'solver';
    $$('.vista').forEach(v => v.classList.toggle('ativa', v.id === 'v-' + vista));
    $$('.nav a[data-vista]').forEach(a => a.classList.toggle('ativo', a.dataset.vista === vista));
    if (vista === 'solver' && query) {
      const p = new URLSearchParams(query);
      const run = () => {
        escolherTipo(p.get('tipo') || 'derivada');
        if (p.get('tipo') === 'gauss') $('#mat').value = (p.get('a') || '').replace(/;/g, '\n');
        else if (p.get('tipo') === 'estat') { $('#mat').value = p.get('a') || ''; if (p.get('c')) $('#est-modo').value = p.get('c'); }
        else $('#expr').value = p.get('a') || '';
        $('#ca').value = p.get('b') || '';
        if (p.get('c') && p.get('tipo') !== 'estat') $('#cb').value = p.get('c');
        if (p.get('treino')) $('#modo-treino').checked = true;
        history.replaceState(null, '', '#solver');
        resolver();
      };
      if (motor) run(); else pendente = run;
    }
    if (vista === 'cas') setTimeout(() => $('#cas-in').focus(), 50);
    if (window.MAT_EXTRAS) window.MAT_EXTRAS.aoMostrar(vista);
  }
  window.addEventListener('hashchange', mostrarVista);

  // ---------------------------------------------------------------- Solver: formulário
  const EXEMPLOS = {
    derivada: ['x^2*sen(x)', 'sen(3x^2+1)', '(x^2+1)/(x-3)', 'ln(cos(x))', 'e^(2x)*cos(x)', 'x^x', 'sqrt(1+x^2)'],
    integral: ['e^x*cos(x)', 'x*sen(x^2)', 'x^2*ln(x)', 'x*e^(2x)', '1/(x^2-1)', '3x^2+2x-5', 'cos(x)^2'],
    limite: [['(x^2-1)/(x-1)', '1'], ['sen(x)/x', '0'], ['(3x^2+1)/(2x^2-x)', 'oo'], ['(1+1/x)^x', 'oo'], ['(e^x-1)/x', '0']],
    equacao: ['x^2-5x+6=0', '2x+3=7', 'x^3-6x^2+11x-6=0', '2^x=8', 'sen(x)=1/2'],
    gauss: ['1 2 1 4; 2 -1 3 9; 3 1 -2 1', '1 1 2; 2 2 5', '1 1 1 3; 2 2 2 6; 1 -1 0 0', '2 1; 4 3'],
    edo: [["y' + 2y = e^x", ''], ["y' = x*y", 'y(0)=2'], ["y'' - 3y' + 2y = 0", ''], ["y'' + 4y = 0", "y(0)=1, y'(0)=0"], ["y'' - 2y' + y = x", '']],
    estat: [['2 4 4 5 7 9', 'uma'], ['12; 15,5; 14; 18; 15,5; 20', 'uma'], ['1 2\n2 4\n3 5\n4 4\n5 5', 'pares']],
  };
  let tipo = 'derivada';
  function escolherTipo(t) {
    tipo = t;
    $$('#tipos button').forEach(b => b.classList.toggle('ativo', b.dataset.tipo === t));
    const mostra = (id, v) => { $(id).hidden = !v; };
    const comMat = t === 'gauss' || t === 'estat';
    mostra('#c-expr', !comMat); mostra('#c-mat', comMat);
    mostra('#c-var', !comMat && t !== 'edo'); mostra('#c-ordem', t === 'derivada');
    mostra('#c-a', t === 'integral' || t === 'limite' || t === 'edo'); mostra('#c-b', t === 'integral');
    mostra('#c-lado', t === 'limite'); mostra('#c-aum', t === 'gauss'); mostra('#c-est', t === 'estat');
    $('#l-expr').textContent = t === 'equacao' ? 'Equação' : t === 'edo' ? "Equação diferencial (usa y, y', y'')" : 'Função';
    $('#l-mat').textContent = t === 'estat' ? 'Dados (separados por espaços; com vírgula decimal, separa com ;)' : 'Matriz (linhas separadas por ; ou mudança de linha)';
    $('#mat').placeholder = t === 'estat' ? '2 4 4 5 7 9\n(regressão: um par por linha, ex.: 1 2)' : '1 2 1 4\n2 -1 3 9\n3 1 -2 1';
    $('#l-a').textContent = t === 'limite' ? 'x tende para' : t === 'edo' ? 'Condições iniciais (opcional)' : 'Limite inferior (opcional)';
    $('#ca').placeholder = t === 'limite' ? 'ex.: 0, 2, oo, -oo' : t === 'edo' ? "ex.: y(0)=1, y'(0)=0" : 'vazio = primitiva';
    $('#expr').placeholder = t === 'equacao' ? 'ex.: x^2-5x+6=0' : 'ex.: ' + (Array.isArray(EXEMPLOS[t]?.[0]) ? EXEMPLOS[t][0][0] : EXEMPLOS[t]?.[0]);
    const rot = (e) => !Array.isArray(e) ? e : t === 'edo' ? e[0] + (e[1] ? '  (' + e[1] + ')' : '') : t === 'estat' ? e[0].replace(/\n/g, ' | ') + (e[1] === 'pares' ? '  (regressão)' : '') : e[0] + '  (x→' + e[1] + ')';
    $('#exemplos').innerHTML = 'Exemplos: ' + EXEMPLOS[t].map((e, i) => `<button data-i="${i}">${esc(rot(e))}</button>`).join('');
    $$('#exemplos button').forEach(b => b.onclick = () => {
      const e = EXEMPLOS[t][+b.dataset.i];
      if (t === 'estat') { $('#mat').value = e[0]; $('#est-modo').value = e[1]; }
      else if (t === 'edo') { $('#expr').value = e[0]; $('#ca').value = e[1]; }
      else if (t === 'gauss') { $('#mat').value = e.replace(/; /g, '\n'); $('#aum').value = e.split(';')[0].trim().split(/\s+/).length > 2 || e.includes('5') ? 'sim' : 'nao'; }
      else if (Array.isArray(e)) { $('#expr').value = e[0]; $('#ca').value = e[1]; }
      else { $('#expr').value = e; $('#ca').value = ''; $('#cb').value = ''; }
      atualizarPrevia(); resolver();
    });
    atualizarPrevia();
  }
  $$('#tipos button').forEach(b => b.onclick = () => escolherTipo(b.dataset.tipo));

  let tPrevia;
  function atualizarPrevia() {
    clearTimeout(tPrevia);
    tPrevia = setTimeout(() => {
      if (!motor || tipo === 'gauss' || tipo === 'estat' || tipo === 'edo') { $('#previa').innerHTML = ''; return; }
      const v = $('#expr').value.trim();
      if (!v) { $('#previa').innerHTML = ''; return; }
      const r = chamar('previsualizar', v);
      $('#previa').innerHTML = r.latex ? tex(r.latex) : '';
    }, 180);
  }
  $('#expr').addEventListener('input', atualizarPrevia);
  $('#expr').addEventListener('keydown', e => { if (e.key === 'Enter') resolver(); });
  $('#btn-resolver').onclick = () => resolver();

  function dadosAtuais() {
    if (tipo === 'gauss') return [tipo, $('#mat').value, $('#aum').value];
    if (tipo === 'estat') return [tipo, $('#mat').value, $('#est-modo').value];
    if (tipo === 'edo') return [tipo, $('#expr').value, $('#ca').value];
    if (tipo === 'derivada') return [tipo, $('#expr').value, $('#var').value, $('#ordem').value];
    if (tipo === 'integral') return [tipo, $('#expr').value, $('#var').value, $('#ca').value, $('#cb').value];
    if (tipo === 'limite') return [tipo, $('#expr').value, $('#var').value, $('#ca').value || '0', $('#lado').value];
    return [tipo, $('#expr').value, $('#var').value];
  }

  // ---------------------------------------------------------------- Solver: resultado
  let atual = null;       // último resultado
  let revelados = 0;      // passos visíveis no modo "um passo de cada vez"

  function resolver() {
    if (!motor) { pendente = resolver; $('#resultado').innerHTML = '<div class="info">O motor ainda está a carregar… resolvo assim que estiver pronto.</div>'; return; }
    const d = dadosAtuais();
    if (!d[1].trim()) return;
    $('#btn-resolver').disabled = true;
    setTimeout(() => {
      try { atual = chamar('resolver', ...d); }
      catch (e) { atual = { ok: false, erro: String(e) }; }
      atual.dados = d;
      $('#btn-resolver').disabled = false;
      revelados = 0;
      mostrarResultado();
    }, 20);
  }

  function mostrarResultado() {
    const R = $('#resultado');
    if (!atual.ok) { R.innerHTML = `<div class="cartao"><div class="aviso">${esc(atual.erro)}</div></div>`; return; }
    const treino = $('#modo-treino').checked;
    const umPasso = localStorage.getItem('umPasso') === '1';
    R.innerHTML = `
      <div class="cartao">
        <div class="resultado-topo" id="res-topo"></div>
        ${treino ? blocoTreino() : ''}
        <div class="barra-passos">
          <h3>Passos da solução</h3>
          <label class="interruptor"><input type="checkbox" id="um-passo" ${umPasso ? 'checked' : ''}><span class="t"></span> Um passo de cada vez</label>
          <button class="btn sec peq" id="btn-outro">🎲 Dá-me outro igual</button>
        </div>
        <div class="metodos-tabs" id="metodos-tabs"></div>
        <div class="passos" id="passos"></div>
        <div class="controlo-passo" id="controlo-passo"></div>
      </div>
      <div class="cartao" id="cartao-graf" hidden><h3 style="margin-top:0">Gráfico</h3><div id="graf"></div></div>`;
    $('#res-topo').innerHTML = treino ? tex(atual.enunciado, true) : tex(topo(), true);
    $('#um-passo').onchange = e => { localStorage.setItem('umPasso', e.target.checked ? '1' : '0'); revelados = 0; desenharPassos(); };
    $('#btn-outro').onclick = outroIgual;
    if (treino) ligarTreino();
    // métodos alternativos
    const met = atual.metodos || [];
    let passosAtivos = atual.passos;
    if (met.length) {
      const tabs = $('#metodos-tabs');
      const lista = [{ nome: 'Método principal', passos: atual.passos }, ...met.map((m, i) => ({ nome: 'Outro método ' + (i + 1), passos: m.passos }))];
      tabs.innerHTML = lista.map((m, i) => `<button class="btn peq ${i ? 'cinza' : ''}" data-i="${i}">${m.nome}</button>`).join('');
      $$('button', tabs).forEach(b => b.onclick = () => {
        $$('button', tabs).forEach(x => x.classList.add('cinza')); b.classList.remove('cinza');
        passosAtivos = lista[+b.dataset.i].passos; atual._passos = passosAtivos; revelados = 0; desenharPassos();
      });
    }
    atual._passos = passosAtivos;
    desenharPassos();
    desenharGrafico();
  }

  function topo() {
    const t = atual.dados[0];
    return atual.enunciado + (['gauss', 'equacao', 'edo', 'estat'].includes(t) ? ' \\;\\Longrightarrow\\; ' : ' = ') + atual.resultado;
  }

  function desenharPassos() {
    const passos = atual._passos || [];
    const um = $('#um-passo').checked || $('#modo-treino').checked;
    const box = $('#passos'); box.innerHTML = '';
    const ate = um ? revelados : passos.length;
    passos.slice(0, ate).forEach((p, i) => box.appendChild(cartaoPasso(p, i)));
    const ctl = $('#controlo-passo'); ctl.innerHTML = '';
    if (um && revelados < passos.length) {
      const prox = passos[revelados];
      ctl.innerHTML = `<button class="btn" id="btn-prox">Mostrar próximo passo (${revelados + 1}/${passos.length})</button>
        <button class="btn sec" id="btn-pista">💡 Pista</button><button class="btn cinza" id="btn-todos">Mostrar todos</button><div id="pista-box" style="width:100%"></div>`;
      $('#btn-prox').onclick = () => { revelados++; desenharPassos(); box.lastElementChild?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); };
      $('#btn-todos').onclick = () => { revelados = passos.length; desenharPassos(); };
      $('#btn-pista').onclick = () => { $('#pista-box').innerHTML = `<div class="pista">💡 ${esc(prox.pista || prox.titulo)}</div>`; renderMathIn($('#pista-box')); };
    } else if (um && passos.length) {
      ctl.innerHTML = `<div class="ok-msg">Resolução completa: ${tex(atual.resultado)}</div>`;
    }
  }

  function formatar(s) {
    // títulos podem ter LaTeX solto (ex.: L_{2} \leftarrow …) — renderiza se tiver "\" ou "_{" ou "^{"
    if (/\\|_\{|\^\{/.test(s) && !/[ãõçéêáíóú]/i.test(s.replace(/\\[a-z]+/g, ''))) return tex(s);
    return esc(s).replace(/(u|w|v) = ([^ ]+)$/, (m) => m);
  }

  function cartaoPasso(p, i) {
    const el = document.createElement('div');
    const destaque = /reapareceu|indetermina/i.test(p.titulo);
    el.className = `passo nivel-${Math.min(p.nivel, 4)}${destaque ? ' destaque' : ''}`;
    const titulo = tituloComMat(p.titulo);
    el.innerHTML = `
      <div class="cab"><span class="n">${i + 1}</span><span class="tit">${titulo}</span><span class="seta">▾</span></div>
      <div class="corpo">${tex(p.latex, true)}</div>
      <div class="porque">
        ${p.porque ? `<div>${esc(p.porque)}</div>` : ''}
        ${p.regra ? `<div class="regra"><b>Regra:</b> ${tex(p.regra)}</div>` : ''}
        <button class="btn sec peq ia-btn">🤖 Não percebi este passo</button>
        <div class="ia-saida"></div>
      </div>`;
    $('.cab', el).onclick = () => el.classList.toggle('aberto');
    $('.ia-btn', el).onclick = () => explicarPasso(p, i, $('.ia-saida', el));
    renderMathIn(el);
    return el;
  }
  function tituloComMat(t) {
    if (t.includes('L_{')) { // títulos do método de Gauss (LaTeX puro)
      t = t.replace(/\$/g, '');
      const m = t.match(/^([^:\\]*:\s*)(.*)$/);
      return m ? esc(m[1]) + tex(m[2]) : tex(t);
    }
    return esc(t); // pode ter $…$ — renderizado por renderMathIn
  }

  // ---------------------------------------------------------------- Gráfico do exercício
  function desenharGrafico() {
    const g = atual.grafico;
    if (!g || !g.curvas || !g.curvas.length) return;
    $('#cartao-graf').hidden = false;
    const gr = new Grafico('#graf', { xmin: g.janela[0], xmax: g.janela[1], altura: 340 });
    g.curvas.forEach(c => gr.amostra(c.pontos.map(([x, y]) => [x, y]), { cor: c.cor, nome: c.nome }));
    if (g.area) {
      const pts = g.curvas[0].pontos;
      const f = x => { // interpolação linear nas amostras
        const h = (g.janela[1] - g.janela[0]) / (pts.length - 1); const i = Math.floor((x - g.janela[0]) / h);
        const p0 = pts[i], p1 = pts[i + 1]; if (!p0 || !p1 || p0[1] === null || p1[1] === null) return 0;
        return p0[1] + (p1[1] - p0[1]) * (x - p0[0]) / h;
      };
      gr.area(f, g.area.a, g.area.b);
      gr.verticais.push({ x: g.area.a, rotulo: 'a' }, { x: g.area.b, rotulo: 'b' });
    }
    (g.pontos || []).forEach(([px, py]) => gr.ponto(px, py, { cor: '#111827', raio: 4 }));
    gr.desenhar();
  }

  // ---------------------------------------------------------------- Modo treino
  function blocoTreino() {
    return `<div class="treino"><b>Modo treino:</b> resolve no caderno e escreve o resultado final. Se errares, pede uma pista ou vê o próximo passo.
      <div class="linha" style="margin-top:8px"><div class="campo grande"><input id="treino-in" placeholder="${tipo === 'equacao' ? 'ex.: x=2; x=3' : tipo === 'integral' ? 'ex.: x^3/3 (o +C é opcional)' : tipo === 'edo' ? 'ex.: C1*e^(2x) + C2*e^x' : tipo === 'estat' ? 'a média (na regressão, o declive b)' : 'a tua resposta'}"></div>
      <button class="btn" id="treino-ok">Verificar</button><button class="btn cinza" id="treino-ver">Ver solução</button></div>
      <div class="previa" id="treino-previa"></div><div id="treino-msg"></div></div>`;
  }
  function ligarTreino() {
    const inp = $('#treino-in');
    inp.oninput = () => { const r = chamar('previsualizar', inp.value); $('#treino-previa').innerHTML = r.latex ? tex(r.latex) : ''; };
    const verificar = () => {
      const r = chamar('verificar', inp.value);
      $('#treino-msg').innerHTML = !r.ok ? `<span class="erro-msg">${esc(r.erro)}</span>` : r.certo
        ? `<p class="ok-msg">✔ Certo! Muito bem.</p>` : `<p class="erro-msg">✘ Ainda não está certo. Pede uma pista abaixo ou revela o próximo passo.</p>`;
      if (r.certo) { $('#res-topo').innerHTML = tex(topo(), true); }
    };
    $('#treino-ok').onclick = verificar;
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') verificar(); });
    $('#treino-ver').onclick = () => { $('#res-topo').innerHTML = tex(topo(), true); revelados = (atual._passos || []).length; desenharPassos(); };
  }
  $('#modo-treino').onchange = () => { if (atual && atual.ok) { revelados = 0; mostrarResultado(); } };

  function outroIgual() {
    const d = atual.dados;
    const r = chamar('parecido', d[0], d[1]);
    if (!r.ok) return;
    if (d[0] === 'gauss') $('#mat').value = r.expressao.replace(/;\s*/g, '\n'); else $('#expr').value = r.expressao;
    atualizarPrevia(); resolver();
  }

  // ---------------------------------------------------------------- IA (Gemini, ChatGPT, Claude, Qwen ou DeepSeek — js/ia.js)
  async function gemini(partes, json = false) { // nome antigo: agora usa a IA escolhida em Definições
    if (!IA.pronto()) throw new Error('SEM_CHAVE');
    const conteudo = partes.map(p => p.inline_data ? { tipo: 'imagem', mime: p.inline_data.mime_type, base64: p.inline_data.data } : { tipo: 'texto', texto: p.text });
    return IA.pedir({ mensagens: [{ role: 'user', conteudo }], json });
  }
  const semChave = `<div class="aviso">Para usar isto, escolhe a IA e cola a chave em <a href="#definicoes">Definições</a> (o Gemini é gratuito).</div>`;

  async function explicarPasso(p, i, saida) {
    saida.innerHTML = '<div class="ia">A pensar…</div>';
    const ctx = (atual._passos || []).slice(0, i + 1).map((q, k) => `${k + 1}. ${q.titulo}: ${q.latex}`).join('\n');
    const prompt = `És um explicador de matemática paciente para um estudante de engenharia (1.º ano, ISEP, Portugal). Escreve em português de Portugal.
Exercício: ${atual.enunciado}  (resultado: ${atual.resultado})
Passos até agora:\n${ctx}\n
O aluno não percebeu o passo ${i + 1}: "${p.titulo}" → ${p.latex}
Explica SÓ este passo, de forma simples e visual: o que se fez, porquê, e de onde vem cada parte. Usa uma analogia ou imagem mental se ajudar. Máximo 150 palavras. Usa $...$ para matemática em LaTeX. Não refaças o exercício todo.`;
    try {
      const t = await gemini([{ text: prompt }]);
      saida.innerHTML = `<div class="ia">${esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>')}</div>`;
      renderMathIn(saida);
    } catch (e) { saida.innerHTML = e.message === 'SEM_CHAVE' ? semChave : `<div class="aviso">${esc(e.message)}</div>`; }
  }

  // Foto → exercício
  $('#foto-input').onchange = async (e) => {
    const f = e.target.files[0]; e.target.value = '';
    if (f) lerFoto(f);
  };
  document.addEventListener('paste', (e) => {
    if (!$('#v-solver').classList.contains('ativa')) return;
    const item = [...(e.clipboardData?.items || [])].find(i => i.type.startsWith('image/'));
    if (item) { e.preventDefault(); lerFoto(item.getAsFile()); return; }
    const alvo = e.target;
    // na resposta do modo treino ou noutros campos pequenos, deixa colar normalmente
    if (alvo && alvo.tagName === 'INPUT' && !['expr'].includes(alvo.id)) return;
    if (alvo && alvo.tagName === 'SELECT') return;
    const txt = e.clipboardData?.getData('text/plain');
    if (!txt) return;
    e.preventDefault();
    colarTexto(txt);
  });
  function colarTexto(txt) {
    const r = window.interpretarColado(txt);
    if (!r) return;
    if (r.tipo) escolherTipo(r.tipo);
    if (tipo === 'gauss') { $('#mat').value = r.expr; if (r.aum) $('#aum').value = r.aum; }
    else {
      $('#expr').value = r.expr;
      if (r.var) $('#var').value = r.var;
      if (tipo === 'integral') { $('#ca').value = r.a || ''; $('#cb').value = r.b || ''; }
      if (tipo === 'limite') $('#ca').value = r.a || '0';
    }
    atualizarPrevia();
    $('#foto-zona').innerHTML = `<div class="info" style="margin-top:8px">📋 Colado: <code>${esc(txt.length > 120 ? txt.slice(0, 120) + '…' : txt)}</code> → ${esc({ derivada: 'derivada', integral: 'integral', limite: 'limite', equacao: 'equação', gauss: 'sistema/matriz' }[tipo])}. Se algo ficou mal lido, corrige acima.</div>`;
    resolver();
  }
  $('#btn-colar').onclick = async () => {
    try { const t = await navigator.clipboard.readText(); if (t) colarTexto(t); else alert('A área de transferência está vazia.'); }
    catch (e) { alert('O browser não deixou ler a área de transferência. Usa Cmd+V (Mac) ou Ctrl+V nesta página.'); }
  };
  async function reduzir(file) {
    const img = await createImageBitmap(file);
    const k = Math.min(1, 1600 / Math.max(img.width, img.height));
    const c = document.createElement('canvas'); c.width = img.width * k; c.height = img.height * k;
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.88);
  }
  async function lerFoto(file) {
    const zona = $('#foto-zona');
    const url = await reduzir(file);
    zona.innerHTML = `<img class="foto-previa" src="${url}"><div class="info" style="margin-top:8px">A ler o exercício da fotografia…</div>`;
    const prompt = `Lê o exercício de matemática nesta imagem (pode ser manuscrito). Responde APENAS com JSON:
{"tipo": "derivada"|"integral"|"limite"|"equacao"|"gauss"|"outro",
 "expressao": "<expressão na sintaxe de calculadora/SymPy: ^ para potências, * para multiplicar, sin cos tan ln sqrt exp, pi, oo para infinito; para equação inclui '='; para gauss escreve a matriz ampliada com linhas separadas por ';' e números separados por espaços>",
 "variavel": "x", "a": "<limite inferior do integral ou ponto do limite, ou vazio>", "b": "<limite superior do integral, ou vazio>",
 "descricao": "<o que o exercício pede, numa frase em português de Portugal>"}
Se houver várias alíneas, escolhe a primeira. Se for um sistema de equações lineares, usa tipo "gauss".`;
    try {
      const t = await gemini([{ text: prompt }, { inline_data: { mime_type: 'image/jpeg', data: url.split(',')[1] } }], true);
      const d = JSON.parse(t.replace(/^```json|```$/g, ''));
      if (!['derivada', 'integral', 'limite', 'equacao', 'gauss'].includes(d.tipo)) {
        zona.innerHTML = `<img class="foto-previa" src="${url}"><div class="aviso" style="margin-top:8px">Li: "${esc(d.descricao || d.expressao)}". Este tipo de exercício ainda não é suportado pelo solver — experimenta a Calculadora CAS.</div>`; return;
      }
      escolherTipo(d.tipo);
      if (d.tipo === 'gauss') $('#mat').value = (d.expressao || '').replace(/;\s*/g, '\n'); else $('#expr').value = d.expressao || '';
      $('#var').value = d.variavel || 'x';
      $('#ca').value = d.a || ''; $('#cb').value = d.b || '';
      atualizarPrevia();
      zona.innerHTML = `<img class="foto-previa" src="${url}"><div class="info" style="margin-top:8px">📷 ${esc(d.descricao || '')}<br>Confirma se a expressão acima está bem lida (podes corrigi-la) e carrega em <b>Resolver</b>.</div>`;
    } catch (e) {
      zona.innerHTML = `<img class="foto-previa" src="${url}">` + (e.message === 'SEM_CHAVE' ? semChave : `<div class="aviso">Não consegui ler a foto: ${esc(e.message)}</div>`);
    }
  }

  // ---------------------------------------------------------------- Definições
  IA.montarDefinicoes($('#ia-def'));

  // para js/extras.js (Tutor e Gráficos)
  window.MAT = {
    chamar, tex, esc, renderMathIn, EXEMPLOS, semChave, gemini,
    motorPronto: () => !!motor,
    aoMotor: (fn) => { if (motor) fn(); else { const ant = pendente; pendente = () => { if (ant) ant(); fn(); }; } },
  };

  // ---------------------------------------------------------------- Calculadora CAS (disposição TI-Nspire CX II CAS)
  // '|' marca onde fica o cursor depois de inserir
  const MENU = [
    ['Ações', 'A', [
      ['Definir', 'Define |', 'Define'], ['Apagar variável', '@limpar_vars', 'DelVar'], ['Limpar histórico', '@limpar_hist', ''], ['Inserir comentário', '"|"', '◆']]],
    ['Número', '#', [
      ['Converter em decimal', 'approx(|)', '▸Decimal'], ['Aproximar à fração', 'exact(|)', 'exact'], ['Fatorizar', 'factor(|)', 'factor'],
      ['Mínimo múltiplo comum', 'lcm(|,)', 'lcm'], ['Máximo divisor comum', 'gcd(|,)', 'gcd'], ['Resto', 'mod(|,)', 'mod'],
      ['Ferramentas de números', null, [['Arredondar', 'round(|,2)', 'round'], ['Parte inteira', 'floor(|)', 'floor'], ['Teto', 'ceiling(|)', 'ceiling'], ['Valor absoluto', 'abs(|)', 'abs'], ['Sinal', 'sign(|)', 'sign']]],
      ['Ferramentas de números complexos', null, [['Conjugado', 'conj(|)', 'conj'], ['Parte real', 'real(|)', 'real'], ['Parte imaginária', 'imag(|)', 'imag'], ['Ângulo polar', 'angle(|)', 'angle'], ['Magnitude', 'abs(|)', 'abs'], ['Converter em polar', 'polar(|)', '▸Polar']]]]],
    ['Álgebra', 'x', [
      ['Resolver', 'solve(|,x)', 'solve'], ['Fatorizar', 'factor(|)', 'factor'], ['Expandir', 'expand(|)', 'expand'], ['Zeros', 'zeros(|,x)', 'zeros'],
      ['Resolução numérica', 'nSolve(|,x)', 'nSolve'], ['Resolver sistema de equações', null, [['Resolver sistema de equações', 'solve(| and ,{x,y})', 'solve'], ['Resolver sistema de equações lineares', 'simult(|,)', 'simult']]],
      ['Ferramentas de polinómios', null, [['Raízes do polinómio', 'zeros(|,x)', 'zeros'], ['Frações parciais', 'expand(|,x)', 'expand(…,x)']]],
      ['Ferramentas de frações', null, [['Fração própria', 'propFrac(|)', 'propFrac'], ['Denominador comum', 'comDenom(|)', 'comDenom']]],
      ['Trigonometria', null, [['Expandir', 'tExpand(|)', 'tExpand'], ['Agrupar', 'tCollect(|)', 'tCollect']]]]],
    ['Cálculo', '∫', [
      ['Derivada', 'derivative(|,x)', 'd/dx'], ['Derivada num ponto', 'derivPt(|,x,)', 'd/dx|x='], ['Integral', 'integral(|,x,a,b)', '∫'], ['Limite', 'limit(|,x,0)', 'lim'],
      ['Soma', 'sum(|,k,1,n)', 'Σ'], ['Produto', 'product(|,k,1,n)', 'Π'], ['Mínimo da função', 'fMin(|,x)', 'fMin'], ['Máximo da função', 'fMax(|,x)', 'fMax'],
      ['Reta tangente', 'tangentLine(|,x,)', 'tangentLine'], ['Reta normal', 'normalLine(|,x,)', 'normalLine'], ['Séries', null, [['Taylor', 'taylor(|,x,5)', 'taylor']]],
      ['Resolução de equações diferenciais', "deSolve(y'=| and y(0)=1,x,y)", 'deSolve'], ['Transformadas', null, [['Laplace', 'laplace(|)', 'laplace'], ['Laplace inversa', 'ilaplace(|)', 'ilaplace']]]]],
    ['Probabilidade', '!', [['Fatorial (!)', '|!', '!'], ['Permutações', 'nPr(|,)', 'nPr'], ['Combinações', 'nCr(|,)', 'nCr']]],
    ['Estatística', 'σ', [['Cálculos estatísticos', null, [['Média', 'mean({|})', 'mean'], ['Mediana', 'median({|})', 'median'], ['Desvio padrão amostral', 'stDevSamp({|})', 'stDevSamp'], ['Variância amostral', 'varSamp({|})', 'varSamp']]]]],
    ['Matriz e vetor', '▦', [
      ['Criar', null, [['Matriz 2×2', '[[|,],[,]]', ''], ['Matriz 3×3', '[[|,,],[,,],[,,]]', ''], ['Identidade', 'identity(|)', 'identity']]],
      ['Transpor', 'transposta(|)', 'ᵀ'], ['Determinante', 'det(|)', 'det'], ['Forma de escalão-linha', 'ref(|)', 'ref'], ['Forma de escalão-linha reduzida', 'rref(|)', 'rref'],
      ['Inversa', '(|)^-1', '⁻¹'], ['Característica', 'car(|)', 'rank'], ['Valores próprios', 'eigVl(|)', 'eigVl'], ['Vetores próprios', 'eigVc(|)', 'eigVc'],
      ['Vetor', null, [['Produto escalar', 'dotP(|,)', 'dotP'], ['Produto vetorial', 'crossP(|,)', 'crossP'], ['Norma', 'norm(|)', 'norm']]]]],
    ['Funções e programas', 'f', [['Definir função', 'Define f(x)=|', 'Define'], ['Definir variável', 'a:=|', ':=']]],
  ];
  const CATALOGO = [
    'abs(', 'angle(', 'approx(', 'ceiling(', 'comDenom(', 'conj(', 'cos(', 'cosh(', 'crossP(', 'deSolve(', 'derivative(', 'derivPt(', 'det(', 'dotP(', 'eigVc(', 'eigVl(',
    'exact(', 'expand(', 'factor(', 'floor(', 'fMax(', 'fMin(', 'gcd(', 'identity(', 'ilaplace(', 'imag(', 'integral(', 'laplace(', 'lcm(', 'limit(', 'ln(', 'log(',
    'mean(', 'median(', 'mod(', 'nCr(', 'norm(', 'normalLine(', 'nPr(', 'nSolve(', 'polar(', 'product(', 'propFrac(', 'real(', 'ref(', 'root(', 'round(', 'rref(',
    'sign(', 'simult(', 'sin(', 'sinh(', 'solve(', 'sqrt(', 'stDevSamp(', 'sum(', 'tan(', 'tangentLine(', 'taylor(', 'tCollect(', 'tExpand(', 'varSamp(', 'zeros(',
    'acos(', 'asin(', 'atan(', 'tanh(',
  ].sort((x, y) => x.toLowerCase().localeCompare(y.toLowerCase()));
  const MODELOS = [
    ['\\frac{□}{□}', '(|)/()'], ['□^{□}', '(|)^()'], ['\\sqrt{□}', 'sqrt(|)'], ['\\sqrt[□]{□}', 'root(|,)'], ['e^{□}', 'e^(|)'], ['\\log_{□}(□)', 'log(|,)'],
    ['\\begin{cases}□\\\\□\\end{cases}', 'Piecewise((|, x<0), (, True))'], ['\\begin{cases}□\\\\□\\end{cases}\\!\\!=', 'solve(| and ,{x,y})'], ['|□|', 'abs(|)'],
    ['\\begin{bmatrix}□&□\\\\□&□\\end{bmatrix}', '[[|,],[,]]'], ['\\begin{bmatrix}□\\\\□\\end{bmatrix}', '[[|],[]]'], ['\\frac{d}{d□}(□)', 'derivative(|,x)'],
    ['\\int_{□}^{□}□\\,d□', 'integral(|,x,a,b)'], ['\\int □\\,d□', 'integral(|,x)'], ['\\lim\\limits_{□\\to□}□', 'limit(|,x,0)'], ['\\sum_{□}^{□}□', 'sum(|,k,1,n)'],
  ];
  const TRIG = [['sin', 'sin(|)'], ['cos', 'cos(|)'], ['tan', 'tan(|)'], ['sin⁻¹', 'asin(|)'], ['cos⁻¹', 'acos(|)'], ['tan⁻¹', 'atan(|)'], ['sinh', 'sinh(|)'], ['cosh', 'cosh(|)'], ['tanh', 'tanh(|)']];
  const RELACOES = [['=', '='], ['≠', '!='], ['<', '<'], ['≤', '<='], ['>', '>'], ['≥', '>='], ['and', ' and '], ['or', ' or '], ['not', 'not ']];
  const SIMBOLOS = [['∞', 'oo'], ['π', 'pi'], ['θ', 'theta'], ['°', '*pi/180'], ['i', 'i'], ['e', 'e'], ['→', '→'], ['√', 'sqrt(|)'], ['!', '!'], ['≈', 'approx(|)'], ['∂', 'derivative(|,x)'], ['Σ', 'sum(|,k,1,n)']];

  // ----- teclas: [rótulo, ação, rótulo ctrl, ação ctrl, classe, colunas]
  const TOPO_E = [['esc', '@esc', '↶', '@undo'], ['▦', '@rascunho', 'save', '@nada'], ['tab', '@tab', '', '']];
  const TOPO_D = [['⌂on', '@home', 'off', '@nada'], ['doc▾', '@doc', '+page', '@nada'], ['menu', '@menu', '', '@contexto']];
  const LINHAS = [
    { cols: 7, k: [['ctrl', '@ctrl', '', '', 'ctrl'], ['⇧shift', '@shift', 'CAPS', '@caps', ''], null, null, null, ['var', '@var', 'sto→', '→', ''], ['del', '@del', 'clear', '@clear', '']] },
    { cols: 7, sec: true, k: [['=', '=', '≠≥▸', '@rel', 'op'], ['trig', '@trig', '?', '@ajuda', 'op'], ['7', '7', '', '', 'num'], ['8', '8', '', '', 'num'], ['9', '9', '', '', 'num'], ['⊞', '@modelos', ':=', ':=', 'op'], ['📖', '@catalogo', '∞β°', '@simbolos', 'op']] },
    { cols: 7, sec: true, k: [['^', '^', 'ⁿ√x', 'root(|,)', 'op'], ['x²', '^2', '√', 'sqrt(|)', 'op'], ['4', '4', '', '', 'num'], ['5', '5', '', '', 'num'], ['6', '6', '', '', 'num'], ['×', '*', '""', '"|"', 'op'], ['÷', '/', '□/□', '(|)/()', 'op']] },
    { cols: 7, sec: true, k: [['eˣ', 'e^(|)', 'ln', 'ln(|)', 'op'], ['10ˣ', '10^(|)', 'log', 'log(|)', 'op'], ['1', '1', '', '', 'num'], ['2', '2', '', '', 'num'], ['3', '3', '', '', 'num'], ['+', '+', '', '', 'op'], ['−', '-', '', '', 'op']] },
    { cols: 7, sec: true, k: [['(', '(', '[ ]', '[|]', 'op'], [')', ')', '{ }', '{|}', 'op'], ['0', '0', '', '', 'num'], ['.', '.', 'capture', '@nada', 'num'], ['(−)', '-', 'ans', 'ans', 'num'], ['enter', '@enter', '≈', '@aprox', 'enter', 2]] },
  ];
  const LETRAS = [
    ['EE', 'E'], 'A', 'B', 'C', 'D', 'E', 'F', 'G', ['?!▸', '@pont'],
    ['π▸', 'pi'], 'H', 'I', 'J', 'K', 'L', 'M', 'N', ['⚑▸', ':='],
    [',', ','], 'O', 'P', 'Q', 'R', 'S', 'T', 'U', ['↵', '@enter'],
    null, 'V', 'W', 'X', 'Y', 'Z', ['␣', ' ', 2], null,
  ];

  const inpCas = $('#cas-in');
  const popEl = $('#calc-pop');
  let modCtrl = false, modShift = false, caps = false, selHist = -1, ultimaEntrada = '';
  const histCas = []; let iHist = 0;

  function atualizarInd() {
    $('#ind-mod').textContent = modCtrl ? 'ctrl' : caps ? 'CAPS' : modShift ? 'shift' : '';
    $('.k.ctrl')?.classList.toggle('ativo', modCtrl);
    $('.k.shift')?.classList.toggle('ativo', modShift || caps);
  }
  function aviso(txt) { const a = $('#calc-aviso'); a.textContent = txt; a.hidden = false; clearTimeout(aviso.t); aviso.t = setTimeout(() => (a.hidden = true), 1600); }
  function inserir(modelo) {
    const s = inpCas.selectionStart ?? inpCas.value.length, e = inpCas.selectionEnd ?? s;
    const sel = inpCas.value.slice(s, e);
    let pos = modelo.indexOf('|');
    const txt = pos >= 0 ? modelo.replace('|', sel) : modelo;
    if (pos < 0) pos = txt.length; else pos += sel.length;
    ultimaEntrada = inpCas.value;
    inpCas.value = inpCas.value.slice(0, s) + txt + inpCas.value.slice(e);
    inpCas.focus(); inpCas.selectionStart = inpCas.selectionEnd = s + pos;
    limparSel();
  }

  // ----- menus no ecrã (em cascata)
  let pilha = []; // [{el, itens, i}]
  const tecla36 = i => (i < 9 ? String(i + 1) : String.fromCharCode(65 + i - 9));
  function fecharMenus() { pilha = []; popEl.innerHTML = ''; popEl.hidden = true; inpCas.focus(); }
  function abrirPainel(titulo, itens, x = 4, y = 4, opts = {}) {
    popEl.hidden = false;
    const el = document.createElement('div'); el.className = 'tm';
    el.style.left = x + 'px'; el.style.top = y + 'px';
    if (opts.grelha) {
      el.innerHTML = (titulo ? `<div class="tm-cab">${esc(titulo)}</div>` : '') + `<div class="tm-grelha" style="grid-template-columns:repeat(${opts.grelha},1fr)">` +
        itens.map((it, i) => `<div class="tm-it" data-i="${i}">${opts.tex ? tex(it[0]) : esc(it[0])}</div>`).join('') + '</div>' + (opts.rodape ? `<div class="tm-rodape">${esc(opts.rodape)}</div>` : '');
    } else {
      el.innerHTML = (titulo ? `<div class="tm-cab">${esc(titulo)}</div>` : '') + itens.map((it, i) =>
        `<div class="tm-it" data-i="${i}">${opts.semNum ? '' : `<span class="n">${tecla36(i)}</span>`}${it.ic ? `<span class="ic">${esc(it.ic)}</span>` : ''}<span class="t">${esc(it.t)}</span>${it.sub ? '<span class="s">▸</span>' : it.dica ? `<span class="s" style="font-size:10px">${esc(it.dica)}</span>` : ''}</div>`).join('') +
        (opts.rodape ? `<div class="tm-rodape">${esc(opts.rodape)}</div>` : '');
    }
    popEl.appendChild(el);
    const nivel = { el, itens, i: 0, grelha: opts.grelha, aoEscolher: opts.aoEscolher };
    pilha.push(nivel);
    el.querySelectorAll('.tm-it').forEach(r => {
      r.onmouseenter = () => marcar(nivel, +r.dataset.i);
      r.onclick = () => { marcar(nivel, +r.dataset.i); escolherAtual(); };
    });
    marcar(nivel, 0);
    // não deixar sair do ecrã
    const W = popEl.clientWidth, H = popEl.clientHeight;
    if (el.offsetLeft + el.offsetWidth > W) el.style.left = Math.max(0, W - el.offsetWidth - 2) + 'px';
    if (el.offsetTop + el.offsetHeight > H) el.style.top = Math.max(0, H - el.offsetHeight - 2) + 'px';
    return nivel;
  }
  function marcar(n, i) {
    n.i = Math.max(0, Math.min(n.itens.length - 1, i));
    n.el.querySelectorAll('.tm-it').forEach(r => r.classList.toggle('on', +r.dataset.i === n.i));
    n.el.querySelector(`.tm-it[data-i="${n.i}"]`)?.scrollIntoView({ block: 'nearest' });
  }
  function escolherAtual() {
    const n = pilha[pilha.length - 1]; if (!n) return;
    const it = n.itens[n.i];
    if (n.aoEscolher) return n.aoEscolher(it);
    if (it.sub) {
      // fecha submenus abertos à direita deste nível e abre o novo
      const r = n.el.querySelector(`.tm-it[data-i="${n.i}"]`);
      const x = n.el.offsetLeft + n.el.offsetWidth - 14, y = n.el.offsetTop + r.offsetTop;
      abrirPainel(null, it.sub, x, y);
      return;
    }
    fecharMenus();
    executar(it.ins);
  }
  const paraItens = lista => lista.map(([t, ins, extra]) => Array.isArray(extra) ? { t, sub: paraItens(extra) } : { t, ins, dica: extra });
  function abrirMenu() {
    fecharMenus();
    abrirPainel(null, MENU.map(([t, ic, sub]) => ({ t, ic, sub: paraItens(sub) })), 4, 4);
  }
  function abrirGrelha(titulo, lista, cols, ehTex, rodape) {
    fecharMenus();
    abrirPainel(titulo, lista, 30, 20, { grelha: cols, tex: ehTex, rodape, aoEscolher: it => { fecharMenus(); executar(it[1]); } });
  }
  function abrirCatalogo() {
    fecharMenus();
    abrirPainel('Catálogo  (escreve uma letra para saltar)', CATALOGO.map(c => ({ t: c, ins: c + '|)' })), 30, 6, { semNum: true, rodape: 'enter = inserir · esc = sair' });
  }
  function abrirVarsCalc() {
    fecharMenus();
    const r = motor ? chamar('cas_vars') : { vars: [] };
    const itens = r.vars.length ? r.vars.map(v => ({ t: v.nome, ins: v.nome })) : [{ t: '(sem variáveis: usa := ou sto→)', ins: '' }];
    abrirPainel('Variáveis', itens, 40, 30);
  }
  function abrirDoc() {
    fecharMenus();
    abrirPainel(null, [{ t: 'Limpar histórico', ins: '@limpar_hist' }, { t: 'Apagar variáveis', ins: '@limpar_vars' }, { t: 'Copiar último resultado', ins: '@copiar' }], 200, 4);
  }
  function navegar(tecla) {
    const n = pilha[pilha.length - 1]; if (!n) return false;
    const c = n.grelha || 1;
    if (tecla === 'ArrowDown') marcar(n, n.i + c);
    else if (tecla === 'ArrowUp') marcar(n, n.i - c);
    else if (tecla === 'ArrowRight') { if (n.grelha) marcar(n, n.i + 1); else if (n.itens[n.i].sub) escolherAtual(); }
    else if (tecla === 'ArrowLeft') { if (n.grelha) marcar(n, n.i - 1); else if (pilha.length > 1) { pilha.pop().el.remove(); } }
    else if (tecla === 'Enter') escolherAtual();
    else if (tecla === 'Escape') { if (pilha.length > 1) pilha.pop().el.remove(); else fecharMenus(); }
    else if (/^[1-9a-zA-Z]$/.test(tecla)) {
      if (n.itens[0] && n.itens[0].t && n.itens[0].t.endsWith('(') || (n.el.querySelector('.tm-cab')?.textContent || '').startsWith('Catálogo')) {
        const j = n.itens.findIndex(it => it.t.toLowerCase().startsWith(tecla.toLowerCase())); if (j >= 0) marcar(n, j);
      } else if (!n.grelha) {
        const k = tecla.toUpperCase(); const i = /^[1-9]$/.test(k) ? +k - 1 : k.charCodeAt(0) - 56;
        if (i >= 0 && i < n.itens.length) { marcar(n, i); escolherAtual(); }
      }
    } else return false;
    return true;
  }

  // ----- histórico: seleção com ▲▼ (como na TI)
  function linhasSel() {
    const out = [];
    $$('#cas-ecra .cas-linha').forEach(l => { out.push([l, 'ent']); if (!l.classList.contains('erro')) out.push([l, 'sai']); });
    return out;
  }
  function limparSel() { selHist = -1; $$('#cas-ecra .cas-linha').forEach(l => l.classList.remove('sel-ent', 'sel-sai')); }
  function moverSel(d) {
    const L = linhasSel(); if (!L.length) return;
    selHist = selHist < 0 ? (d < 0 ? L.length - 1 : -1) : selHist + d;
    if (selHist >= L.length || selHist < 0) { limparSel(); return; }
    $$('#cas-ecra .cas-linha').forEach(l => l.classList.remove('sel-ent', 'sel-sai'));
    const [l, t] = L[selHist]; l.classList.add('sel-' + t); l.scrollIntoView({ block: 'nearest' });
  }
  function copiarSel() {
    const L = linhasSel(); const [l, t] = L[selHist] || [];
    if (!l) return false;
    inserir(t === 'ent' ? l.dataset.ent : (l.dataset.texto || l.dataset.ent));
    return true;
  }

  // ----- ações
  function executar(acao) {
    if (acao == null || acao === '') return;
    switch (acao) {
      case '@menu': return abrirMenu();
      case '@contexto': return abrirDoc();
      case '@doc': return abrirDoc();
      case '@trig': return abrirGrelha('trig', TRIG, 3, false);
      case '@rel': return abrirGrelha(null, RELACOES, 3, false);
      case '@modelos': return abrirGrelha('Modelos', MODELOS, 4, true, 'setas + enter, ou clica');
      case '@catalogo': return abrirCatalogo();
      case '@simbolos': return abrirGrelha('Símbolos', SIMBOLOS, 4, false);
      case '@var': return abrirVarsCalc();
      case '@enter': if (selHist >= 0) { copiarSel(); limparSel(); return; } return calcCas(false);
      case '@aprox': return calcCas(true);
      case '@esc': if (!popEl.hidden) return fecharMenus(); limparSel(); return;
      case '@undo': { const t = inpCas.value; inpCas.value = ultimaEntrada; ultimaEntrada = t; return inpCas.focus(); }
      case '@clear': ultimaEntrada = inpCas.value; inpCas.value = ''; return inpCas.focus();
      case '@del': {
        const s0 = inpCas.selectionStart, e0 = inpCas.selectionEnd; ultimaEntrada = inpCas.value;
        if (s0 !== e0) { inpCas.value = inpCas.value.slice(0, s0) + inpCas.value.slice(e0); inpCas.selectionStart = inpCas.selectionEnd = s0; }
        else if (s0 > 0) { inpCas.value = inpCas.value.slice(0, s0 - 1) + inpCas.value.slice(s0); inpCas.selectionStart = inpCas.selectionEnd = s0 - 1; }
        return inpCas.focus();
      }
      case '@ctrl': modCtrl = !modCtrl; return atualizarInd();
      case '@shift': modShift = !modShift; return atualizarInd();
      case '@caps': caps = !caps; modShift = false; return atualizarInd();
      case '@limpar_hist': $('#cas-ecra').innerHTML = ''; return;
      case '@limpar_vars': if (motor) chamar('cas_limpar'); return aviso('Variáveis apagadas');
      case '@copiar': { const l = $$('#cas-ecra .cas-linha').pop(); if (l) inserir(l.dataset.texto || ''); return; }
      case '@ajuda': return abrirGrelha('Ajuda rápida', [['menu = comandos por categoria', ''], ['📖 = catálogo A–Z', ''], ['⊞ = modelos', ''], ['ctrl+enter = ≈ decimal', ''], ['▲▼ + enter = reutilizar', '']], 1, false);
      case '@pont': return abrirGrelha(null, [['!', '!'], ['?', '?'], ['"', '"|"'], [':', ':'], [';', ';'], ['_', '_']], 3, false);
      case '@home': return aviso('Página inicial — esta calculadora só tem a aplicação Calculadora');
      case '@rascunho': return aviso('Rascunho: esta calculadora já funciona como rascunho');
      case '@tab': return aviso('tab: na TI muda de campo nos modelos — aqui usa ◂ ▸');
      case '@nada': return;
      case '→': {
        // sto→: guarda o resultado anterior (ou a expressão escrita) numa variável
        inserir('→'); return;
      }
      default: return inserir(acao);
    }
  }
  function premir(k) {
    let [rot, ac, , acCtrl] = k;
    if (modCtrl && acCtrl) { modCtrl = false; atualizarInd(); return executar(acCtrl); }
    if (modCtrl && ac !== '@ctrl') { modCtrl = false; atualizarInd(); }
    if (!popEl.hidden && ['@enter', '@esc'].includes(ac)) return navegar(ac === '@enter' ? 'Enter' : 'Escape');
    executar(ac);
  }
  function premirLetra(L) {
    const maiusc = caps !== modShift; // shift inverte o CAPS
    if (modShift) { modShift = false; atualizarInd(); }
    if (!popEl.hidden && navegar(L)) return;
    inserir(maiusc ? L : L.toLowerCase());
  }

  // ----- construir o corpo da calculadora
  const corpo = $('#calc-corpo');
  const btnHTML = (k, extra = '') => {
    if (!k) return '<span></span>';
    const [rot, , sec, , cls = '', span = 1] = k;
    return `<button class="k ${cls} ${rot === '⇧shift' ? 'shift' : ''}" ${span > 1 ? `style="grid-column:span ${span}"` : ''} ${extra}>${sec ? `<span class="sec">${esc(sec)}</span>` : ''}${esc(rot)}</button>`;
  };
  let html = `<div class="k-zona-topo">
    <div class="k-col">${TOPO_E.map((k, i) => btnHTML(k, `data-g="te" data-i="${i}"`)).join('')}</div>
    <div class="touchpad"><button class="up" data-t="ArrowUp">▲</button><button class="lf" data-t="ArrowLeft">◀</button><button class="ct" data-t="Enter">●</button><button class="rt" data-t="ArrowRight">▶</button><button class="dn" data-t="ArrowDown">▼</button></div>
    <div class="k-col">${TOPO_D.map((k, i) => btnHTML(k, `data-g="td" data-i="${i}"`)).join('')}</div></div>`;
  LINHAS.forEach((L, li) => {
    html += `<div class="k-linha ${L.sec ? 'k-espaco-sec' : ''}" style="grid-template-columns:repeat(${L.cols},1fr)">` + L.k.map((k, i) => btnHTML(k, `data-g="l${li}" data-i="${i}"`)).join('') + '</div>';
  });
  html += '<div class="k-sep"></div><div class="k-linha" style="grid-template-columns:repeat(9,1fr)">' + LETRAS.map((k, i) => {
    if (!k) return '<span></span>';
    if (typeof k === 'string') return `<button class="k letra" data-letra="${k}">${k}</button>`;
    return `<button class="k letra" data-g="lt" data-i="${i}" ${k[2] ? `style="grid-column:span ${k[2]}"` : ''}>${esc(k[0])}</button>`;
  }).join('') + '</div>';
  corpo.innerHTML = html;
  const grupos = { te: TOPO_E, td: TOPO_D, lt: LETRAS.map(k => (Array.isArray(k) ? [k[0], k[1]] : null)) };
  LINHAS.forEach((L, li) => (grupos['l' + li] = L.k));
  corpo.querySelectorAll('button').forEach(b => {
    b.addEventListener('mousedown', e => e.preventDefault());
    b.onclick = () => {
      if (b.dataset.t) { if (!popEl.hidden) return navegar(b.dataset.t); if (b.dataset.t === 'ArrowUp') return moverSel(-1); if (b.dataset.t === 'ArrowDown') return moverSel(1);
        if (b.dataset.t === 'Enter') return executar('@enter');
        const p0 = inpCas.selectionStart + (b.dataset.t === 'ArrowLeft' ? -1 : 1); inpCas.focus(); inpCas.selectionStart = inpCas.selectionEnd = Math.max(0, p0); return; }
      if (b.dataset.letra) return premirLetra(b.dataset.letra);
      premir(grupos[b.dataset.g][+b.dataset.i]);
    };
  });

  // teclado físico
  inpCas.addEventListener('keydown', e => {
    if (!popEl.hidden) { if (navegar(e.key)) e.preventDefault(); return; }
    if (e.key === 'Enter') { e.preventDefault(); if (selHist >= 0) { copiarSel(); limparSel(); } else calcCas(e.ctrlKey || e.metaKey); return; }
    if (e.key === 'ArrowUp') { e.preventDefault(); return moverSel(-1); }
    if (e.key === 'ArrowDown') { e.preventDefault(); return moverSel(1); }
    if (e.key === 'Escape') { limparSel(); return; }
    if (selHist >= 0) limparSel();
  });
  popEl.addEventListener('mousedown', e => e.preventDefault());

  const CMDS = [
    ['solve(x^2=4,x)', 'resolver → x = −2 ou x = 2'], ['solve(x+y=3 and x-y=1,{x,y})', 'sistema'], ['zeros(x^3-x,x)', 'zeros'],
    ['factor(x^2-5x+6)', 'fatorizar (factor(120) dá os fatores primos)'], ['expand((x+1)^3)', 'desenvolver; expand(f,x) = frações parciais'],
    ['derivative(x^3*sin(x),x)', 'derivada'], ['integral(x*e^x,x)', 'primitiva'], ['integral(x^2,x,0,1)', 'integral definido'], ['limit(sin(x)/x,x,0)', 'limite'],
    ['sum(1/k^2,k,1,oo)', 'somatório'], ['taylor(cos(x),x,6)', 'Taylor'], ["deSolve(y''+y=0 and y(0)=1 and y'(0)=0,x,y)", 'equação diferencial'],
    ['[[1,2],[3,4]]→a', 'sto→: guardar numa variável'], ['det(a)', 'determinante'], ['a^-1', 'inversa'], ['rref(a)', 'escalonar'], ['eigVl(a)', 'valores próprios'],
    ['f(x):=x^2+1', 'definir função; depois f(3)'], ['nCr(5,2)', 'combinações'], ['mean({1,2,3,4})', 'média'], ['approx(pi)', 'valor decimal (ou ctrl+enter)'],
  ];
  $('#cmds').innerHTML = '<p class="ajuda">Clica para pôr na linha de entrada. <code>log</code> é de base 10 (como na TI) e <code>ln</code> é o natural.</p>' +
    CMDS.map(([c, d]) => `<div><code>${esc(c)}</code> — ${esc(d)}</div>`).join('');
  $$('#cmds code').forEach(c => c.onclick = () => { inpCas.value = c.textContent; inpCas.focus(); });

  function calcCas(aprox) {
    let linha = inpCas.value.trim(); if (!linha) return;
    if (!motor) { aviso('O motor ainda está a carregar…'); return; }
    histCas.push(linha); iHist = histCas.length;
    // sto→  (expr→nome)  passa a  nome:=expr
    let calc = linha;
    const dm = calc.match(/^Define\s+(.+?)\s*:?=\s*(.+)$/i);
    if (dm) calc = `${dm[1]}:=${dm[2]}`;
    const m = calc.match(/^(.*)→\s*([A-Za-z_]\w*)\s*$/);
    if (m) calc = `${m[2]}:=${m[1] || 'ans'}`;
    if (aprox) calc = `approx(${calc})`;
    const r = chamar('cas', calc);
    const el = document.createElement('div');
    el.className = 'cas-linha' + (r.ok ? '' : ' erro');
    el.dataset.ent = linha; if (r.texto) el.dataset.texto = r.texto;
    el.innerHTML = `<div class="ent">${esc(linha)}</div>` + (r.ok
      ? `<div class="sai">${tex(r.saida, true)}</div>${r.aprox && !aprox ? `<div class="apx">≈ ${tex(r.aprox)}</div>` : ''}${r.sugestao ? '<div class="acoes"><button class="btn sec peq">Ver passos</button></div>' : ''}`
      : `<div class="sai">${esc(r.erro)}</div>`);
    if (r.ok && r.sugestao) $('button', el).onclick = () => abrirNoSolver(r.sugestao);
    $('#cas-ecra').appendChild(el); $('#cas-ecra').scrollTop = 1e9;
    ultimaEntrada = linha; inpCas.value = ''; limparSel(); inpCas.focus();
  }
  function abrirNoSolver(s) {
    const a = s.args;
    const q = new URLSearchParams({ tipo: s.tipo, a: a[0] || '' });
    if (s.tipo === 'integral' && a.length >= 4) { q.set('b', a[2]); q.set('c', a[3]); }
    if (s.tipo === 'limite' && a.length >= 3) q.set('b', a[2]);
    location.hash = 'solver?' + q.toString();
  }

  // ---------------------------------------------------------------- Arranque
  document.addEventListener('DOMContentLoaded', () => {
    escolherTipo('derivada');
    mostrarVista();
    arrancarMotor();
  });
})();
