/* Academia — motor de aprendizagem (sem interface).
 * Implementa, de forma simplificada, as ideias do Math Academy:
 *  - mastery learning: um tópico só abre com os pré-requisitos aprendidos
 *  - repetição espaçada por tópico, com memória que decai em meia-vida
 *  - FIRe: o crédito de uma repetição desce pelo grafo de "encompassing" (pratica implícita);
 *          as falhas sobem e penalizam os tópicos que dependem do que falhou
 *  - compressão de revisões: escolher poucas tarefas que cubram muitas revisões vencidas
 *  - remediação: falhar duas vezes uma lição → rever os pré-requisitos e abrandar
 *  - diagnóstico adaptativo e tópico-alvo (como o "Gravity")
 * Tudo em funções puras sobre um objeto de estado guardado no localStorage.
 */
(function (raiz) {
  const INTERVALOS = [1, 3, 7, 14, 30, 60, 120, 240]; // dias entre repetições (proposta inicial)
  const XP_REVISAO = 5, XP_QUIZ = 12, XP_ENTRE_QUIZZES = 150;

  const hojeDia = (ms = Date.now()) => {
    const d = new Date(ms);
    return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
  };
  const diaTxt = (dia) => new Date(dia * 864e5).toISOString().slice(0, 10);
  const mapa = (C) => Object.fromEntries(C.topicos.map(t => [t.id, t]));

  function novoEstado(C) {
    const E = {
      versao: 1, criado: hojeDia(), metaXP: 45, alvo: null, xp: {}, xpDesdeQuiz: 0,
      diagnostico: null, log: [], quizzes: [], topicos: {},
    };
    for (const t of C.topicos) E.topicos[t.id] = { estado: 'bloqueado', rep: 0, mem: 0, ultima: null, speed: 1, falhas: 0, cond: false, adiadoAte: null };
    atualizarDisponiveis(E, C);
    return E;
  }

  /* acrescenta tópicos novos do curso a um estado antigo (sem apagar nada) */
  function migrar(E, C) {
    for (const t of C.topicos) if (!E.topicos[t.id]) E.topicos[t.id] = { estado: 'bloqueado', rep: 0, mem: 0, ultima: null, speed: 1, falhas: 0, cond: false, adiadoAte: null };
    atualizarDisponiveis(E, C);
    return E;
  }

  function atualizarDisponiveis(E, C) {
    for (const t of C.topicos) {
      const s = E.topicos[t.id];
      if (s.estado === 'aprendido') continue;
      s.estado = t.pre.every(p => E.topicos[p] && E.topicos[p].estado === 'aprendido') ? 'disponivel' : 'bloqueado';
    }
  }

  // ------------------------------------------------------------------ memória
  function intervalo(s, t) {
    const i = Math.min(Math.floor(s.rep), INTERVALOS.length - 1);
    return Math.max(1, INTERVALOS[i] / ((t && t.dif) || 1));
  }
  function memoria(s, t, hoje) {
    if (s.estado !== 'aprendido' || s.ultima === null) return 0;
    return s.mem * Math.pow(0.5, (hoje - s.ultima) / intervalo(s, t));
  }
  const vencido = (s, t, hoje) => s.estado === 'aprendido' && memoria(s, t, hoje) <= 0.5 + 1e-9;
  function diasAteRevisao(s, t, hoje) {
    if (s.estado !== 'aprendido') return null;
    const m = memoria(s, t, hoje);
    if (m <= 0.5) return 0;
    return Math.ceil(Math.log2(m / 0.5) * intervalo(s, t));
  }

  /* uma repetição (explícita ou implícita) num tópico.
   * O crédito nunca cresce mais depressa do que o tempo: só vale a fração do intervalo que já passou
   * (rever cedo demais quase não conta). É isto que obriga a espaçar. */
  function aplicarRep(E, C, id, raw, hoje, implicito = false) {
    const t = mapa(C)[id], s = E.topicos[id];
    if (!s || s.estado !== 'aprendido' || !raw) return;
    const mem = memoria(s, t, hoje);
    if (raw > 0) {
      const frac = s.ultima === null ? 1 : Math.min(1, (hoje - s.ultima) / intervalo(s, t));
      const ganho = Math.min(raw, frac) * s.speed;
      if (ganho <= 0) return;
      s.rep += ganho;
      s.mem = 1; s.ultima = hoje; s.cond = false;
    } else {
      const decay = mem < 0.1 ? 2 : 1;                               // esquecimento grave pesa mais
      s.rep = Math.max(0, s.rep + s.speed * decay * raw);
      if (!implicito) { s.mem = 1; s.ultima = hoje; }               // com rep mais baixo volta em breve
    }
  }

  /* crédito implícito: desce pelo grafo de encompassing (FIRe) */
  function credito(E, C, id, raw, hoje, peso = 1, vistos = new Set()) {
    const M = mapa(C);
    for (const [filho, w] of Object.entries(M[id].enc || {})) {
      if (vistos.has(filho)) continue;
      vistos.add(filho);
      const ww = peso * w, sf = E.topicos[filho];
      if (ww < 0.05 || !sf || sf.estado !== 'aprendido') continue;
      if (raw > 0 && sf.speed < 1) continue;                         // tópico frágil: só revisões explícitas
      aplicarRep(E, C, filho, raw * ww, hoje, true);
      credito(E, C, filho, raw, hoje, ww, vistos);
    }
  }

  /* penalização: sobe para quem depende do tópico falhado */
  function penalizar(E, C, id, raw) {
    for (const t of C.topicos) {
      const w = (t.enc || {})[id];
      const s = E.topicos[t.id];
      if (w && s.estado === 'aprendido') s.rep = Math.max(0, s.rep - Math.abs(raw) * w * 0.5);
    }
  }

  function registarXP(E, xp, hoje) {
    const k = diaTxt(hoje);
    E.xp[k] = (E.xp[k] || 0) + xp;
    E.xpDesdeQuiz += xp;
  }
  function registar(E, linha) {
    E.log.push(linha);
    if (E.log.length > 800) E.log.splice(0, E.log.length - 800);
  }

  // ------------------------------------------------------------------ resultados das tarefas
  function concluirLicao(E, C, id, hoje, certas, total, xp) {
    const s = E.topicos[id];
    s.estado = 'aprendido'; s.rep = 1; s.mem = 1; s.ultima = hoje; s.falhas = 0; s.cond = false; s.adiadoAte = null;
    credito(E, C, id, certas / total, hoje);
    atualizarDisponiveis(E, C);
    registarXP(E, xp, hoje);
    registar(E, { dia: hoje, tipo: 'licao', id, certas, total, xp });
  }

  function falharLicao(E, C, id, hoje, certas, total, xp) {
    const M = mapa(C), s = E.topicos[id];
    s.falhas += 1;
    s.adiadoAte = hoje;                                              // tenta outra coisa e volta depois
    const remediar = [];
    if (s.falhas >= 2) {                                             // sem progresso: rever os pré-requisitos
      s.speed = Math.max(0.5, s.speed * 0.8);
      for (const p of M[id].pre) {
        const sp = E.topicos[p];
        if (sp.estado === 'aprendido') { sp.mem = 0.5; sp.ultima = hoje; sp.rep = Math.max(0, sp.rep - 0.5); remediar.push(p); }
      }
    }
    registarXP(E, xp, hoje);
    registar(E, { dia: hoje, tipo: 'licao-falhada', id, certas, total, xp });
    return remediar;
  }

  function concluirRevisao(E, C, id, hoje, certas, total, xp) {
    const s = E.topicos[id];
    const q = certas / total;
    const passou = q >= 0.66;
    const raw = passou ? q : -(1 - q);
    aplicarRep(E, C, id, raw, hoje);
    if (passou) {
      credito(E, C, id, raw, hoje);
      if (q === 1) s.speed = Math.min(2, s.speed * 1.05);
    } else {
      penalizar(E, C, id, raw);
      s.speed = Math.max(0.5, s.speed * 0.85);
    }
    registarXP(E, xp, hoje);
    registar(E, { dia: hoje, tipo: 'revisao', id, certas, total, xp, passou });
    return passou;
  }

  function concluirQuiz(E, C, respostas, hoje, xp) {
    // respostas: [{id, certo}]
    let certas = 0;
    for (const r of respostas) {
      const s = E.topicos[r.id];
      if (!s || s.estado !== 'aprendido') continue;
      if (r.certo) { certas++; aplicarRep(E, C, r.id, 0.5, hoje); credito(E, C, r.id, 0.5, hoje); }
      else { s.rep = Math.max(0, s.rep - 0.5); s.mem = 0.5; s.ultima = hoje; penalizar(E, C, r.id, -0.5); } // revisão remedial já
    }
    E.quizzes.push({ dia: hoje, certas, total: respostas.length });
    registarXP(E, xp, hoje);
    E.xpDesdeQuiz = 0;
    registar(E, { dia: hoje, tipo: 'quiz', certas, total: respostas.length, xp });
  }

  // ------------------------------------------------------------------ grafo: antepassados e descendentes
  function antepassados(C, id) {
    const M = mapa(C), out = new Set(), pilha = [...M[id].pre];
    while (pilha.length) { const p = pilha.pop(); if (!out.has(p)) { out.add(p); pilha.push(...M[p].pre); } }
    return out;
  }
  function descendentes(C, id) {
    const out = new Set(), pilha = [id];
    while (pilha.length) {
      const a = pilha.pop();
      for (const t of C.topicos) if (t.pre.includes(a) && !out.has(t.id)) { out.add(t.id); pilha.push(t.id); }
    }
    return out;
  }
  function profundidade(C) {
    const M = mapa(C), memo = {};
    const p = (id) => memo[id] ?? (memo[id] = M[id].pre.length ? 1 + Math.max(...M[id].pre.map(p)) : 0);
    return Object.fromEntries(C.topicos.map(t => [t.id, p(t.id)]));
  }

  /* que revisões vencidas ficam cobertas (implicitamente) por fazer o tópico id */
  function cobre(E, C, id, vencidas) {
    const M = mapa(C), out = new Set();
    if (vencidas.has(id)) out.add(id);
    const andar = (a, peso, vistos) => {
      for (const [f, w] of Object.entries(M[a].enc || {})) {
        if (vistos.has(f)) continue; vistos.add(f);
        const ww = peso * w;
        if (ww >= 0.5 && vencidas.has(f) && E.topicos[f].speed >= 1) out.add(f);
        if (ww >= 0.05) andar(f, ww, vistos);
      }
    };
    andar(id, 1, new Set());
    return out;
  }

  // ------------------------------------------------------------------ plano do dia
  function xpHoje(E, hoje) { return E.xp[diaTxt(hoje)] || 0; }

  /* tópicos do alvo: um tópico (e o caminho até ele) ou a matéria de um teste (1, 2 ou 'exame') */
  function alvoIds(E, C) {
    if (!E.alvo) return null;
    let base = [];
    if (E.alvo.id && mapa(C)[E.alvo.id]) base = [E.alvo.id];
    else if (E.alvo.teste) base = C.topicos.filter(t => E.alvo.teste === 'exame' ? t.teste >= 1 : t.teste === E.alvo.teste).map(t => t.id);
    const out = new Set(base);
    for (const id of base) antepassados(C, id).forEach(a => out.add(a));
    return out;
  }

  function prioridadeLicoes(E, C, hoje) {
    const prof = profundidade(C);
    const alvoSet = alvoIds(E, C);
    const nDesc = Object.fromEntries(C.topicos.map(t => [t.id, descendentes(C, t.id).size]));
    return C.topicos
      .filter(t => E.topicos[t.id].estado === 'disponivel' && E.topicos[t.id].adiadoAte !== hoje)
      .sort((a, b) =>
        (alvoSet ? (alvoSet.has(b.id) - alvoSet.has(a.id)) : 0) ||
        (prof[a.id] - prof[b.id]) ||
        (nDesc[b.id] - nDesc[a.id]));
  }

  function planoDoDia(E, C, hoje, maxTarefas = 12) {
    const M = mapa(C);
    const plano = [];
    let falta = Math.max(0, E.metaXP - xpHoje(E, hoje));
    const minimo = 3;
    const vencidas = new Set(C.topicos.filter(t => vencido(E.topicos[t.id], t, hoje)).map(t => t.id));
    const licoes = prioridadeLicoes(E, C, hoje);
    const usados = new Set();
    const cheio = () => plano.length >= maxTarefas || (falta <= 0 && plano.length >= minimo);

    // 1) quiz, se já passou XP suficiente desde o último
    const aprendidos = C.topicos.filter(t => E.topicos[t.id].estado === 'aprendido').length;
    if (E.xpDesdeQuiz >= XP_ENTRE_QUIZZES && aprendidos >= 4) { plano.push({ tipo: 'quiz', xp: XP_QUIZ }); falta -= XP_QUIZ; }

    // 2) cobrir revisões vencidas com o mínimo de tarefas (guloso; lições novas também contam)
    const porCobrir = new Set(vencidas);
    while (porCobrir.size && !cheio()) {
      let melhor = null, melhorValor = 0;
      const cands = [...licoes.map(t => t.id), ...porCobrir];
      for (const id of cands) {
        if (usados.has(id)) continue;
        const c = cobre(E, C, id, porCobrir);
        const ehLicao = E.topicos[id].estado === 'disponivel';
        const custo = ehLicao ? M[id].xp : XP_REVISAO;
        const valor = c.size / custo + (ehLicao ? 0.01 : 0);
        if (c.size && valor > melhorValor) { melhor = { id, c, ehLicao, custo }; melhorValor = valor; }
      }
      if (!melhor) break;
      plano.push({ tipo: melhor.ehLicao ? 'licao' : 'revisao', id: melhor.id, xp: melhor.custo, cobre: [...melhor.c].filter(x => x !== melhor.id) });
      usados.add(melhor.id);
      melhor.c.forEach(x => porCobrir.delete(x));
      falta -= melhor.custo;
    }

    // 3) lições novas, evitando tópicos parecidos no mesmo dia (não-interferência)
    for (const t of licoes) {
      if (cheio()) break;
      if (usados.has(t.id)) continue;
      const choca = plano.some(p => p.id && ((M[p.id].par || []).includes(t.id) || (t.par || []).includes(p.id)));
      if (choca) continue;
      plano.push({ tipo: 'licao', id: t.id, xp: t.xp });
      usados.add(t.id);
      falta -= t.xp;
    }
    // 4) sem nada para fazer: até 3 revisões antecipadas dos tópicos mais fracos (opcionais)
    if (!plano.length) {
      const fracos = C.topicos.filter(t => E.topicos[t.id].estado === 'aprendido' && !usados.has(t.id))
        .sort((a, b) => memoria(E.topicos[a.id], a, hoje) - memoria(E.topicos[b.id], b, hoje));
      for (const t of fracos.slice(0, 3)) { plano.push({ tipo: 'revisao', id: t.id, xp: XP_REVISAO, extra: true }); usados.add(t.id); falta -= XP_REVISAO; }
    }
    return plano;
  }

  // ------------------------------------------------------------------ diagnóstico adaptativo
  function iniciarDiagnostico(E, C, area = null) {
    const ids = C.topicos.filter(t => !area || area.includes(t.area)).map(t => t.id);
    E.diagnostico = { incertos: ids, sabe: [], nao: [], perguntas: 0, max: Math.min(22, ids.length) };
    return E.diagnostico;
  }
  function proximaDiagnostico(E, C) {
    const D = E.diagnostico;
    if (!D || !D.incertos.length || D.perguntas >= D.max) return null;
    const inc = new Set(D.incertos);
    let melhor = null, mv = -1;
    for (const id of D.incertos) {
      const a = [...antepassados(C, id)].filter(x => inc.has(x)).length;
      const d = [...descendentes(C, id)].filter(x => inc.has(x)).length;
      const v = Math.min(a, d) * 2 + Math.max(a, d) * 0.1 + 1;
      if (v > mv) { mv = v; melhor = id; }
    }
    return melhor;
  }
  function respostaDiagnostico(E, C, id, certo) {
    const D = E.diagnostico;
    D.perguntas += 1;
    const grupo = certo ? [id, ...antepassados(C, id)] : [id, ...descendentes(C, id)];
    const inc = new Set(D.incertos);
    for (const g of grupo) if (inc.has(g)) { inc.delete(g); (certo ? D.sabe : D.nao).push(g); }
    D.incertos = [...inc];
  }
  function terminarDiagnostico(E, C, hoje) {
    const D = E.diagnostico;
    for (const id of D.sabe) {
      const s = E.topicos[id];
      if (s.estado === 'aprendido') continue;
      Object.assign(s, { estado: 'aprendido', rep: 0.5, mem: 1, ultima: hoje, cond: true, falhas: 0 }); // condicional: 1.ª revisão confirma
    }
    atualizarDisponiveis(E, C);
    const r = { sabe: D.sabe.length, nao: D.nao.length, perguntas: D.perguntas };
    E.diagnostico = { feito: true, dia: hoje, ...r };
    return r;
  }

  // ------------------------------------------------------------------ estatísticas
  function resumo(E, C, hoje) {
    const M = mapa(C);
    const n = (est) => C.topicos.filter(t => E.topicos[t.id].estado === est).length;
    const vencidas = C.topicos.filter(t => vencido(E.topicos[t.id], t, hoje)).length;
    const dias = Array.from({ length: 14 }, (_, i) => hoje - 13 + i);
    const xp14 = dias.map(d => ({ dia: diaTxt(d), xp: E.xp[diaTxt(d)] || 0 }));
    const diasDeUso = Math.min(14, hoje - (E.criado ?? hoje) + 1);
    const soma = xp14.slice(14 - diasDeUso).reduce((a, d) => a + d.xp, 0);
    const media = diasDeUso >= 3 ? soma / diasDeUso : 0;
    const falta = C.topicos.filter(t => E.topicos[t.id].estado !== 'aprendido').reduce((a, t) => a + t.xp, 0);
    const alvoSet = alvoIds(E, C);
    const alvoFalta = alvoSet ? [...alvoSet].filter(id => E.topicos[id].estado !== 'aprendido').reduce((a, id) => a + M[id].xp, 0) : null;
    let streak = 0;
    for (let d = (E.xp[diaTxt(hoje)] > 0 ? hoje : hoje - 1); E.xp[diaTxt(d)] > 0 && streak < 1000; d--) streak++;
    return {
      aprendidos: n('aprendido'), disponiveis: n('disponivel'), bloqueados: n('bloqueado'), total: C.topicos.length,
      vencidas, xpHoje: xpHoje(E, hoje), meta: E.metaXP, xp14, mediaDia: media, xpFalta: falta, alvoFalta, streak,
      diasPrevistos: media > 0 ? Math.ceil(falta * 1.6 / media) : null, // ×1.6: revisões e quizzes também gastam tempo
    };
  }

  const API = {
    INTERVALOS, XP_REVISAO, XP_QUIZ, XP_ENTRE_QUIZZES, hojeDia, diaTxt, mapa, novoEstado, migrar, atualizarDisponiveis,
    intervalo, memoria, vencido, diasAteRevisao, aplicarRep, credito, penalizar, registarXP,
    concluirLicao, falharLicao, concluirRevisao, concluirQuiz, antepassados, descendentes, profundidade, cobre,
    planoDoDia, prioridadeLicoes, alvoIds, iniciarDiagnostico, proximaDiagnostico, respostaDiagnostico, terminarDiagnostico, resumo, xpHoje,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  raiz.ACADEMIA_MOTOR = API;
})(typeof window !== 'undefined' ? window : globalThis);
