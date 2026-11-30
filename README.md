no# Matemática Passo a Passo

Ferramenta pessoal de matemática para estudar: solver passo a passo (como o Symbolab/Mathway), calculadora CAS e guias de estudo com gráficos interativos. Tudo gratuito.

## O que tem

- **Resolver passo a passo**: derivadas, integrais (imediatos, substituição, por partes, cíclicos, frações simples, definidos), limites (substituição, fatorização, L'Hôpital, no infinito), equações e sistemas/matrizes pelo método de Gauss.
  - resolução completa ou **um passo de cada vez**, com **pistas**
  - em cada passo: a regra usada, o "porquê" e o botão **"🤖 Não percebi este passo"**
  - **métodos alternativos**, quando existem
  - **gráfico** ligado ao exercício (função, derivada, primitiva, área do integral)
  - **modo treino**: resolves tu e o site verifica
  - **"Dá-me outro igual"**: gera um exercício parecido
  - **📋 colar contas** com Cmd+V / Ctrl+V (LaTeX, Symbolab, Wolfram, PDF, Unicode). O tipo de exercício é detetado sozinho
  - **📷 foto do exercício** (ou colar uma imagem com Ctrl+V)
- **Equações diferenciais passo a passo**: separáveis, lineares de 1.ª ordem (fator integrante), 2.ª ordem com coeficientes constantes (equação característica + solução particular) e condições iniciais.
- **Estatística passo a passo**: média, mediana, moda, variância e desvio padrão (amostral e populacional), quartis; **regressão linear** com correlação e gráfico.
- **Tutor**: a IA explica o essencial de um tema e cria exercícios; **o motor corrige** (certo/errado fiável), com pistas e ligação à resolução completa. Também há exercícios sem IA.
- **Gráficos interativos**: até 6 funções, parâmetros com deslizadores, arrastar e zoom, leitura de valores, zeros, extremos e interseções, imagem PNG.
- **Calculadora CAS ao estilo TI-Nspire CX CAS**: teclado virtual, tecla **menu** com as mesmas categorias (Ações, Número, Álgebra, Cálculo, Probabilidade, Estatística, Matriz e vetor), modelos, `var`, `ans` e os mesmos comandos (`solve`, `factor`, `zeros`, `nSolve`, `derivative`, `integral`, `limit`, `deSolve`, `rref`, `eigVl`, `nCr`…).
- **Guias de estudo** com gráficos interativos: Funções, Matemática A, Pré-Cálculo, Álgebra, Álgebra Linear, Cálculo 1 e Cálculo 2.

## Como funciona (sem custos)

- O motor matemático é o **SymPy** a correr **dentro do browser** através do **Pyodide**. Não há servidor nem contas. Na primeira visita descarrega cerca de 30 MB, que depois ficam em cache.
- A leitura de fotos, as explicações "não percebi" e o Tutor usam a IA escolhida em **Definições**: **Gemini** (gratuito: chave em <https://aistudio.google.com/apikey>), **Claude** ou **ChatGPT** (pagos por utilização na API). A chave fica só no teu browser. No plano gratuito do Gemini, a Google pode usar o conteúdo enviado para melhorar os seus produtos.

## Estrutura

```
index.html          página principal (solver, CAS, definições)
css/style.css       estilos
js/app.js           interface
js/ia.js            ligação ao Claude, Gemini ou ChatGPT (igual no Painel de Estudo)
js/extras.js        Tutor e Gráficos
js/grafico.js       desenhador de gráficos (canvas)
js/engine_src.js    gerado a partir de py/engine.py (não editar à mão)
py/engine.py        motor matemático (passos)
js/colar.js         interpreta texto colado
guias/src/          texto dos guias (editar aqui)
guias/gerar.py      gera as páginas dos guias a partir de guias/src/
guias/widgets.js    gráficos interativos declarativos dos guias
build.py            gera js/engine_src.js
```

Depois de alterar `py/engine.py`, corre `python3 build.py`. Depois de alterar um guia em `guias/src/`, corre `python3 guias/gerar.py`.

## Academia (aprender com um sistema tipo Math Academy)

Em `academia/` há uma área de estudo guiado, inspirada no [Math Academy](https://mathacademy.com/how-our-ai-works):

- **Grafo de conhecimento** de Matemática I da LEEC (ISEP), feito a partir das sebentas (Funções, Integrais, Séries), das fichas TP1–TP8 e dos testes/exames, com as bases do livro Preparação M23: 49 tópicos e 129 passos. Cada tópico só abre quando os pré-requisitos estão aprendidos (*mastery learning*) e está marcado como matéria do 1.º ou do 2.º teste.
- **Lições em passos pequenos**: explicação curta, exemplo resolvido e exercícios gerados pelo SymPy até acertares 2 seguidos em cada passo.
- **Repetição espaçada por tópico** (intervalos 1, 3, 7, 14, 30… dias) com **crédito implícito**: fazer um tópico avançado conta como revisão parcial dos tópicos simples que ele usa (ideia do FIRe). Falhar penaliza os tópicos que dependem do que falhou.
- **Fila do dia** com meta em XP (1 XP ≈ 1 minuto), **quizzes** cronometrados e misturados, **diagnóstico** adaptativo, **preparar para** o 1.º teste / 2.º teste / exame, **simulações de teste** com o tempo real e nota estimada, e **mapa** visual por capítulo.
- Pistas da IA (sem dar a resposta) com a IA escolhida nas Definições.
- O progresso fica no browser; dá para exportar/importar em Definições.

```
academia/index.html       página da Academia
academia/js/curso.js      grafo: tópicos, pré-requisitos, pesos, explicações (editar aqui)
academia/js/motor.js      repetição espaçada, seleção de tarefas, diagnóstico
academia/js/app.js        interface
academia/py/academia.py   geradores de exercícios e correção (SymPy)
academia/build.py         gera academia/js/academia_src.js
```

Depois de alterar `academia/py/academia.py`, corre `python3 academia/build.py`.

## Publicar com GitHub Pages

Settings → Pages → Source: *Deploy from a branch* → Branch: `main` / `(root)` → Save.
Fica disponível em `https://lucaslopeslacerda.github.io/matematica/`.

Também funciona a abrir o `index.html` diretamente no computador, desde que haja internet para descarregar o motor.
https://lucaslopeslacerda.github.io/matematica/



https://lucaslopeslacerda.github.io/matematica/academia/