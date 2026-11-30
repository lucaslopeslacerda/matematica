/* Academia — o grafo de conhecimento (inspirado no Math Academy).
 *
 * Cada tópico tem:
 *   pre  : pré-requisitos (tens de dominar estes antes de abrir o tópico)
 *   enc  : "encompassing" — fazer exercícios deste tópico pratica implicitamente aqueles,
 *          com um peso de 0 a 1 (1 = usa sempre; 0.3 = às vezes). Serve para poupar revisões.
 *   kps  : knowledge points (passos pequenos de dificuldade crescente). Cada um tem uma
 *          explicação curta, e um gerador (academia/py/academia.py) que cria o exemplo
 *          resolvido e os exercícios.
 *   dif  : dificuldade (1 = normal; >1 = mais difícil, revisões mais frequentes)
 *   xp   : minutos estimados da lição (1 XP ≈ 1 minuto de esforço)
 *   par  : tópicos parecidos (o sistema evita pô-los no mesmo dia para não se confundirem)
 *
 * Para acrescentar um tópico: escreve o gerador em academia/py/academia.py,
 * corre `python3 academia/build.py` e acrescenta o tópico aqui.
 */
window.ACADEMIA_CURSO = {
  nome: 'Matemática 1 (com as bases que ela usa)',
  areas: {
    bases: { nome: 'Bases', cor: '#64748b' },
    trig: { nome: 'Trigonometria', cor: '#0891b2' },
    limites: { nome: 'Limites', cor: '#7c3aed' },
    derivadas: { nome: 'Derivadas', cor: '#2563eb' },
    integrais: { nome: 'Primitivas e integrais', cor: '#059669' },
  },
  topicos: [
    // ------------------------------------------------------------ BASES
    {
      id: 'pot', nome: 'Potências e radicais', area: 'bases', pre: [], enc: {}, xp: 8,
      kps: [
        { titulo: 'Mesma base: somar e subtrair expoentes', gen: 'pot_mesma_base',
          explica: `Uma potência é uma multiplicação repetida: $x^3 = x\\cdot x\\cdot x$. Por isso, multiplicar potências com a mesma base <b>junta fatores</b> e os expoentes somam-se; dividir <b>corta fatores</b> e os expoentes subtraem-se.<br>$$a^m\\cdot a^n = a^{m+n} \\qquad \\frac{a^m}{a^n} = a^{m-n}$$` },
        { titulo: 'Potência de potência e expoentes negativos', gen: 'pot_potencia_negativa',
          explica: `$(a^m)^n$ é $a^m$ repetido $n$ vezes, logo os expoentes multiplicam-se. Um expoente negativo quer dizer "1 sobre": $a^{-k} = \\dfrac{1}{a^k}$ (é o que sai de $a^0/a^k$).<br>$$(a^m)^n = a^{m n} \\qquad a^{-k} = \\frac{1}{a^k}$$` },
        { titulo: 'Radicais como potências', gen: 'pot_radicais',
          explica: `Uma raiz é uma potência de expoente fracionário: a raiz quadrada é o expoente $\\tfrac12$ porque $(x^{1/2})^2 = x$. Escrever raízes como potências deixa usar as regras anteriores.<br>$$\\sqrt[k]{x^m} = x^{m/k}$$` },
      ],
    },
    {
      id: 'fatcomum', nome: 'Fatorização: fator comum e casos notáveis', area: 'bases', pre: ['pot'], enc: { pot: 0.3 }, xp: 10,
      kps: [
        { titulo: 'Pôr em evidência', gen: 'fat_fator_comum',
          explica: `Fatorizar é transformar uma <b>soma</b> num <b>produto</b>. Produtos são úteis porque um produto é zero quando um fator é zero e porque se podem cortar fatores em frações.<br>Procura o maior número e a menor potência de $x$ que estão em <b>todos</b> os termos: $6x^2 + 9x = 3x(2x + 3)$.` },
        { titulo: 'Diferença de quadrados', gen: 'fat_diferenca_quadrados',
          explica: `Sempre que vires dois quadrados separados por um menos:<br>$$A^2 - B^2 = (A - B)(A + B)$$ Exemplo: $4x^2 - 9 = (2x)^2 - 3^2 = (2x - 3)(2x + 3)$.` },
        { titulo: 'Quadrado do binómio', gen: 'fat_quadrado_perfeito',
          explica: `Três termos em que o primeiro e o último são quadrados e o do meio é o dobro do produto:<br>$$A^2 \\pm 2AB + B^2 = (A \\pm B)^2$$ Exemplo: $x^2 + 6x + 9 = (x + 3)^2$ porque $6x = 2\\cdot x\\cdot 3$.` },
      ],
    },
    {
      id: 'eq2', nome: 'Equações do 2.º grau', area: 'bases', pre: ['fatcomum'], enc: { fatcomum: 0.4 }, xp: 10,
      kps: [
        { titulo: 'Equações incompletas', gen: 'eq2_incompleta',
          explica: `Sem termo em $x$: isola-se $x^2$ e há duas raízes, $\\pm$. Sem termo independente: põe-se $x$ em evidência e usa-se a <b>lei do anulamento do produto</b> ($A\\cdot B = 0 \\iff A = 0 \\lor B = 0$). Não divides por $x$, porque perdias a solução $x = 0$.` },
        { titulo: 'Fórmula resolvente', gen: 'eq2_completa',
          explica: `Para $ax^2 + bx + c = 0$:<br>$$x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$$ O discriminante $\\Delta = b^2 - 4ac$ diz quantas soluções há: duas ($\\Delta>0$), uma ($\\Delta=0$) ou nenhuma real ($\\Delta<0$). Atalho quando $a = 1$: procura dois números com soma $-b$ e produto $c$.` },
        { titulo: 'Coeficiente a diferente de 1', gen: 'eq2_coef_a',
          explica: `O cuidado é o denominador $2a$ e os sinais. Se todos os coeficientes têm um divisor comum, divide primeiro a equação toda por ele: as contas ficam mais pequenas e as soluções não mudam.` },
      ],
    },
    {
      id: 'fattrin', nome: 'Fatorizar trinómios e polinómios', area: 'bases', pre: ['eq2'], enc: { eq2: 0.8, fatcomum: 0.3 }, xp: 10,
      kps: [
        { titulo: 'Trinómio a partir das raízes', gen: 'fat_trinomio_monico',
          explica: `Se $r_1$ e $r_2$ são as raízes de $x^2 + bx + c$, então $$x^2 + bx + c = (x - r_1)(x - r_2)$$ Cada raiz $r$ dá um fator $(x - r)$. Atenção ao sinal: a raiz $-4$ dá o fator $(x + 4)$.` },
        { titulo: 'Não esquecer o a', gen: 'fat_trinomio_a',
          explica: `Com coeficiente principal $a$: $$ax^2 + bx + c = a(x - r_1)(x - r_2)$$ Sem o $a$ à frente a expressão já não é a mesma. Confirma sempre expandindo de cabeça o primeiro termo.` },
        { titulo: 'Regra de Ruffini', gen: 'fat_ruffini',
          explica: `Num polinómio de grau 3 com coeficientes inteiros, as raízes inteiras estão entre os <b>divisores do termo independente</b>. Encontra uma ($P(r) = 0$), divide por $(x - r)$ com a regra de Ruffini e fatoriza o trinómio que sobra.` },
      ],
    },
    {
      id: 'fracalg', nome: 'Frações algébricas', area: 'bases', pre: ['fattrin'], enc: { fattrin: 0.8, fatcomum: 0.5 }, xp: 10,
      kps: [
        { titulo: 'Simplificar com casos notáveis', gen: 'frac_dif_quadrados',
          explica: `Só se cortam <b>fatores</b> (coisas a multiplicar), nunca parcelas. Por isso: primeiro fatoriza, depois corta. $\\dfrac{x^2 - 9}{x - 3} = \\dfrac{(x-3)(x+3)}{x-3} = x + 3$, para $x\\neq 3$.` },
        { titulo: 'Simplificar com trinómios', gen: 'frac_trinomio',
          explica: `Calcula as raízes do trinómio do numerador. Se uma delas for a raiz do denominador, há um fator comum para cortar.` },
        { titulo: 'Dois trinómios', gen: 'frac_dois_trinomios',
          explica: `Fatoriza os dois e procura o fator que aparece em cima e em baixo. É exatamente o que vais fazer nos limites do tipo $0/0$.` },
      ],
    },
    {
      id: 'logdef', nome: 'Logaritmos: definição', area: 'bases', pre: ['pot'], enc: { pot: 0.4 }, xp: 8,
      kps: [
        { titulo: 'O logaritmo é um expoente', gen: 'log_definicao',
          explica: `$\\log_b a$ responde à pergunta: <b>a que expoente elevo $b$ para obter $a$?</b> $$\\log_b a = y \\iff b^y = a$$ Ex.: $\\log_2 8 = 3$ porque $2^3 = 8$; $\\log_3 \\tfrac19 = -2$ porque $3^{-2} = \\tfrac19$.` },
        { titulo: 'ln e a exponencial', gen: 'log_ln_exp',
          explica: `$\\ln$ é o logaritmo de base $e$. Como é a inversa de $e^x$, uma desfaz a outra: $$\\ln(e^a) = a \\qquad e^{\\ln a} = a\\ (a>0)$$` },
        { titulo: 'Logaritmo de uma raiz', gen: 'log_raiz',
          explica: `Escreve a raiz como potência da base com expoente fracionário: $\\log_2 \\sqrt[3]{4} = \\log_2 2^{2/3} = \\tfrac23$.` },
      ],
    },
    {
      id: 'logprop', nome: 'Propriedades dos logaritmos', area: 'bases', pre: ['logdef'], enc: { logdef: 1 }, xp: 10,
      kps: [
        { titulo: 'Soma = log do produto', gen: 'logp_soma',
          explica: `Os logaritmos transformam produtos em somas (porque os expoentes somam-se quando se multiplica): $$\\log_b A + \\log_b B = \\log_b (A B)$$` },
        { titulo: 'Diferença = log do quociente', gen: 'logp_diferenca',
          explica: `$$\\log_b A - \\log_b B = \\log_b \\frac{A}{B}$$ Junta tudo num só logaritmo e depois usa a definição.` },
        { titulo: 'Coeficiente passa a expoente', gen: 'logp_coeficiente',
          explica: `$$n\\log_b A = \\log_b (A^n)$$ Primeiro passa os coeficientes para expoentes, depois junta somas e diferenças.` },
      ],
    },
    {
      id: 'eqexplog', nome: 'Equações exponenciais e logarítmicas', area: 'bases', pre: ['logprop', 'eq2'], enc: { logdef: 0.7, eq2: 0.5, logprop: 0.3 }, xp: 12, dif: 1.2,
      kps: [
        { titulo: 'Mesma base dos dois lados', gen: 'eqexp_mesma_base',
          explica: `Se $b^{A} = b^{B}$ então $A = B$ (a exponencial nunca repete valores). Escreve os dois membros como potências da mesma base e iguala os expoentes.` },
        { titulo: 'Equação com logaritmo', gen: 'eqlog_definicao',
          explica: `Usa a definição: $\\log_b(A) = k \\iff A = b^k$. No fim confirma o <b>domínio</b>: o argumento de um logaritmo tem de ser positivo.` },
        { titulo: 'Mudança de variável', gen: 'eqexp_mudanca',
          explica: `Quando aparecem $e^{2x}$ e $e^x$, chama $t = e^x$ (então $e^{2x} = t^2$). Fica uma equação do 2.º grau em $t$; no fim volta a $x$ com $x = \\ln t$ (só para $t > 0$).` },
      ],
    },
    // ------------------------------------------------------------ TRIGONOMETRIA
    {
      id: 'trig', nome: 'Trigonometria: valores e equações', area: 'trig', pre: [], enc: {}, xp: 10,
      kps: [
        { titulo: 'Valores notáveis', gen: 'trig_notaveis',
          explica: `Para $0, \\tfrac{\\pi}{6}, \\tfrac{\\pi}{4}, \\tfrac{\\pi}{3}, \\tfrac{\\pi}{2}$ o seno vale $0, \\tfrac12, \\tfrac{\\sqrt2}{2}, \\tfrac{\\sqrt3}{2}, 1$. O cosseno é a mesma lista <b>ao contrário</b>. A tangente é $\\sin/\\cos$.` },
        { titulo: 'Ângulos noutros quadrantes', gen: 'trig_quadrantes',
          explica: `Escreve o ângulo como $\\pi - \\alpha$, $\\pi + \\alpha$ ou $2\\pi - \\alpha$ com $\\alpha$ do 1.º quadrante. O valor é o de $\\alpha$, com o sinal do quadrante: seno positivo em cima, cosseno positivo à direita, tangente positiva no 1.º e 3.º.` },
        { titulo: 'Equações trigonométricas simples', gen: 'trig_equacao',
          explica: `Em $[0, 2\\pi[$ há normalmente duas soluções. Seno: $x$ e $\\pi - x$ (simétricos em relação ao eixo vertical). Cosseno: $x$ e $2\\pi - x$ (simétricos em relação ao eixo horizontal).` },
      ],
    },
    // ------------------------------------------------------------ LIMITES
    {
      id: 'limsub', nome: 'Limites por substituição', area: 'limites', pre: ['pot'], enc: {}, xp: 8,
      kps: [
        { titulo: 'Polinómios', gen: 'lim_polinomio',
          explica: `O limite pergunta: <b>de que valor se aproxima $f(x)$ quando $x$ se aproxima de $a$?</b> Para funções contínuas (polinómios, por exemplo) a resposta é simplesmente $f(a)$: substitui.` },
        { titulo: 'Frações sem problema no ponto', gen: 'lim_racional_continuo',
          explica: `Se o denominador <b>não</b> dá zero no ponto, substitui diretamente. Só há trabalho quando aparece $\\tfrac{0}{0}$, $\\tfrac{\\infty}{\\infty}$ ou outra indeterminação.` },
        { titulo: 'Exponenciais, logaritmos, raízes', gen: 'lim_transcendente',
          explica: `$e^x$, $\\ln x$, $\\sqrt{x}$, $\\sin x$ e $\\cos x$ são contínuas no seu domínio. Se o ponto está no domínio e não há indeterminação, substitui.` },
      ],
    },
    {
      id: 'lim00', nome: 'Limites 0/0 por fatorização', area: 'limites', pre: ['limsub', 'fracalg'], enc: { limsub: 1, fracalg: 0.8, fattrin: 0.5 }, xp: 12,
      kps: [
        { titulo: 'Diferença de quadrados', gen: 'lim00_dif_quadrados',
          explica: `$\\tfrac00$ <b>não é um número</b>: diz que numerador e denominador têm o mesmo fator $(x - a)$ escondido. Fatoriza, corta esse fator e volta a substituir.` },
        { titulo: 'Trinómio no numerador', gen: 'lim00_trinomio',
          explica: `Se o numerador é zero em $x = a$, então $a$ é uma raiz e o numerador tem o fator $(x - a)$. Fatoriza o trinómio pelas raízes e corta.` },
        { titulo: 'Trinómios em cima e em baixo', gen: 'lim00_dois_trinomios',
          explica: `Fatoriza os dois. O fator comum é sempre $(x - a)$, em que $a$ é o ponto do limite. Depois de cortar, substitui.` },
      ],
    },
    {
      id: 'liminf', nome: 'Limites no infinito', area: 'limites', pre: ['limsub'], enc: { limsub: 0.5 }, xp: 10,
      kps: [
        { titulo: 'Grau de cima menor', gen: 'liminf_grau_menor',
          explica: `Em $x\\to\\pm\\infty$ só manda o termo de maior grau de cada polinómio. Se o grau do denominador é maior, o denominador cresce mais depressa e o limite é $0$.` },
        { titulo: 'Graus iguais', gen: 'liminf_grau_igual',
          explica: `Graus iguais: o limite é o <b>quociente dos coeficientes principais</b>. Ex.: $\\dfrac{3x^2+\\dots}{4x^2+\\dots}\\to\\dfrac34$.` },
        { titulo: 'Grau de cima maior', gen: 'liminf_grau_maior',
          explica: `Numerador de grau maior: o limite é $\\pm\\infty$. O sinal sai de $\\dfrac{a x^n}{c x^m}$ com o sinal de $x$ (cuidado em $-\\infty$ com potências ímpares). Escreve <code>oo</code> ou <code>-oo</code>.` },
      ],
    },
    {
      id: 'limnot', nome: 'Limites notáveis', area: 'limites', pre: ['limsub', 'trig'], enc: { limsub: 0.5, trig: 0.2 }, xp: 10,
      kps: [
        { titulo: 'sen(x)/x', gen: 'limnot_seno',
          explica: `$$\\lim_{x\\to0}\\frac{\\sin x}{x} = 1$$ Para $\\dfrac{\\sin(ax)}{bx}$ multiplica e divide por $a$: $\\dfrac{a}{b}\\cdot\\dfrac{\\sin(ax)}{ax}\\to\\dfrac ab$.` },
        { titulo: '(eˣ − 1)/x', gen: 'limnot_exp',
          explica: `$$\\lim_{x\\to0}\\frac{e^x - 1}{x} = 1$$ Com $e^{ax}$: $\\dfrac{e^{ax}-1}{bx} = \\dfrac ab\\cdot\\dfrac{e^{ax}-1}{ax}\\to\\dfrac ab$.` },
        { titulo: 'Senos e tangentes', gen: 'limnot_seno_seno',
          explica: `$\\dfrac{\\sin(ax)}{\\sin(bx)}\\to\\dfrac ab$ e $\\dfrac{\\tan(ax)}{bx}\\to\\dfrac ab$: perto de 0, $\\sin(u)\\approx u$ e $\\tan(u)\\approx u$.` },
      ],
    },
    {
      id: 'assint', nome: 'Assíntotas', area: 'limites', pre: ['liminf', 'lim00'], enc: { liminf: 0.8, limsub: 0.3 }, xp: 12,
      kps: [
        { titulo: 'Assíntota vertical', gen: 'ass_vertical',
          explica: `Reta vertical $x = a$ onde a função "explode" ($\\lim_{x\\to a^\\pm} f(x) = \\pm\\infty$). Candidatos: zeros do denominador que não anulam também o numerador.` },
        { titulo: 'Assíntota horizontal', gen: 'ass_horizontal',
          explica: `Reta $y = L$ se $\\lim_{x\\to\\pm\\infty} f(x) = L$ (finito). É o limite no infinito que já sabes calcular.` },
        { titulo: 'Assíntota oblíqua', gen: 'ass_obliqua',
          explica: `Reta $y = mx + b$ com $m = \\lim \\dfrac{f(x)}{x}$ e $b = \\lim (f(x) - mx)$. Numa fração em que o grau de cima é mais 1, é simplesmente o quociente da divisão de polinómios.` },
      ],
    },
    // ------------------------------------------------------------ DERIVADAS
    {
      id: 'derpot', nome: 'Derivadas de potências e polinómios', area: 'derivadas', pre: ['pot'], enc: { pot: 0.5 }, xp: 10,
      kps: [
        { titulo: 'Regra da potência', gen: 'der_polinomio',
          explica: `A derivada mede a <b>taxa de variação</b> (o declive da tangente). Para potências: $$(x^n)' = n\\,x^{n-1}$$ Constantes saem para fora e a derivada de uma soma é a soma das derivadas.` },
        { titulo: 'Raízes e expoentes negativos', gen: 'der_potencias_reais',
          explica: `A regra funciona com qualquer expoente real. Escreve primeiro como potência: $\\sqrt x = x^{1/2} \\Rightarrow \\tfrac12 x^{-1/2}$; $\\tfrac1{x^2} = x^{-2}\\Rightarrow -2x^{-3}$.` },
        { titulo: 'Tudo junto', gen: 'der_soma_mista',
          explica: `Reescreve cada termo como $c\\,x^n$ e deriva termo a termo. No fim podes voltar a escrever com raízes e frações.` },
      ],
    },
    {
      id: 'derelem', nome: 'Derivadas de eˣ, ln e trigonométricas', area: 'derivadas', pre: ['derpot', 'logdef', 'trig'], enc: { derpot: 0.7 }, xp: 10,
      kps: [
        { titulo: 'eˣ e ln x', gen: 'der_exp_ln',
          explica: `$$(e^x)' = e^x \\qquad (\\ln x)' = \\frac1x$$ A exponencial é a única função (a menos de constante) igual à sua derivada.` },
        { titulo: 'Seno, cosseno e tangente', gen: 'der_trig',
          explica: `$$(\\sin x)' = \\cos x \\quad (\\cos x)' = -\\sin x \\quad (\\tan x)' = \\frac{1}{\\cos^2 x} = 1 + \\tan^2 x$$ O menos aparece só na derivada do cosseno.` },
        { titulo: 'Misturas', gen: 'der_elem_mista',
          explica: `Soma de funções elementares: deriva cada termo com a sua regra.` },
      ],
    },
    {
      id: 'derprod', nome: 'Regra do produto', area: 'derivadas', pre: ['derelem'], enc: { derelem: 1, derpot: 0.5 }, xp: 10, par: ['derquoc'],
      kps: [
        { titulo: 'Polinómio × exponencial', gen: 'der_produto_exp',
          explica: `$$(f g)' = f'g + f g'$$ A derivada de um produto <b>não</b> é o produto das derivadas. Deriva um de cada vez, mantendo o outro.` },
        { titulo: 'Polinómio × trigonométrica', gen: 'der_produto_trig',
          explica: `Mesmo esquema: $(x^2\\sin x)' = 2x\\sin x + x^2\\cos x$.` },
        { titulo: 'Com logaritmo', gen: 'der_produto_ln',
          explica: `$(x\\ln x)' = 1\\cdot\\ln x + x\\cdot\\tfrac1x = \\ln x + 1$. Simplifica no fim.` },
      ],
    },
    {
      id: 'derquoc', nome: 'Regra do quociente', area: 'derivadas', pre: ['derelem'], enc: { derelem: 1, derpot: 0.5 }, xp: 12, par: ['derprod'],
      kps: [
        { titulo: 'Quociente de funções do 1.º grau', gen: 'der_quociente_linear',
          explica: `$$\\left(\\frac fg\\right)' = \\frac{f'g - f g'}{g^2}$$ Ordem importa por causa do menos: "derivada de cima vezes baixo, menos cima vezes derivada de baixo".` },
        { titulo: 'Trigonométrica sobre potência', gen: 'der_quociente_trig',
          explica: `Aplica a fórmula com cuidado nos sinais. Alternativa: escreve $\\dfrac{\\sin x}{x^2} = \\sin x\\cdot x^{-2}$ e usa a regra do produto.` },
        { titulo: 'Exponencial sobre polinómio', gen: 'der_quociente_exp',
          explica: `O denominador fica ao quadrado e normalmente não se expande. Simplifica o numerador pondo $e^x$ em evidência.` },
      ],
    },
    {
      id: 'dercad', nome: 'Regra da cadeia', area: 'derivadas', pre: ['derelem'], enc: { derelem: 1, derpot: 0.5 }, xp: 12, dif: 1.2,
      kps: [
        { titulo: 'Potência de uma função', gen: 'der_cadeia_potencia',
          explica: `Para funções compostas $f(g(x))$: deriva a de fora (mantendo a de dentro) e multiplica pela derivada da de dentro. $$\\big(f(g(x))\\big)' = f'(g(x))\\cdot g'(x)$$ Ex.: $((3x+1)^5)' = 5(3x+1)^4\\cdot 3$.` },
        { titulo: 'sen, cos, exp de uma função', gen: 'der_cadeia_trig_exp',
          explica: `$(e^{u})' = e^{u}\\,u'$, $(\\sin u)' = \\cos u\\,u'$, $(\\cos u)' = -\\sin u\\,u'$. Não te esqueças do "$\\cdot u'$" no fim.` },
        { titulo: 'ln e raiz de uma função', gen: 'der_cadeia_ln_raiz',
          explica: `$$(\\ln u)' = \\frac{u'}{u} \\qquad (\\sqrt u)' = \\frac{u'}{2\\sqrt u}$$` },
      ],
    },
    {
      id: 'tang', nome: 'Reta tangente', area: 'derivadas', pre: ['dercad'], enc: { derpot: 1, derelem: 0.5, dercad: 0.2 }, xp: 10,
      kps: [
        { titulo: 'Tangente a um polinómio', gen: 'tang_polinomio',
          explica: `A reta tangente em $x = a$ passa em $(a, f(a))$ e tem declive $f'(a)$: $$y - f(a) = f'(a)\\,(x - a)$$ Responde na forma $y = mx + b$.` },
        { titulo: 'Tangente a exponenciais e logaritmos', gen: 'tang_transcendente',
          explica: `Mesmos três passos: calcula $f(a)$, calcula $f'(a)$, escreve a reta. Lembra-te que $e^0 = 1$ e $\\ln 1 = 0$.` },
      ],
    },
    {
      id: 'lhop', nome: "Regra de L'Hôpital", area: 'limites', pre: ['lim00', 'dercad', 'liminf'], enc: { derelem: 0.8, dercad: 0.5, liminf: 0.3 }, xp: 12, dif: 1.3,
      kps: [
        { titulo: 'Indeterminação 0/0', gen: 'lhop_00',
          explica: `Se $\\dfrac{f}{g}$ dá $\\tfrac00$ ou $\\tfrac\\infty\\infty$: $$\\lim\\frac{f}{g} = \\lim\\frac{f'}{g'}$$ Derivas cima e baixo <b>separadamente</b> (não é a regra do quociente). Podes aplicar várias vezes.` },
        { titulo: 'Indeterminação ∞/∞', gen: 'lhop_inf',
          explica: `Útil para comparar crescimentos: a exponencial vence qualquer potência e qualquer potência vence o logaritmo. $\\dfrac{x^n}{e^x}\\to 0$, $\\dfrac{\\ln x}{x}\\to 0$.` },
        { titulo: 'Indeterminação 0·∞', gen: 'lhop_0inf',
          explica: `Transforma o produto num quociente: $x\\ln x = \\dfrac{\\ln x}{1/x}$, que dá $\\tfrac{\\infty}{\\infty}$, e aplica a regra.` },
      ],
    },
    {
      id: 'crit', nome: 'Pontos críticos', area: 'derivadas', pre: ['derprod', 'dercad', 'eq2'], enc: { eq2: 0.8, derprod: 0.6, derpot: 0.5, derquoc: 0.3 }, xp: 12, dif: 1.2,
      kps: [
        { titulo: 'Polinómios', gen: 'crit_cubica',
          explica: `Máximos e mínimos de uma função derivável só podem acontecer onde $f'(x) = 0$ (tangente horizontal). Esses pontos chamam-se <b>pontos críticos</b>: deriva e resolve $f'(x) = 0$.` },
        { titulo: 'Com exponencial', gen: 'crit_exp',
          explica: `Deriva com a regra do produto e põe $e^{ax}$ em evidência. Como $e^{ax} > 0$ sempre, só o outro fator pode ser zero.` },
        { titulo: 'Funções racionais', gen: 'crit_racional',
          explica: `Escreve $f'$ como uma única fração. É zero quando o <b>numerador</b> é zero (e o denominador não).` },
      ],
    },
    // ------------------------------------------------------------ PRIMITIVAS E INTEGRAIS
    {
      id: 'primimed', nome: 'Primitivas imediatas', area: 'integrais', pre: ['derelem'], enc: { derelem: 0.3 }, xp: 10,
      kps: [
        { titulo: 'Polinómios', gen: 'prim_polinomio',
          explica: `Primitivar é derivar ao contrário: procuras $F$ tal que $F' = f$. $$\\int x^n\\,dx = \\frac{x^{n+1}}{n+1} + C\\quad(n\\neq-1)$$ Confirma sempre derivando a tua resposta.` },
        { titulo: '1/x, eˣ, sen e cos', gen: 'prim_elementares',
          explica: `$$\\int\\frac1x\\,dx = \\ln|x| + C\\quad \\int e^x dx = e^x + C\\quad \\int\\cos x\\,dx = \\sin x + C\\quad \\int\\sin x\\,dx = -\\cos x + C$$` },
        { titulo: 'Raízes, 1/x² e 1/(1+x²)', gen: 'prim_potencias_reais',
          explica: `Escreve raízes e frações como potências e usa a regra da potência. Mais uma a saber de cor: $\\displaystyle\\int\\frac{1}{1+x^2}dx = \\arctan x + C$.` },
      ],
    },
    {
      id: 'primsub', nome: 'Primitivação por substituição', area: 'integrais', pre: ['primimed', 'dercad'], enc: { primimed: 1, dercad: 0.3 }, xp: 12, dif: 1.2,
      kps: [
        { titulo: 'Função de ax + b', gen: 'psub_linear',
          explica: `Se lá dentro está $ax + b$, primitiva como se fosse $x$ e <b>divide por $a$</b> (é a regra da cadeia ao contrário): $\\int\\cos(3x+1)dx = \\tfrac13\\sin(3x+1) + C$.` },
        { titulo: 'Procurar u e u\'', gen: 'psub_composta',
          explica: `Procura uma função $u$ cuja derivada $u'$ também aparece (a menos de constante). Com $u = x^2$, $du = 2x\\,dx$: $\\int x e^{x^2}dx = \\tfrac12 e^{x^2} + C$.` },
        { titulo: "u'/u e uⁿ·u'", gen: 'psub_derivada_sobre_funcao',
          explica: `$$\\int\\frac{u'}{u}dx = \\ln|u| + C \\qquad \\int u^n u'\\,dx = \\frac{u^{n+1}}{n+1} + C$$ Ex.: $\\tan x = \\dfrac{\\sin x}{\\cos x} = -\\dfrac{(\\cos x)'}{\\cos x}$.` },
      ],
    },
    {
      id: 'primpartes', nome: 'Primitivação por partes', area: 'integrais', pre: ['primimed', 'derprod'], enc: { primimed: 1, derprod: 0.3 }, xp: 12, dif: 1.3, par: ['primsub'],
      kps: [
        { titulo: 'x · exponencial', gen: 'ppartes_exp',
          explica: `$$\\int u\\,dv = u\\,v - \\int v\\,du$$ Escolhe para $u$ a função que fica mais simples ao derivar (regra LIATE: Logaritmo, Inversa trig., Algébrica, Trig., Exponencial). Com $x e^{x}$: $u = x$, $dv = e^x dx$.` },
        { titulo: 'x · seno / cosseno', gen: 'ppartes_trig',
          explica: `$u = x$ (desaparece ao derivar) e $dv = \\sin(ax)\\,dx$. Cuidado com os sinais e o $\\tfrac1a$.` },
        { titulo: 'Com logaritmo', gen: 'ppartes_ln',
          explica: `O logaritmo é sempre o $u$ (não tem primitiva imediata, mas a derivada é simples). Até $\\int\\ln x\\,dx$ sai por partes com $dv = 1\\,dx$.` },
      ],
    },
    {
      id: 'primfrac', nome: 'Frações simples', area: 'integrais', pre: ['primsub', 'fattrin'], enc: { primsub: 0.5, fattrin: 0.6, logprop: 0.2 }, xp: 14, dif: 1.5,
      kps: [
        { titulo: '1/((x−a)(x−b))', gen: 'pfrac_simples',
          explica: `Decompõe: $$\\frac{1}{(x-a)(x-b)} = \\frac{A}{x-a} + \\frac{B}{x-b}$$ Calcula $A$ e $B$ (por exemplo, substituindo $x = a$ e $x = b$) e primitiva cada parcela: dá logaritmos.` },
        { titulo: 'Numerador do 1.º grau', gen: 'pfrac_numerador',
          explica: `Mesmo método com $\\dfrac{px+q}{(x-a)(x-b)}$. Primeiro fatoriza o denominador pelas raízes.` },
      ],
    },
    {
      id: 'intdef', nome: 'Integral definido', area: 'integrais', pre: ['primimed'], enc: { primimed: 1 }, xp: 10,
      kps: [
        { titulo: 'Fórmula de Barrow', gen: 'idef_polinomio',
          explica: `$$\\int_a^b f(x)\\,dx = F(b) - F(a)$$ em que $F$ é uma primitiva de $f$. Não precisas do $+C$ (cancela-se).` },
        { titulo: 'Com funções elementares', gen: 'idef_elementares',
          explica: `Mesma fórmula. Valores úteis: $\\ln 1 = 0$, $\\ln e = 1$, $e^0 = 1$, $\\sin 0 = 0$, $\\cos\\tfrac\\pi2 = 0$.` },
        { titulo: 'Com substituição', gen: 'idef_substituicao',
          explica: `Encontra a primitiva por substituição (voltando a $x$) e depois aplica Barrow. Ou muda também os limites de integração para a nova variável.` },
      ],
    },
    {
      id: 'area', nome: 'Áreas', area: 'integrais', pre: ['intdef', 'eq2'], enc: { intdef: 1, eq2: 0.6, primimed: 0.5 }, xp: 12,
      kps: [
        { titulo: 'Área sob uma curva positiva', gen: 'area_sob_curva',
          explica: `Se $f(x)\\ge0$ em $[a,b]$, a área entre o gráfico e o eixo $Ox$ é $\\int_a^b f(x)\\,dx$. Se $f$ for negativa, a área é o integral de $-f$.` },
        { titulo: 'Área entre duas curvas', gen: 'area_entre_curvas',
          explica: `1) Encontra as interseções (iguala as funções). 2) Vê qual está por cima (testa um ponto). 3) $$A = \\int_a^b \\big(\\text{cima} - \\text{baixo}\\big)\\,dx$$` },
      ],
    },
  ],
};
