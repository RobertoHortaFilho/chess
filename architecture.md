# Architecture — Chess (HTML/CSS/JS)

Documento de arquitetura do projeto. Complementa o [`spec.md`](spec.md) (roadmap e critérios de aceite) descrevendo o que o sistema é, como está organizado e como deve evoluir sem sair das restrições do MVP.

## Sobre o projeto

| | |
|---|---|
| **Nome** | chess |
| **Repositório** | [RobertoHortaFilho/chess](https://github.com/RobertoHortaFilho/chess) |
| **Tipo** | Jogo de xadrez estático no navegador |
| **Público** | Dois jogadores no mesmo dispositivo |
| **Publicação** | GitHub Pages (raiz de `main`) |
| **Motivação** | Projeto de aprendizado: implementar regras de xadrez e praticar HTML/CSS/JS sem frameworks |

O jogo monta um tabuleiro 8×8, posiciona as peças com sprites pixelados e permite selecionar, mover e capturar. A evolução prevista (ver `spec.md`) fecha turnos, cheque/mate, movimentos especiais e o deploy no Pages.

## Especificações do produto

### Requisitos funcionais (MVP)

1. Partida local brancas vs pretas com turnos alternados.
2. Movimento e captura das seis peças, respeitando bloqueio de trajetória.
3. Apenas lances legais (não deixar o próprio rei em cheque).
4. Detecção e feedback de xeque, xeque-mate e afogamento.
5. Promoção de peão; roque; en passant.
6. Reinício da partida pela UI.
7. Partida jogável via URL do GitHub Pages.

### Requisitos não funcionais

- Zero dependências de runtime (sem `package.json` / bundler).
- Código em ES modules carregável por servidor HTTP estático.
- Assets e scripts com paths relativos (compatível com `https://<user>.github.io/chess/`).
- UI mínima: tabuleiro em primeiro plano; indicador de turno, status e reinício sem chrome pesado.

### Fora de escopo

IA, relógio, PGN, multiplayer em rede, empates avançados (50 lances, repetição, material insuficiente), frameworks e build tools.

### Convenções de nomenclatura (peças)

Mantidas pelo CSS e pelos assets — não renomear no MVP:

| Código | Peça |
|--------|------|
| `pawns` | Peão |
| `horse` | Cavalo |
| `tower` | Torre |
| `bishop` | Bispo |
| `queen` | Rainha |
| `king` | Rei |

Cores: `white` | `black`. Classe de peça no DOM: `{type}-{color}` (ex.: `tower-black`).

## Visão da arquitetura

Site estático de três camadas:

```mermaid
flowchart TB
  subgraph presentation [Apresentação]
    HTML[index.html]
    CSS[style.css]
    Assets[src/white e src/black PNGs]
  end

  subgraph application [Aplicação]
    Boot[index.js]
    Board[Board.js - BoardFactory]
    Pieces[pieces.js - Pieces]
  end

  HTML --> CSS
  HTML --> Boot
  CSS --> Assets
  Boot --> Board
  Board --> Pieces
  Board -->|"DOM: .slot + classes de peça"| HTML
  Pieces -->|"pinta .move / .attack"| HTML
```

- **Apresentação:** markup mínimo, estilos do tabuleiro/peças, sprites.
- **Aplicação:** fábrica do tabuleiro (interação + setup) e geradores de movimento por tipo de peça.
- **Estado (hoje):** classes CSS nas casas. **Estado (alvo MVP):** mesmos nós DOM, acessados por helpers (`getPiece`, `currentTurn`, `data-moved`), sem depender da ordem de `classList`.

## Estrutura de arquivos

```
chess/
├── index.html      # Shell: .board + CSS + módulo de entrada
├── index.js        # Boot — instancia BoardFactory()
├── Board.js        # Tabuleiro, clique, criação de peças, partida
├── pieces.js       # Regras de movimento / destaque de casas
├── style.css       # Layout do board e background-image das peças
├── src/
│   ├── white/      # pawn, horse, tower, bishop, queen, king
│   ├── black/      # idem
│   └── pieces-pixels.ase
├── spec.md         # Roadmap, bugs, aceite
├── architecture.md # Este documento
└── README.md       # Descrição curta (+ link Pages na Fase 5)
```

Não há pasta `docs/` nem branch `gh-pages`: o deploy é a própria raiz de `main`.

## Módulos e responsabilidades

### `index.html`

Contrato de UI: um `main` com `.board` vazio. Na Fase 2 passa a incluir indicador de turno, área de status e botão reiniciar.

### `index.js`

Único ponto de entrada. Importa `BoardFactory` e inicia o jogo. Creates manuais comentados são debug e podem sumir após a UI de reinício.

### `Board.js` — `BoardFactory()`

| Responsabilidade | Detalhe |
|------------------|---------|
| Grade | Matriz `tiles[8][8]` de `div.slot` com id `"row-col"` |
| Input | `_onClick`: selecionar, mover (`.move`), capturar (`.attack`) |
| Setup | `createBoard()` + `createHorse` / `Tower` / `Bishop` / `King` / `Queen` / `Pawns` |
| Integração | Instancia `Pieces(tiles, inCheck)` e despacha pelo tipo da peça |
| Ciclo de jogo (alvo) | `currentTurn`, `lastMove`, fim de partida, reinício |

Estado de seleção atual: objeto `onMouse { piece, element }`.

### `pieces.js` — `Pieces(boardTiles, inCheck)`

Retorna mapa `pieceMovement` (`horse`, `bishop`, `tower`, `king`, `pawns`, `queen`).

| Helper | Papel |
|--------|--------|
| `cleanTile(tile)` | Casa vazia? |
| `attackerTile(tile, color)` | Tem adversário? (hoje chama `inCheck` se for rei) |
| `*Move(...)` | Adiciona `.move` / `.attack` nas casas alcançáveis |

**Direção futura (Fase 3):** separar “calcular casas” de “pintar classes”, para `inCheck` e filtro de legalidade sem side effects no DOM.

### `style.css`

- Board fixo 560×560; casas 70×70.
- Sprites via `background-image` nas classes `{piece}-{color}`.
- Feedback: `.selected`, `.move`, `.attack`.

## Fluxo de interação (atual)

```mermaid
sequenceDiagram
  participant User
  participant Board as Board.js
  participant Pieces as pieces.js
  participant DOM

  User->>Board: click em casa com peça
  Board->>DOM: .selected + limpa highlights
  Board->>Pieces: pieceMovement[type](tile, color)
  Pieces->>DOM: adiciona .move / .attack
  User->>Board: click em .move ou .attack
  Board->>DOM: move ou remove classe da peça
  Note over Board: quiet move chama verifyPosMove<br/>capture ainda não (bug)
```

## Modelo de estado

### Atual

- Peça = segunda classe do `className` da casa (`classes[1]`).
- Sem `currentTurn`, sem `moved`, sem histórico estruturado.
- Frágil se a ordem das classes mudar (`.selected` / `.move` / `.attack`).

### Alvo do MVP

| Conceito | Representação |
|----------|----------------|
| Peça na casa | Classe `{type}-{color}` + helpers `getPiece` / `setPiece` / `clearPiece` |
| Já moveu | `data-moved` (ou mapa paralelo) |
| Vez | `currentTurn: 'white' \| 'black'` |
| Último lance | `lastMove` (origem, destino, tipo, cor, `doublePawn?`) |
| Fim de jogo | Flag / status que bloqueia input até reiniciar |

Array FEN-like / estado puro fora do DOM fica como melhoria **pós-MVP**.

## Deploy

```mermaid
flowchart LR
  Dev[Arquivos estáticos na raiz] --> Main[branch main]
  Main --> Pages[GitHub Pages source: main / root]
  Pages --> URL["robertohortafilho.github.io/chess"]
```

- Servir sempre por HTTP(S); `file://` quebra ES modules.
- Local: `python3 -m http.server` ou `npx serve .` na raiz do repo.

## Relação com a spec

| Documento | Foco |
|-----------|------|
| [`spec.md`](spec.md) | O que falta, bugs, fases 1–5, critérios de aceite |
| [`architecture.md`](architecture.md) | O que o sistema é, módulos, fluxos, estado, deploy |

Qualquer mudança estrutural (novo módulo, estado fora do DOM, renomear peças) deve atualizar este arquivo junto com o código.
