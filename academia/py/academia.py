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


FIX = [(r'\operatorname{asin}', r'\arcsin'), (r'\operatorname{acos}', r'\arccos'), (r'\operatorname{atan}', r'\arctan'),
       (r'\operatorname{acot}', r'\operatorname{arccot}'), (r'\csc', r'\operatorname{cosec}'), (r'\operatorname{asinh}', r'\operatorname{arcsinh}')]


def fixlat(s):
    for a, b in FIX:
        s = s.replace(a, b)
    return s


def T(e):
    """LaTeX limpo de uma expressão"""
    return fixlat(L(e).replace('\x01', '').replace('\x02', ''))


def passo(titulo, latex='', porque=''):
    return {'titulo': M(titulo), 'latex': latex.replace('\x01', '').replace('\x02', ''), 'porque': M(porque)}


def do_motor(tipo, *args):
    """passos do solver principal (engine.py)"""
    try:
        r = json.loads(engine.resolver(tipo, *args))
        if not r.get('ok'):
            return None
        return [{'titulo': fixlat(p['titulo']), 'latex': fixlat(p['latex']), 'porque': fixlat(p.get('porque', ''))} for p in r['passos']]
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
# MATE1 (ISEP/LEEC) — geradores alinhados com as sebentas, fichas TP e testes
# ==================================================================
n = sp.Symbol('n')
DIVERGE = sp.Symbol('divergente')
CONVERGE = sp.Symbol('convergente')


def arccot(a):
    """arco-cotangente com contradomínio ]0, π[ (convenção do ISEP)"""
    return sp.pi / 2 - sp.atan(a)


def cj(conj):
    """LaTeX de um conjunto (intervalos, reuniões, R\\{…}) à maneira portuguesa"""
    if conj == sp.S.Reals:
        return r'\mathbb{R}'
    if isinstance(conj, sp.Union):
        pontos = [a for a in conj.args]
        # R\{a,b}: reunião de intervalos abertos que cobre tudo menos pontos isolados
        if all(isinstance(i, sp.Interval) and i.left_open and i.right_open for i in pontos):
            fr = sp.Complement(sp.S.Reals, conj)
            if isinstance(fr, sp.FiniteSet):
                return r'\mathbb{R}\setminus\{%s\}' % ', '.join(T(v) for v in sorted(fr, key=float))
        return r' \cup '.join(cj(i) for i in pontos)
    if isinstance(conj, sp.Interval):
        a = r'-\infty' if conj.start == -sp.oo else T(conj.start)
        b = r'+\infty' if conj.end == sp.oo else T(conj.end)
        return '%s%s, %s%s' % (']' if conj.left_open else '[', a, b, '[' if conj.right_open else ']')
    if isinstance(conj, sp.FiniteSet):
        return r'\{%s\}' % ', '.join(T(v) for v in conj)
    return T(conj)


def exc(enunciado, latex, conj, passos, pergunta='Escreve o conjunto, ex.: ]-oo,2[ U [3,oo[  ou  R\\{1,2}', prefixo=''):
    d = ex(enunciado, latex, 'intervalo', conj, passos, pergunta=pergunta, prefixo=prefixo)
    d['certo_latex'] = cj(conj)
    d['certo_txt'] = _conj_txt(conj)
    return d


def _conj_txt(c):
    if c == sp.S.Reals:
        return 'R'
    if isinstance(c, sp.Union):
        fr = sp.Complement(sp.S.Reals, c)
        if isinstance(fr, sp.FiniteSet) and all(isinstance(i, sp.Interval) and i.left_open and i.right_open for i in c.args):
            return 'R\\{%s}' % '; '.join(str(v) for v in sorted(fr, key=float))
        return ' U '.join(_conj_txt(i) for i in c.args)
    if isinstance(c, sp.Interval):
        a = '-oo' if c.start == -sp.oo else str(c.start)
        b = 'oo' if c.end == sp.oo else str(c.end)
        return '%s%s; %s%s' % (']' if c.left_open else '[', a, b, '[' if c.right_open else ']')
    return str(c)


# ------------------------------------------------------------------ BASES: inequações
@gen('ineq_2grau')
def _(r):
    r1, r2 = sorted(r.sample(range(-6, 7), 2))
    s = r.choice([1, -1])
    f = sp.expand(s * (x - r1) * (x - r2))
    op = r.choice(['<', '<=', '>', '>='])
    rel = {'<': sp.Lt, '<=': sp.Le, '>': sp.Gt, '>=': sp.Ge}[op](f, 0)
    sol = sp.solveset(rel, x, sp.S.Reals)
    sim = {'<': '<', '<=': r'\le', '>': '>', '>=': r'\ge'}[op]
    ps = [passo('Zeros do trinómio', r'%s = 0 \iff x = %d \lor x = %d' % (T(f), r1, r2), 'Fórmula resolvente.'),
          passo('Sinal: parábola com a concavidade %s' % ('para cima' if s > 0 else 'para baixo'),
                r'%s %s 0 \text{ %s}' % (T(f), sim, 'entre as raízes' if (s > 0) == (op in '<<=') else 'fora das raízes'),
                'Com a > 0 o trinómio é negativo entre as raízes e positivo fora; com a < 0 é ao contrário. Faz um esboço ou um quadro de sinal.'),
          passo('Conjunto-solução', cj(sol), 'Com ≤ ou ≥ as raízes entram (intervalo fechado); com < ou > ficam de fora.')]
    return exc('Resolve a inequação (dá o conjunto-solução).', r'%s %s 0' % (T(f), sim), sol, ps)


@gen('ineq_racional')
def _(r):
    a, b = r.sample(range(-5, 6), 2)
    op = r.choice(['>=', '<', '>', '<='])
    f = (x - a) / (x - b)
    rel = {'<': sp.Lt, '<=': sp.Le, '>': sp.Gt, '>=': sp.Ge}[op](f, 0)
    sol = sp.solveset(rel, x, sp.S.Reals)
    sim = {'<': '<', '<=': r'\le', '>': '>', '>=': r'\ge'}[op]
    ps = [passo('Zeros do numerador e do denominador', r'x - (%d) = 0 \iff x = %d,\qquad x - (%d) = 0 \iff x = %d' % (a, a, b, b), 'São os pontos onde o sinal pode mudar.'),
          passo('Quadro de sinal', r'\text{a fração é positiva fora de } [%d, %d] \text{ e negativa dentro}' % (min(a, b), max(a, b)), 'Numa fração (x−a)/(x−b) o sinal é o mesmo de (x−a)(x−b).'),
          passo('Conjunto-solução', cj(sol), 'O zero do denominador nunca entra (a fração não existe aí).')]
    return exc('Resolve a inequação.', r'\frac{%s}{%s} %s 0' % (T(x - a), T(x - b), sim), sol, ps)


# ------------------------------------------------------------------ BASES: sec, cosec, cot
NOT = [sp.pi / 6, sp.pi / 4, sp.pi / 3]


@gen('trig_recip_valores')
def _(r):
    base = r.choice(NOT)
    a = r.choice([base, sp.pi - base, sp.pi + base, 2 * sp.pi - base])
    nome = r.choice(['sec', 'cosec', 'cot'])
    if nome == 'sec':
        res, tx, defi = 1 / sp.cos(a), r'\sec', r'\sec\alpha = \frac{1}{\cos\alpha}'
    elif nome == 'cosec':
        res, tx, defi = 1 / sp.sin(a), r'\operatorname{cosec}', r'\operatorname{cosec}\alpha = \frac{1}{\sin\alpha}'
    else:
        res, tx, defi = sp.cos(a) / sp.sin(a), r'\cot', r'\cot\alpha = \frac{\cos\alpha}{\sin\alpha}'
    res = sp.nsimplify(sp.radsimp(res))
    ps = [passo('Definição', defi, 'Secante, cossecante e cotangente são inversos (1/…) de cos, sin e tan.'),
          passo('Valor no ângulo', r'%s\left(%s\right) = %s' % (tx, T(a), T(res)), 'Calcula sin e cos do ângulo (tabela + quadrante) e divide. Racionaliza se quiseres.')]
    return ex('Calcula o valor exato.', r'%s\left(%s\right)' % (tx, T(a)), 'valor', res, ps)


@gen('trig_contradominio')
def _(r):
    a, b, c = r.randint(-3, 3), nz(r, -4, 4), r.randint(1, 4)
    fun = r.choice([sp.sin, sp.cos])
    f = a + b * fun(c * x)
    cd = sp.Interval(a - abs(b), a + abs(b))
    ps = [passo('Contradomínio do seno/cosseno', r'-1 \le %s(%s) \le 1' % (r'\sin' if fun == sp.sin else r'\cos', T(c * x)), 'O argumento (c·x) não muda o contradomínio, só o período.'),
          passo('Multiplicar por %d e somar %d' % (b, a), r'%d \le %s \le %d' % (a - abs(b), T(f), a + abs(b)), 'Se multiplicares por um negativo, as desigualdades trocam, mas o intervalo final é o mesmo.')]
    return exc('Indica o contradomínio de f.', 'f(x) = ' + T(f), cd, ps, pergunta='Intervalo, ex.: [-1, 3]')


@gen('trig_identidade')
def _(r):
    hip, cat = r.choice([(5, 3), (5, 4), (13, 5), (13, 12), (17, 8), (25, 7)])
    quad = r.choice([1, 2, 3, 4])
    sx = 1 if quad in (1, 2) else -1
    cx = 1 if quad in (1, 4) else -1
    s, c = sp.Rational(sx * cat, hip), sp.Rational(cx * int(sp.sqrt(hip ** 2 - cat ** 2)), hip)
    dado = r.choice(['sin', 'cos'])
    pede = r.choice(['sec', 'cosec', 'tan', 'cot'])
    val = {'sec': 1 / c, 'cosec': 1 / s, 'tan': s / c, 'cot': c / s}[pede]
    tx = {'sec': r'\sec', 'cosec': r'\operatorname{cosec}', 'tan': r'\tan', 'cot': r'\cot'}[pede]
    lat = r'%s\,\alpha = %s,\quad \alpha \text{ no %d.º quadrante}' % (r'\sin' if dado == 'sin' else r'\cos', T(s if dado == 'sin' else c), quad)
    ps = [passo('Fórmula fundamental', r'\sin^2\alpha + \cos^2\alpha = 1 \Rightarrow %s' % (r'\cos\alpha = \pm\sqrt{1 - \sin^2\alpha}' if dado == 'sin' else r'\sin\alpha = \pm\sqrt{1-\cos^2\alpha}'), 'O sinal escolhe-se pelo quadrante.'),
          passo('Sinal pelo quadrante', r'\sin\alpha = %s,\quad \cos\alpha = %s' % (T(s), T(c)), 'sin > 0 no 1.º e 2.º quadrantes; cos > 0 no 1.º e 4.º.'),
          passo('Calcular o pedido', r'%s\,\alpha = %s' % (tx, T(val)), '')]
    return ex('Calcula %s.' % {'sec': 'sec α', 'cosec': 'cosec α', 'tan': 'tan α', 'cot': 'cot α'}[pede], lat, 'valor', val, ps)


# ------------------------------------------------------------------ FUNÇÕES: domínio
from sympy.calculus.util import continuous_domain


def ex_dominio(f, enun='Determina o domínio de f.'):
    dom = continuous_domain(f, x, sp.S.Reals)
    cond = []
    num, den = sp.fraction(sp.together(f))
    if den.has(x):
        cond.append(r'%s \neq 0' % T(den))
    for a in sp.preorder_traversal(f):
        if isinstance(a, sp.Pow) and a.exp.is_Rational and a.exp.q % 2 == 0:
            cond.append(r'%s \ge 0' % T(a.base))
        if isinstance(a, sp.log):
            cond.append(r'%s > 0' % T(a.args[0]))
    ps = [passo('Condições', r' \;\wedge\; '.join(dict.fromkeys(cond)) or r'\text{nenhuma}', 'Denominador ≠ 0; dentro de raiz de índice par ≥ 0; dentro de logaritmo > 0.'),
          passo('Resolver e intersetar', r'D_f = ' + cj(dom), 'Resolve cada condição (inequações) e fica com os x que cumprem todas ao mesmo tempo.')]
    return exc(enun, 'f(x) = ' + T(f), dom, ps)


@gen('dom_racional')
def _(r):
    r1, r2 = r.sample(range(-5, 6), 2)
    f = (nz(r, -4, 4) * x + r.randint(-5, 5)) / sp.expand((x - r1) * (x - r2))
    return ex_dominio(f)


@gen('dom_raiz')
def _(r):
    a, c = r.randint(-3, 5), r.randint(-6, 2)
    while c == a:
        c = r.randint(-6, 2)
    f = r.choice([sp.sqrt(a - x) / (x - c), sp.sqrt(2 * x - 2 * c) / (x - a), sp.sqrt(x - c) + 1 / (x - a)])
    return ex_dominio(f)


@gen('dom_log')
def _(r):
    r1, r2 = sorted(r.sample(range(-4, 6), 2))
    f = r.choice([sp.log(sp.expand((x - r1) * (x - r2))), sp.log((x - r1) / (x - r2)), sp.log(x - r1) / sp.sqrt(r2 + 6 - x)])
    return ex_dominio(f)


# ------------------------------------------------------------------ FUNÇÕES: trigonométricas inversas
TAB_SIN = [sp.Integer(0), sp.Rational(1, 2), sp.sqrt(2) / 2, sp.sqrt(3) / 2, sp.Integer(1)]
TAB_TAN = [sp.Integer(0), sp.sqrt(3) / 3, sp.Integer(1), sp.sqrt(3)]
RESTR = {'arcsin': r'\left[-\frac{\pi}{2}, \frac{\pi}{2}\right]', 'arccos': r'[0, \pi]',
         'arctan': r'\left]-\frac{\pi}{2}, \frac{\pi}{2}\right[', 'arccot': r']0, \pi['}
INV = {'arcsin': (sp.asin, r'\arcsin', r'\sin'), 'arccos': (sp.acos, r'\arccos', r'\cos'),
       'arctan': (sp.atan, r'\arctan', r'\tan'), 'arccot': (arccot, r'\operatorname{arccot}', r'\cot')}


@gen('inv_valores')
def _(r):
    nome = r.choice(list(INV))
    f, tx, dir_ = INV[nome]
    v = r.choice(TAB_SIN if nome in ('arcsin', 'arccos') else TAB_TAN) * r.choice([1, -1])
    res = sp.simplify(f(v))
    ps = [passo('Pergunta equivalente', r'y = %s\left(%s\right) \iff %s(y) = %s,\ y \in %s' % (tx, T(v), dir_, T(v), RESTR[nome]),
                'A função inversa devolve o ângulo da restrição principal cujo %s é esse valor.' % dir_.strip('\\')),
          passo('Ângulo da tabela no intervalo certo', r'y = %s' % T(res), 'Valores negativos: arcsin e arctan dão ângulos negativos; arccos e arccot dão ângulos do 2.º quadrante (π − α).')]
    return ex('Calcula o valor exato.', r'%s\left(%s\right)' % (tx, T(v)), 'valor', res, ps)


@gen('inv_composta')
def _(r):
    a = r.choice([sp.Rational(1, 3), sp.Rational(2, 3), sp.Rational(3, 5), sp.Rational(4, 5), sp.Rational(1, 4), sp.Rational(2, 5)])
    caso = r.choice(['sin_acos', 'cos_asin', 'sec_atan', 'tan_acos', 'cot_asin', 'cosec_acos'])
    hip = {'sin_acos': (sp.sqrt(1 - a ** 2), r'\sin\left(\arccos %s\right)', r'\cos\theta = %s,\ \theta\in[0,\pi]', r'\sin\theta = \sqrt{1-\cos^2\theta}'),
           'cos_asin': (sp.sqrt(1 - a ** 2), r'\cos\left(\arcsin %s\right)', r'\sin\theta = %s,\ \theta\in[-\tfrac{\pi}{2},\tfrac{\pi}{2}]', r'\cos\theta = \sqrt{1-\sin^2\theta}'),
           'sec_atan': (sp.sqrt(1 + a ** 2), r'\sec\left(\arctan %s\right)', r'\tan\theta = %s,\ \theta\in]-\tfrac{\pi}{2},\tfrac{\pi}{2}[', r'\sec^2\theta = 1 + \tan^2\theta'),
           'tan_acos': (sp.sqrt(1 - a ** 2) / a, r'\tan\left(\arccos %s\right)', r'\cos\theta = %s', r'\tan\theta = \frac{\sin\theta}{\cos\theta} = \frac{\sqrt{1-\cos^2\theta}}{\cos\theta}'),
           'cot_asin': (sp.sqrt(1 - a ** 2) / a, r'\cot\left(\arcsin %s\right)', r'\sin\theta = %s', r'\cot\theta = \frac{\cos\theta}{\sin\theta}'),
           'cosec_acos': (1 / sp.sqrt(1 - a ** 2), r'\operatorname{cosec}\left(\arccos %s\right)', r'\cos\theta = %s', r'\operatorname{cosec}\theta = \frac{1}{\sin\theta}')}[caso]
    res = sp.radsimp(hip[0])
    ps = [passo('Chamar θ ao ângulo', r'\theta = %s' % (hip[1] % T(a)).split('\\left(')[1].rstrip('\\right)').replace('\\right', ''), 'Assim o exercício fica: calcular uma razão trigonométrica de θ sabendo outra.'),
          passo('O que se sabe de θ', hip[2] % T(a), 'O intervalo da restrição principal diz o sinal das outras razões (aqui são positivas).'),
          passo('Usar a fórmula fundamental (ou um triângulo retângulo)', hip[3] + ' = ' + T(res), 'Desenha um triângulo retângulo com os lados que o valor dado indica e lê a razão pedida.')]
    return ex('Calcula o valor exato.', hip[1] % T(a), 'valor', res, ps)


def _inv_f(r, tipos=('arcsin', 'arccos')):
    nome = r.choice(tipos)
    A = r.choice([1, 2, 3, sp.Rational(1, 2), -1, -2])
    b = r.choice([1, 2, 3, -2, sp.Rational(1, 2)])
    c = r.randint(-3, 3)
    D = r.choice([0, sp.pi / 4, sp.pi / 2, -sp.pi, sp.pi, -sp.pi / 2])
    f_, tx, dir_ = INV[nome]
    lat = '%s%s\\left(%s\\right)%s' % ('' if A == 1 else ('-' if A == -1 else T(A)), tx, T(b * x + c), '' if D == 0 else (' + ' + T(D) if not str(D).startswith('-') else ' - ' + T(-D)))
    return nome, A, b, c, D, tx, dir_, lat


@gen('inv_dominio')
def _(r):
    nome, A, b, c, D, tx, dir_, lat = _inv_f(r)
    lim = sorted([sp.Rational(-1 - c, 1) / b, sp.Rational(1 - c, 1) / b])
    dom = sp.Interval(lim[0], lim[1])
    ps = [passo('O argumento tem de estar em [−1, 1]', r'-1 \le %s \le 1' % T(b * x + c), 'arcsin e arccos só existem para valores entre −1 e 1.'),
          passo('Resolver a dupla inequação', r'D_f = ' + cj(dom), 'Subtrai $%s$ e divide por $%s$ (se dividires por um negativo, as desigualdades trocam).' % (T(c), T(b)))]
    return exc('Determina o domínio de f.', 'f(x) = ' + lat, dom, ps, pergunta='Intervalo, ex.: [-1/2, 1]')


@gen('inv_contradominio')
def _(r):
    nome, A, b, c, D, tx, dir_, lat = _inv_f(r, ('arcsin', 'arccos', 'arctan', 'arccot'))
    base = {'arcsin': (-sp.pi / 2, sp.pi / 2, False), 'arccos': (sp.Integer(0), sp.pi, False), 'arctan': (-sp.pi / 2, sp.pi / 2, True), 'arccot': (sp.Integer(0), sp.pi, True)}[nome]
    e1, e2 = sorted([A * base[0] + D, A * base[1] + D], key=float)
    cd = sp.Interval(e1, e2, base[2], base[2])
    ps = [passo('Contradomínio da função base', r'%s(\ldots) \in %s' % (tx, RESTR[nome]), 'O argumento (bx + c) não altera o contradomínio.'),
          passo('Multiplicar por $%s$ e somar $%s$' % (T(A), T(D)), r"D'_f = " + cj(cd), 'Multiplicar por um negativo troca os extremos de lugar. arctan e arccot têm extremos abertos.')]
    return exc('Determina o contradomínio de f.', 'f(x) = ' + lat, cd, ps, pergunta='Intervalo, ex.: [-pi/2, pi] ou ]0, pi[')


@gen('inv_equacao')
def _(r):
    nome = r.choice(['arcsin', 'arccos', 'arctan'])
    _, A, b, c, D, tx, dir_, lat = _inv_f(r, (nome,))
    if nome == 'arcsin':
        th = r.choice([sp.pi / 6, -sp.pi / 6, sp.pi / 4, -sp.pi / 3, sp.Integer(0), sp.pi / 3])
    elif nome == 'arccos':
        th = r.choice([sp.pi / 3, 2 * sp.pi / 3, sp.pi / 2, sp.pi / 6, 3 * sp.pi / 4])
    else:
        th = r.choice([sp.pi / 4, -sp.pi / 4, sp.pi / 6, sp.pi / 3, -sp.pi / 3])
    k = sp.simplify(A * th + D)
    f_dir = {'arcsin': sp.sin, 'arccos': sp.cos, 'arctan': sp.tan}[nome]
    sol = sp.nsimplify(sp.radsimp((f_dir(th) - c) / b))
    ps = [passo('Isolar a função inversa', r'%s\left(%s\right) = %s' % (tx, T(b * x + c), T(th)), 'Passa $%s$ para o outro lado e divide por $%s$.' % (T(D), T(A))),
          passo('Aplicar %s aos dois lados' % dir_.strip('\\'), r'%s = %s\left(%s\right) = %s' % (T(b * x + c), dir_, T(th), T(f_dir(th))), 'O ângulo %s pertence à restrição principal, por isso a equação é possível.' % ('$' + T(th) + '$')),
          passo('Resolver em x', r'x = %s' % T(sol), '')]
    return ex('Resolve a equação.', lat + ' = ' + T(k), 'solucoes', [sol], ps, pergunta='x = …')


@gen('inv_expressao')
def _(r):
    caso = r.choice(['arcsin', 'arctan', 'arccos', 'sin'])
    A = r.choice([2, 3, sp.Rational(1, 2), -1])
    b = r.choice([1, 2, 3])
    c = r.randint(-2, 2)
    D = r.choice([0, sp.pi / 2, sp.pi, -sp.pi / 4])
    y = sp.Symbol('y')
    if caso == 'sin':
        f = D + A * sp.sin(b * x)
        inv = sp.asin((x - D) / A) / b
        fx = r'%s\sin(%s)' % ('' if A == 1 else T(A), T(b * x))
        dirtxt, invtxt = r'\sin', r'\arcsin'
        lat = 'f(x) = ' + (T(D) + ' + ' if D != 0 else '') + fx + r',\ x\in\left[-\frac{\pi}{%s}, \frac{\pi}{%s}\right]' % (T(2 * b), T(2 * b))
    else:
        g, tx, dirtxt = INV[caso]
        f = D + A * g(b * x + c)
        inv = ({'arcsin': sp.sin, 'arctan': sp.tan, 'arccos': sp.cos}[caso]((x - D) / A) - c) / b
        invtxt = tx
        lat = 'f(x) = ' + (T(D) + ' + ' if D != 0 else '') + r'%s%s\left(%s\right)' % ('' if A == 1 else ('-' if A == -1 else T(A)), tx, T(b * x + c))
    inv = sp.simplify(inv)
    ps = [passo('Trocar x por y e isolar a função', r'y = f(x) \iff %s = \ldots' % ('\\frac{y - %s}{%s}' % (T(D), T(A))),
                'Escreve y = f(x), passa a constante para o outro lado e divide pelo coeficiente.'),
          passo('Aplicar a função "contrária"', r'%s' % (dirtxt + ' ou ' + invtxt), 'sin desfaz arcsin (e vice-versa na restrição principal), tan desfaz arctan, cos desfaz arccos.'),
          passo('Isolar x e trocar o nome da variável', r'f^{-1}(x) = %s' % T(inv), 'No fim escreve-se a inversa na variável x.')]
    return ex('Determina a expressão da função inversa.', lat, 'expr', inv, ps, pergunta='f⁻¹(x) = …', prefixo='f⁻¹(x) =')


# ------------------------------------------------------------------ FUNÇÕES: curvas paramétricas
t_ = sp.Symbol('t')


@gen('param_ponto')
def _(r):
    a, b, R1, R2 = r.randint(-3, 3), r.randint(-3, 3), r.randint(1, 4), r.randint(1, 4)
    t0 = r.choice([0, sp.pi / 6, sp.pi / 4, sp.pi / 3, sp.pi / 2, 2 * sp.pi / 3, sp.pi])
    X, Y = a + R1 * sp.cos(t_), b + R2 * sp.sin(t_)
    P0 = (sp.simplify(X.subs(t_, t0)), sp.simplify(Y.subs(t_, t0)))
    lat = r'\begin{cases} x = %s \\ y = %s \end{cases},\quad t = %s' % (T(X).replace('t', 't'), T(Y), T(t0))
    ps = [passo('Substituir t nas duas equações', r'x = %s,\quad y = %s' % (T(P0[0]), T(P0[1])), 'Cada valor do parâmetro t dá um ponto (x, y) da curva.')]
    d = ex('Indica as coordenadas do ponto da curva correspondente ao valor de t dado.', lat, 'ponto', sp.Tuple(*P0), ps, pergunta='(x, y), ex.: (1/2, 3)')
    d['certo_latex'] = r'\left(%s,\ %s\right)' % (T(P0[0]), T(P0[1]))
    d['certo_txt'] = '(%s; %s)' % (P0[0], P0[1])
    return d


@gen('param_cartesiana')
def _(r):
    caso = r.choice(['reta', 'exp', 'quad', 'raiz'])
    if caso == 'reta':
        p, m, q = r.randint(-4, 4), nz(r, -4, 4), r.randint(-5, 5)
        X, Y = t_ + p, m * t_ + q
        tt = x - p
    elif caso == 'exp':
        k, c = r.choice([-2, 2, 3, -1]), r.randint(-3, 3)
        X, Y = sp.exp(k * t_), t_ + c
        tt = sp.log(x) / k
    elif caso == 'quad':
        c, a, d = r.randint(-3, 3), r.randint(1, 3), r.randint(-4, 4)
        X, Y = t_ ** 2 + c, a * t_ ** 4 + d
        tt = None
    else:
        k, c = r.randint(1, 3), r.randint(-3, 3)
        X, Y = -k * t_ ** 2, t_ + c
        tt = None
    if caso == 'quad':
        res = sp.expand(a * (x - c) ** 2 + d)
        ps = [passo('Isolar t² na equação de x', r't^2 = x - (%d)' % c, ''), passo('Substituir em y', r'y = %d\,(t^2)^2 + %d = %s' % (a, d, T(res)), 't⁴ = (t²)².')]
    elif caso == 'raiz':
        res = sp.expand((t_ - 0) + c).subs(t_, sp.sqrt(-x / k))
        # x = -k t^2 -> t = ±sqrt(-x/k): pedimos o ramo t ≥ 0
        ps = [passo('Isolar t (com t ≥ 0)', r't = \sqrt{-\frac{x}{%d}}' % k, ''), passo('Substituir em y', r'y = %s' % T(res), '')]
    else:
        res = sp.expand(Y.subs(t_, tt))
        ps = [passo('Isolar t numa das equações', r't = %s' % T(tt), 'Escolhe a equação onde é mais fácil isolar t.'),
              passo('Substituir na outra', r'y = %s' % T(res), 'Fica uma relação só entre x e y: a equação cartesiana.')]
    extra = r',\ t \ge 0' if caso == 'raiz' else ''
    lat = r'\begin{cases} x = %s \\ y = %s \end{cases}%s' % (T(X), T(Y), extra)
    return ex('Escreve uma equação cartesiana da curva, na forma y = …', lat, 'expr', res, ps, pergunta='y = …', prefixo='y =')


@gen('param_centro')
def _(r):
    a, b, R1 = r.randint(-4, 4), r.randint(-4, 4), r.randint(1, 5)
    R2 = R1 if r.random() < 0.5 else r.randint(1, 5)
    X, Y = a + R1 * sp.cos(t_), b + R2 * sp.sin(t_)
    lat = r'\begin{cases} x = %s \\ y = %s \end{cases},\quad t\in[0, 2\pi]' % (T(X), T(Y))
    eq = r'\frac{(x - (%d))^2}{%d} + \frac{(y - (%d))^2}{%d} = 1' % (a, R1 ** 2, b, R2 ** 2)
    ps = [passo('Isolar cos t e sin t', r'\cos t = \frac{x - (%d)}{%d},\quad \sin t = \frac{y - (%d)}{%d}' % (a, R1, b, R2), ''),
          passo('Usar cos² t + sin² t = 1', eq, 'É uma %s de centro (%d, %d).' % ('circunferência' if R1 == R2 else 'elipse', a, b))]
    d = ex('Indica o centro da %s.' % ('circunferência' if R1 == R2 else 'elipse'), lat, 'ponto', sp.Tuple(a, b), ps, pergunta='(x, y)')
    d['certo_latex'] = r'(%d,\ %d)' % (a, b)
    d['certo_txt'] = '(%d; %d)' % (a, b)
    return d


# ------------------------------------------------------------------ DERIVADAS (mais)
@gen('der_trig_recip')
def _(r):
    a, b = nz(r, -3, 4), r.randint(-3, 3)
    return ex_derivada(r.choice([sp.sec(a * x ** 2 + b), sp.csc(a * x) * x, sp.cot(a * x + b), nz(r, -3, 3) * x * sp.cot(x), sp.sec(x) ** 2]))


@gen('der_exp_base')
def _(r):
    a = r.choice([2, 3, 5, 10])
    return ex_derivada(r.choice([a ** (nz(r, -3, 4) * x), sp.log(x ** 2 + r.randint(1, 5), a), a ** (x ** 2) * x, sp.log(sp.sin(x), a)]))


@gen('der_arc_simples')
def _(r):
    a, b = nz(r, -4, 4), r.randint(-3, 3)
    g = a * x + b
    return ex_derivada(r.choice([sp.asin(g), sp.acos(g), sp.atan(g), sp.acot(g)]) * r.choice([1, 2, 3, -1]))


@gen('der_arc_composta')
def _(r):
    a = r.randint(1, 4)
    return ex_derivada(r.choice([sp.atan(x ** 2), sp.asin(sp.sqrt(x)), sp.acot(sp.exp(x)), sp.acos(sp.log(x)), sp.atan(a / x), sp.asin(x / a) + sp.sqrt(a ** 2 - x ** 2)]))


@gen('tang_arc')
def _(r):
    c = r.choice([(sp.pi / 3 - sp.acos(2 * x - 1), sp.Rational(1, 2)), (2 * sp.atan(x - 1), 1), (sp.pi - sp.asin(1 - 2 * x) / 2, sp.Rational(1, 2)),
                  (sp.Rational(3, 2) * sp.acot(1 - 2 * x), sp.Rational(1, 2)), (sp.acos(4 - 2 * x) / 2 - sp.pi / 4, sp.Rational(7, 4))])
    return ex_tangente(*c)


@gen('tang_normal')
def _(r):
    f = r.choice([nz(r, -3, 3) * x ** 2 + nz(r, -4, 4) * x, 2 * sp.atan(x - 1), sp.log(x) * nz(r, 1, 3), sp.exp(2 * x)])
    a = {True: 1}.get(f.has(sp.log), r.choice([0, 1]) if not f.has(sp.atan) else 0)
    fa, m = f.subs(x, a), sp.diff(f, x).subs(x, a)
    res = sp.expand(fa - (x - a) / m)
    ps = [passo('Ponto e declive da tangente', r"f(%s) = %s,\quad f'(%s) = %s" % (T(a), T(fa), T(a), T(m)), ''),
          passo('Declive da normal', r'm_n = -\frac{1}{f\'(%s)} = %s' % (T(a), T(-1 / m)), 'A normal é perpendicular à tangente: os declives multiplicados dão −1.'),
          passo('Equação da reta normal', r'y = %s' % T(res), 'y − f(a) = m_n (x − a).')]
    return ex('Escreve a equação da reta normal ao gráfico de f no ponto de abcissa %s.' % ('$' + T(a) + '$'), 'f(x) = ' + T(f), 'expr', res, ps, pergunta='y = …', prefixo='y =')


# ------------------------------------------------------------------ DIFERENCIAL
@gen('dif_aprox')
def _(r):
    caso = r.choice(['raiz', 'cubica', 'ln', 'exp', 'arctan', 'quinta'])
    if caso == 'raiz':
        a = r.choice([4, 9, 16, 25]); h = sp.Rational(r.choice([1, 2, -1, -2, 3]), 10); f = sp.sqrt(x); lat = r'\sqrt{%s}' % T(a + h)
    elif caso == 'cubica':
        a = r.choice([8, 27]); h = sp.Rational(r.choice([1, -1, 2]), 10); f = sp.cbrt(x); lat = r'\sqrt[3]{%s}' % T(a + h)
    elif caso == 'quinta':
        a = 32; h = sp.Rational(r.choice([-1, 1]), 100); f = x ** sp.Rational(1, 5); lat = r'\sqrt[5]{%s}' % T(a + h)
    elif caso == 'ln':
        a = 1; h = sp.Rational(r.choice([-1, 1, 2, -2]), 100); f = sp.log(x); lat = r'\ln(%s)' % T(a + h)
    elif caso == 'exp':
        a = 0; h = sp.Rational(r.choice([1, 2, -1]), 100); f = sp.exp(x); lat = r'e^{%s}' % T(h)
    else:
        a = 1; h = sp.Rational(r.choice([1, -1, 2]), 10); f = sp.atan(x); lat = r'\arctan(%s)' % T(a + h)
    fa, fp = f.subs(x, a), sp.diff(f, x).subs(x, a)
    res = sp.nsimplify(fa + fp * h)
    ps = [passo('Escolher f, o ponto a e dx', r'f(x) = %s,\quad a = %s,\quad dx = %s' % (T(f), T(a), T(h)), 'a é o valor perto em que sabes calcular f exatamente.'),
          passo('Aproximação pela diferencial', r"f(a + dx) \approx f(a) + f'(a)\,dx = %s + %s\cdot%s = %s" % (T(fa), T(fp), T(h), T(res)), 'Δy ≈ dy = f\'(a) dx: a reta tangente aproxima a função perto de a.')]
    d = ex('Usando o conceito de diferencial, calcula um valor aproximado.', lat, 'aprox', res, ps, pergunta='Valor (fração, decimal ou com pi)')
    return d


@gen('dif_aplicacao')
def _(r):
    caso = r.choice(['circulo', 'quadrado', 'cubo', 'esfera'])
    if caso == 'circulo':
        R0, dr = r.randint(3, 9), sp.Rational(1, 100); A = sp.pi * x ** 2; txt = 'O raio de um círculo mede %d cm, com um erro possível de 0.01 cm. Estima o erro na área (dA).' % R0
    elif caso == 'quadrado':
        R0, dr = r.randint(2, 8), sp.Rational(1, 100); A = x ** 2; txt = 'Uma placa quadrada de lado %d cm dilata 0.01 cm no lado. Estima a variação da área (dA).' % R0
    elif caso == 'cubo':
        R0, dr = r.randint(2, 6), sp.Rational(1, 10); A = x ** 3; txt = 'A aresta de um cubo mede %d cm e aumenta 0.1 cm. Estima a variação do volume (dV).' % R0
    else:
        R0, dr = r.randint(2, 6), sp.Rational(1, 100); A = sp.Rational(4, 3) * sp.pi * x ** 3; txt = 'O raio de uma esfera mede %d cm, com erro de 0.01 cm. Estima o erro no volume (dV).' % R0
    res = sp.diff(A, x).subs(x, R0) * dr
    ps = [passo('Diferencial', r'd(\ldots) = %s\,dx' % T(sp.diff(A, x)), 'A diferencial é a derivada vezes a variação da variável.'),
          passo('Substituir', r'= %s \cdot %s = %s' % (T(sp.diff(A, x).subs(x, R0)), T(dr), T(res)), '')]
    return ex(txt, r'%s' % ('A = \\pi r^2' if caso == 'circulo' else 'A = l^2' if caso == 'quadrado' else 'V = a^3' if caso == 'cubo' else 'V = \\tfrac43\\pi r^3'), 'aprox', res, ps, pergunta='Valor (pode ter pi)')


# ------------------------------------------------------------------ DERIVADA DA COMPOSTA E DA INVERSA, PARAMÉTRICA
@gen('cad_tabela')
def _(r):
    a, b, c, d = r.randint(-3, 3), r.randint(-4, 4), nz(r, -5, 5), nz(r, -6, 6)
    res = sp.Integer(c * d)
    lat = r"h(x) = f(g(x)),\quad g(%d) = %d,\quad g'(%d) = %d,\quad f'(%d) = %d" % (a, b, a, c, b, d)
    ps = [passo('Regra da cadeia', r"h'(x) = f'(g(x))\cdot g'(x)", 'Deriva-se a de fora no ponto g(x) e multiplica-se pela derivada da de dentro.'),
          passo('No ponto', r"h'(%d) = f'(g(%d))\cdot g'(%d) = f'(%d)\cdot %d = %d\cdot %d = %d" % (a, a, a, b, c, d, c, c * d), 'Atenção: f\' calcula-se em g(a), não em a.')]
    return ex("Determina h'(%d)." % a, lat, 'valor', res, ps)


@gen('cad_dt')
def _(r):
    casos = [(sp.log(x), t_ ** 2 + 1, 1), (sp.sin(x), sp.atan(2 * t_), sp.Rational(1, 2)), (sp.exp(x), sp.log(t_ ** 2 + 1), 1),
             (sp.log(6 - x) / 3, 5 - sp.tan(t_) ** 2, sp.pi / 4), (x ** 2, sp.sin(t_), sp.pi / 6), (sp.atan(x), sp.exp(t_) - 1, 0), (sp.sqrt(x), t_ ** 3 + 3, 1)]
    Y, X, t0 = r.choice(casos)
    x0 = X.subs(t_, t0)
    res = sp.simplify(sp.diff(Y, x).subs(x, x0) * sp.diff(X, t_).subs(t_, t0))
    lat = r'y = %s,\quad x = %s' % (T(Y), T(X).replace('x', 't'))
    ps = [passo('Regra da cadeia', r'\frac{dy}{dt} = \frac{dy}{dx}\cdot\frac{dx}{dt}', ''),
          passo('Cada derivada', r'\frac{dy}{dx} = %s,\quad \frac{dx}{dt} = %s' % (T(sp.diff(Y, x)), T(sp.diff(X, t_))), ''),
          passo('Valores no ponto', r't = %s \Rightarrow x = %s;\quad \frac{dy}{dt} = %s' % (T(t0), T(x0), T(res)), 'Calcula primeiro x correspondente a t; dy/dx avalia-se nesse x.')]
    return ex('Usando o teorema de derivação da função composta, calcula dy/dt em t = %s.' % ('$' + T(t0) + '$'), lat, 'valor', res, ps)


@gen('der_inversa_ponto')
def _(r):
    casos = []
    k = r.randint(1, 4)
    a = r.choice([1, 2, -1])
    casos.append((x ** 3 + k * x, a))
    casos.append((x + sp.exp(x), 0))
    casos.append((2 * x + sp.sin(x), 0))
    casos.append((x ** 5 + x + 1, 1))
    casos.append((3 * sp.atan(x) + x, 1))
    f, a = r.choice(casos)
    b = f.subs(x, a)
    fp = sp.diff(f, x).subs(x, a)
    res = sp.simplify(1 / fp)
    ps = [passo('Encontrar o a com f(a) = b', r'f(%s) = %s' % (T(a), T(b)), 'A inversa troca os papéis: (f⁻¹)\'(b) usa o ponto a tal que f(a) = b.'),
          passo('Teorema da derivada da inversa', r"\left(f^{-1}\right)'(%s) = \frac{1}{f'(%s)} = \frac{1}{%s} = %s" % (T(b), T(a), T(fp), T(res)), 'O declive da inversa é o inverso do declive de f (gráficos simétricos em relação a y = x).')]
    return ex("Sabendo que $f(%s) = %s$, calcula $(f^{-1})'(%s)$." % (T(a), T(b), T(b)), 'f(x) = ' + T(f), 'valor', res, ps)


@gen('der_inversa_expr')
def _(r):
    y = sp.Symbol('y')
    caso = r.choice(['asin', 'atan', 'sin', 'exp'])
    k = r.randint(2, 5)
    if caso == 'asin':
        f = sp.asin(k * x); g = sp.sin(y) / k
    elif caso == 'atan':
        f = sp.atan(1 - k * x); g = (1 - sp.tan(y)) / k
    elif caso == 'sin':
        f = 2 * sp.sin(k * x); g = sp.asin(y / 2) / k
    else:
        f = sp.exp(k * x) - 2; g = sp.log(y + 2) / k
    dg = sp.simplify(sp.diff(g, y))
    res = dg.subs(y, x)
    ps = [passo('Inversa: x em função de y', r'y = f(x) \iff x = f^{-1}(y) = %s' % T(g), ''),
          passo('Teorema: (f⁻¹)\'(y) = 1 / f\'(x)', r"\left(f^{-1}\right)'(y) = %s" % T(dg), 'Deriva f em ordem a x, inverte e escreve tudo em função de y.')]
    d = ex("Sendo y = f(x), determina (f⁻¹(y))' (escreve a resposta usando y).", 'f(x) = ' + T(f), 'expr', res, ps, pergunta="(f⁻¹)'(y) = …  (usa y)")
    d['var'] = 'y'
    d['certo'] = sp.srepr(dg)
    d['certo_latex'] = T(dg)
    d['certo_txt'] = str(dg).replace('**', '^')
    return d


@gen('der_param')
def _(r):
    casos = [(t_ ** 2 + 1, t_ ** 3 - t_, r.choice([1, 2, -1])), (-1 + sp.tan(t_), 4 + 2 * sp.sec(t_), sp.pi / 4), (2 * sp.cos(t_), 3 * sp.sin(t_), r.choice([sp.pi / 4, sp.pi / 6, sp.pi / 3])),
             (sp.exp(-2 * t_), t_ - 1, 0), (t_ + sp.sin(t_), 1 - sp.cos(t_), sp.pi / 2), (t_ ** 2, sp.log(t_), 1)]
    X, Y, t0 = r.choice(casos)
    dxdt, dydt = sp.diff(X, t_), sp.diff(Y, t_)
    res = sp.simplify(dydt.subs(t_, t0) / dxdt.subs(t_, t0))
    lat = r'\begin{cases} x = %s \\ y = %s \end{cases}' % (T(X), T(Y))
    ps = [passo('Derivar em ordem a t', r"x'(t) = %s,\quad y'(t) = %s" % (T(dxdt), T(dydt)), ''),
          passo('Declive da tangente', r"\frac{dy}{dx} = \frac{y'(t)}{x'(t)}\Big|_{t=%s} = %s" % (T(t0), T(res)), 'dy/dx = (dy/dt) ÷ (dx/dt).')]
    return ex('Determina o declive da reta tangente à curva no ponto em que t = %s.' % ('$' + T(t0) + '$'), lat, 'valor', res, ps)


# ------------------------------------------------------------------ PRIMITIVAS (com primitiva dada à mão = fiável)
def ex_prim_dada(f, F, passos=None, enun='Calcula a primitiva.'):
    ps = do_motor('integral', poli_txt(f), 'x', '', '') if passos is None else passos
    if not ps:
        ps = [passo('Resultado', T(F) + ' + C')]
    return ex(enun, r'\int %s\,dx' % T(f), 'primitiva', F, ps, pergunta='Primitiva (o + C é opcional)', solver={'tipo': 'integral', 'a': poli_txt(f)})


@gen('parc_tan')
def _(r):
    a, k = r.randint(1, 4), r.choice([1, 2, 3, 5])
    c = r.choice([
        (k / (1 + a ** 2 * x ** 2), sp.Rational(k, a) * sp.atan(a * x), r'\int \frac{u\'}{1+u^2}dx = \arctan u,\ u = %dx' % a),
        (k / (a ** 2 + x ** 2), sp.Rational(k, a) * sp.atan(x / a), r'\frac{1}{a^2+x^2} = \frac{1}{a^2}\cdot\frac{1}{1+(x/a)^2}'),
        (x / (1 + x ** 4), sp.atan(x ** 2) / 2, r'u = x^2,\ u\' = 2x'),
        (sp.exp(x) / (1 + sp.exp(2 * x)), sp.atan(sp.exp(x)), r'u = e^x,\ u\' = e^x'),
    ])
    ps = [passo('Reconhecer a forma u\'/(1 + u²)', c[2], 'Formulário: ∫ u\'/(1+u²) dx = arctan(u) + C. Ajusta a constante para ter u\' em cima.'),
          passo('Primitiva', T(c[1]) + ' + C', '')]
    return ex_prim_dada(c[0], c[1], ps)


@gen('parc_sin')
def _(r):
    a, k = r.randint(1, 3), r.choice([1, 2, 3])
    c = r.choice([
        (k / sp.sqrt(1 - a ** 2 * x ** 2), sp.Rational(k, a) * sp.asin(a * x), r'u = %dx' % a),
        (x / sp.sqrt(1 - x ** 4), sp.asin(x ** 2) / 2, r'u = x^2,\ u\' = 2x'),
        (k / sp.sqrt(a ** 2 - x ** 2), k * sp.asin(x / a), r'\frac{1}{\sqrt{a^2-x^2}} = \frac{1/a}{\sqrt{1-(x/a)^2}}'),
    ])
    ps = [passo('Reconhecer a forma u\'/√(1 − u²)', c[2], 'Formulário: ∫ u\'/√(1−u²) dx = arcsin(u) + C.'),
          passo('Primitiva', T(c[1]) + ' + C', '')]
    return ex_prim_dada(c[0], c[1], ps)


@gen('parc_mistura')
def _(r):
    a = r.randint(2, 5)
    f = sp.atan(x) / (1 + x ** 2) if r.random() < 0.5 else sp.asin(x) / sp.sqrt(1 - x ** 2)
    F = sp.atan(x) ** 2 / 2 if f.has(sp.atan) else sp.asin(x) ** 2 / 2
    f2 = a / (1 + x ** 2)
    ps = [passo('Separar em parcelas', r'\int %s\,dx + \int %s\,dx' % (T(f), T(f2)), ''),
          passo('Primeira: forma uⁿ·u\'', r'u = %s,\ u\' = %s \Rightarrow \int u\,u\'\,dx = \frac{u^2}{2}' % ('\\arctan x' if f.has(sp.atan) else '\\arcsin x', T(sp.diff(sp.atan(x) if f.has(sp.atan) else sp.asin(x), x))), ''),
          passo('Segunda: arctan', r'%d\arctan x' % a, '')]
    return ex_prim_dada(f + f2, F + a * sp.atan(x), ps)


COMPOSTAS = [
    (x ** 2 / sp.cbrt(2 + x ** 3), sp.Rational(1, 2) * (2 + x ** 3) ** sp.Rational(2, 3), r'u = 2 + x^3,\ u\' = 3x^2', 'uⁿ·u\''),
    (sp.cos(sp.log(x)) / x, sp.sin(sp.log(x)), r'u = \ln x,\ u\' = \tfrac1x', 'cos(u)·u\''),
    (sp.exp(sp.cos(x) ** 2) * sp.sin(2 * x), -sp.exp(sp.cos(x) ** 2), r'u = \cos^2 x,\ u\' = -2\sin x\cos x = -\sin 2x', 'e^u·u\''),
    (sp.tan(x), -sp.log(sp.cos(x)), r'\tan x = -\frac{(\cos x)\'}{\cos x}', 'u\'/u'),
    (sp.acot(x) ** 2 / (1 + x ** 2), -sp.acot(x) ** 3 / 3, r'u = \operatorname{arccot} x,\ u\' = -\tfrac{1}{1+x^2}', 'uⁿ·u\''),
    (1 / (x * (1 + sp.log(x))), sp.log(1 + sp.log(x)), r'u = 1 + \ln x,\ u\' = \tfrac1x', 'u\'/u'),
    (sp.sin(x) * sp.cos(x) ** 3, -sp.cos(x) ** 4 / 4, r'u = \cos x,\ u\' = -\sin x', 'uⁿ·u\''),
    (x * sp.sqrt(1 - 3 * x ** 2), -(1 - 3 * x ** 2) ** sp.Rational(3, 2) / 9, r'u = 1 - 3x^2,\ u\' = -6x', 'uⁿ·u\''),
    (sp.sec(3 * x + 1) ** 2, sp.tan(3 * x + 1) / 3, r'u = 3x + 1', 'sec²(u)·u\''),
    (sp.exp(2 * x) / (1 + sp.exp(2 * x)), sp.log(1 + sp.exp(2 * x)) / 2, r'u = 1 + e^{2x},\ u\' = 2e^{2x}', 'u\'/u'),
]


@gen('pcomp_exame')
def _(r):
    f, F, uu, forma = r.choice(COMPOSTAS)
    ps = [passo('Procurar u e u\'', uu, 'Primitiva "imediata de composta": não precisas de mudar de variável, basta acertar a constante para aparecer u\'.'),
          passo('Forma %s' % forma, T(F) + ' + C', 'Confirma derivando o resultado.')]
    return ex_prim_dada(f, F, ps)


@gen('pvi')
def _(r):
    casos = [(1 / (x - 1) ** 2, -1, sp.Rational(1, 2)), (1 / sp.sqrt(x + 1), 0, 3), (1 / x, sp.E, 0), (sp.atan(x) / (1 + x ** 2), sp.sqrt(3), sp.pi ** 2 / 6),
             (sp.cos(2 * x), 0, 1), (3 * x ** 2 - 2 * x, 1, 4), (sp.exp(-x), 0, 2), (x / (1 + x ** 2), 0, 1)]
    gp, x0, y0 = r.choice(casos)
    F = sp.integrate(gp, x)
    C = sp.simplify(y0 - F.subs(x, x0))
    res = sp.simplify(F + C)
    lat = r"g'(x) = %s,\quad g(%s) = %s" % (T(gp), T(x0), T(y0))
    ps = [passo('Primitivar', r'g(x) = %s + C' % T(F), 'A família de primitivas tem uma constante C.'),
          passo('Usar a condição inicial', r'g(%s) = %s \Rightarrow C = %s' % (T(x0), T(y0), T(C)), 'Substitui x pelo valor dado e iguala.'),
          passo('Solução', r'g(x) = %s' % T(res), '')]
    return ex('Resolve o problema de valor inicial.', lat, 'expr', res, ps, pergunta='g(x) = …', prefixo='g(x) =')


TRIG_Q = lambda a: [(sp.sin(a * x) ** 2, x / 2 - sp.sin(2 * a * x) / (4 * a), r'\sin^2 u = \frac{1 - \cos 2u}{2}'),
                    (sp.cos(a * x) ** 2, x / 2 + sp.sin(2 * a * x) / (4 * a), r'\cos^2 u = \frac{1 + \cos 2u}{2}')]


@gen('ptrig_quadrado')
def _(r):
    a = r.randint(1, 3)
    f, F, ident = r.choice(TRIG_Q(a))
    ps = [passo('Potência par: baixar o grau', ident, 'Está no formulário. Transforma o quadrado numa soma que se primitiva diretamente.'),
          passo('Primitivar termo a termo', T(F) + ' + C', '∫cos(ku) dx = sin(ku)/k.')]
    return ex_prim_dada(f, F, ps)


@gen('ptrig_impar')
def _(r):
    c = r.choice([(sp.sin(x) ** 3, -sp.cos(x) + sp.cos(x) ** 3 / 3, r'\sin^3 x = \sin x\,(1 - \cos^2 x)'),
                  (sp.cos(x) ** 3, sp.sin(x) - sp.sin(x) ** 3 / 3, r'\cos^3 x = \cos x\,(1 - \sin^2 x)'),
                  (sp.sin(x) ** 5, -sp.cos(x) + 2 * sp.cos(x) ** 3 / 3 - sp.cos(x) ** 5 / 5, r'\sin^5 x = \sin x\,(1 - \cos^2 x)^2'),
                  (sp.sin(x) ** 2 * sp.cos(x) ** 3, sp.sin(x) ** 3 / 3 - sp.sin(x) ** 5 / 5, r'\cos^3 x = \cos x\,(1-\sin^2 x)')])
    ps = [passo('Potência ímpar: separar um fator', c[2], 'Guarda um sin (ou cos) para ser o u\' e escreve o resto com a fórmula fundamental.'),
          passo('Ficam formas uⁿ·u\'', T(c[1]) + ' + C', '')]
    return ex_prim_dada(c[0], c[1], ps)


@gen('ptrig_tan')
def _(r):
    a = r.randint(1, 3)
    c = r.choice([(sp.tan(a * x) ** 2, sp.tan(a * x) / a - x, r'\tan^2 u = \sec^2 u - 1'),
                  (sp.cot(x) ** 2, -sp.cot(x) - x, r'\cot^2 u = \operatorname{cosec}^2 u - 1'),
                  (sp.tan(x) ** 3, sp.tan(x) ** 2 / 2 + sp.log(sp.cos(x)), r'\tan^3 x = \tan x\,(\sec^2 x - 1)'),
                  (sp.sin(2 * x) * sp.csc(x) ** 2, 2 * sp.log(sp.sin(x)), r'\sin 2x\,\operatorname{cosec}^2 x = \frac{2\sin x\cos x}{\sin^2 x} = 2\cot x'),
                  (sp.sec(x) ** 2 + 1, sp.tan(x) + x, r'\int \sec^2 x\,dx = \tan x')])
    ps = [passo('Usar a identidade', c[2], '1 + tan² = sec² e 1 + cot² = cosec² (formulário).'),
          passo('Primitivar', T(c[1]) + ' + C', '')]
    return ex_prim_dada(c[0], c[1], ps)


@gen('pfrac_coef')
def _(r):
    a, b = r.sample([-3, -2, -1, 1, 2, 3, 4], 2)
    p, q = nz(r, -4, 4), r.randint(-5, 5)
    f = (p * x + q) / sp.expand((x - a) * (x - b))
    A = sp.Rational(p * a + q, a - b)
    lat = r'\frac{%s}{%s} = \frac{A}{x - (%d)} + \frac{B}{x - (%d)}' % (T(p * x + q), T(sp.expand((x - a) * (x - b))), a, b)
    ps = [passo('Fatorizar o denominador', r'%s = (x - (%d))(x - (%d))' % (T(sp.expand((x - a) * (x - b))), a, b), ''),
          passo('Multiplicar tudo pelo denominador', r'%s = A(x - (%d)) + B(x - (%d))' % (T(p * x + q), b, a), ''),
          passo('Substituir x = %d (anula o termo de B)' % a, r'%s = A\cdot(%d) \Rightarrow A = %s' % (T(p * a + q), a - b, T(A)), 'Escolher x igual às raízes anula termos e dá cada constante diretamente.')]
    return ex('Na decomposição em frações simples, calcula A.', lat, 'valor', A, ps)


@gen('pfrac_divisao')
def _(r):
    a = r.choice([1, 2, -1])
    f = r.choice([(x ** 3 + 1) / (x ** 2 + x), (x ** 2 + 1) / (x - a), (x ** 3 - 4 * x ** 2 + x - 6) / (x ** 2 - 4 * x + 3), (x ** 2) / (x ** 2 - 1)])
    F = sp.integrate(f, x)
    q, rr = sp.div(sp.fraction(f)[0], sp.fraction(f)[1], x)
    ps = [passo('Fração imprópria: dividir primeiro', r'%s = %s + \frac{%s}{%s}' % (T(f), T(q), T(rr), T(sp.fraction(f)[1])), 'Se o grau de cima ≥ grau de baixo, faz a divisão de polinómios antes de decompor.'),
          passo('Decompor o resto em frações simples', T(sp.apart(rr / sp.fraction(f)[1], x)), ''),
          passo('Primitivar', T(F) + ' + C', '')]
    return ex_prim_dada(f, F, ps)


@gen('pfrac_repetido')
def _(r):
    a = r.choice([1, 2, -1, 3])
    c = r.choice([(x + 1) / (x - a) ** 2, (2 * x ** 2 + 1) / (x ** 2 * (x + 1)), 1 / (x ** 2 * (x - a))])
    F = sp.integrate(c, x)
    ps = [passo('Raiz dupla: um termo por cada potência', T(sp.apart(c, x)), 'Para (x − a)²: A/(x − a) + B/(x − a)².'),
          passo('Primitivar cada termo', T(F) + ' + C', '∫ B/(x−a)² dx = −B/(x−a).')]
    return ex_prim_dada(c, F, ps)


@gen('pfrac_irredutivel')
def _(r):
    k = r.choice([1, 4, 9])
    c = r.choice([(4 * x ** 2 + 3 * x + 18) / (x ** 3 + 9 * x), (x + 1) / (x * (x ** 2 + k)), 1 / (x * (x ** 2 + 1))])
    F = sp.integrate(c, x)
    ps = [passo('Fator do 2.º grau sem raízes: numerador Bx + C', T(sp.apart(c, x)), 'A/x + (Bx + C)/(x² + k).'),
          passo('Primitivar (dá ln e arctan)', T(F) + ' + C', '∫ x/(x²+k) = ½ ln(x²+k); ∫ 1/(x²+k) = (1/√k) arctan(x/√k).')]
    return ex_prim_dada(c, F, ps)


SUBST = [
    (x / sp.sqrt(x + 2), sp.Rational(2, 3) * (x + 2) ** sp.Rational(3, 2) - 4 * sp.sqrt(x + 2), r'u = \sqrt{x+2}\ \Rightarrow\ x = u^2 - 2,\ dx = 2u\,du', r'\int (2u^2 - 4)\,du'),
    (sp.exp(x) / (sp.exp(x) + sp.exp(-x)), sp.log(sp.exp(2 * x) + 1) / 2, r'x = \ln t\ \Rightarrow\ e^x = t,\ dx = \tfrac{dt}{t}', r'\int \frac{t}{t^2+1}\,dt'),
    (sp.acos(x) ** 3 / sp.sqrt(1 - x ** 2), -sp.acos(x) ** 4 / 4, r'x = \cos t\ \Rightarrow\ dx = -\sin t\,dt,\ \sqrt{1-x^2} = \sin t', r'-\int t^3\,dt'),
    (sp.sqrt(1 - x ** 2), (sp.asin(x) + x * sp.sqrt(1 - x ** 2)) / 2, r'x = \sin t\ \Rightarrow\ dx = \cos t\,dt', r'\int \cos^2 t\,dt'),
    (1 / (x * (1 + sp.log(x))), sp.log(1 + sp.log(x)), r'u = \ln x\ \Rightarrow\ du = \tfrac{dx}{x}', r'\int \frac{du}{1+u}'),
    (sp.cot(x) * sp.log(sp.sin(x)), sp.log(sp.sin(x)) ** 2 / 2, r'v = \ln(\sin x)\ \Rightarrow\ dv = \cot x\,dx', r'\int v\,dv'),
    (1 / (1 + sp.sqrt(x)), 2 * sp.sqrt(x) - 2 * sp.log(1 + sp.sqrt(x)), r'x = t^2\ \Rightarrow\ dx = 2t\,dt', r'\int \frac{2t}{1+t}\,dt'),
]


@gen('psub_dada')
def _(r):
    f, F, sub, nova = r.choice(SUBST)
    ps = [passo('Fazer a substituição indicada', sub, 'Troca x e dx (tudo!) pela nova variável.'),
          passo('Integral na nova variável', nova, 'Deve ficar uma primitiva imediata.'),
          passo('Primitivar e voltar a x', T(F) + ' + C', 'No fim, a resposta escreve-se outra vez em x.')]
    d = ex_prim_dada(f, F, ps, enun='Calcula a primitiva usando a substituição: $%s$.' % sub.split(r'\ \Rightarrow')[0])
    return d


@gen('ppartes_arc')
def _(r):
    c = r.choice([(sp.atan(x), x * sp.atan(x) - sp.log(1 + x ** 2) / 2), (sp.asin(x), x * sp.asin(x) + sp.sqrt(1 - x ** 2)),
                  (2 * x * sp.atan(x), (x ** 2 + 1) * sp.atan(x) - x), (x * sp.sec(x) ** 2, x * sp.tan(x) + sp.log(sp.cos(x))),
                  (sp.log(x + 1), (x + 1) * sp.log(x + 1) - x), (sp.exp(x) * sp.sin(x), sp.exp(x) * (sp.sin(x) - sp.cos(x)) / 2)])
    return ex_prim_dada(c[0], c[1])


# ------------------------------------------------------------------ INTEGRAL DEFINIDO (mais)
@gen('idef_paridade')
def _(r):
    a, k = r.randint(1, 4), r.choice([sp.Rational(3, 2), 2, 5, sp.Rational(1, 2), -1])
    par = r.random() < 0.5
    pede = r.choice(['simetrico', 'negativo'])
    if pede == 'simetrico':
        res = 2 * k if par else sp.Integer(0)
        lat = r'f \text{ %s},\quad \int_0^{%d} f(x)\,dx = %s.\quad \text{Calcula } \int_{-%d}^{%d} f(x)\,dx' % ('par' if par else 'ímpar', a, T(k), a, a)
    else:
        res = k if par else -k
        lat = r'f \text{ %s},\quad \int_0^{%d} f(x)\,dx = %s.\quad \text{Calcula } \int_{-%d}^{0} f(x)\,dx' % ('par' if par else 'ímpar', a, T(k), a)
    ps = [passo('Simetria do gráfico', r'\text{%s}' % ('par: simétrico em relação ao eixo Oy' if par else 'ímpar: simétrico em relação à origem'), 'Função par: as áreas dos dois lados são iguais. Ímpar: são iguais mas com sinais opostos.'),
          passo('Resultado', T(res), '∫ de −a a a: par → 2∫₀ᵃ; ímpar → 0.')]
    return ex('Usa as propriedades do integral.', lat, 'valor', res, ps)


@gen('idef_partes')
def _(r):
    c = r.choice([(x * sp.exp(x), 0, 1), (sp.log(x) ** 2, 1, sp.E), (x * sp.sin(x), 0, sp.pi), (sp.atan(x), 0, 1), (x * sp.log(x), 1, sp.E), (sp.exp(x) * (2 * x - 1), 0, 1)])
    return ex_definido(*c)


@gen('idef_subst_dada')
def _(r):
    c = r.choice([((2 * x + 1) / (1 + sp.sqrt(2 * x + 1)), 0, 4, r't = \sqrt{2x+1}'), (2 * x / sp.cbrt(1 + x), 0, 7, r'x + 1 = t^3'),
                  (sp.exp(x) / (1 + sp.exp(x)), 0, 1, r't = e^x'), (sp.log(x) / x, 1, sp.E, r't = \ln x'),
                  (4 ** x / (2 ** x + 2), 0, 1, r't = 2^x'), (sp.sqrt(x) / (1 + x), 0, 1, r'x = t^2')])
    d = ex_definido(c[0], c[1], c[2], enun='Calcula o integral usando a substituição $%s$ (muda também os limites).' % c[3])
    return d


@gen('area_em_y')
def _(r):
    p, q = sorted(r.sample([-2, -1, 0, 1, 2, 3], 2))
    reta = (p + q) * t_ - p * q
    area = sp.integrate(reta - t_ ** 2, (t_, p, q))
    y = sp.Symbol('y')
    lat = r'x = y^2 \quad\text{e}\quad x = %s' % T(((p + q) * y - p * y * 0) - p * q + 0 * y)
    ps = [passo('Integrar em ordem a y', r'y^2 = %s \iff y = %d \lor y = %d' % (T((p + q) * y - p * q), p, q), 'As curvas são da forma x = g(y): é mais simples integrar em y (direita − esquerda).'),
          passo('Área', r'A = \int_{%d}^{%d}\left(%s - y^2\right)dy = %s' % (p, q, T((p + q) * y - p * q), T(area)), '')]
    return ex('Calcula a área da região limitada pelas curvas.', r'x = y^2,\quad x = %s' % T((p + q) * y - p * q), 'valor', area, ps, pergunta='Área (valor exato)')


@gen('area_arctan')
def _(r):
    a = r.choice([1, sp.sqrt(3)])
    k = r.choice([0, 1])
    f = 1 / (1 + (x - k) ** 2)
    area = sp.simplify(sp.integrate(f, (x, k, k + a)))
    ps = [passo('Área sob a curva positiva', r'A = \int_{%s}^{%s} %s\,dx' % (T(k), T(k + a), T(f)), ''),
          passo('Primitiva arctan', r'= \left[\arctan(%s)\right]_{%s}^{%s} = %s' % (T(x - k), T(k), T(k + a), T(area)), '')]
    return ex('Calcula a área da região limitada pelo gráfico de f, pelo eixo Ox e pelas retas x = %s e x = %s.' % ('$' + T(k) + '$', '$' + T(k + a) + '$'), 'f(x) = ' + T(f), 'valor', area, ps, pergunta='Área (valor exato)')


# ------------------------------------------------------------------ SÉRIES
def Tn(e):
    return T(e)


@gen('limsuc_racional')
def _(r):
    a, c = nz(r, -5, 6), nz(r, 1, 5)
    g = r.choice([0, 1, -1])
    num = a * n ** (2 + g) + r.randint(-4, 4) * n + 1
    den = c * n ** 2 + nz(r, -3, 3)
    e = num / den
    res = sp.limit(e, n, sp.oo)
    ps = [passo('Só contam os termos de maior grau', r'\lim \frac{%s}{%s} = \lim\frac{%s}{%s}' % (T(num), T(den), T(sp.LT(num, n)), T(sp.LT(den, n))), 'Divide tudo pela maior potência de n.'),
          passo('Resultado', T(res), 'Grau de cima menor → 0; igual → quociente dos coeficientes; maior → ±∞.')]
    return ex('Calcula o limite da sucessão.', r'\lim_{n\to\infty} %s' % T(e), 'valor', res, ps, pergunta='Valor (oo para ∞)')


@gen('limsuc_exponencial')
def _(r):
    a, b = r.choice([(3, 2), (5, 3), (4, 2), (2, 3), (5, 4)])
    k = nz(r, 1, 4)
    e = (k * a ** n + b ** n) / (a ** (n + 1) - 1)
    res = sp.limit(e, n, sp.oo)
    ps = [passo('Pôr em evidência a exponencial de maior base', r'\frac{%d\cdot%d^n + %d^n}{%d\cdot %d^n - 1} = \frac{%d + (%d/%d)^n}{%d - 1/%d^n}' % (k, a, b, a, a, k, b, a, a, a) if a > b else r'%s' % T(e), 'Se |r| < 1, rⁿ → 0.'),
          passo('Resultado', T(res), '')]
    return ex('Calcula o limite da sucessão.', r'\lim_{n\to\infty} %s' % T(e), 'valor', res, ps, pergunta='Valor (oo para ∞)')


@gen('limsuc_notavel')
def _(r):
    k = nz(r, -3, 4)
    c = r.choice([((1 + sp.Integer(k) / n) ** n, sp.exp(k), r'\left(1 + \frac{k}{n}\right)^n \to e^k'), (n ** (sp.Integer(1) / n), sp.Integer(1), r'\sqrt[n]{n} \to 1'),
                  (sp.log(n) / n, sp.Integer(0), r"\text{L'Hôpital: } \frac{\ln n}{n} \to \frac{1/n}{1} \to 0"), (n ** 3 / sp.exp(n), sp.Integer(0), r'\text{a exponencial cresce mais depressa que qualquer potência}'),
                  (sp.factorial(n) / n ** n, sp.Integer(0), r'n! \ll n^n'), ((1 - sp.Integer(1) / (2 * n)) ** n, sp.exp(sp.Rational(-1, 2)), r'\left(1 + \frac{k}{n}\right)^n \to e^k')])
    ps = [passo('Limite conhecido / L\'Hôpital', c[2], 'Está nos "limites conhecidos" da sebenta de séries.'),
          passo('Resultado', T(c[1]), '')]
    return ex('Calcula o limite da sucessão.', r'\lim_{n\to\infty} %s' % T(c[0]), 'valor', c[1], ps, pergunta='Valor (usa e, oo…)')


@gen('ser_parcial_soma')
def _(r):
    a, b, c = nz(r, 1, 4), r.randint(-3, 3), nz(r, 1, 3)
    caso = r.choice(['conv', 'conv', 'div'])
    if caso == 'conv':
        Sn = (a * n ** 2 + b * n) / (c * n ** 2 + 1)
        res = sp.Rational(a, c)
    else:
        Sn = n * (1 - n) / 4
        res = DIVERGE
    ps = [passo('A soma da série é o limite das somas parciais', r'S = \lim_{n\to\infty} S_n = \lim %s' % T(Sn), 'Se o limite for finito, a série é convergente e esse é o valor da soma.'),
          passo('Resultado', r'%s' % (T(res) if res != DIVERGE else r'-\infty \Rightarrow \text{divergente}'), '')]
    return ex('Sabendo o termo geral das somas parciais, indica a soma da série (ou escreve "diverge").', r'S_n = %s' % T(Sn), 'soma', res, ps, pergunta='Soma ou "diverge"')


@gen('ser_parcial_termo')
def _(r):
    c = r.choice([1 - 1 / (n + 2), 2 - (n + 2) / 2 ** n, (3 * n ** 2 + 2 * n) / (n ** 2 + 1), 1 - sp.Rational(1, 3) ** n])
    an = sp.simplify(c - c.subs(n, n - 1))
    ps = [passo('Termo geral a partir das somas parciais', r'a_n = S_n - S_{n-1}\quad (n \ge 2)', '$S_n = a_1 + \\dots + a_n$ e $S_{n-1} = a_1 + \\dots + a_{n-1}$: a diferença é $a_n$.'),
          passo('Simplificar', r'a_n = %s' % T(an), '')]
    d = ex('Determina o termo geral a_n da série (para n ≥ 2).', r'S_n = %s' % T(c), 'expr', an, ps, pergunta='a_n = … (usa n)', prefixo='aₙ =')
    d['var'] = 'n'
    return d


def _geo(r):
    p = r.choice([2, 3, 5, -2, -3])
    q = r.choice([3, 4, 5, 7, 9])
    while abs(p) == q:
        q = r.choice([3, 4, 5, 7, 9])
    j, k = r.randint(-2, 2), r.randint(-2, 2)
    c = r.choice([1, 2, 3])
    an = c * sp.Integer(p) ** (n + j) / sp.Integer(q) ** (n + k)
    if r.random() < 0.3:
        an = c * sp.Integer(p) ** (2 * n + j) / sp.Integer(q) ** (n + k) if abs(p) ** 2 < 3 * q else an
    rr = sp.simplify(an.subs(n, n + 1) / an)
    a1 = an.subs(n, 1)
    return an, rr, a1


@gen('ser_geo_razao')
def _(r):
    an, rr, a1 = _geo(r)
    ps = [passo('Quociente entre termos consecutivos', r'\frac{a_{n+1}}{a_n} = %s' % T(rr), 'Numa série geométrica este quociente é constante: é a razão r.'),
          passo('Primeiro termo', r'a_1 = %s' % T(a1), '')]
    return ex('Mostra que a série é geométrica: indica a razão r.', r'\sum_{n=1}^{\infty} %s' % T(an), 'valor', rr, ps, pergunta='r = …', prefixo='r =')


@gen('ser_geo_soma')
def _(r):
    an, rr, a1 = _geo(r)
    res = sp.simplify(a1 / (1 - rr)) if abs(rr) < 1 else DIVERGE
    ps = [passo('Razão e primeiro termo', r'r = %s,\quad a_1 = %s' % (T(rr), T(a1)), ''),
          passo('Natureza', r'|r| %s 1' % ('<' if abs(rr) < 1 else r'\ge'), 'A série geométrica converge se e só se |r| < 1.'),
          passo('Soma', r'S = \frac{a_1}{1 - r} = %s' % T(res) if res != DIVERGE else r'\text{divergente (não tem soma)}', 'S = primeiro termo / (1 − razão).')]
    return ex('Classifica a série e, se convergir, calcula a soma (senão escreve "diverge").', r'\sum_{n=1}^{\infty} %s' % T(an), 'soma', res, ps, pergunta='Soma ou "diverge"')


@gen('ser_telescopica')
def _(r):
    a = r.randint(0, 3)
    g = r.choice([1, 2])
    k = r.choice([1, 2, 3, 4])
    c = r.choice(['frac', 'frac', 'raiz', 'ln'])
    if c == 'frac':
        un = sp.Integer(k) * g / ((n + a) * (n + a + g)) if a > 0 else sp.Integer(k) * g / ((n + 1) * (n + 1 + g))
        res = sp.simplify(sp.summation(un, (n, 1, sp.oo)))
        dec = sp.apart(un, n)
    elif c == 'raiz':
        un = 1 / sp.sqrt(n + 1) - 1 / sp.sqrt(n)
        res = DIVERGE if False else sp.Integer(-1)
        dec = un
    else:
        un = sp.log((n + 1) / n)
        res = DIVERGE
        dec = sp.log(n + 1) - sp.log(n)
    ps = [passo('Escrever como diferença $a_n - a_{n+k}$', r'u_n = %s' % T(dec), 'Frações: decompõe em frações simples. Logaritmos: ln(a/b) = ln a − ln b.'),
          passo('Os termos cancelam-se ("telescópio")', r'S_n = (\text{primeiros termos}) - (\text{últimos termos})', 'Escreve S_n e vê o que sobra.'),
          passo('Limite de S_n', r'S = %s' % (T(res) if res != DIVERGE else r'\infty \Rightarrow \text{divergente}'), '')]
    return ex('Classifica a série telescópica e, se convergir, calcula a soma (senão escreve "diverge").', r'\sum_{n=1}^{\infty} %s' % T(un), 'soma', res, ps, pergunta='Soma ou "diverge"')


@gen('ser_riemann_p')
def _(r):
    a, b = r.randint(0, 4), r.randint(2, 7)
    raiz = r.choice([2, 3])
    termo = n ** a / (n ** b * n ** (sp.Integer(1) / raiz))
    p = b + sp.Rational(1, raiz) - a
    lat = r'\sum_{n=1}^{\infty} \frac{n^{%d}}{n^{%d}\sqrt[%d]{n}}' % (a, b, raiz) if raiz == 3 else r'\sum_{n=1}^{\infty} \frac{n^{%d}}{n^{%d}\sqrt{n}}' % (a, b)
    ps = [passo('Escrever na forma 1/n^p', r'\frac{1}{n^{%s}}' % T(p), 'Junta todas as potências de n (raízes são expoentes fracionários).'),
          passo('Critério de Riemann', r'p = %s %s 1 \Rightarrow \text{%s}' % (T(p), '>' if p > 1 else r'\le', 'convergente' if p > 1 else 'divergente'), 'Σ 1/n^p converge se e só se p > 1.')]
    return ex('Escreve a série na forma Σ 1/n^p: qual é o p?', lat, 'valor', p, ps, pergunta='p = …', prefixo='p =')


@gen('ser_riemann_natureza')
def _(r):
    a, b = r.randint(0, 5), r.randint(1, 6)
    raiz = r.choice([2, 3, 4])
    p = sp.Rational(b, raiz) - a + r.choice([0, 1, 2])
    termo = 1 / n ** p
    res = CONVERGE if p > 1 else DIVERGE
    ps = [passo('Expoente', r'p = %s' % T(p), ''),
          passo('Riemann', r'p %s 1' % ('>' if p > 1 else r'\le'), 'p > 1 converge; p ≤ 1 diverge (Σ1/n, a harmónica, diverge).')]
    return ex('Classifica a série quanto à natureza (converge / diverge).', r'\sum_{n=1}^{\infty} %s' % T(termo), 'natureza', res, ps, pergunta='converge ou diverge')


@gen('ser_riemann_parametro')
def _(r):
    c = r.choice([2, 3, 4, 5, -2, -3])
    d = r.randint(-3, 4)
    alpha = sp.Symbol('alpha')
    lim = sp.Rational(1 - d, c)
    sentido = '>' if c > 0 else '<'
    lat = r'\sum_{n=1}^{\infty} \frac{1}{n^{%s}}' % T(c * alpha + d)
    ps = [passo('Condição de convergência', r'%s > 1' % T(c * alpha + d), 'Riemann: converge se o expoente for maior que 1.'),
          passo('Resolver em α', r'\alpha %s %s' % (sentido, T(lim)), 'Dividir por um negativo troca o sentido.')]
    return ex('A série converge se e só se α %s k. Indica k.' % sentido, lat, 'valor', lim, ps, pergunta='k = …', prefixo='k =')


@gen('ser_divergencia')
def _(r):
    a, b = nz(r, 1, 5), nz(r, 1, 5)
    c = r.choice([((a * n + 1) / (b * n - 1 + 2 * b), DIVERGE), ((n ** 2 + 1) / (a * n ** 2 + n), DIVERGE), (sp.Integer(1) / (n ** 2 + a), CONVERGE)])
    lim = sp.limit(c[0], n, sp.oo)
    ps = [passo('Teste da divergência', r'\lim a_n = %s' % T(lim), 'Se lim a_n ≠ 0, a série diverge. Se lim a_n = 0, o teste não decide (usa outro critério).'),
          passo('Conclusão', r'\text{%s}' % ('divergente' if c[1] == DIVERGE else 'lim = 0: é Riemann com p = 2 > 1, convergente'), '')]
    return ex('Classifica a série quanto à natureza.', r'\sum_{n=1}^{\infty} %s' % T(c[0]), 'natureza', c[1], ps, pergunta='converge ou diverge')


@gen('ser_razao_L')
def _(r):
    k, b = r.randint(1, 4), r.choice([2, 3, 5])
    c = r.choice([sp.Integer(3) ** (n + k) / sp.factorial(n - 1), n * sp.Integer(2) ** n / sp.Integer(5) ** n, sp.factorial(n) / sp.Integer(b) ** n, n ** 2 / sp.Integer(b) ** n, sp.Integer(b) ** n / sp.factorial(n)])
    L = sp.limit(sp.simplify(c.subs(n, n + 1) / c), n, sp.oo)
    ps = [passo('Teste da razão', r'L = \lim\frac{a_{n+1}}{a_n} = \lim %s' % T(sp.simplify(c.subs(n, n + 1) / c)), 'Com fatoriais e exponenciais, o teste da razão é o mais rápido: (n+1)! = (n+1)·n!.'),
          passo('Resultado', r'L = %s' % T(L), 'L < 1 converge; L > 1 diverge; L = 1 o teste não decide.')]
    return ex('Aplica o teste da razão: calcula L.', r'\sum_{n=1}^{\infty} %s' % T(c), 'valor', L, ps, pergunta='L = … (oo para ∞)', prefixo='L =')


@gen('ser_razao_natureza')
def _(r):
    b = r.choice([2, 3, 4, 5])
    c = r.choice([n * sp.Integer(2) ** n / sp.Integer(b + 1) ** n, sp.factorial(n) / sp.Integer(b) ** n, sp.Integer(3) ** (n + 2) / sp.factorial(n - 1), sp.Integer(b) ** n / n ** 3, n ** b / sp.Integer(2) ** n])
    L = sp.limit(sp.simplify(c.subs(n, n + 1) / c), n, sp.oo)
    res = CONVERGE if L < 1 else DIVERGE
    ps = [passo('Teste da razão', r'L = %s' % T(L), ''), passo('Conclusão', r'L %s 1 \Rightarrow \text{%s}' % ('<' if L < 1 else '>', 'convergente' if L < 1 else 'divergente'), '')]
    return ex('Classifica a série quanto à natureza.', r'\sum_{n=1}^{\infty} %s' % T(c), 'natureza', res, ps, pergunta='converge ou diverge')


def _potencia(r):
    centro = r.randint(-4, 4)
    caso = r.choice(['geo', 'n', 'fat', 'raiz'])
    k = r.choice([2, 3, 5])
    if caso == 'geo':
        cn = sp.Integer(k) ** n / sp.Integer(2) ** (n - 1)
    elif caso == 'n':
        cn = 1 / ((n + 1) * sp.Integer(k) ** n)
    elif caso == 'fat':
        cn = sp.Integer(10) ** n / sp.factorial(n)
    else:
        cn = (-1) ** n / sp.sqrt(n + 1)
    R = sp.limit(sp.Abs(sp.simplify(cn / cn.subs(n, n + 1))), n, sp.oo)
    return cn, centro, R


@gen('pot_centro_raio')
def _(r):
    cn, c, R = _potencia(r)
    termo = cn * (x - c) ** n
    ps = [passo('Forma Σ cₙ (x − c)ⁿ', r'c_n = %s,\quad c = %d' % (T(cn), c), 'O centro lê-se no (x − c).'),
          passo('Raio', r'R = \lim\left|\frac{c_n}{c_{n+1}}\right| = %s' % T(R), 'Ou aplica o teste da razão à série toda e impõe L < 1.')]
    return ex('Indica o raio de convergência R da série de potências (oo se converge para todo o x).', r'\sum_{n=0}^{\infty} %s' % T(termo), 'valor', R, ps, pergunta='R = …', prefixo='R =')


@gen('pot_intervalo')
def _(r):
    cn, c, R = _potencia(r)
    while R == sp.oo:
        cn, c, R = _potencia(r)
    termo = cn * (x - c) ** n
    I = sp.Interval(c - R, c + R, True, True)
    ps = [passo('Centro e raio', r'c = %d,\quad R = %s' % (c, T(R)), ''),
          passo('Intervalo aberto de convergência', r']c - R,\ c + R[ = ' + cj(I), 'Nos extremos o comportamento estuda-se à parte (aqui pede-se só o aberto).')]
    return exc('Indica o intervalo (aberto) de convergência.', r'\sum_{n=0}^{\infty} %s' % T(termo), I, ps, pergunta='Intervalo aberto, ex.: ]1, 5[')


@gen('pot_linear')
def _(r):
    a, b, k = r.choice([2, 3, 4]), r.randint(-3, 3), r.choice([2, 3])
    termo = (a * x - b) ** n / ((n + 1) * sp.Integer(k) ** n)
    c = sp.Rational(b, a)
    R = sp.Rational(k, a)
    ps = [passo('Teste da razão', r'\lim\left|\frac{u_{n+1}}{u_n}\right| = \frac{|%s|}{%d} < 1' % (T(a * x - b), k), 'Aplica a razão com x lá dentro e impõe < 1.'),
          passo('Escrever na forma |x − c| < R', r'|x - %s| < %s' % (T(c), T(R)), 'Divide por a: o centro é b/a e o raio k/a.')]
    return ex('Indica o raio de convergência R.', r'\sum_{n=0}^{\infty} %s' % T(termo), 'valor', R, ps, pergunta='R = …', prefixo='R =')


@gen('mac_geometrica')
def _(r):
    a, b, kk = r.choice([1, 2, 3]), r.choice([1, 2, 4, 8]), r.choice([1, 2, 3])
    s = r.choice([1, -1])
    j = r.choice([0, 1, 2])
    f = a * x ** j / (b + s * x ** kk)
    m = r.choice([1, 2, 3])
    pot = j + kk * m
    coef = sp.Rational(a, b) * (sp.Rational(-s, b)) ** m
    ps = [passo('Escrever como a/(1 − u)', r'%s = \frac{%s}{%d}\cdot\frac{1}{1 - \left(%s\right)}' % (T(f), T(a * x ** j), b, T(-s * x ** kk / b)), 'Põe em evidência o termo independente do denominador.'),
          passo('Série geométrica', r'\frac{1}{1-u} = \sum u^n \Rightarrow f(x) = \sum_{n=0}^{\infty} %s' % T(sp.Rational(a, b) * x ** j * (-s * x ** kk / b) ** n), 'Válida para |u| < 1.'),
          passo('Termo em $x^{%d}$ (n = %d)' % (pot, m), r'%s' % T(coef), '')]
    return ex('Na série de Maclaurin de f, qual é o coeficiente de x^%d?' % pot, 'f(x) = ' + T(f), 'valor', coef, ps, pergunta='Coeficiente')


@gen('mac_raio')
def _(r):
    b, kk = r.choice([1, 4, 8, 9, 27]), r.choice([1, 2, 3])
    f = x ** r.choice([0, 1, 2]) / (b + x ** kk)
    R = sp.Integer(b) ** sp.Rational(1, kk)
    ps = [passo('Condição da geométrica', r'\left|\frac{x^{%d}}{%d}\right| < 1' % (kk, b), ''), passo('Raio', r'|x| < %s' % T(R), '')]
    return ex('Indica o raio de convergência da série de Maclaurin de f.', 'f(x) = ' + T(f), 'valor', R, ps, pergunta='R = …', prefixo='R =')


@gen('mac_conhecidas')
def _(r):
    k = r.choice([2, 3, -1, sp.Rational(1, 3)])
    f, m = r.choice([(sp.exp(k * x), r.choice([2, 3])), (sp.sin(x ** 2), r.choice([2, 6])), (sp.cos(2 * x), r.choice([2, 4])), (sp.log(1 + x), r.choice([2, 3])), (x * sp.exp(x), 3)])
    coef = sp.series(f, x, 0, m + 1).removeO().coeff(x, m)
    ps = [passo('Partir de uma série conhecida (formulário)', r'e^u = \sum\frac{u^n}{n!},\ \sin u = \sum\frac{(-1)^n u^{2n+1}}{(2n+1)!},\ \cos u = \sum \frac{(-1)^n u^{2n}}{(2n)!}', 'Substitui u pelo que está lá dentro (u = 2x, u = x², …).'),
          passo('Coeficiente de x^%d' % m, T(coef), '')]
    return ex('Na série de Maclaurin de f, qual é o coeficiente de x^%d?' % m, 'f(x) = ' + T(f), 'valor', coef, ps, pergunta='Coeficiente')


# ==================================================================
# Verificação
# ==================================================================
PONTOS = (0.37, 1.3, 2.71, 3.9)


EXTRA = {'arccot': lambda a: sp.pi / 2 - sp.atan(a), 'arccotg': lambda a: sp.pi / 2 - sp.atan(a), 'acot': lambda a: sp.pi / 2 - sp.atan(a),
         'cosec': sp.csc, 'cossec': sp.csc, 'csc': sp.csc, 'sec': sp.sec, 'cot': sp.cot, 'cotg': sp.cot,
         'n': sp.Symbol('n'), 'alpha': sp.Symbol('alpha'), 'arcsen': sp.asin}


def _ler(txt):
    t = str(txt).strip()
    t = re.sub(r"^\s*(y|f'\(x\)|f\s*'\s*\(x\)|f\(x\)|g\(x\)|x|r|R|L|k|p|a_?n|aₙ|f⁻¹\(x\)|\(f⁻¹\)'\(y\))\s*=", '', t)
    t = re.sub(r'\+\s*[Cc]\s*$', '', t)
    t = t.replace('⁻¹', '')
    return P(t, EXTRA)


def _top_split(s, seps=',;'):
    out, d, cur = [], 0, ''
    for ch in s:
        if ch == '(':
            d += 1
        elif ch == ')':
            d -= 1
        if ch in seps and d == 0:
            out.append(cur); cur = ''
        else:
            cur += ch
    out.append(cur)
    return [o.strip() for o in out]


def _ler_valor_conj(v):
    v = v.strip().replace('+oo', 'oo').replace('+∞', 'oo').replace('∞', 'oo').replace('inf', 'oo')
    if v in ('oo',):
        return sp.oo
    if v in ('-oo',):
        return -sp.oo
    return _ler(v)


def _ler_conjunto(txt):
    s = str(txt).strip().replace('ℝ', 'R').replace('∪', 'U').replace(' u ', ' U ').replace('\\', '\\')
    s = s.replace('Df=', '').replace("D'=", '').replace('D =', '')
    s = re.sub(r'^\s*[A-Za-z_\']*\s*=', '', s).strip()
    partes = s.split('U')
    tot = sp.S.EmptySet
    for pt in partes:
        pt = pt.strip()
        if not pt:
            continue
        m = re.match(r'^R\s*(?:\\|-|/)\s*\{(.*)\}$', pt)
        if pt == 'R':
            tot = sp.Union(tot, sp.S.Reals); continue
        if m:
            pts = [_ler_valor_conj(v) for v in _top_split(m.group(1)) if v.strip()]
            tot = sp.Union(tot, sp.Complement(sp.S.Reals, sp.FiniteSet(*pts))); continue
        if pt.startswith('{') and pt.endswith('}'):
            tot = sp.Union(tot, sp.FiniteSet(*[_ler_valor_conj(v) for v in _top_split(pt[1:-1])])); continue
        a, b = pt[0], pt[-1]
        if a not in '[](' or b not in '[])':
            raise ValueError('intervalo mal escrito: ' + pt)
        dentro = _top_split(pt[1:-1])
        if len(dentro) != 2:
            raise ValueError('um intervalo tem dois extremos: ' + pt)
        lo, hi = _ler_valor_conj(dentro[0]), _ler_valor_conj(dentro[1])
        tot = sp.Union(tot, sp.Interval(lo, hi, a in '](' or lo == -sp.oo, b in '[)' or hi == sp.oo))
    return tot


def _diverge(txt):
    t = str(txt).strip().lower()
    return t.startswith('diverg') or t in ('d', 'div', 'não tem soma', 'nao tem soma', 'sem soma', 'oo', 'inf')


def _converge(txt):
    t = str(txt).strip().lower()
    return t.startswith('converg') or t in ('c', 'conv')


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


def _igual_var(a, b, v):
    try:
        if sp.simplify(a - b) == 0:
            return True
    except Exception:
        pass
    usados = 0
    for val in (2, 3, 5, 7):
        try:
            va, vb = complex(sp.N(a.subs(v, val))), complex(sp.N(b.subs(v, val)))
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
        global x
        var_s = sp.Symbol(var or 'x')
        if tipo == 'natureza':
            if _diverge(resposta):
                return ok(certo=bool(alvo == DIVERGE))
            if _converge(resposta):
                return ok(certo=bool(alvo == CONVERGE))
            return err('Escreve "converge" ou "diverge".')
        if tipo == 'soma':
            if _diverge(resposta):
                return ok(certo=bool(alvo == DIVERGE))
            if alvo == DIVERGE:
                return ok(certo=False)
            tipo = 'valor'
        if tipo == 'intervalo':
            dado = _ler_conjunto(resposta)
            igual = sp.simplify(sp.Complement(dado, alvo)) == sp.S.EmptySet and sp.simplify(sp.Complement(alvo, dado)) == sp.S.EmptySet
            return ok(certo=bool(igual))
        if tipo == 'ponto':
            t_ = str(resposta).strip()
            if t_.startswith('(') and t_.endswith(')'):
                t_ = t_[1:-1]
            vals = [_ler(v) for v in _top_split(t_)]
            if len(vals) != len(alvo):
                return ok(certo=False, nota='Escreve as duas coordenadas: (x, y).')
            return ok(certo=all(_igual(a, b) for a, b in zip(vals, alvo)))
        if tipo == 'aprox':
            v = _ler(resposta)
            fa, fv = complex(sp.N(alvo)), complex(sp.N(v))
            return ok(certo=bool(abs(fa - fv) <= 2e-3 * max(1, abs(fa))))
        if var_s != x:
            v = _ler(resposta)
            return ok(certo=bool(_igual_var(v, alvo, var_s)))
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
