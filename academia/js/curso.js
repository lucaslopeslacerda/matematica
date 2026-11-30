/* Academia — o grafo de conhecimento de Matemática I (LEEC, ISEP), construído a partir das sebentas
 * (Funções, Integrais, Séries), das fichas TP1–TP8, dos testes e exames de 2024/25 e 2025/26
 * e do livro "Preparação Maiores 23" para as bases.
 *
 * Cada tópico tem:
 *   pre   : pré-requisitos (tens de dominar estes antes de abrir o tópico)
 *   enc   : "encompassing" — fazer exercícios deste tópico pratica implicitamente aqueles (peso 0 a 1)
 *   kps   : knowledge points (passos pequenos), cada um com explicação e um gerador (academia/py/academia.py)
 *   teste : 0 = base, 1 = matéria do 1.º teste, 2 = matéria do 2.º teste (o exame tem tudo)
 *   dif   : dificuldade (>1 = revisões mais frequentes) · xp: minutos estimados da lição · par: tópicos parecidos
 *
 * Para acrescentar um tópico: escreve o gerador em academia/py/academia.py, corre
 * `python3 academia/build.py` e acrescenta o tópico aqui.
 */
window.ACADEMIA_CURSO = {
  nome: 'Matemática I — LEEC (ISEP)',
  areas: {bases: {nome: "Bases (M23)", cor: "#64748b"}, funcoes: {nome: "Funções", cor: "#0891b2"}, derivadas: {nome: "Derivadas", cor: "#2563eb"}, primitivas: {nome: "Primitivas", cor: "#7c3aed"}, integrais: {nome: "Integral definido", cor: "#059669"}, series: {nome: "Séries", cor: "#db2777"}},
  topicos: [
    // ------------------------------------------------------------ BASES (livro Preparação M23)
    {
      id: 'pot', nome: "Potências e radicais", area: 'bases', pre: [], enc: {}, xp: 8, teste: 0,
      kps: [
        { titulo: "Mesma base: somar e subtrair expoentes", gen: 'pot_mesma_base',
          explica: `Uma potência é uma multiplicação repetida: $x^3 = x\\cdot x\\cdot x$. Por isso, multiplicar potências com a mesma base <b>junta fatores</b> e os expoentes somam-se; dividir <b>corta fatores</b> e os expoentes subtraem-se.<br>$$a^m\\cdot a^n = a^{m+n} \\qquad \\frac{a^m}{a^n} = a^{m-n}$$` },
        { titulo: "Potência de potência e expoentes negativos", gen: 'pot_potencia_negativa',
          explica: `$(a^m)^n$ é $a^m$ repetido $n$ vezes, logo os expoentes multiplicam-se. Um expoente negativo quer dizer "1 sobre": $a^{-k} = \\dfrac{1}{a^k}$ (é o que sai de $a^0/a^k$).<br>$$(a^m)^n = a^{m n} \\qquad a^{-k} = \\frac{1}{a^k}$$` },
        { titulo: "Radicais como potências", gen: 'pot_radicais',
          explica: `Uma raiz é uma potência de expoente fracionário: a raiz quadrada é o expoente $\\tfrac12$ porque $(x^{1/2})^2 = x$. Escrever raízes como potências deixa usar as regras anteriores.<br>$$\\sqrt[k]{x^m} = x^{m/k}$$` },
      ],
    },
    {
      id: 'fatcomum', nome: "Fatorização: fator comum e casos notáveis", area: 'bases', pre: ["pot"], enc: {pot: 0.3}, xp: 10, teste: 0,
      kps: [
        { titulo: "Pôr em evidência", gen: 'fat_fator_comum',
          explica: `Fatorizar é transformar uma <b>soma</b> num <b>produto</b>. Produtos são úteis porque um produto é zero quando um fator é zero e porque se podem cortar fatores em frações.<br>Procura o maior número e a menor potência de $x$ que estão em <b>todos</b> os termos: $6x^2 + 9x = 3x(2x + 3)$.` },
        { titulo: "Diferença de quadrados", gen: 'fat_diferenca_quadrados',
          explica: `Sempre que vires dois quadrados separados por um menos:<br>$$A^2 - B^2 = (A - B)(A + B)$$ Exemplo: $4x^2 - 9 = (2x)^2 - 3^2 = (2x - 3)(2x + 3)$.` },
        { titulo: "Quadrado do binómio", gen: 'fat_quadrado_perfeito',
          explica: `Três termos em que o primeiro e o último são quadrados e o do meio é o dobro do produto:<br>$$A^2 \\pm 2AB + B^2 = (A \\pm B)^2$$ Exemplo: $x^2 + 6x + 9 = (x + 3)^2$ porque $6x = 2\\cdot x\\cdot 3$.` },
      ],
    },
    {
      id: 'eq2', nome: "Equações do 2.º grau", area: 'bases', pre: ["fatcomum"], enc: {fatcomum: 0.4}, xp: 10, teste: 0,
      kps: [
        { titulo: "Equações incompletas", gen: 'eq2_incompleta',
          explica: `Sem termo em $x$: isola-se $x^2$ e há duas raízes, $\\pm$. Sem termo independente: põe-se $x$ em evidência e usa-se a <b>lei do anulamento do produto</b> ($A\\cdot B = 0 \\iff A = 0 \\lor B = 0$). Não divides por $x$, porque perdias a solução $x = 0$.` },
        { titulo: "Fórmula resolvente", gen: 'eq2_completa',
          explica: `Para $ax^2 + bx + c = 0$:<br>$$x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$$ O discriminante $\\Delta = b^2 - 4ac$ diz quantas soluções há: duas ($\\Delta>0$), uma ($\\Delta=0$) ou nenhuma real ($\\Delta<0$). Atalho quando $a = 1$: procura dois números com soma $-b$ e produto $c$.` },
        { titulo: "Coeficiente a diferente de 1", gen: 'eq2_coef_a',
          explica: `O cuidado é o denominador $2a$ e os sinais. Se todos os coeficientes têm um divisor comum, divide primeiro a equação toda por ele: as contas ficam mais pequenas e as soluções não mudam.` },
      ],
    },
    {
      id: 'ineq', nome: "Inequações do 2.º grau e racionais", area: 'bases', pre: ["eq2"], enc: {eq2: 0.6}, xp: 10, teste: 0,
      kps: [
        { titulo: "Inequações do 2.º grau", gen: 'ineq_2grau',
          explica: `Resolver $ax^2+bx+c \\ge 0$ é perguntar <b>onde a parábola está acima do eixo</b>. Calcula as raízes e pensa na concavidade: com $a>0$ o trinómio é negativo <b>entre</b> as raízes e positivo <b>fora</b>; com $a<0$ é ao contrário. Escreve a resposta como intervalo: <code>[1, 4]</code>, <code>]-oo, 2[ U ]3, oo[</code>.` },
        { titulo: "Inequações com frações", gen: 'ineq_racional',
          explica: `Para $\\dfrac{x-a}{x-b} \\ge 0$ faz um <b>quadro de sinal</b>: zeros do numerador e do denominador, sinal de cada fator em cada intervalo, e o sinal da fração é o produto. O zero do denominador nunca entra na solução. <b>Nunca</b> multipliques os dois lados pelo denominador (não sabes o sinal dele).` },
      ],
    },
    {
      id: 'fattrin', nome: "Fatorizar trinómios e polinómios", area: 'bases', pre: ["eq2"], enc: {eq2: 0.8, fatcomum: 0.3}, xp: 10, teste: 0,
      kps: [
        { titulo: "Trinómio a partir das raízes", gen: 'fat_trinomio_monico',
          explica: `Se $r_1$ e $r_2$ são as raízes de $x^2 + bx + c$, então $$x^2 + bx + c = (x - r_1)(x - r_2)$$ Cada raiz $r$ dá um fator $(x - r)$. Atenção ao sinal: a raiz $-4$ dá o fator $(x + 4)$.` },
        { titulo: "Não esquecer o a", gen: 'fat_trinomio_a',
          explica: `Com coeficiente principal $a$: $$ax^2 + bx + c = a(x - r_1)(x - r_2)$$ Sem o $a$ à frente a expressão já não é a mesma. Confirma sempre expandindo de cabeça o primeiro termo.` },
        { titulo: "Regra de Ruffini", gen: 'fat_ruffini',
          explica: `Num polinómio de grau 3 com coeficientes inteiros, as raízes inteiras estão entre os <b>divisores do termo independente</b>. Encontra uma ($P(r) = 0$), divide por $(x - r)$ com a regra de Ruffini e fatoriza o trinómio que sobra.` },
      ],
    },
    {
      id: 'fracalg', nome: "Frações algébricas", area: 'bases', pre: ["fattrin"], enc: {fattrin: 0.8, fatcomum: 0.5}, xp: 10, teste: 0,
      kps: [
        { titulo: "Simplificar com casos notáveis", gen: 'frac_dif_quadrados',
          explica: `Só se cortam <b>fatores</b> (coisas a multiplicar), nunca parcelas. Por isso: primeiro fatoriza, depois corta. $\\dfrac{x^2 - 9}{x - 3} = \\dfrac{(x-3)(x+3)}{x-3} = x + 3$, para $x\\neq 3$.` },
        { titulo: "Simplificar com trinómios", gen: 'frac_trinomio',
          explica: `Calcula as raízes do trinómio do numerador. Se uma delas for a raiz do denominador, há um fator comum para cortar.` },
        { titulo: "Dois trinómios", gen: 'frac_dois_trinomios',
          explica: `Fatoriza os dois e procura o fator que aparece em cima e em baixo. É exatamente o que vais fazer nos limites do tipo $0/0$.` },
      ],
    },
    {
      id: 'logdef', nome: "Logaritmos: definição", area: 'bases', pre: ["pot"], enc: {pot: 0.4}, xp: 8, teste: 0,
      kps: [
        { titulo: "O logaritmo é um expoente", gen: 'log_definicao',
          explica: `$\\log_b a$ responde à pergunta: <b>a que expoente elevo $b$ para obter $a$?</b> $$\\log_b a = y \\iff b^y = a$$ Ex.: $\\log_2 8 = 3$ porque $2^3 = 8$; $\\log_3 \\tfrac19 = -2$ porque $3^{-2} = \\tfrac19$.` },
        { titulo: "ln e a exponencial", gen: 'log_ln_exp',
          explica: `$\\ln$ é o logaritmo de base $e$. Como é a inversa de $e^x$, uma desfaz a outra: $$\\ln(e^a) = a \\qquad e^{\\ln a} = a\\ (a>0)$$` },
        { titulo: "Logaritmo de uma raiz", gen: 'log_raiz',
          explica: `Escreve a raiz como potência da base com expoente fracionário: $\\log_2 \\sqrt[3]{4} = \\log_2 2^{2/3} = \\tfrac23$.` },
      ],
    },
    {
      id: 'logprop', nome: "Propriedades dos logaritmos", area: 'bases', pre: ["logdef"], enc: {logdef: 1}, xp: 10, teste: 0,
      kps: [
        { titulo: "Soma = log do produto", gen: 'logp_soma',
          explica: `Os logaritmos transformam produtos em somas (porque os expoentes somam-se quando se multiplica): $$\\log_b A + \\log_b B = \\log_b (A B)$$` },
        { titulo: "Diferença = log do quociente", gen: 'logp_diferenca',
          explica: `$$\\log_b A - \\log_b B = \\log_b \\frac{A}{B}$$ Junta tudo num só logaritmo e depois usa a definição.` },
        { titulo: "Coeficiente passa a expoente", gen: 'logp_coeficiente',
          explica: `$$n\\log_b A = \\log_b (A^n)$$ Primeiro passa os coeficientes para expoentes, depois junta somas e diferenças.` },
      ],
    },
    {
      id: 'eqexplog', nome: "Equações exponenciais e logarítmicas", area: 'bases', pre: ["logprop", "eq2"], enc: {logdef: 0.7, eq2: 0.5, logprop: 0.3}, xp: 12, teste: 0, dif: 1.2,
      kps: [
        { titulo: "Mesma base dos dois lados", gen: 'eqexp_mesma_base',
          explica: `Se $b^{A} = b^{B}$ então $A = B$ (a exponencial nunca repete valores). Escreve os dois membros como potências da mesma base e iguala os expoentes.` },
        { titulo: "Equação com logaritmo", gen: 'eqlog_definicao',
          explica: `Usa a definição: $\\log_b(A) = k \\iff A = b^k$. No fim confirma o <b>domínio</b>: o argumento de um logaritmo tem de ser positivo.` },
        { titulo: "Mudança de variável", gen: 'eqexp_mudanca',
          explica: `Quando aparecem $e^{2x}$ e $e^x$, chama $t = e^x$ (então $e^{2x} = t^2$). Fica uma equação do 2.º grau em $t$; no fim volta a $x$ com $x = \\ln t$ (só para $t > 0$).` },
      ],
    },
    {
      id: 'trig', nome: "Trigonometria: valores e equações", area: 'bases', pre: [], enc: {}, xp: 10, teste: 0,
      kps: [
        { titulo: "Valores notáveis", gen: 'trig_notaveis',
          explica: `Para $0, \\tfrac{\\pi}{6}, \\tfrac{\\pi}{4}, \\tfrac{\\pi}{3}, \\tfrac{\\pi}{2}$ o seno vale $0, \\tfrac12, \\tfrac{\\sqrt2}{2}, \\tfrac{\\sqrt3}{2}, 1$. O cosseno é a mesma lista <b>ao contrário</b>. A tangente é $\\sin/\\cos$.` },
        { titulo: "Ângulos noutros quadrantes", gen: 'trig_quadrantes',
          explica: `Escreve o ângulo como $\\pi - \\alpha$, $\\pi + \\alpha$ ou $2\\pi - \\alpha$ com $\\alpha$ do 1.º quadrante. O valor é o de $\\alpha$, com o sinal do quadrante: seno positivo em cima, cosseno positivo à direita, tangente positiva no 1.º e 3.º.` },
        { titulo: "Equações trigonométricas simples", gen: 'trig_equacao',
          explica: `Em $[0, 2\\pi[$ há normalmente duas soluções. Seno: $x$ e $\\pi - x$ (simétricos em relação ao eixo vertical). Cosseno: $x$ e $2\\pi - x$ (simétricos em relação ao eixo horizontal).` },
      ],
    },
    {
      id: 'trigrec', nome: "Secante, cossecante e cotangente", area: 'bases', pre: ["trig"], enc: {trig: 0.8}, xp: 10, teste: 0,
      kps: [
        { titulo: "Valores de sec, cosec e cot", gen: 'trig_recip_valores',
          explica: `$$\\sec\\alpha = \\frac{1}{\\cos\\alpha}\\qquad \\operatorname{cosec}\\alpha = \\frac{1}{\\sin\\alpha}\\qquad \\cot\\alpha = \\frac{\\cos\\alpha}{\\sin\\alpha} = \\frac{1}{\\tan\\alpha}$$ Calcula sin e cos do ângulo (tabela e sinal do quadrante) e depois divide.` },
        { titulo: "Fórmula fundamental e quadrantes", gen: 'trig_identidade',
          explica: `Sabendo uma razão e o quadrante, tiras as outras com $\\sin^2\\alpha + \\cos^2\\alpha = 1$ (ou $1 + \\tan^2\\alpha = \\sec^2\\alpha$). A raiz dá $\\pm$: o <b>quadrante decide o sinal</b>. É exatamente o raciocínio de $\\sin(\\arccos a)$ nas funções inversas.` },
        { titulo: "Contradomínio de a + b·sin(cx)", gen: 'trig_contradominio',
          explica: `$-1 \\le \\sin(\\ldots) \\le 1$. Multiplicar por $b$ estica (e se $b<0$ vira ao contrário), somar $a$ sobe ou desce. O $c$ dentro só muda o período, não o contradomínio. Ex.: $1 + 3\\sin(2x)$ tem contradomínio $[-2, 4]$.` },
      ],
    },
    // ------------------------------------------------------------ CAP. 1 — FUNÇÕES (1.º teste)
    {
      id: 'dominio', nome: "Domínio de funções", area: 'funcoes', pre: ["ineq", "logdef"], enc: {ineq: 0.8, eq2: 0.4}, xp: 10, teste: 1,
      kps: [
        { titulo: "Funções racionais", gen: 'dom_racional',
          explica: `O domínio é o conjunto de valores de $x$ onde a expressão faz sentido. Numa fração: <b>denominador ≠ 0</b>. Calcula os zeros do denominador e tira-os: $D_f = \\mathbb{R}\\setminus\\{a, b\\}$ (escreve <code>R\\{a; b}</code>).` },
        { titulo: "Com raízes", gen: 'dom_raiz',
          explica: `Raiz de índice par: o que está dentro tem de ser <b>≥ 0</b>. Se a raiz estiver no denominador passa a ser <b>> 0</b>. Junta (∧) todas as condições: o domínio é a interseção.` },
        { titulo: "Com logaritmos", gen: 'dom_log',
          explica: `Logaritmo: o argumento tem de ser <b>> 0</b> (estritamente). Normalmente aparece uma inequação do 2.º grau ou com frações: resolve-a com o quadro de sinal.` },
      ],
    },
    {
      id: 'invval', nome: "Trigonométricas inversas: valores", area: 'funcoes', pre: ["trigrec"], enc: {trig: 0.6, trigrec: 0.5}, xp: 10, teste: 1,
      kps: [
        { titulo: "arcsin, arccos, arctan, arccot", gen: 'inv_valores',
          explica: `A inversa devolve um <b>ângulo da restrição principal</b>: $$\\arcsin: [-1,1]\\to\\left[-\\tfrac{\\pi}{2},\\tfrac{\\pi}{2}\\right]\\quad \\arccos: [-1,1]\\to[0,\\pi]$$ $$\\arctan: \\mathbb{R}\\to\\left]-\\tfrac{\\pi}{2},\\tfrac{\\pi}{2}\\right[\\quad \\operatorname{arccot}: \\mathbb{R}\\to\\,]0,\\pi[$$ Ex.: $\\arccos(-\\tfrac{\\sqrt2}{2}) = \\tfrac{3\\pi}{4}$ (2.º quadrante, porque o arccos nunca dá negativos).` },
        { titulo: "Compostas: sin(arccos a), sec(arctan a)…", gen: 'inv_composta',
          explica: `Chama $\\theta$ ao ângulo de dentro: $\\theta = \\arccos a \\Rightarrow \\cos\\theta = a$, $\\theta\\in[0,\\pi]$. Agora queres $\\sin\\theta$: pela fórmula fundamental $\\sin\\theta = \\pm\\sqrt{1-a^2}$, e o intervalo diz o sinal. Também podes desenhar um triângulo retângulo com os lados que $a$ indica.` },
      ],
    },
    {
      id: 'invdom', nome: "Domínio e contradomínio das inversas", area: 'funcoes', pre: ["invval", "ineq"], enc: {invval: 0.5}, xp: 12, teste: 1,
      kps: [
        { titulo: "Domínio de a·arcsin(bx + c) + d", gen: 'inv_dominio',
          explica: `arcsin e arccos só aceitam valores entre $-1$ e $1$: $$-1 \\le bx + c \\le 1$$ Resolve a dupla inequação (se dividires por um negativo, as desigualdades trocam). arctan e arccot têm domínio $\\mathbb{R}$.` },
        { titulo: "Contradomínio", gen: 'inv_contradominio',
          explica: `Parte do contradomínio da função base (a restrição principal) e aplica as transformações: multiplicar por $a$ (estica; se $a<0$ troca os extremos), somar $d$ (desloca). O $bx + c$ de dentro <b>não</b> mexe no contradomínio. arctan e arccot ficam com extremos <b>abertos</b>.` },
      ],
    },
    {
      id: 'inveq', nome: "Equações com trigonométricas inversas", area: 'funcoes', pre: ["invdom"], enc: {invval: 0.7, invdom: 0.3}, xp: 10, teste: 1,
      kps: [
        { titulo: "Isolar e aplicar a função direta", gen: 'inv_equacao',
          explica: `Isola a inversa: $\\arcsin(bx+c) = \\theta$. Confirma que $\\theta$ está na restrição principal (senão a equação é impossível!). Depois aplica a função direta: $bx + c = \\sin\\theta$, e resolve em $x$.` },
      ],
    },
    {
      id: 'invfun', nome: "Função inversa: expressão", area: 'funcoes', pre: ["invdom"], enc: {invdom: 0.5, invval: 0.3}, xp: 10, teste: 1,
      kps: [
        { titulo: "Caracterizar a inversa", gen: 'inv_expressao',
          explica: `Escreve $y = f(x)$ e isola $x$: passa as constantes, divide pelo coeficiente e aplica a função "contrária" (sin desfaz arcsin, tan desfaz arctan…). No fim troca o nome: $f^{-1}(x) = \\ldots$. Caracterizar a inversa = expressão + domínio ($D_{f^{-1}} = D'_f$) + contradomínio ($D'_{f^{-1}} = D_f$).` },
      ],
    },
    {
      id: 'param', nome: "Curvas paramétricas", area: 'funcoes', pre: ["trig"], enc: {trig: 0.5}, xp: 10, teste: 1,
      kps: [
        { titulo: "Pontos a partir do parâmetro", gen: 'param_ponto',
          explica: `Numa curva paramétrica, $x$ e $y$ dependem de um parâmetro $t$: $(x(t), y(t))$. Cada valor de $t$ dá um ponto: substitui nas duas equações. Escreve a resposta como <code>(x, y)</code>.` },
        { titulo: "Equação cartesiana", gen: 'param_cartesiana',
          explica: `Elimina o parâmetro: isola $t$ numa das equações e substitui na outra. Fica uma relação só entre $x$ e $y$. Ex.: $x = e^{-2t}$, $y = t - 1$: $t = -\\tfrac{\\ln x}{2}$, logo $y = -1 - \\tfrac{\\ln x}{2}$.` },
        { titulo: "Circunferência e elipse", gen: 'param_centro',
          explica: `$x = a + r\\cos t,\\ y = b + r\\sin t$ é a circunferência de centro $(a, b)$ e raio $r$ (com raios diferentes em x e y é uma elipse). Isola $\\cos t$ e $\\sin t$ e usa $\\cos^2 t + \\sin^2 t = 1$.` },
      ],
    },
    // ------------------------------------------------------------ CAP. 1 — COMPLEMENTOS DE CÁLCULO DIFERENCIAL (1.º teste)
    {
      id: 'derpot', nome: "Derivadas de potências e polinómios", area: 'derivadas', pre: ["pot"], enc: {pot: 0.5}, xp: 10, teste: 1,
      kps: [
        { titulo: "Regra da potência", gen: 'der_polinomio',
          explica: `A derivada mede a <b>taxa de variação</b> (o declive da tangente). Para potências: $$(x^n)' = n\\,x^{n-1}$$ Constantes saem para fora e a derivada de uma soma é a soma das derivadas.` },
        { titulo: "Raízes e expoentes negativos", gen: 'der_potencias_reais',
          explica: `A regra funciona com qualquer expoente real. Escreve primeiro como potência: $\\sqrt x = x^{1/2} \\Rightarrow \\tfrac12 x^{-1/2}$; $\\tfrac1{x^2} = x^{-2}\\Rightarrow -2x^{-3}$.` },
        { titulo: "Tudo junto", gen: 'der_soma_mista',
          explica: `Reescreve cada termo como $c\\,x^n$ e deriva termo a termo. No fim podes voltar a escrever com raízes e frações.` },
      ],
    },
    {
      id: 'derelem', nome: "Derivadas de eˣ, ln e trigonométricas", area: 'derivadas', pre: ["derpot", "logdef", "trig"], enc: {derpot: 0.7}, xp: 10, teste: 1,
      kps: [
        { titulo: "eˣ e ln x", gen: 'der_exp_ln',
          explica: `$$(e^x)' = e^x \\qquad (\\ln x)' = \\frac1x$$ A exponencial é a única função (a menos de constante) igual à sua derivada.` },
        { titulo: "Seno, cosseno e tangente", gen: 'der_trig',
          explica: `$$(\\sin x)' = \\cos x \\quad (\\cos x)' = -\\sin x \\quad (\\tan x)' = \\frac{1}{\\cos^2 x} = 1 + \\tan^2 x$$ O menos aparece só na derivada do cosseno.` },
        { titulo: "Misturas", gen: 'der_elem_mista',
          explica: `Soma de funções elementares: deriva cada termo com a sua regra.` },
      ],
    },
    {
      id: 'derrec', nome: "Derivadas de sec, cosec, cot, aˣ e logₐ", area: 'derivadas', pre: ["derelem", "trigrec"], enc: {derelem: 0.8}, xp: 10, teste: 1,
      kps: [
        { titulo: "sec, cosec e cot", gen: 'der_trig_recip',
          explica: `$$(\\sec u)' = u'\\sec u\\tan u\\quad (\\operatorname{cosec} u)' = -u'\\operatorname{cosec} u\\cot u\\quad (\\cot u)' = -u'\\operatorname{cosec}^2 u$$ Estão no formulário; o trabalho é não esquecer o $u'$ (regra da cadeia).` },
        { titulo: "aˣ e logₐ x", gen: 'der_exp_base',
          explica: `$$(a^u)' = u'\\,a^u\\ln a \\qquad (\\log_a u)' = \\frac{u'}{u\\ln a}$$ É a mesma ideia de $e^x$ e $\\ln x$, com um $\\ln a$ a mais.` },
      ],
    },
    {
      id: 'derprod', nome: "Regra do produto", area: 'derivadas', pre: ["derelem"], enc: {derelem: 1, derpot: 0.5}, xp: 10, teste: 1, par: ["derquoc"],
      kps: [
        { titulo: "Polinómio × exponencial", gen: 'der_produto_exp',
          explica: `$$(f g)' = f'g + f g'$$ A derivada de um produto <b>não</b> é o produto das derivadas. Deriva um de cada vez, mantendo o outro.` },
        { titulo: "Polinómio × trigonométrica", gen: 'der_produto_trig',
          explica: `Mesmo esquema: $(x^2\\sin x)' = 2x\\sin x + x^2\\cos x$.` },
        { titulo: "Com logaritmo", gen: 'der_produto_ln',
          explica: `$(x\\ln x)' = 1\\cdot\\ln x + x\\cdot\\tfrac1x = \\ln x + 1$. Simplifica no fim.` },
      ],
    },
    {
      id: 'derquoc', nome: "Regra do quociente", area: 'derivadas', pre: ["derelem"], enc: {derelem: 1, derpot: 0.5}, xp: 12, teste: 1, par: ["derprod"],
      kps: [
        { titulo: "Quociente de funções do 1.º grau", gen: 'der_quociente_linear',
          explica: `$$\\left(\\frac fg\\right)' = \\frac{f'g - f g'}{g^2}$$ Ordem importa por causa do menos: "derivada de cima vezes baixo, menos cima vezes derivada de baixo".` },
        { titulo: "Trigonométrica sobre potência", gen: 'der_quociente_trig',
          explica: `Aplica a fórmula com cuidado nos sinais. Alternativa: escreve $\\dfrac{\\sin x}{x^2} = \\sin x\\cdot x^{-2}$ e usa a regra do produto.` },
        { titulo: "Exponencial sobre polinómio", gen: 'der_quociente_exp',
          explica: `O denominador fica ao quadrado e normalmente não se expande. Simplifica o numerador pondo $e^x$ em evidência.` },
      ],
    },
    {
      id: 'dercad', nome: "Regra da cadeia", area: 'derivadas', pre: ["derelem"], enc: {derelem: 1, derpot: 0.5}, xp: 12, teste: 1, dif: 1.2,
      kps: [
        { titulo: "Potência de uma função", gen: 'der_cadeia_potencia',
          explica: `Para funções compostas $f(g(x))$: deriva a de fora (mantendo a de dentro) e multiplica pela derivada da de dentro. $$\\big(f(g(x))\\big)' = f'(g(x))\\cdot g'(x)$$ Ex.: $((3x+1)^5)' = 5(3x+1)^4\\cdot 3$.` },
        { titulo: "sen, cos, exp de uma função", gen: 'der_cadeia_trig_exp',
          explica: `$(e^{u})' = e^{u}\\,u'$, $(\\sin u)' = \\cos u\\,u'$, $(\\cos u)' = -\\sin u\\,u'$. Não te esqueças do "$\\cdot u'$" no fim.` },
        { titulo: "ln e raiz de uma função", gen: 'der_cadeia_ln_raiz',
          explica: `$$(\\ln u)' = \\frac{u'}{u} \\qquad (\\sqrt u)' = \\frac{u'}{2\\sqrt u}$$` },
      ],
    },
    {
      id: 'derarc', nome: "Derivadas das trigonométricas inversas", area: 'derivadas', pre: ["dercad", "invval"], enc: {dercad: 0.7, derelem: 0.4}, xp: 12, teste: 1,
      kps: [
        { titulo: "arcsin, arccos, arctan, arccot de bx + c", gen: 'der_arc_simples',
          explica: `$$(\\arcsin u)' = \\frac{u'}{\\sqrt{1-u^2}}\\quad (\\arccos u)' = -\\frac{u'}{\\sqrt{1-u^2}}\\quad (\\arctan u)' = \\frac{u'}{1+u^2}\\quad (\\operatorname{arccot} u)' = -\\frac{u'}{1+u^2}$$ As "co" (arccos, arccot) levam o sinal menos.` },
        { titulo: "Com u composto", gen: 'der_arc_composta',
          explica: `Identifica o $u$ (o que está dentro) e calcula $u'$ à parte. Ex.: $(\\arctan x^2)' = \\dfrac{2x}{1+x^4}$; $(\\operatorname{arccot} e^x)' = -\\dfrac{e^x}{1+e^{2x}}$.` },
      ],
    },
    {
      id: 'tang', nome: "Reta tangente e reta normal", area: 'derivadas', pre: ["dercad", "derarc"], enc: {derpot: 1, derelem: 0.5, dercad: 0.2}, xp: 12, teste: 1,
      kps: [
        { titulo: "Tangente a um polinómio", gen: 'tang_polinomio',
          explica: `A reta tangente em $x = a$ passa em $(a, f(a))$ e tem declive $f'(a)$: $$y - f(a) = f'(a)\\,(x - a)$$ Responde na forma $y = mx + b$.` },
        { titulo: "Tangente a exponenciais e logaritmos", gen: 'tang_transcendente',
          explica: `Mesmos três passos: calcula $f(a)$, calcula $f'(a)$, escreve a reta. Lembra-te que $e^0 = 1$ e $\\ln 1 = 0$.` },
        { titulo: "Com trigonométricas inversas (tipo teste)", gen: 'tang_arc',
          explica: `Igual: $f(a)$, $f'(a)$ e a reta $y - f(a) = f'(a)(x - a)$. Aqui $f'$ usa as derivadas de arcsin, arccos, arctan, arccot. Às vezes o ponto vem escondido numa equação (resolve-a primeiro).` },
        { titulo: "Reta normal", gen: 'tang_normal',
          explica: `A normal é perpendicular à tangente: declive $m_n = -\\dfrac{1}{f'(a)}$. Equação: $y - f(a) = -\\dfrac{1}{f'(a)}(x - a)$.` },
      ],
    },
    {
      id: 'difer', nome: "Diferencial e aproximações", area: 'derivadas', pre: ["dercad", "derarc"], enc: {derpot: 0.5, derelem: 0.5, derarc: 0.3}, xp: 12, teste: 1,
      kps: [
        { titulo: "Valores aproximados", gen: 'dif_aprox',
          explica: `Perto de um ponto $a$ que conheces, a função é quase a reta tangente: $$f(a + dx) \\approx f(a) + f'(a)\\,dx$$ Ex.: $\\sqrt{4.2}$: $f = \\sqrt x$, $a = 4$, $dx = 0.2$, $\\sqrt{4.2}\\approx 2 + \\tfrac{1}{4}\\cdot 0.2 = 2.05$.` },
        { titulo: "Erros e variações (dA, dV)", gen: 'dif_aplicacao',
          explica: `A diferencial $dy = f'(x)\\,dx$ estima a variação de $y$ quando $x$ varia $dx$ (erro de medição, dilatação…). Ex.: $A = \\pi r^2 \\Rightarrow dA = 2\\pi r\\,dr$.` },
      ],
    },
    {
      id: 'dercomp', nome: "Derivada da função composta (dy/dt)", area: 'derivadas', pre: ["dercad", "derarc"], enc: {dercad: 0.6, derarc: 0.4, derelem: 0.4}, xp: 12, teste: 1,
      kps: [
        { titulo: "Com tabela de valores", gen: 'cad_tabela',
          explica: `$h(x) = f(g(x)) \\Rightarrow h'(a) = f'(g(a))\\cdot g'(a)$. O erro clássico é calcular $f'$ em $a$: é em $g(a)$.` },
        { titulo: "Cadeia de variáveis", gen: 'cad_dt',
          explica: `Se $y$ depende de $x$ e $x$ depende de $t$: $$\\frac{dy}{dt} = \\frac{dy}{dx}\\cdot\\frac{dx}{dt}$$ Para um valor de $t$: calcula primeiro o $x$ correspondente; $\\frac{dy}{dx}$ avalia-se nesse $x$ e $\\frac{dx}{dt}$ nesse $t$. Com mais variáveis ($t$ depende de $z$) junta mais um fator.` },
      ],
    },
    {
      id: 'derinv', nome: "Derivada da função inversa", area: 'derivadas', pre: ["dercad", "invfun"], enc: {dercad: 0.4, derelem: 0.4}, xp: 12, teste: 1, dif: 1.2,
      kps: [
        { titulo: "(f⁻¹)'(b) num ponto", gen: 'der_inversa_ponto',
          explica: `$$\\left(f^{-1}\\right)'(b) = \\frac{1}{f'(a)} \\quad\\text{com } f(a) = b$$ O ponto $(a, b)$ do gráfico de $f$ corresponde a $(b, a)$ na inversa, e os declives são inversos. Primeiro descobre o $a$ (muitas vezes é dado: "sabe-se que f(1) = 3").` },
        { titulo: "(f⁻¹(y))' em função de y", gen: 'der_inversa_expr',
          explica: `$\\left(f^{-1}(y)\\right)' = \\dfrac{1}{f'(x)}$ escrito em função de $y$. Na prática: isola $x = f^{-1}(y)$ e deriva em ordem a $y$, ou calcula $1/f'(x)$ e troca $x$ por $f^{-1}(y)$. Ex.: $y = \\arcsin(5x)$: $x = \\tfrac{\\sin y}{5}$, $(f^{-1})'(y) = \\tfrac{\\cos y}{5}$.` },
      ],
    },
    {
      id: 'derpar', nome: "Derivada de curvas paramétricas", area: 'derivadas', pre: ["param", "dercad"], enc: {param: 0.5, dercad: 0.5, derelem: 0.5}, xp: 10, teste: 1,
      kps: [
        { titulo: "Declive da tangente dy/dx", gen: 'der_param',
          explica: `$$\\frac{dy}{dx} = \\frac{dy/dt}{dx/dt} = \\frac{y'(t)}{x'(t)}$$ Deriva cada coordenada em ordem a $t$, divide e substitui o valor de $t$. O ponto de tangência é $(x(t_0), y(t_0))$.` },
      ],
    },
    // ------------------------------------------------------------ CAP. 2 — PRIMITIVAS (1.º e 2.º testes)
    {
      id: 'primimed', nome: "Primitivas imediatas", area: 'primitivas', pre: ["derelem"], enc: {derelem: 0.3}, xp: 10, teste: 1,
      kps: [
        { titulo: "Polinómios", gen: 'prim_polinomio',
          explica: `Primitivar é derivar ao contrário: procuras $F$ tal que $F' = f$. $$\\int x^n\\,dx = \\frac{x^{n+1}}{n+1} + C\\quad(n\\neq-1)$$ Confirma sempre derivando a tua resposta.` },
        { titulo: "1/x, eˣ, sen e cos", gen: 'prim_elementares',
          explica: `$$\\int\\frac1x\\,dx = \\ln|x| + C\\quad \\int e^x dx = e^x + C\\quad \\int\\cos x\\,dx = \\sin x + C\\quad \\int\\sin x\\,dx = -\\cos x + C$$` },
        { titulo: "Raízes, 1/x² e 1/(1+x²)", gen: 'prim_potencias_reais',
          explica: `Escreve raízes e frações como potências e usa a regra da potência. Mais uma a saber de cor: $\\displaystyle\\int\\frac{1}{1+x^2}dx = \\arctan x + C$.` },
      ],
    },
    {
      id: 'primcomp', nome: "Primitivas imediatas de compostas (u'·f(u))", area: 'primitivas', pre: ["primimed", "dercad"], enc: {primimed: 1, dercad: 0.3}, xp: 12, teste: 1, dif: 1.2,
      kps: [
        { titulo: "Função de ax + b", gen: 'psub_linear',
          explica: `Se lá dentro está $ax + b$, primitiva como se fosse $x$ e <b>divide por $a$</b> (é a regra da cadeia ao contrário): $\\int\\cos(3x+1)dx = \\tfrac13\\sin(3x+1) + C$.` },
        { titulo: "Procurar u e u'", gen: 'psub_composta',
          explica: `Procura uma função $u$ cuja derivada $u'$ também aparece (a menos de uma constante). Com $u = x^2$, $u' = 2x$: $\\int x e^{x^2}dx = \\tfrac12 e^{x^2} + C$. Nos testes isto chama-se "sem efetuar substituição".` },
        { titulo: "u'/u e uⁿ·u'", gen: 'psub_derivada_sobre_funcao',
          explica: `$$\\int\\frac{u'}{u}dx = \\ln|u| + C \\qquad \\int u^n u'\\,dx = \\frac{u^{n+1}}{n+1} + C$$ Ex.: $\\tan x = -\\dfrac{(\\cos x)'}{\\cos x}$, logo $\\int\\tan x\\,dx = -\\ln|\\cos x| + C$.` },
        { titulo: "Tipo teste", gen: 'pcomp_exame',
          explica: `Exercícios como os do 1.º teste: $\\int\\frac{x^2}{\\sqrt[3]{2+x^3}}dx$, $\\int\\frac{\\cos(\\ln x)}{x}dx$, $\\int e^{\\cos^2 x}\\sin 2x\\,dx$. Pergunta sempre: <b>qual é o u, e onde está o u'?</b>` },
      ],
    },
    {
      id: 'primarc', nome: "Primitivas que dão arctan e arcsin", area: 'primitivas', pre: ["primcomp", "derarc"], enc: {primcomp: 0.6, derarc: 0.3}, xp: 10, teste: 1,
      kps: [
        { titulo: "u'/(1 + u²) → arctan", gen: 'parc_tan',
          explica: `$$\\int\\frac{u'}{1+u^2}dx = \\arctan u + C$$ Ex.: $\\int\\frac{3}{1+9x^2}dx$: $u = 3x$, $u' = 3$, dá $\\arctan(3x) + C$. Com $\\frac{1}{a^2+x^2}$ põe $a^2$ em evidência.` },
        { titulo: "u'/√(1 − u²) → arcsin", gen: 'parc_sin',
          explica: `$$\\int\\frac{u'}{\\sqrt{1-u^2}}dx = \\arcsin u + C$$ Ex.: $\\int\\frac{x}{\\sqrt{1-x^4}}dx$: $u = x^2$, $u' = 2x$, dá $\\tfrac12\\arcsin(x^2) + C$.` },
        { titulo: "Misturas", gen: 'parc_mistura',
          explica: `Separa em parcelas. $\\frac{\\arctan x}{1+x^2}$ é $u\\cdot u'$ com $u = \\arctan x$ (dá $\\frac{\\arctan^2 x}{2}$); $\\frac{1}{1+x^2}$ dá $\\arctan x$.` },
      ],
    },
    {
      id: 'pvi', nome: "Problemas de valor inicial", area: 'primitivas', pre: ["primcomp"], enc: {primcomp: 0.6, primimed: 0.6}, xp: 8, teste: 1,
      kps: [
        { titulo: "g' e um ponto → g", gen: 'pvi',
          explica: `Primitiva $g'$ (com $+C$) e usa a condição $g(x_0) = y_0$ para descobrir o $C$. A resposta é uma função concreta, sem constante. Ex.: $g'(x) = \\frac{1}{\\sqrt{x+1}}$, $g(0) = 3$: $g = 2\\sqrt{x+1} + C$, $2 + C = 3$, $g(x) = 1 + 2\\sqrt{x+1}$.` },
      ],
    },
    {
      id: 'primtrig', nome: "Primitivas trigonométricas", area: 'primitivas', pre: ["primcomp", "trigrec"], enc: {primcomp: 0.6, primimed: 0.5}, xp: 12, teste: 1, dif: 1.3,
      kps: [
        { titulo: "Potências pares: sin² e cos²", gen: 'ptrig_quadrado',
          explica: `Expoente par → baixar o grau com as fórmulas (formulário): $$\\sin^2 u = \\frac{1-\\cos 2u}{2}\\qquad \\cos^2 u = \\frac{1+\\cos 2u}{2}$$ Depois primitiva termo a termo.` },
        { titulo: "Potências ímpares", gen: 'ptrig_impar',
          explica: `Expoente ímpar → separar um fator: $\\sin^3 x = \\sin x\\cdot\\sin^2 x = \\sin x\\,(1 - \\cos^2 x)$. O $\\sin x$ que ficou é o $u'$ de $u = \\cos x$, e tudo vira $u^n u'$.` },
        { titulo: "tan², cot², tan³ e truques", gen: 'ptrig_tan',
          explica: `$\\tan^2 = \\sec^2 - 1$ e $\\cot^2 = \\operatorname{cosec}^2 - 1$ (formulário). $\\tan^3 x = \\tan x(\\sec^2 x - 1)$. Às vezes basta simplificar: $\\sin 2x\\operatorname{cosec}^2 x = \\frac{2\\sin x\\cos x}{\\sin^2 x} = 2\\cot x$.` },
      ],
    },
    {
      id: 'primfrac1', nome: "Frações racionais: raízes simples", area: 'primitivas', pre: ["primcomp", "fracalg", "fattrin"], enc: {primcomp: 0.4, fattrin: 0.6, logprop: 0.2}, xp: 12, teste: 1, dif: 1.3, par: ["primfrac2"],
      kps: [
        { titulo: "Calcular as constantes A e B", gen: 'pfrac_coef',
          explica: `Fatoriza o denominador e escreve $\\frac{px+q}{(x-a)(x-b)} = \\frac{A}{x-a} + \\frac{B}{x-b}$. Multiplica tudo pelo denominador e substitui $x = a$ (some o B) e $x = b$ (some o A).` },
        { titulo: "1/((x − a)(x − b))", gen: 'pfrac_simples',
          explica: `Depois de decompor, cada parcela $\\frac{A}{x-a}$ primitiva-se em $A\\ln|x-a|$.` },
        { titulo: "Numerador do 1.º grau", gen: 'pfrac_numerador',
          explica: `Mesmo método. No fim podes juntar logaritmos, mas não é obrigatório.` },
      ],
    },
    {
      id: 'primfrac2', nome: "Frações racionais: raízes duplas, 2.º grau e divisão", area: 'primitivas', pre: ["primfrac1", "primarc"], enc: {primfrac1: 0.8, primarc: 0.4}, xp: 14, teste: 1, dif: 1.5, par: ["primfrac1"],
      kps: [
        { titulo: "Raízes duplas", gen: 'pfrac_repetido',
          explica: `Um fator $(x-a)^2$ dá <b>dois</b> termos: $\\frac{A}{x-a} + \\frac{B}{(x-a)^2}$. E $x^2$ conta como $(x-0)^2$: $\\frac{A}{x} + \\frac{B}{x^2}$. $\\int\\frac{B}{(x-a)^2}dx = -\\frac{B}{x-a}$.` },
        { titulo: "Fatores do 2.º grau sem raízes", gen: 'pfrac_irredutivel',
          explica: `Um fator como $x^2 + 9$ leva numerador $Bx + C$: $\\frac{A}{x} + \\frac{Bx + C}{x^2+9}$. A parte $\\frac{Bx}{x^2+9}$ dá logaritmo e $\\frac{C}{x^2+9}$ dá arctan. (É a pergunta de escolha múltipla dos testes: qual é a forma da decomposição.)` },
        { titulo: "Fração imprópria: dividir primeiro", gen: 'pfrac_divisao',
          explica: `Se o grau de cima é ≥ ao grau de baixo, faz a <b>divisão de polinómios</b>: $\\frac{N}{D} = Q + \\frac{R}{D}$. Primitiva o quociente $Q$ e decompõe $\\frac{R}{D}$. Ex. do teste: $\\frac{x^3+1}{x^2+x}$.` },
      ],
    },
    {
      id: 'primsub', nome: "Primitivação por substituição", area: 'primitivas', pre: ["primcomp", "primarc"], enc: {primcomp: 0.5, primarc: 0.3}, xp: 12, teste: 2, dif: 1.3,
      kps: [
        { titulo: "Com a substituição dada", gen: 'psub_dada',
          explica: `Faz a substituição <b>completa</b>: troca $x$, troca $dx$ (deriva a relação: $x = \\ln t \\Rightarrow dx = \\frac{dt}{t}$) e simplifica. Tem de ficar uma primitiva imediata na nova variável. No fim volta a $x$.` },
      ],
    },
    {
      id: 'primpartes', nome: "Primitivação por partes", area: 'primitivas', pre: ["primcomp", "derprod"], enc: {primimed: 1, primcomp: 0.4, derprod: 0.3}, xp: 12, teste: 2, dif: 1.3, par: ["primsub"],
      kps: [
        { titulo: "x · exponencial", gen: 'ppartes_exp',
          explica: `$$\\int u\\,dv = u\\,v - \\int v\\,du$$ Escolhe para $u$ a função que fica mais simples ao derivar (regra LIATE: Logaritmo, Inversa trig., Algébrica, Trig., Exponencial). Com $x e^{x}$: $u = x$, $dv = e^x dx$.` },
        { titulo: "x · seno / cosseno", gen: 'ppartes_trig',
          explica: `$u = x$ (desaparece ao derivar) e $dv = \\sin(ax)\\,dx$. Cuidado com os sinais e o $\\tfrac1a$.` },
        { titulo: "Com logaritmo", gen: 'ppartes_ln',
          explica: `O logaritmo é sempre o $u$ (não tem primitiva imediata, mas a derivada é simples). Até $\\int\\ln x\\,dx$ sai por partes com $dv = 1\\,dx$.` },
        { titulo: "arctan, arcsin, ln e cíclicas", gen: 'ppartes_arc',
          explica: `$\\int\\arctan x\\,dx$: $u = \\arctan x$, $v' = 1$. As trigonométricas inversas e o ln são sempre o $u$. Cíclicas ($e^x\\sin x$): aplica partes duas vezes e resolve a equação em $I$.` },
      ],
    },
    // ------------------------------------------------------------ CAP. 2 — INTEGRAL DEFINIDO E ÁREAS (2.º teste)
    {
      id: 'intdef', nome: "Integral definido", area: 'integrais', pre: ["primcomp"], enc: {primimed: 1, primcomp: 0.3}, xp: 10, teste: 2,
      kps: [
        { titulo: "Fórmula de Barrow", gen: 'idef_polinomio',
          explica: `$$\\int_a^b f(x)\\,dx = F(b) - F(a)$$ em que $F$ é uma primitiva de $f$. Não precisas do $+C$ (cancela-se).` },
        { titulo: "Com funções elementares", gen: 'idef_elementares',
          explica: `Mesma fórmula. Valores úteis: $\\ln 1 = 0$, $\\ln e = 1$, $e^0 = 1$, $\\sin 0 = 0$, $\\cos\\tfrac\\pi2 = 0$.` },
        { titulo: "Funções pares e ímpares", gen: 'idef_paridade',
          explica: `Num intervalo simétrico $[-a, a]$: se $f$ é <b>ímpar</b>, $\\int_{-a}^a f = 0$; se é <b>par</b>, $\\int_{-a}^a f = 2\\int_0^a f$. (Propriedades 5 e 6 da sebenta.)` },
      ],
    },
    {
      id: 'intdefsub', nome: "Integral definido: substituição e partes", area: 'integrais', pre: ["intdef", "primsub", "primpartes"], enc: {intdef: 1, primsub: 0.5, primpartes: 0.5}, xp: 12, teste: 2, dif: 1.2,
      kps: [
        { titulo: "Substituição com mudança de limites", gen: 'idef_subst_dada',
          explica: `Com a substituição, <b>muda também os limites</b>: se $t = \\sqrt{2x+1}$, então $x = 0 \\to t = 1$ e $x = 4 \\to t = 3$. Assim não precisas de voltar a $x$.` },
        { titulo: "Substituição tipo u'·f(u)", gen: 'idef_substituicao',
          explica: `Se for uma primitiva imediata de composta, primitiva em $x$ e aplica Barrow diretamente.` },
        { titulo: "Por partes", gen: 'idef_partes',
          explica: `$$\\int_a^b u\\,v'\\,dx = \\big[u\\,v\\big]_a^b - \\int_a^b u'\\,v\\,dx$$ A parte $[uv]_a^b$ já se calcula com os limites.` },
      ],
    },
    {
      id: 'area', nome: "Áreas", area: 'integrais', pre: ["intdef", "eq2", "primarc"], enc: {intdef: 1, eq2: 0.5, primimed: 0.5, primarc: 0.3}, xp: 12, teste: 2,
      kps: [
        { titulo: "Área sob uma curva positiva", gen: 'area_sob_curva',
          explica: `Se $f(x)\\ge0$ em $[a,b]$, a área entre o gráfico e o eixo $Ox$ é $\\int_a^b f(x)\\,dx$. Se $f$ for negativa, a área é o integral de $-f$.` },
        { titulo: "Área entre duas curvas", gen: 'area_entre_curvas',
          explica: `1) Encontra as interseções (iguala as funções). 2) Vê qual está por cima (testa um ponto). 3) $$A = \\int_a^b \\big(\\text{cima} - \\text{baixo}\\big)\\,dx$$` },
        { titulo: "Com arctan", gen: 'area_arctan',
          explica: `Curvas como $y = \\frac{1}{1+(x-1)^2}$ aparecem nos testes: a primitiva é $\\arctan(x-1)$.` },
        { titulo: "Integrar em ordem a y", gen: 'area_em_y',
          explica: `Se as curvas estão escritas como $x = g(y)$ (parábolas "deitadas" como $x = y^2$), integra em $y$: $A = \\int_c^d (\\text{direita} - \\text{esquerda})\\,dy$. Nos testes pedem muitas vezes só a <b>expressão integral</b>: decide primeiro se cortas em fatias verticais ou horizontais.` },
      ],
    },
    // ------------------------------------------------------------ CAP. 3 — SÉRIES (2.º teste)
    {
      id: 'limsuc', nome: "Limites de sucessões", area: 'series', pre: ["pot", "logdef"], enc: {pot: 0.3}, xp: 10, teste: 2,
      kps: [
        { titulo: "Frações de polinómios em n", gen: 'limsuc_racional',
          explica: `Quando $n\\to\\infty$ só contam os termos de maior grau: $\\frac{3n^2 + n}{2n^2 - 1}\\to\\frac32$. Grau de cima menor → 0; maior → ±∞.` },
        { titulo: "Exponenciais", gen: 'limsuc_exponencial',
          explica: `Põe em evidência a exponencial de <b>maior base</b>; as outras ficam $(\\tfrac{b}{a})^n \\to 0$ quando $|b/a| < 1$.` },
        { titulo: "Limites conhecidos e L'Hôpital", gen: 'limsuc_notavel',
          explica: `$\\left(1 + \\frac{k}{n}\\right)^n \\to e^k$, $\\sqrt[n]{n}\\to 1$, $\\frac{\\ln n}{n}\\to 0$, $\\frac{n^p}{e^n}\\to 0$, $\\frac{n!}{n^n}\\to 0$. Com $\\frac{\\infty}{\\infty}$ podes usar L'Hôpital (derivas em cima e em baixo).` },
      ],
    },
    {
      id: 'serpar', nome: "Séries e somas parciais", area: 'series', pre: ["limsuc"], enc: {limsuc: 0.6}, xp: 10, teste: 2,
      kps: [
        { titulo: "Soma = limite das somas parciais", gen: 'ser_parcial_soma',
          explica: `$S_n = a_1 + a_2 + \\dots + a_n$. A série é <b>convergente</b> se $\\lim S_n$ existe e é finito (e esse limite é a soma); caso contrário é <b>divergente</b>.` },
        { titulo: "Termo geral a partir de Sₙ", gen: 'ser_parcial_termo',
          explica: `$a_n = S_n - S_{n-1}$ (para $n\\ge2$) e $a_1 = S_1$.` },
      ],
    },
    {
      id: 'sergeo', nome: "Série geométrica", area: 'series', pre: ["serpar"], enc: {serpar: 0.5, limsuc: 0.3}, xp: 10, teste: 2,
      kps: [
        { titulo: "Identificar a razão", gen: 'ser_geo_razao',
          explica: `É geométrica se $\\frac{a_{n+1}}{a_n}$ é constante (a razão $r$). Truque: escreve o termo como $c\\cdot r^n$, juntando as potências: $\\frac{3^n}{9^{2n-1}} = 9\\cdot\\left(\\frac{3}{81}\\right)^n$.` },
        { titulo: "Natureza e soma", gen: 'ser_geo_soma',
          explica: `Converge se e só se $|r| < 1$, e então $$S = \\frac{\\text{primeiro termo}}{1 - r}$$ O primeiro termo é $a_1$ se a série começa em $n = 1$ (cuidado se começar em $n = 0$).` },
      ],
    },
    {
      id: 'sertel', nome: "Série telescópica", area: 'series', pre: ["serpar", "fracalg"], enc: {serpar: 0.5, fracalg: 0.3}, xp: 12, teste: 2, dif: 1.2,
      kps: [
        { titulo: "Decompor e cancelar", gen: 'ser_telescopica',
          explica: `Escreve $u_n = a_n - a_{n+k}$ (frações: decompõe em frações simples; logaritmos: $\\ln\\frac{n+1}{n} = \\ln(n+1) - \\ln n$). Em $S_n$ os termos do meio cancelam-se e sobra $S_n = (a_1 + \\dots + a_k) - (a_{n+1} + \\dots + a_{n+k})$. A soma é $\\lim S_n$.` },
      ],
    },
    {
      id: 'serriem', nome: "Série de Riemann", area: 'series', pre: ["serpar", "pot"], enc: {serpar: 0.3, pot: 0.4}, xp: 10, teste: 2,
      kps: [
        { titulo: "Escrever como 1/nᵖ", gen: 'ser_riemann_p',
          explica: `Junta as potências de $n$: $\\frac{n^2}{n^5\\sqrt[3]{n}} = \\frac{1}{n^{5 + 1/3 - 2}}$.` },
        { titulo: "Natureza", gen: 'ser_riemann_natureza',
          explica: `$$\\sum\\frac{1}{n^p}\\ \\text{converge} \\iff p > 1$$ Com $p\\le1$ diverge (a harmónica $\\sum\\frac1n$ diverge, apesar de $\\frac1n\\to0$).` },
        { titulo: "Com parâmetro", gen: 'ser_riemann_parametro',
          explica: `Impõe expoente $> 1$ e resolve em $\\alpha$ (cuidado: dividir por um negativo troca o sentido). Nos testes vem em escolha múltipla.` },
      ],
    },
    {
      id: 'sercrit', nome: "Critérios: divergência e razão", area: 'series', pre: ["serriem", "limsuc"], enc: {limsuc: 0.6, serriem: 0.2}, xp: 12, teste: 2, dif: 1.2,
      kps: [
        { titulo: "Teste da divergência", gen: 'ser_divergencia',
          explica: `Se $\\lim a_n \\ne 0$, a série <b>diverge</b>. Se $\\lim a_n = 0$ não se conclui nada (usa outro critério).` },
        { titulo: "Teste da razão: L", gen: 'ser_razao_L',
          explica: `$$L = \\lim\\frac{a_{n+1}}{a_n}$$ Ideal com fatoriais e exponenciais: $\\frac{(n+1)!}{n!} = n+1$, $\\frac{3^{n+1}}{3^n} = 3$.` },
        { titulo: "Concluir a natureza", gen: 'ser_razao_natureza',
          explica: `$L < 1$ converge; $L > 1$ (ou ∞) diverge; $L = 1$ o teste não decide.` },
      ],
    },
    {
      id: 'serpot', nome: "Séries de potências", area: 'series', pre: ["sercrit", "sergeo"], enc: {sercrit: 0.6, limsuc: 0.4}, xp: 12, teste: 2, dif: 1.2,
      kps: [
        { titulo: "Centro e raio", gen: 'pot_centro_raio',
          explica: `$\\sum c_n (x - c)^n$: o centro é $c$ e o raio $R = \\lim\\left|\\frac{c_n}{c_{n+1}}\\right|$ (ou aplica o teste da razão com $x$ lá dentro e impõe $< 1$).` },
        { titulo: "Intervalo aberto de convergência", gen: 'pot_intervalo',
          explica: `Converge (absolutamente) em $]c - R,\\ c + R[$. Se $R = \\infty$ é todo o $\\mathbb{R}$; se $R = 0$ só no centro.` },
        { titulo: "(ax − b)ⁿ", gen: 'pot_linear',
          explica: `Com $(3x - 2)^n$: faz a razão, fica $|3x - 2| < k$, divide por 3: $|x - \\tfrac23| < \\tfrac{k}{3}$. Centro $\\tfrac23$, raio $\\tfrac{k}{3}$.` },
      ],
    },
    {
      id: 'mac', nome: "Série de Maclaurin", area: 'series', pre: ["serpot"], enc: {serpot: 0.5, sergeo: 0.5}, xp: 12, teste: 2, dif: 1.3,
      kps: [
        { titulo: "A partir da série geométrica", gen: 'mac_geometrica',
          explica: `$$\\frac{1}{1-u} = \\sum_{n=0}^{\\infty} u^n,\\quad |u|<1$$ Para $\\frac{x^2}{8 + x^3}$: $\\frac{x^2}{8}\\cdot\\frac{1}{1 - (-\\frac{x^3}{8})} = \\sum \\frac{x^2}{8}\\left(-\\frac{x^3}{8}\\right)^n$. É o exercício de Maclaurin dos testes.` },
        { titulo: "Raio de convergência", gen: 'mac_raio',
          explica: `Vem da condição $|u| < 1$: $\\left|\\frac{x^3}{8}\\right| < 1 \\iff |x| < 2$, logo $R = 2$.` },
        { titulo: "Séries conhecidas (formulário)", gen: 'mac_conhecidas',
          explica: `Parte de $e^u$, $\\sin u$, $\\cos u$, $\\ln(1+u)$ do formulário e substitui $u$ ($u = \\frac x3$, $u = x^2$…). Ex.: $\\sin(x^2) = x^2 - \\frac{x^6}{3!} + \\dots$` },
      ],
    },
  ],
};
