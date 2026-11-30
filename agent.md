# Agent

Jogo de xadrez vanilla (HTML/CSS/JS) para GitHub Pages. Dois jogadores no mesmo browser.

## Leia antes

- `spec.md` — o que falta e ordem das fases
- `architecture.md` — módulos e estado

## Regras

1. **Proibido usar qualquer lib**, framework, bundler ou `package.json`. Só HTML, CSS e JS nativos (ES modules).
2. **Não modificar a estrutura do projeto.** Manter arquivos na raiz (`index.html`, `index.js`, `Board.js`, `pieces.js`, `style.css`) e assets em `src/white` / `src/black`. Não criar pastas novas de código nem renomear módulos.
3. **Não aumentar a complexidade.** Sem abstrações extras, sem estado paralelo pesado, sem features fora do MVP da `spec.md`. Preferir o menor diff que resolve a fase atual.
4. Manter nomes das peças: `horse`, `tower`, `pawns`, `bishop`, `queen`, `king`.
5. Paths relativos (compatível com Pages na raiz de `main`).
6. Seguir as fases 1→5 da `spec.md`; uma fase por vez.
