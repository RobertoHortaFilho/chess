# Spec — Jogo de Xadrez (HTML/CSS/JS)

Documento para continuar o projeto a partir do estado atual do repositório. Objetivo: um jogo de xadrez simples, jogável no navegador por dois jogadores no mesmo dispositivo, publicado no GitHub Pages.

## Visão e restrições

- **Stack:** apenas HTML, CSS e JavaScript (ES modules). Sem bundler, sem frameworks, sem dependências npm.
- **Deploy:** GitHub Pages a partir da raiz do branch `main` (`/` root).
- **Modo de jogo:** dois humanos no mesmo browser (alternando turnos).
- **Arte:** sprites pixelados já existentes em `src/white/` e `src/black/` (nomenclatura do projeto: `horse` = cavalo, `tower` = torre, `pawns` = peão).
- **Fora de escopo (MVP):** IA, relógio, PGN/notação, multiplayer em rede, empates por 50 lances / repetição / material insuficiente.

## Arquitetura atual

```
index.html
  └─ index.js
       └─ BoardFactory()          # Board.js
            ├─ grade 8×8 (.slot), ids "row-col"
            ├─ seleção / movimento / captura (_onClick)
            ├─ createBoard() — posição inicial
            ├─ inCheck() — stub (console.log)
            └─ Pieces(tiles, inCheck)   # pieces.js
                 └─ horse, bishop, tower, king, pawns, queen
```

| Arquivo | Papel |
|---------|--------|
| `index.html` | Shell com `.board` vazio + `style.css` + módulo `index.js` |
| `index.js` | Boot: chama `BoardFactory()` |
| `Board.js` | Tabuleiro DOM, clique, criação de peças, posição inicial |
| `pieces.js` | Destaca casas legais (`.move` / `.attack`) por tipo de peça |
| `style.css` | Layout 560×560, sprites por classe (`horse-white`, etc.) |
| `src/white/*.png`, `src/black/*.png` | Imagens das peças |

**Modelo de estado hoje:** a peça é uma classe CSS na casa (`classes[1]`). Não há array de estado separado, nem `currentTurn`, nem flag `moved`.

## Estado atual (o que já funciona)

- Tabuleiro 8×8 com cores alternadas.
- Posição inicial completa (brancas nas linhas 6–7, pretas nas 0–1).
- Sprites das 6 peças × 2 cores.
- Clique para selecionar, destacar movimentos/ataques, mover e capturar.
- Movimento pseudo-legal implementado para: cavalo, torre, bispo, rei, peão (avanço 1 / 2 na saída / captura diagonal), rainha (bispo + torre).

Último trabalho relevante no histórico: stub de cheque e tentativa de verificar peças atacadas depois do movimento (`verifyPosMove`).

## Lacunas e bugs conhecidos

### Bugs a corrigir primeiro

| Problema | Onde | Detalhe |
|----------|------|---------|
| Cor da rainha | `pieces.js` — `queen` | `color = 'white'` dentro da chamada zera o parâmetro; rainha preta ataca como se fosse branca |
| Bounds do peão | `pieces.js` — `pawnsMove` | Condição de fim de tabuleiro para pretas usa `x+1 > BOARDSIZE` (deveria ser `>=` / última fileira); diagonais sem checar borda (`y±1`) podem acessar `undefined` |
| Captura assimétrica | `Board.js` — `_onClick` | Caminho `.attack` não chama `verifyPosMove` |
| Evento global | `Board.js` — `_onClick` | Usa `event` global em vez do parâmetro do listener |
| `createQueen` duplicado | `Board.js` — return | Chave repetida no objeto exportado |
| Path do cavalo branco | `style.css` | `./src//white/horse.png` (barra dupla) |

### Funcionalidades ausentes para um jogo jogável

| Feature | Status |
|---------|--------|
| Turnos alternados | Ausente |
| Só mover a cor da vez | Ausente |
| Cheque real (`inCheck`) | Stub |
| Filtrar lances ilegais (deixar próprio rei em cheque) | Ausente |
| Xeque-mate / afogamento | Ausente |
| Atributo `moved` (roque / en passant) | Comentado, não implementado |
| Promoção de peão | Ausente |
| Roque | Ausente |
| En passant | Ausente |
| UI (turno, status, reiniciar) | Ausente |

## Modelo de estado alvo (MVP)

Manter o DOM como fonte de verdade no curto prazo (menos reescrita), mas **parar de depender da ordem de `classList`**.

### Helpers obrigatórios

- `getPiece(tile)` → `{ type, color }` ou `null` (procura classe `*-white` / `*-black`, ignora `selected` / `move` / `attack`).
- `setPiece(tile, type, color)` / `clearPiece(tile)`.
- `data-moved="true|false"` (ou mapa paralelo) em cada peça criada — preparar roque e en passant.
- `currentTurn`: `'white' | 'black'`, inicia em `'white'`, troca após lance válido.
- `lastMove`: `{ from, to, type, color, doublePawn?: boolean }` para en passant.

### Decisão de design

- Refatoração para array FEN-like / estado puro é **melhoria opcional pós-MVP**, não bloqueante.
- Manter nomes atuais (`horse`, `tower`, `pawns`) para não quebrar CSS e assets.

## Roadmap por fases

### Fase 1 — Correções

1. Corrigir `queen` para passar `color` corretamente a `bishopMove` e `towerMove`.
2. Corrigir bounds e diagonais do peão.
3. `_onClick(event)` com parâmetro explícito.
4. Após captura, chamar a mesma verificação pós-movimento usada no movimento quieto (ou unificar move/capture).
5. Remover `createQueen` duplicado no return.
6. Corrigir URL do sprite `horse-white` no CSS.
7. Remover / reduzir `console.log` de debug.

**Aceite:** movimento e captura das 6 peças funcionam sem erros de console nas bordas; rainha preta ataca corretamente.

### Fase 2 — Turnos + UI mínima

1. Introduzir `currentTurn`; seleção só permite peças da cor da vez.
2. Após lance válido (move ou capture), alternar turno.
3. UI mínima em `index.html` / CSS:
   - Indicador “Vez: Brancas / Pretas”
   - Botão “Reiniciar” (limpa tabuleiro e chama `createBoard()` + reset de turno)
4. Mensagem de status simples (área de texto).

**Aceite:** dois jogadores alternam lances; não é possível mover a cor adversária; reinício volta à posição inicial.

### Fase 3 — Regras de cheque

1. Implementar `inCheck(color)` de verdade: o rei da cor está sob ataque de alguma peça adversária (reusar geradores de ataque sem pintar o DOM, ou modo “query”).
2. Ao destacar movimentos, **filtrar** lances que deixariam o próprio rei em cheque (simular move → testar → desfazer).
3. Após cada lance, se o adversário está em cheque, atualizar status (“Xeque”).
4. Se o jogador da vez não tem nenhum lance legal:
   - Rei em cheque → **xeque-mate** (vitória do oponente)
   - Rei não em cheque → **afogamento** (empate)
5. Bloquear novos lances quando a partida terminar (exceto reiniciar).

**Aceite:** não é possível “suicidiar” o rei; xeque, mate e afogamento são detectados e mostrados na UI.

### Fase 4 — Movimentos especiais

1. **Promoção:** peão que chega à última fileira → UI simples (escolher rainha/torre/bispo/cavalo; default rainha se quiser simplificar) e troca da classe da peça.
2. **Roque:** rei e torre sem `moved`; casas livres; rei não em cheque e não atravessa casa atacada; mover rei 2 casas e torre correspondente.
3. **En passant:** se `lastMove` foi peão com avanço duplo e a casa lateral corresponde, permitir captura na casa “atrás” do peão.

**Aceite:** promoção funciona; roque e en passant nos casos padrão das regras.

### Fase 5 — Deploy GitHub Pages

1. Ativar Pages: Settings → Pages → Deploy from a branch → `main` / `/ (root)`.
2. URL esperada: `https://robertohortafilho.github.io/chess/`.
3. Atualizar `README.md` com:
   - Descrição curta do projeto
   - Link do Pages (quando ativo)
   - Como rodar localmente com servidor HTTP (ES modules não funcionam bem em `file://`), ex.: `npx serve .` ou `python3 -m http.server`
4. Confirmar que paths relativos (`style.css`, `./src/...`, `./Board.js`) carregam no Pages.

**Aceite:** jogo abre pela URL do Pages e permite uma partida completa local.

## Critérios de aceite do MVP

- [ ] Partida local brancas vs pretas com turnos.
- [ ] Movimentos das 6 peças corretos (incluindo rainha e peão nas bordas).
- [ ] Lances ilegais (próprio rei em cheque) não são oferecidos.
- [ ] Xeque, xeque-mate e afogamento comunicados na UI.
- [ ] Promoção de peão.
- [ ] Roque e en passant.
- [ ] Reiniciar partida.
- [ ] Publicado e jogável via GitHub Pages.

## Ordem sugerida de implementação

Seguir as fases 1 → 5 em sequência. Cada fase deve deixar o jogo utilizável no nível daquela fase (não misturar refatorações grandes com regras novas no mesmo passo).

Arquivos principais a tocar:

- Fase 1–4: `Board.js`, `pieces.js`, eventualmente `index.html` / `style.css` / `index.js`
- Fase 5: `README.md` (+ configuração Pages no GitHub, fora do código)

## Notas para quem for continuar

- `window.createBoard` e creates comentados em `index.js` são utilitários de debug; podem permanecer até a Fase 2.
- Preferir extrair “gerar casas atacáveis” de “pintar `.move`/`.attack`” antes da Fase 3 — facilita `inCheck` e o filtro de legalidade sem side effects no DOM.
- Não introduzir bibliotecas; manter o projeto abível só com arquivos estáticos no Pages.
