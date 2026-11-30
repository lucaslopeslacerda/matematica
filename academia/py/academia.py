# -*- coding: utf-8 -*-
"""
Academia — geradores de exercícios e correção (inspirado no Math Academy).
Corre no browser (Pyodide) ao lado de py/engine.py, que reutiliza para os passos.

Funções públicas (devolvem JSON):
  gerar(gen_id, seed)                    -> exercício com resposta certa e resolução
  verificar(tipo, resposta, certo, var)  -> {certo: bool}
  lista_geradores()                      -> ids disponíveis
"""
import json
import random
import re

import sympy as sp
import engine
from engine import P, L, ok, err, _clean, LOCAL, TRANSF
from sympy.parsing.sympy_parser import parse_expr

x = sp.Symbol('x')
GEN = {}


def gen(nome):
    def deco(f):
        GEN[nome] = f
        return f
    return deco


# ------------------------------------------------------------------ utilitários
def nz(r, a, b, excl=()):
    """inteiro aleatório em [a,b] diferente de 0 e dos excluídos"""
    while True:
        v = r.randint(a, b)
        if v != 0 and v not in excl:
            return v


def M(s):
    """texto com LaTeX marcado -> $…$"""
    return s.replace('\x01', '$').replace('\x02', '$')


def T(e):
    """LaTeX limpo de uma expressão"""
    return L(e).replace('\x01', '').replace('\x02', '')


def passo(titulo, latex='', porque=''):
    return {'titulo': M(titulo), 'latex': latex.replace('\x01', '').replace('\x02', ''), 'porque': M(porque)}


def do_motor(tipo, *args):
    """passos do solver principal (engine.py)"""
    try:
        r = json.loads(engine.resolver(tipo, *args))
        if not r.get('ok'):
            return None
        return [{'titulo': p['titulo'], 'latex': p['latex'], 'porque': p.get('porque', '')} for p in r['passos']]
    except Exception:
        return None


def ex(enunciado, latex, tipo, certo, passos, pergunta='', var='x', solver=None, prefixo=''):
    d = {
        'enunciado': enunciado, 'latex': latex, 'tipo': tipo,
        'certo': sp.srepr(certo), 'passos': passos, 'pergunta': pergunta,
        'var': var, 'prefixo': prefixo,
    }
    d['certo_txt'] = '; '.join(str(c) for c in certo).replace('**', '^') if isinstance(certo, (list, tuple)) else str(certo).replace('**', '^')
    if isinstance(certo, (list, tuple)):
        d['certo_latex'] = r',\;'.join(T(c) for c in certo)
    else:
        try:
            s_ = sp.simplify(certo)
            d['certo_latex'] = T(s_ if sp.count_ops(s_) < sp.count_ops(certo) else certo)
        except Exception:
            d['certo_latex'] = T(certo)
    if solver:
        d['solver'] = solver
    return d


def poli_txt(e):
    return str(e).replace('**', '^')


# ==================================================================
# BASES — potências
# ==================================================================
@gen('pot_mesma_base')
def _(r):
    m, n, p = r.randint(2, 7), r.randint(2, 6), r.randint(1, 5)
    e = sp.Mul(x ** m, x ** n, evaluate=False) / x ** p
    res = x ** (m + n - p)
    lat = r'\frac{x^{%d}\cdot x^{%d}}{x^{%d}}' % (m, n, p)
    ps = [passo('Produto de potências com a mesma base: somam-se os expoentes', r'x^{%d}\cdot x^{%d} = x^{%d+%d} = x^{%d}' % (m, n, m, n, m + n), 'a^m · a^n = a^(m+n): estás a juntar m fatores com mais n fatores.'),
          passo('Quociente com a mesma base: subtraem-se os expoentes', r'\frac{x^{%d}}{x^{%d}} = x^{%d-%d} = %s' % (m + n, p, m + n, p, T(res)), 'a^m / a^n = a^(m−n): cortam-se n fatores em cima e em baixo.')]
    return ex('Simplifica e escreve como uma única potência.', lat, 'expr', res, ps)


@gen('pot_potencia_negativa')
def _(r):
    a, b, c = r.randint(2, 4), r.randint(2, 3), nz(r, -6, 6)
    res = x ** (-a * b + c)
    lat = r'\left(x^{-%d}\right)^{%d}\cdot x^{%d}' % (a, b, c)
    ps = [passo('Potência de potência: multiplicam-se os expoentes', r'\left(x^{-%d}\right)^{%d} = x^{%d}' % (a, b, -a * b), '(a^m)^n = a^(m·n).'),
          passo('Produto com a mesma base: somam-se os expoentes', r'x^{%d}\cdot x^{%d} = x^{%d} = %s' % (-a * b, c, -a * b + c, T(res)), 'Um expoente negativo significa 1/potência: x^(−k) = 1/x^k.')]
    return ex('Simplifica (podes deixar expoentes negativos ou escrever como fração).', lat, 'expr', res, ps)


@gen('pot_radicais')
def _(r):
    m = r.choice([1, 3, 5, 7])
    k = r.choice([2, 3])
    n = r.randint(1, 3)
    res = x ** (sp.Rational(m, k) + n)
    raiz = r'\sqrt{x^{%d}}' % m if k == 2 else r'\sqrt[3]{x^{%d}}' % m
    lat = raiz + r'\cdot x^{%d}' % n
    ps = [passo('Escrever a raiz como potência de expoente fracionário', r'%s = x^{%s}' % (raiz, T(sp.Rational(m, k))), 'A raiz de índice k é a potência de expoente 1/k: ᵏ√(x^m) = x^(m/k).'),
          passo('Somar os expoentes', r'x^{%s}\cdot x^{%d} = %s' % (T(sp.Rational(m, k)), n, T(res)), 'Mesma base, produto: somam-se os expoentes.')]
    return ex('Escreve como uma única potência de x (considera x > 0).', lat, 'expr', res, ps)


# ==================================================================
# BASES — fatorização
# ==================================================================
@gen('fat_fator_comum')
def _(r):
    k = r.randint(2, 6)
    a, b = nz(r, -5, 5), nz(r, -5, 5)
    p = r.choice([1, 2])
    e = sp.expand(k * x ** p * (a * x + b))
    res = sp.factor(e)
    ps = [passo('Procurar o que se repete em todos os termos', r'%s' % T(e), 'O maior divisor comum dos coeficientes e a menor potência de x que aparece em todos os termos.'),
          passo('Pôr em evidência', r'%s = %s' % (T(e), T(res)), 'Divide-se cada termo pelo fator comum e escreve-se o resultado dentro de parênteses. Confirma expandindo.')]
    return ex('Fatoriza, pondo em evidência o fator comum.', T(e), 'fatorizado', res, ps)


@gen('fat_diferenca_quadrados')
def _(r):
    a, b = r.randint(1, 5), r.randint(1, 9)
    e = a ** 2 * x ** 2 - b ** 2
    res = sp.factor(e)
    ps = [passo('Reconhecer a diferença de quadrados', r'%s = (%s)^2 - %d^2' % (T(e), T(a * x), b), 'A² − B² aparece quando há dois quadrados perfeitos separados por um menos.'),
          passo('Aplicar A² − B² = (A − B)(A + B)', r'%s = %s' % (T(e), T(sp.Mul(a * x - b, a * x + b, evaluate=False))), 'Confirma: (A − B)(A + B) = A² + AB − AB − B² = A² − B².')]
    return ex('Fatoriza usando um caso notável.', T(e), 'fatorizado', res, ps)


@gen('fat_quadrado_perfeito')
def _(r):
    a, b = r.randint(1, 4), nz(r, -7, 7)
    e = sp.expand((a * x + b) ** 2)
    res = (a * x + b) ** 2
    s = '+' if b > 0 else '-'
    ps = [passo('Reconhecer o quadrado do binómio', r'%s = (%s)^2 %s 2\cdot %s\cdot %d + %d^2' % (T(e), T(a * x), s, T(a * x), abs(b), abs(b)), 'A² ± 2AB + B²: o primeiro e o último termos são quadrados e o do meio é o dobro do produto.'),
          passo('Escrever como quadrado', r'%s = %s' % (T(e), T(res)), '(A ± B)² = A² ± 2AB + B².')]
    return ex('Fatoriza usando um caso notável.', T(e), 'fatorizado', res, ps)


@gen('fat_trinomio_monico')
def _(r):
    r1, r2 = nz(r, -7, 7), nz(r, -7, 7)
    e = sp.expand((x - r1) * (x - r2))
    res = sp.factor(e)
    ps = (do_motor('equacao', poli_txt(e) + '=0', 'x') or [])
    ps = [passo('Encontrar as raízes do trinómio', r'%s = 0 \iff x = %d \lor x = %d' % (T(e), min(r1, r2), max(r1, r2)), 'Fórmula resolvente, ou procurar dois números com soma = −b e produto = c.')] + \
         [passo('Escrever na forma a(x − r₁)(x − r₂)', r'%s = %s' % (T(e), T(res)), 'Cada raiz r dá um fator (x − r).')]
    return ex('Fatoriza o trinómio.', T(e), 'fatorizado', res, ps)


@gen('fat_trinomio_a')
def _(r):
    a = r.choice([2, 3, -2, 5])
    r1, r2 = nz(r, -5, 5), nz(r, -5, 5)
    e = sp.expand(a * (x - r1) * (x - r2))
    res = sp.factor(e)
    ps = [passo('Calcular as raízes com a fórmula resolvente', r'%s = 0 \iff x = %d \lor x = %d' % (T(e), min(r1, r2), max(r1, r2)), 'x = (−b ± √(b² − 4ac)) / (2a).'),
          passo('Não esquecer o coeficiente a', r'%s = %s' % (T(e), T(res)), 'ax² + bx + c = a(x − r₁)(x − r₂). Sem o a à frente a expressão muda.')]
    return ex('Fatoriza completamente.', T(e), 'fatorizado', res, ps)


@gen('fat_ruffini')
def _(r):
    rs = r.sample([-3, -2, -1, 1, 2, 3, 4], 3)
    e = sp.expand((x - rs[0]) * (x - rs[1]) * (x - rs[2]))
    q = sp.expand((x - rs[1]) * (x - rs[2]))
    res = sp.factor(e)
    ps = [passo('Procurar uma raiz inteira entre os divisores do termo independente', r'P(%d) = 0' % rs[0], 'Se P tem coeficientes inteiros e coeficiente principal 1, as raízes inteiras dividem o termo independente.'),
          passo('Dividir pela regra de Ruffini', r'%s = (x - (%d))\,(%s)' % (T(e), rs[0], T(q)), 'Dividir por (x − r) baixa o grau em 1.'),
          passo('Fatorizar o quociente do 2.º grau', r'%s = %s' % (T(e), T(res)), 'Fórmula resolvente no trinómio que sobrou.')]
    return ex('Fatoriza completamente (tem raízes inteiras).', T(e), 'fatorizado', res, ps)


# ==================================================================
# BASES — frações algébricas
# ==================================================================
@gen('frac_dif_quadrados')
def _(r):
    a = nz(r, -6, 6)
    num, den = x ** 2 - a ** 2, x - a
    res = x + a
    lat = r'\frac{%s}{%s}' % (T(num), T(den))
    ps = [passo('Fatorizar o numerador', r'\frac{%s}{%s}' % (T(sp.Mul(x - a, x + a, evaluate=False)), T(den)), 'Diferença de quadrados.'),
          passo('Cortar o fator comum', r'= %s,\quad x \neq %d' % (T(res), a), 'Só se cortam fatores (coisas a multiplicar), nunca parcelas.')]
    return ex('Simplifica a fração.', lat, 'simplificado', res, ps)


@gen('frac_trinomio')
def _(r):
    r1, r2 = nz(r, -6, 6), nz(r, -6, 6)
    while r2 == r1:
        r2 = nz(r, -6, 6)
    num = sp.expand((x - r1) * (x - r2))
    den = x - r1
    res = x - r2
    lat = r'\frac{%s}{%s}' % (T(num), T(den))
    ps = [passo('Fatorizar o numerador (raízes do trinómio)', r'%s = %s' % (T(num), T(sp.Mul(x - r1, x - r2, evaluate=False))), 'Uma das raízes do numerador é a raiz do denominador: é isso que vai cortar.'),
          passo('Cortar o fator comum', r'\frac{%s}{%s} = %s' % (T(sp.Mul(x - r1, x - r2, evaluate=False)), T(den), T(res)), 'Válido para x ≠ %d.' % r1)]
    return ex('Simplifica a fração.', lat, 'simplificado', res, ps)


@gen('frac_dois_trinomios')
def _(r):
    c = nz(r, -5, 5)
    r1, r2 = nz(r, -5, 5, (c,)), nz(r, -5, 5, (c,))
    while r2 == r1:
        r2 = nz(r, -5, 5, (c,))
    num, den = sp.expand((x - c) * (x - r1)), sp.expand((x - c) * (x - r2))
    res = (x - r1) / (x - r2)
    lat = r'\frac{%s}{%s}' % (T(num), T(den))
    ps = [passo('Fatorizar numerador e denominador', r'\frac{%s}{%s}' % (T(sp.factor(num)), T(sp.factor(den))), 'Calcula as raízes de cada trinómio.'),
          passo('Cortar o fator comum', r'= %s' % T(res), 'O fator (x − %d) aparece em cima e em baixo.' % c)]
    return ex('Simplifica a fração.', lat, 'simplificado', res, ps)


# ==================================================================
# BASES — equações do 2.º grau
# ==================================================================
@gen('eq2_incompleta')
def _(r):
    if r.random() < 0.5:
        a, k = r.randint(1, 4), r.randint(1, 8)
        e = a * x ** 2 - a * k ** 2
        sol = [-k, k]
        ps = [passo('Isolar x²', r'x^2 = %d' % (k ** 2), 'Não há termo em x: isola-se x².'), passo('Duas soluções (±)', r'x = \pm %d' % k, 'Um quadrado positivo tem duas raízes: positiva e negativa.')]
    else:
        a, b = nz(r, -5, 5), nz(r, -9, 9)
        e = a * x ** 2 + b * x
        sol = [sp.Integer(0), sp.Rational(-b, a)]
        ps = [passo('Pôr x em evidência', r'%s = 0' % T(sp.Mul(x, a * x + b, evaluate=False)), 'Não há termo independente: x é fator comum.'),
              passo('Lei do anulamento do produto', r'x = 0 \lor %s = 0 \iff x = 0 \lor x = %s' % (T(a * x + b), T(sp.Rational(-b, a))), 'Um produto é zero quando um dos fatores é zero.')]
    return ex('Resolve a equação.', T(e) + ' = 0', 'solucoes', sol, ps, pergunta='Soluções separadas por ;')


@gen('eq2_completa')
def _(r):
    r1, r2 = nz(r, -8, 8), nz(r, -8, 8)
    e = sp.expand((x - r1) * (x - r2))
    ps = do_motor('equacao', poli_txt(e) + '=0', 'x') or []
    return ex('Resolve a equação.', T(e) + ' = 0', 'solucoes', sorted({sp.Integer(r1), sp.Integer(r2)}), ps, pergunta='Soluções separadas por ;',
              solver={'tipo': 'equacao', 'a': poli_txt(e) + '=0'})


@gen('eq2_coef_a')
def _(r):
    a = r.choice([2, 3, 4, 6])
    r1 = sp.Rational(nz(r, -5, 5), a)
    r2 = nz(r, -4, 4)
    e = sp.expand(a * (x - r1) * (x - r2))
    ps = do_motor('equacao', poli_txt(e) + '=0', 'x') or []
    return ex('Resolve a equação.', T(e) + ' = 0', 'solucoes', list({r1, sp.Integer(r2)}), ps, pergunta='Soluções separadas por ; (frações servem, ex.: 3/2)',
              solver={'tipo': 'equacao', 'a': poli_txt(e) + '=0'})


# ==================================================================
# BASES — logaritmos
# ==================================================================
@gen('log_definicao')
def _(r):
    b = r.choice([2, 3, 5, 10])
    k = r.choice([-2, -1, 2, 3, 4] if b < 5 else [-1, 2, 3])
    arg = sp.Integer(b) ** k
    lat = r'\log_{%d}\left(%s\right)' % (b, T(arg))
    ps = [passo('Pela definição: a que expoente tenho de elevar a base?', r'\log_{%d}(%s) = y \iff %d^{y} = %s' % (b, T(arg), b, T(arg)), 'log_b(a) é o expoente a que se eleva b para obter a.'),
          passo('Escrever o argumento como potência da base', r'%s = %d^{%d} \Rightarrow y = %d' % (T(arg), b, k, k), 'Expoentes negativos: 1/b^k = b^(−k).')]
    return ex('Calcula o valor exato.', lat, 'valor', sp.Integer(k), ps)


@gen('log_ln_exp')
def _(r):
    if r.random() < 0.5:
        k = nz(r, -4, 6)
        lat = r'\ln\left(e^{%d}\right)' % k
        res = sp.Integer(k)
        ps = [passo('ln e exp são funções inversas', r'\ln(e^{%d}) = %d' % (k, k), 'ln(e^a) = a para todo o a real.')]
    else:
        k, m = r.randint(2, 9), r.randint(2, 3)
        lat = r'e^{%d\ln %d}' % (m, k)
        res = sp.Integer(k ** m)
        ps = [passo('Passar o coeficiente para expoente do argumento', r'%d\ln %d = \ln(%d^{%d}) = \ln %d' % (m, k, k, m, k ** m), 'n·ln a = ln(aⁿ).'),
              passo('e e ln anulam-se', r'e^{\ln %d} = %d' % (k ** m, k ** m), 'e^(ln a) = a para a > 0.')]
    return ex('Calcula o valor exato.', lat, 'valor', res, ps)


@gen('log_raiz')
def _(r):
    b = r.choice([2, 3, 5])
    k = r.randint(1, 4)
    n = r.choice([2, 3])
    res = sp.Rational(k, n)
    lat = r'\log_{%d}\left(\sqrt[%d]{%d}\right)' % (b, n, b ** k) if n == 3 else r'\log_{%d}\left(\sqrt{%d}\right)' % (b, b ** k)
    ps = [passo('Escrever a raiz como potência', r'\sqrt[%d]{%d} = %d^{%d/%d}' % (n, b ** k, b, k, n), 'ⁿ√(b^k) = b^(k/n).'),
          passo('Aplicar a definição', r'\log_{%d}\left(%d^{%s}\right) = %s' % (b, b, T(res), T(res)), 'log_b(b^y) = y.')]
    return ex('Calcula o valor exato.', lat, 'valor', res, ps)


@gen('logp_soma')
def _(r):
    b, p, q = r.choice([(6, 4, 9), (6, 3, 12), (6, 2, 18), (10, 4, 25), (10, 2, 50), (10, 20, 5), (12, 3, 48), (15, 5, 45), (6, 8, 27), (2, 4, 8), (3, 9, 27)])
    total = p * q
    k = sp.log(total, b)
    lat = r'\log_{%d} %d + \log_{%d} %d' % (b, p, b, q)
    ps = [passo('Soma de logaritmos = logaritmo do produto', r'\log_{%d}(%d\cdot %d) = \log_{%d} %d' % (b, p, q, b, total), 'log(a) + log(b) = log(a·b), com a mesma base.'),
          passo('Definição', r'%d = %d^{%s} \Rightarrow \log_{%d} %d = %s' % (total, b, T(k), b, total, T(k)), '')]
    return ex('Calcula sem calculadora.', lat, 'valor', sp.Integer(k), ps)


@gen('logp_diferenca')
def _(r):
    b = r.choice([2, 3, 5])
    k = r.randint(1, 3)
    q = r.choice([3, 5, 7, 6]) if b != 3 else r.choice([2, 5, 7])
    p = q * b ** k
    lat = r'\log_{%d} %d - \log_{%d} %d' % (b, p, b, q)
    ps = [passo('Diferença de logaritmos = logaritmo do quociente', r'\log_{%d}\frac{%d}{%d} = \log_{%d} %d' % (b, p, q, b, b ** k), 'log(a) − log(b) = log(a/b).'),
          passo('Definição', r'\log_{%d} %d = %d' % (b, b ** k, k), '')]
    return ex('Calcula sem calculadora.', lat, 'valor', sp.Integer(k), ps)


@gen('logp_coeficiente')
def _(r):
    b = r.choice([2, 3])
    a = r.choice([6, 12, 10]) if b == 2 else r.choice([6, 15, 12])
    c = a * a
    # 2 log_b a - log_b (a^2 / b^k)
    k = r.randint(1, 3)
    d = sp.Rational(c, b ** k)
    if d.q != 1:
        k = 1
        d = sp.Rational(c, b)
    lat = r'2\log_{%d} %d - \log_{%d} %s' % (b, a, b, T(d))
    ps = [passo('Coeficiente passa a expoente', r'2\log_{%d} %d = \log_{%d} %d' % (b, a, b, c), 'n·log(a) = log(aⁿ).'),
          passo('Diferença = log do quociente', r'\log_{%d}\frac{%d}{%s} = \log_{%d} %d = %d' % (b, c, T(d), b, b ** k, k), '')]
    return ex('Calcula sem calculadora.', lat, 'valor', sp.Integer(k), ps)


# ==================================================================
# BASES — equações exponenciais e logarítmicas
# ==================================================================
@gen('eqexp_mesma_base')
def _(r):
    b = r.choice([2, 3, 5])
    k = r.randint(2, 4)
    a, c = r.choice([1, 2, 3]), r.randint(-3, 3)
    sol = sp.Rational(k - c, a)
    expo = T(a * x + c)
    lat = r'%d^{%s} = %d' % (b, expo, b ** k)
    ps = [passo('Escrever os dois membros como potências da mesma base', r'%d^{%s} = %d^{%d}' % (b, expo, b, k), 'Se as bases são iguais, os expoentes têm de ser iguais (a exponencial é injetiva).'),
          passo('Igualar os expoentes', r'%s = %d \iff x = %s' % (expo, k, T(sol)), '')]
    return ex('Resolve a equação.', lat, 'solucoes', [sol], ps, pergunta='Escreve o valor de x')


@gen('eqlog_definicao')
def _(r):
    b = r.choice([2, 3, 10])
    k = r.randint(1, 3)
    a, c = r.choice([1, 2, 3]), r.randint(-5, 5)
    sol = sp.Rational(b ** k - c, a)
    lat = r'\log_{%d}\left(%s\right) = %d' % (b, T(a * x + c), k)
    ps = [passo('Pela definição de logaritmo', r'%s = %d^{%d} = %d' % (T(a * x + c), b, k, b ** k), 'log_b(A) = k ⟺ A = b^k.'),
          passo('Resolver a equação do 1.º grau', r'x = %s' % T(sol), ''),
          passo('Verificar o domínio', r'%s > 0 \text{ para } x = %s\ \checkmark' % (T(a * x + c), T(sol)), 'O argumento de um logaritmo tem de ser positivo.')]
    return ex('Resolve a equação.', lat, 'solucoes', [sol], ps, pergunta='Escreve o valor de x')


@gen('eqexp_mudanca')
def _(r):
    k = r.randint(2, 6)
    t = sp.Symbol('t')
    lat = r'e^{2x} - %d e^{x} + %d = 0' % (k + 1, k)
    sol = [sp.Integer(0), sp.log(k)]
    ps = [passo('Mudança de variável t = eˣ', r't^2 - %d t + %d = 0' % (k + 1, k), 'e^(2x) = (eˣ)² = t².'),
          passo('Resolver em t', r't = 1 \lor t = %d' % k, 'Equação do 2.º grau.'),
          passo('Voltar a x', r'e^x = 1 \iff x = 0,\qquad e^x = %d \iff x = \ln %d' % (k, k), 'eˣ = a ⟺ x = ln a (a > 0).')]
    return ex('Resolve a equação.', lat, 'solucoes', sol, ps, pergunta='Soluções separadas por ; (usa ln, ex.: ln(3))')


# ==================================================================
# BASES — trigonometria
# ==================================================================
ANG1 = [sp.pi / 6, sp.pi / 4, sp.pi / 3]
FUN = [('sin', sp.sin, r'\sin'), ('cos', sp.cos, r'\cos'), ('tan', sp.tan, r'\tan')]


@gen('trig_notaveis')
def _(r):
    a = r.choice(ANG1 + [sp.Integer(0), sp.pi / 2])
    nome, f, tx = r.choice(FUN[:2] if a == sp.pi / 2 else FUN)
    res = f(a)
    lat = r'%s\left(%s\right)' % (tx, T(a))
    ps = [passo('Usar a tabela de valores notáveis', r'%s\left(%s\right) = %s' % (tx, T(a), T(res)), 'Memoriza sen: 0, 1/2, √2/2, √3/2, 1 (para 0, π/6, π/4, π/3, π/2); o cos é a mesma lista ao contrário; tg = sen/cos.')]
    return ex('Calcula o valor exato.', lat, 'valor', res, ps)


@gen('trig_quadrantes')
def _(r):
    base = r.choice(ANG1)
    q = r.choice([1, 2, 3])
    a = [sp.pi - base, sp.pi + base, 2 * sp.pi - base][q - 1]
    nome, f, tx = r.choice(FUN)
    res = f(a)
    sinal = {('sin', 1): '+', ('sin', 2): '−', ('sin', 3): '−', ('cos', 1): '−', ('cos', 2): '−', ('cos', 3): '+', ('tan', 1): '−', ('tan', 2): '+', ('tan', 3): '−'}[(nome, q)]
    quad = ['2.º', '3.º', '4.º'][q - 1]
    ps = [passo('Ângulo de referência', r'%s = %s' % (T(a), ['\\pi - ' + T(base), '\\pi + ' + T(base), '2\\pi - ' + T(base)][q - 1]), 'Escreve o ângulo como π ± α ou 2π − α com α no 1.º quadrante.'),
          passo('Sinal no quadrante', r'\text{%s quadrante: } %s \text{ tem sinal } %s' % (quad, tx, sinal), 'Círculo: sen > 0 em cima, cos > 0 à direita, tg > 0 no 1.º e 3.º.'),
          passo('Resultado', r'%s\left(%s\right) = %s' % (tx, T(a), T(res)), '')]
    return ex('Calcula o valor exato.', r'%s\left(%s\right)' % (tx, T(a)), 'valor', res, ps)


@gen('trig_equacao')
def _(r):
    nome, f, tx = r.choice(FUN[:2])
    base = r.choice(ANG1)
    v = f(base)
    if nome == 'sin':
        sol = [base, sp.pi - base]
    else:
        sol = [base, 2 * sp.pi - base]
    lat = r'%s x = %s,\quad x\in[0, 2\pi[' % (tx, T(v))
    ps = [passo('Ângulo do 1.º quadrante com esse valor', r'%s\left(%s\right) = %s' % (tx, T(base), T(v)), 'Tabela de valores notáveis.'),
          passo('Segunda solução por simetria', r'x = %s \lor x = %s' % (T(sol[0]), T(sol[1])), 'sen: x e π − x têm o mesmo seno; cos: x e 2π − x têm o mesmo cosseno.')]
    return ex('Resolve no intervalo indicado.', lat, 'solucoes', sol, ps, pergunta='Soluções separadas por ; (usa pi, ex.: 5pi/6)')


# ==================================================================
# CÁLCULO — limites
# ==================================================================
def ex_limite(r, f, a, enun='Calcula o limite.', lado=''):
    res = sp.limit(f, x, a, dir=lado or '+-') if lado == '' and a not in (sp.oo, -sp.oo) else sp.limit(f, x, a, dir=lado or '+')
    if a in (sp.oo, -sp.oo):
        res = sp.limit(f, x, a)
    at = 'oo' if a == sp.oo else ('-oo' if a == -sp.oo else poli_txt(a))
    ps = do_motor('limite', poli_txt(f), 'x', at, lado) or [passo('Resultado', T(res))]
    pt = T(a) + ('^{+}' if lado == '+' else '^{-}' if lado == '-' else '')
    lat = r'\lim_{x \to %s} %s' % (pt, T(f))
    return ex(enun, lat, 'valor', res, ps, pergunta='Escreve o valor (usa oo para ∞)', solver={'tipo': 'limite', 'a': poli_txt(f), 'b': at})


@gen('lim_polinomio')
def _(r):
    f = r.randint(1, 3) * x ** 2 + nz(r, -5, 5) * x + r.randint(-6, 6)
    return ex_limite(r, f, nz(r, -3, 3))


@gen('lim_racional_continuo')
def _(r):
    a = nz(r, -3, 3)
    p = nz(r, -4, 4, (a,))
    f = (x ** 2 + nz(r, -5, 5)) / (x - p)
    return ex_limite(r, f, a)


@gen('lim_transcendente')
def _(r):
    a = r.choice([0, 1, 2])
    c = r.choice([sp.exp(x) + x, sp.sqrt(x + 4) * x, sp.log(x + 1) + x ** 2, sp.cos(sp.pi * x) * (x + 1)])
    return ex_limite(r, c, a)


@gen('lim00_dif_quadrados')
def _(r):
    a = nz(r, -6, 6)
    k = r.randint(1, 3)
    f = (k * x ** 2 - k * a ** 2) / (x - a)
    return ex_limite(r, f, a)


@gen('lim00_trinomio')
def _(r):
    r1, r2 = nz(r, -5, 5), nz(r, -5, 5)
    while r2 == r1:
        r2 = nz(r, -5, 5)
    f = sp.expand((x - r1) * (x - r2)) / (x - r1)
    return ex_limite(r, f, r1)


@gen('lim00_dois_trinomios')
def _(r):
    c = nz(r, -4, 4)
    r1, r2 = nz(r, -5, 5, (c,)), nz(r, -5, 5, (c,))
    while r2 == r1:
        r2 = nz(r, -5, 5, (c,))
    f = sp.expand((x - c) * (x - r1)) / sp.expand((x - c) * (x - r2))
    return ex_limite(r, f, c)


@gen('liminf_grau_menor')
def _(r):
    f = (nz(r, -6, 6) * x + r.randint(-5, 5)) / (r.randint(1, 4) * x ** 2 + r.randint(1, 5))
    return ex_limite(r, f, r.choice([sp.oo, -sp.oo]))


@gen('liminf_grau_igual')
def _(r):
    a, c = nz(r, -6, 6), nz(r, -5, 5)
    f = (a * x ** 2 + r.randint(-5, 5) * x + 1) / (c * x ** 2 + nz(r, -4, 4))
    return ex_limite(r, f, r.choice([sp.oo, -sp.oo]))


@gen('liminf_grau_maior')
def _(r):
    a, c = nz(r, -4, 4), nz(r, 1, 4)
    f = (a * x ** 3 + r.randint(-3, 3) * x) / (c * x ** 2 + 1)
    return ex_limite(r, f, r.choice([sp.oo, -sp.oo]))


@gen('limnot_seno')
def _(r):
    a, b = nz(r, 1, 7), nz(r, 1, 6)
    f = sp.sin(a * x) / (b * x)
    return ex_limite(r, f, 0)


@gen('limnot_exp')
def _(r):
    a, b = nz(r, -5, 5), nz(r, 1, 6)
    f = (sp.exp(a * x) - 1) / (b * x)
    return ex_limite(r, f, 0)


@gen('limnot_seno_seno')
def _(r):
    a, b = nz(r, 1, 7), nz(r, 1, 7)
    f = sp.sin(a * x) / sp.sin(b * x) if r.random() < 0.5 else sp.tan(a * x) / (b * x)
    return ex_limite(r, f, 0)


# ==================================================================
# CÁLCULO — assíntotas
# ==================================================================
@gen('ass_vertical')
def _(r):
    k, p, c = nz(r, -6, 6), nz(r, -6, 6), r.randint(-5, 5)
    f = k / (x - p) + c
    f_ = sp.together(f)
    ps = [passo('Procurar onde o denominador se anula', r'x - (%d) = 0 \iff x = %d' % (p, p), 'Assíntotas verticais aparecem onde a função "explode": denominador 0 e numerador ≠ 0.'),
          passo('Confirmar com o limite', r'\lim_{x\to %d^{\pm}} %s = \pm\infty' % (p, T(f_)), 'Se o limite lateral é ±∞, x = %d é assíntota vertical.' % p)]
    return ex('Qual é a assíntota vertical do gráfico?', 'f(x) = ' + T(f_), 'valor', sp.Integer(p), ps, pergunta='Escreve o valor: x = …', prefixo='x =')


@gen('ass_horizontal')
def _(r):
    a, c = nz(r, -6, 6), nz(r, -4, 4)
    b, d = r.randint(-5, 5), nz(r, -5, 5)
    if a * d == b * c:
        b += 1
    f = (a * x + b) / (c * x + d)
    res = sp.Rational(a, c)
    ps = [passo('Calcular o limite no infinito', r'\lim_{x\to\pm\infty} %s = \frac{%d}{%d} = %s' % (T(f), a, c, T(res)), 'Mesmo grau em cima e em baixo: o limite é o quociente dos coeficientes principais.'),
          passo('Assíntota horizontal', r'y = %s' % T(res), 'Se lim f(x) = L (finito) quando x → ±∞, a reta y = L é assíntota horizontal.')]
    return ex('Qual é a assíntota horizontal do gráfico?', 'f(x) = ' + T(f), 'valor', res, ps, pergunta='Escreve o valor: y = …', prefixo='y =')


@gen('ass_obliqua')
def _(r):
    a, d = nz(r, -3, 3), nz(r, -4, 4)
    m, b = a, nz(r, -5, 5)
    resto = nz(r, -6, 6)
    f = sp.cancel((m * x + b) * (x - d) + resto) / (x - d)
    num = sp.expand((m * x + b) * (x - d) + resto)
    f = num / (x - d)
    res = m * x + b
    ps = [passo('Declive: m = lim f(x)/x', r'm = \lim_{x\to\infty}\frac{f(x)}{x} = %d' % m, 'Grau do numerador = grau do denominador + 1: há assíntota oblíqua.'),
          passo('Ordenada: b = lim (f(x) − mx)', r'b = \lim_{x\to\infty}\left(f(x) - %s\right) = %d' % (T(m * x), b), 'Ou faz a divisão de polinómios: o quociente é a assíntota.'),
          passo('Assíntota oblíqua', r'y = %s' % T(res), '')]
    return ex('Qual é a assíntota oblíqua do gráfico?', 'f(x) = ' + T(f), 'expr', res, ps, pergunta='Escreve: y = …', prefixo='y =')


# ==================================================================
# CÁLCULO — derivadas
# ==================================================================
def ex_derivada(f, enun='Calcula a derivada.'):
    res = sp.diff(f, x)
    ps = do_motor('derivada', poli_txt(f), 'x', '1') or [passo('Resultado', T(res))]
    return ex(enun, r"f(x) = %s" % T(f), 'expr', res, ps, pergunta="f'(x) =", solver={'tipo': 'derivada', 'a': poli_txt(f)}, prefixo="f'(x) =")


@gen('der_polinomio')
def _(r):
    f = nz(r, -5, 5) * x ** r.randint(3, 5) + nz(r, -6, 6) * x ** 2 + nz(r, -9, 9) * x + r.randint(-9, 9)
    return ex_derivada(f)


@gen('der_potencias_reais')
def _(r):
    c = r.choice([sp.sqrt(x), 1 / x, 1 / x ** 2, x ** sp.Rational(3, 2), x ** sp.Rational(1, 3), 1 / sp.sqrt(x)])
    f = nz(r, -4, 6) * c + nz(r, -5, 5) * x ** 2
    return ex_derivada(f)


@gen('der_soma_mista')
def _(r):
    f = nz(r, -4, 4) * x ** 3 + nz(r, -5, 5) * sp.sqrt(x) + nz(r, -4, 4) / x
    return ex_derivada(f)


@gen('der_exp_ln')
def _(r):
    f = nz(r, -5, 5) * sp.exp(x) + nz(r, -6, 6) * sp.log(x) + nz(r, -4, 4) * x
    return ex_derivada(f)


@gen('der_trig')
def _(r):
    f = nz(r, -5, 5) * sp.sin(x) + nz(r, -5, 5) * sp.cos(x)
    if r.random() < 0.4:
        f += nz(r, -3, 3) * sp.tan(x)
    return ex_derivada(f)


@gen('der_elem_mista')
def _(r):
    f = nz(r, -3, 3) * x ** 2 + nz(r, -4, 4) * sp.exp(x) + nz(r, -4, 4) * sp.sin(x) + nz(r, -3, 3) * sp.log(x)
    return ex_derivada(f)


@gen('der_produto_exp')
def _(r):
    return ex_derivada(x ** r.randint(1, 4) * sp.exp(x))


@gen('der_produto_trig')
def _(r):
    return ex_derivada(x ** r.randint(1, 3) * r.choice([sp.sin(x), sp.cos(x)]))


@gen('der_produto_ln')
def _(r):
    return ex_derivada((x ** r.randint(1, 3) + nz(r, -4, 4)) * sp.log(x))


@gen('der_quociente_linear')
def _(r):
    a, b, c, d = nz(r, -5, 5), r.randint(-6, 6), nz(r, -4, 4), nz(r, -6, 6)
    if a * d == b * c:
        d += 1
    return ex_derivada((a * x + b) / (c * x + d))


@gen('der_quociente_trig')
def _(r):
    return ex_derivada(r.choice([sp.sin(x), sp.cos(x)]) / x ** r.randint(1, 2))


@gen('der_quociente_exp')
def _(r):
    return ex_derivada(sp.exp(x) / (x ** 2 + r.randint(1, 5)))


@gen('der_cadeia_potencia')
def _(r):
    return ex_derivada((nz(r, -4, 5) * x + nz(r, -6, 6)) ** r.randint(3, 6))


@gen('der_cadeia_trig_exp')
def _(r):
    a, b = nz(r, -4, 4), r.randint(-5, 5)
    g = a * x ** 2 + b
    return ex_derivada(r.choice([sp.sin(g), sp.cos(g), sp.exp(g)]))


@gen('der_cadeia_ln_raiz')
def _(r):
    a = r.randint(1, 9)
    return ex_derivada(r.choice([sp.log(x ** 2 + a), sp.sqrt(nz(r, 1, 5) * x + a), sp.log(sp.cos(x)) if r.random() < 0.3 else sp.sqrt(x ** 2 + a)]))


# ==================================================================
# CÁLCULO — reta tangente
# ==================================================================
def ex_tangente(f, a):
    fa = f.subs(x, a)
    m = sp.diff(f, x).subs(x, a)
    res = sp.expand(m * (x - a) + fa)
    ps = [passo('Ponto de tangência', r'f(%s) = %s' % (T(a), T(sp.simplify(fa))), 'A reta passa no ponto (a, f(a)).'),
          passo('Declive = derivada no ponto', r"f'(x) = %s,\quad m = f'(%s) = %s" % (T(sp.diff(f, x)), T(a), T(sp.simplify(m))), 'O declive da tangente é f\'(a).'),
          passo('Equação da reta', r'y - %s = %s\,(x - %s) \iff y = %s' % (T(sp.simplify(fa)), T(sp.simplify(m)), T(a), T(res)), 'y − f(a) = f\'(a)(x − a).')]
    return ex('Escreve a equação da reta tangente ao gráfico de f no ponto de abcissa %s.' % ('$' + T(a) + '$'), 'f(x) = ' + T(f), 'expr', res, ps, pergunta='y = …', prefixo='y =')


@gen('tang_polinomio')
def _(r):
    return ex_tangente(nz(r, -3, 3) * x ** 2 + nz(r, -5, 5) * x + r.randint(-5, 5), r.randint(-2, 2))


@gen('tang_transcendente')
def _(r):
    c = r.choice([(sp.exp(x) * nz(r, 1, 3), 0), (sp.log(x) * nz(r, 1, 4), 1), (sp.sin(x) + x, 0), (x * sp.exp(x), 0)])
    return ex_tangente(*c)


# ==================================================================
# CÁLCULO — L'Hôpital
# ==================================================================
@gen('lhop_00')
def _(r):
    a = nz(r, 1, 6)
    f = r.choice([sp.log(1 + a * x) / x, sp.log(x) / (x - 1), (sp.exp(a * x) - 1 - a * x) / x ** 2, (x - sp.sin(x)) / x ** 3])
    pt = 1 if f.has(sp.log(x)) else 0
    return ex_limite(r, f, pt, enun="Calcula o limite (usa a regra de L'Hôpital).")


@gen('lhop_inf')
def _(r):
    n = r.randint(1, 4)
    f = r.choice([x ** n / sp.exp(x), sp.log(x) / x ** r.randint(1, 2), sp.exp(x) / x ** n])
    return ex_limite(r, f, sp.oo, enun="Calcula o limite (usa a regra de L'Hôpital).")


@gen('lhop_0inf')
def _(r):
    n = r.randint(1, 3)
    f = x ** n * sp.log(x)
    return ex_limite(r, f, 0, enun="Calcula o limite (0·∞: transforma num quociente).", lado='+')


# ==================================================================
# CÁLCULO — pontos críticos
# ==================================================================
@gen('crit_cubica')
def _(r):
    p, q = r.sample([-3, -2, -1, 0, 1, 2, 3], 2)
    fp = 3 * (x - p) * (x - q)
    f = sp.integrate(sp.expand(fp), x) + r.randint(-5, 5)
    sol = sorted([sp.Integer(p), sp.Integer(q)])
    ps = [passo('Derivar', r"f'(x) = %s" % T(sp.expand(fp)), 'Os pontos críticos são os zeros de f\'.'),
          passo("Resolver f'(x) = 0", r'%s = 0 \iff x = %d \lor x = %d' % (T(sp.expand(fp)), sol[0], sol[1]), 'Fórmula resolvente ou fatorização.')]
    return ex('Determina os pontos críticos de f (zeros da derivada).', 'f(x) = ' + T(f), 'solucoes', sol, ps, pergunta='Valores de x separados por ;')


@gen('crit_exp')
def _(r):
    a = nz(r, -3, 3)
    f = x * sp.exp(a * x) if r.random() < 0.5 else x ** 2 * sp.exp(a * x)
    fp = sp.factor(sp.diff(f, x))
    sol = sorted(set(sp.solve(sp.diff(f, x), x)), key=lambda s: float(s))
    ps = [passo('Derivar (regra do produto)', r"f'(x) = %s" % T(fp), 'A exponencial nunca é zero, por isso basta o outro fator.'),
          passo("Resolver f'(x) = 0", r'x \in \{%s\}' % r',\;'.join(T(s) for s in sol), '')]
    return ex('Determina os pontos críticos de f.', 'f(x) = ' + T(f), 'solucoes', sol, ps, pergunta='Valores de x separados por ;')


@gen('crit_racional')
def _(r):
    a = r.randint(1, 9)
    f = x + a ** 2 / x if r.random() < 0.5 else x / (x ** 2 + a ** 2)
    sol = sorted(set(sp.solve(sp.diff(f, x), x)), key=lambda s: float(s))
    ps = [passo('Derivar', r"f'(x) = %s" % T(sp.factor(sp.diff(f, x))), ''),
          passo("Numerador de f' igual a zero", r'x \in \{%s\}' % r',\;'.join(T(s) for s in sol), 'Uma fração é zero quando o numerador é zero (com o denominador ≠ 0).')]
    return ex('Determina os pontos críticos de f.', 'f(x) = ' + T(f), 'solucoes', sol, ps, pergunta='Valores de x separados por ;')


# ==================================================================
# CÁLCULO — primitivas
# ==================================================================
def ex_primitiva(f, enun='Calcula a primitiva.'):
    res = sp.integrate(f, x)
    ps = do_motor('integral', poli_txt(f), 'x', '', '') or [passo('Resultado', T(res) + ' + C')]
    return ex(enun, r'\int %s\,dx' % T(f), 'primitiva', res, ps, pergunta='Primitiva (o + C é opcional)', solver={'tipo': 'integral', 'a': poli_txt(f)})


@gen('prim_polinomio')
def _(r):
    return ex_primitiva(nz(r, -6, 6) * x ** r.randint(2, 4) + nz(r, -6, 6) * x + r.randint(-9, 9))


@gen('prim_elementares')
def _(r):
    return ex_primitiva(nz(r, -5, 5) / x + nz(r, -5, 5) * sp.exp(x) + nz(r, -4, 4) * r.choice([sp.cos(x), sp.sin(x)]))


@gen('prim_potencias_reais')
def _(r):
    return ex_primitiva(nz(r, -4, 6) * r.choice([sp.sqrt(x), 1 / x ** 2, 1 / sp.sqrt(x), x ** sp.Rational(2, 3)]) + nz(r, -3, 3) * r.choice([1 / (x ** 2 + 1), 1]))


@gen('psub_linear')
def _(r):
    a, b = nz(r, -4, 5), nz(r, -6, 6)
    g = a * x + b
    return ex_primitiva(r.choice([g ** r.randint(2, 5), sp.exp(g), sp.cos(g), 1 / g]))


@gen('psub_composta')
def _(r):
    a = r.randint(1, 6)
    return ex_primitiva(r.choice([x * (x ** 2 + a) ** r.randint(2, 4), x * sp.exp(x ** 2), x * sp.sin(x ** 2 + a), x / sp.sqrt(x ** 2 + a)]))


@gen('psub_derivada_sobre_funcao')
def _(r):
    b, c = r.randint(-5, 5), r.randint(1, 9)
    return ex_primitiva(r.choice([(2 * x + b) / (x ** 2 + b * x + c), sp.cos(x) * sp.sin(x) ** r.randint(2, 4), sp.sin(x) / sp.cos(x), sp.log(x) / x]))


@gen('ppartes_exp')
def _(r):
    a = nz(r, -3, 3)
    return ex_primitiva(x * sp.exp(a * x))


@gen('ppartes_trig')
def _(r):
    a = nz(r, 1, 4)
    return ex_primitiva(x * r.choice([sp.sin(a * x), sp.cos(a * x)]))


@gen('ppartes_ln')
def _(r):
    return ex_primitiva(r.choice([sp.log(x), x * sp.log(x), x ** 2 * sp.log(x)]))


@gen('pfrac_simples')
def _(r):
    a, b = r.sample([-4, -3, -2, -1, 1, 2, 3, 4], 2)
    return ex_primitiva(1 / sp.expand((x - a) * (x - b)))


@gen('pfrac_numerador')
def _(r):
    a, b = r.sample([-4, -3, -2, -1, 1, 2, 3, 4], 2)
    p, q = nz(r, -4, 4), r.randint(-5, 5)
    return ex_primitiva((p * x + q) / sp.expand((x - a) * (x - b)))


# ==================================================================
# CÁLCULO — integral definido e áreas
# ==================================================================
def ex_definido(f, a, b, enun='Calcula o integral definido.'):
    res = sp.integrate(f, (x, a, b))
    ps = do_motor('integral', poli_txt(f), 'x', poli_txt(a), poli_txt(b)) or [passo('Resultado', T(res))]
    return ex(enun, r'\int_{%s}^{%s} %s\,dx' % (T(a), T(b), T(f)), 'valor', sp.nsimplify(res), ps, pergunta='Valor exato (frações, ln, e e pi servem)',
              solver={'tipo': 'integral', 'a': poli_txt(f), 'b': poli_txt(a), 'c': poli_txt(b)})


@gen('idef_polinomio')
def _(r):
    a = r.randint(-2, 1)
    b = a + r.randint(1, 3)
    return ex_definido(nz(r, -3, 3) * x ** 2 + nz(r, -4, 4) * x + r.randint(-3, 3), a, b)


@gen('idef_elementares')
def _(r):
    c = r.choice([(sp.exp(x), 0, 1), (1 / x, 1, sp.E), (sp.cos(x), 0, sp.pi / 2), (sp.sin(x), 0, sp.pi), (1 / x, 1, 2)])
    k = nz(r, 1, 4)
    return ex_definido(k * c[0], c[1], c[2])


@gen('idef_substituicao')
def _(r):
    c = r.choice([(x * sp.exp(x ** 2), 0, 1), (2 * x / (x ** 2 + 1), 0, 1), (x * (x ** 2 + 1) ** 2, 0, 1), (sp.cos(x) * sp.sin(x), 0, sp.pi / 2)])
    return ex_definido(*c)


@gen('area_sob_curva')
def _(r):
    a = r.randint(0, 1)
    b = a + r.randint(1, 3)
    f = x ** 2 + r.randint(1, 4)
    area = sp.integrate(f, (x, a, b))
    ps = [passo('A função é positiva em [%d, %d]' % (a, b), r'%s > 0' % T(f), 'Se f ≥ 0, a área é simplesmente o integral.'),
          passo('Primitivar e aplicar Barrow', r'\int_{%d}^{%d} %s\,dx = \left[%s\right]_{%d}^{%d} = %s' % (a, b, T(f), T(sp.integrate(f, x)), a, b, T(area)), 'F(b) − F(a).')]
    return ex('Calcula a área da região limitada pelo gráfico de f, pelo eixo Ox e pelas retas x = %d e x = %d.' % (a, b), 'f(x) = ' + T(f), 'valor', area, ps, pergunta='Área (valor exato)')


@gen('area_entre_curvas')
def _(r):
    p, q = sorted(r.sample([-3, -2, -1, 0, 1, 2, 3], 2))
    k = r.randint(0, 3)
    reta = (p + q) * x - p * q + k
    par = x ** 2 + k
    area = sp.integrate(reta - par, (x, p, q))
    ps = [passo('Pontos de interseção', r'%s = %s \iff x = %d \lor x = %d' % (T(par), T(sp.expand(reta)), p, q), 'Iguala as duas funções.'),
          passo('Qual está por cima?', r'\text{Em } ]%d, %d[,\ %s \ge %s' % (p, q, T(sp.expand(reta)), T(par)), 'Testa um ponto do meio do intervalo.'),
          passo('Integral de (cima − baixo)', r'A = \int_{%d}^{%d}\left(%s\right)dx = %s' % (p, q, T(sp.expand(reta - par)), T(area)), '')]
    return ex('Calcula a área da região limitada pelos gráficos de f e g.', r'f(x) = %s,\quad g(x) = %s' % (T(par), T(sp.expand(reta))), 'valor', area, ps, pergunta='Área (valor exato)')


# ==================================================================
# Verificação
# ==================================================================
PONTOS = (0.37, 1.3, 2.71, 3.9)


def _ler(txt):
    t = str(txt).strip()
    t = re.sub(r"^\s*(y|f'\(x\)|f\s*'\s*\(x\)|f\(x\)|x)\s*=", '', t)
    t = re.sub(r'\+\s*[Cc]\s*$', '', t)
    return P(t)


def _igual_num(a, b, pts=PONTOS):
    usados = 0
    for v in pts:
        try:
            va, vb = complex(sp.N(a.subs(x, v))), complex(sp.N(b.subs(x, v)))
            if any(map(lambda z: z != z, [va.real, vb.real])):
                continue
            if abs(va - vb) > 1e-7 * max(1, abs(vb)):
                return False
            usados += 1
        except Exception:
            continue
    return usados >= 2


def _igual(a, b):
    try:
        if sp.simplify(a - b) == 0:
            return True
    except Exception:
        pass
    return _igual_num(a, b)


def verificar(tipo, resposta, certo_srepr, var='x'):
    try:
        if not str(resposta).strip():
            return err('Escreve primeiro a tua resposta.')
        alvo = sp.sympify(certo_srepr)
        if tipo == 'solucoes':
            partes = [s for s in re.split(r';|\bou\b|\bv\b|∨', str(resposta)) if s.strip()]
            dados = [_ler(s) for s in partes]
            alvo_l = list(alvo)
            if len(dados) != len(alvo_l):
                return ok(certo=False, nota='Tens %d solução(ões); são %d.' % (len(dados), len(alvo_l)))
            usados = set()
            for d in dados:
                hit = None
                for i, a in enumerate(alvo_l):
                    if i not in usados and _igual(d, a):
                        hit = i
                        break
                if hit is None:
                    return ok(certo=False)
                usados.add(hit)
            return ok(certo=True)
        v = _ler(resposta)
        if tipo == 'valor':
            if alvo in (sp.oo, -sp.oo, sp.zoo):
                return ok(certo=bool(v == alvo))
            try:
                if sp.simplify(v - alvo) == 0:
                    return ok(certo=True)
            except Exception:
                pass
            try:
                return ok(certo=bool(abs(complex(sp.N(v)) - complex(sp.N(alvo))) < 1e-6 * max(1, abs(complex(sp.N(alvo))))))
            except Exception:
                return ok(certo=False)
        if tipo == 'primitiva':
            dif = sp.diff(v, x) - sp.diff(alvo, x)
            try:
                if sp.simplify(dif) == 0:
                    return ok(certo=True)
            except Exception:
                pass
            return ok(certo=bool(_igual_num(sp.diff(v, x), sp.diff(alvo, x), (5.3, 7.1, 9.7, 0.37, 1.3))))
        if tipo == 'fatorizado':
            if not _igual(v, alvo):
                return ok(certo=False)
            fat = sp.factor_list(sp.expand(v))
            if not (v.is_Mul or v.is_Pow):
                return ok(certo=False, nota='O valor está certo, mas não está fatorizado (tem de ser um produto).')
            # todos os fatores do aluno devem ser irredutíveis
            for fct in sp.Mul.make_args(v):
                base = fct.base if fct.is_Pow else fct
                if base.has(x) and sp.degree(base, x) > 1 and len(sp.factor_list(base)[1]) > 1:
                    return ok(certo=False, nota='Ainda dá para fatorizar mais.')
                if base.has(x) and sp.degree(base, x) > 1 and sp.factor_list(base)[1] and sp.factor_list(base)[1][0][1] > 1:
                    return ok(certo=False, nota='Ainda dá para fatorizar mais.')
            return ok(certo=True)
        if tipo == 'simplificado':
            if not _igual(v, alvo):
                return ok(certo=False)
            n1, d1 = sp.fraction(sp.together(v))
            n2, d2 = sp.fraction(sp.together(alvo))
            gd = lambda d: sp.degree(d, x) if d.has(x) else 0
            if gd(sp.expand(d1)) > gd(sp.expand(d2)):
                return ok(certo=False, nota='O valor está certo, mas ainda dá para simplificar (cortar fatores).')
            return ok(certo=True)
        # expr
        return ok(certo=bool(_igual(v, alvo)))
    except Exception as ex_:
        return err('Não consegui ler a tua resposta (%s).' % ex_)


def gerar(gen_id, seed):
    try:
        f = GEN.get(gen_id)
        if not f:
            return err('Gerador desconhecido: %s' % gen_id)
        r = random.Random(int(seed))
        for _ in range(8):
            try:
                d = f(r)
                return json.dumps(d, ensure_ascii=False)
            except Exception:
                continue
        return err('O gerador %s falhou.' % gen_id)
    except Exception as ex_:
        return err(str(ex_))


def lista_geradores():
    return json.dumps(sorted(GEN.keys()))
