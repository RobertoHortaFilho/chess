# Tasks — Chess MVP

Plano de execução derivado da [`spec.md`](spec.md). Respeitar [`agent.md`](agent.md): sem libs, sem mudar a estrutura de pastas/módulos, sem aumentar complexidade.

**Como usar:** concluir uma fase antes de avançar. Dentro da fase, tasks com o mesmo grupo paralelo (`P*`) podem ser feitas ao mesmo tempo; as demais esperam as dependências listadas.

## Legenda

| Campo | Significado |
|-------|-------------|
| **Depende de** | IDs que precisam estar feitos antes |
| **Paralelo** | Mesmo código `P*` = podem rodar juntas |
| **Arquivos** | Onde mexer (só os existentes na raiz / `src`) |

```mermaid
flowchart TD
  subgraph f1 [Fase 1 - Correções]
    T1_1[T1.1 queen]
    T1_2[T1.2 peao]
    T1_3[T1.3 onClick]
    T1_4[T1.4 captura]
    T1_5[T1.5 createQueen]
    T1_6[T1.6 css horse]
    T1_7[T1.7 console.log]
  end

  subgraph f2 [Fase 2 - Turnos e UI]
    T2_1[T2.1 getPiece helpers]
    T2_2[T2.2 currentTurn]
    T2_3[T2.3 UI turno reiniciar]
    T2_4[T2.4 status]
  end

  subgraph f3 [Fase 3 - Cheque]
    T3_1[T3.1 gerar casas sem pintar]
    T3_2[T3.2 inCheck real]
    T3_3[T3.3 filtrar ilegais]
    T3_4[T3.4 status xeque]
    T3_5[T3.5 mate afogamento]
    T3_6[T3.6 bloquear fim]
  end

  subgraph f4 [Fase 4 - Especiais]
    T4_1[T4.1 data-moved]
    T4_2[T4.2 lastMove]
    T4_3[T4.3 promocao]
    T4_4[T4.4 roque]
    T4_5[T4.5 en passant]
  end

  subgraph f5 [Fase 5 - Deploy]
    T5_1[T5.1 Pages]
    T5_2[T5.2 README]
    T5_3[T5.3 smoke Pages]
  end

  f1 --> f2
  T2_1 --> T2_2
  T2_2 --> T2_3
  T2_3 --> T2_4
  f2 --> T3_1
  T3_1 --> T3_2
  T3_2 --> T3_3
  T3_3 --> T3_4
  T3_3 --> T3_5
  T3_5 --> T3_6
  f3 --> T4_1
  T4_1 --> T4_2
  T4_2 --> T4_3
  T4_2 --> T4_4
  T4_2 --> T4_5
  f4 --> f5
  T5_1 --> T5_3
  T5_2 --> T5_3
```

---

## Fase 1 — Correções ✅

**Aceite da fase:** 6 peças movem/capturam sem erro nas bordas; rainha preta ataca certo. — **validado**

| ID | Task | Depende de | Paralelo | Arquivos | Status |
|----|------|------------|----------|----------|--------|
| T1.1 | Corrigir `queen` para passar `color` a `bishopMove` / `towerMove` | — | **P1** | `pieces.js` | ✅ |
| T1.2 | Corrigir bounds e diagonais do peão | — | **P1** | `pieces.js` | ✅ |
| T1.3 | `_onClick(event)` com parâmetro explícito | — | **P1** | `Board.js` | ✅ |
| T1.4 | Unificar pós-movimento: captura também passa por `verifyPosMove` (ou equivalente) | T1.3 | **P1b** | `Board.js` | ✅ |
| T1.5 | Remover `createQueen` duplicado no return | — | **P1** | `Board.js` | ✅ |
| T1.6 | Corrigir path `horse-white` (`./src//white/` → `./src/white/`) | — | **P1** | `style.css` | ✅ |
| T1.7 | Remover / reduzir `console.log` de debug | — | **P1** | `Board.js`, `pieces.js` | ✅ |

**Paralelização:** T1.1, T1.2, T1.3, T1.5, T1.6, T1.7 em paralelo (**P1**). T1.4 depois de T1.3 (**P1b**), ainda na mesma fase.

---

## Fase 2 — Turnos + UI mínima ✅

**Pré-requisito:** Fase 1 completa.  
**Aceite da fase:** só a cor da vez move; reinício restaura posição e turno. — **validado**

| ID | Task | Depende de | Paralelo | Arquivos | Status |
|----|------|------------|----------|----------|--------|
| T2.1 | Helpers `getPiece` / `setPiece` / `clearPiece` (não depender de `classes[1]`) | Fase 1 | — | `Board.js` (e uso em `pieces.js` se preciso) | ✅ |
| T2.2 | `currentTurn`; seleção só da cor da vez; alternar após lance válido | T2.1 | — | `Board.js` | ✅ |
| T2.3 | UI: indicador de turno + botão Reiniciar (limpa board, `createBoard`, reset turno) | T2.2 | **P2** | `index.html`, `style.css`, `Board.js` | ✅ |
| T2.4 | Área de status (texto simples) | T2.2 | **P2** | `index.html`, `style.css`, `Board.js` | ✅ |

**Paralelização:** T2.3 e T2.4 juntas (**P2**) após T2.2. T2.1 → T2.2 são sequenciais.

---

## Fase 3 — Regras de cheque ✅

**Pré-requisito:** Fase 2 completa.  
**Aceite da fase:** sem suicídio do rei; xeque / mate / afogamento na UI. — **validado**

| ID | Task | Depende de | Paralelo | Arquivos | Status |
|----|------|------------|----------|----------|--------|
| T3.1 | Separar “gerar casas” de “pintar `.move`/`.attack`” (modo query sem side effect) | Fase 2 | — | `pieces.js` | ✅ |
| T3.2 | `inCheck(color)` real (rei sob ataque adversário) | T3.1 | — | `Board.js`, `pieces.js` | ✅ |
| T3.3 | Filtrar lances que deixam o próprio rei em cheque (simular → testar → desfazer) | T3.2 | — | `Board.js`, `pieces.js` | ✅ |
| T3.4 | Após lance: se adversário em cheque, status “Xeque” | T3.3, T2.4 | **P3** | `Board.js` | ✅ |
| T3.5 | Sem lances legais: xeque-mate ou afogamento | T3.3 | **P3** | `Board.js` | ✅ |
| T3.6 | Bloquear input quando partida acabou (exceto Reiniciar) | T3.5 | — | `Board.js` | ✅ |

**Paralelização:** T3.4 e T3.5 juntas (**P3**) após T3.3. Cadeia T3.1 → T3.2 → T3.3 é sequencial e crítica.

---

## Fase 4 — Movimentos especiais ✅

**Pré-requisito:** Fase 3 completa.  
**Aceite da fase:** promoção, roque e en passant nos casos padrão. — **validado**

| ID | Task | Depende de | Paralelo | Arquivos | Status |
|----|------|------------|----------|----------|--------|
| T4.1 | `data-moved` (ou equivalente) ao criar / mover peças | Fase 3 | — | `Board.js` | ✅ |
| T4.2 | Registrar `lastMove` após cada lance (incl. `doublePawn`) | T4.1 | — | `Board.js` | ✅ |
| T4.3 | Promoção de peão (UI simples; default rainha ok) | T4.2 | **P4** | `Board.js`, `index.html`, `style.css` | ✅ |
| T4.4 | Roque (rei/torre sem moved, casas livres, não atravessar xeque) | T4.1, T3.2 | **P4** | `Board.js`, `pieces.js` | ✅ |
| T4.5 | En passant via `lastMove` | T4.2 | **P4** | `Board.js`, `pieces.js` | ✅ |

**Paralelização:** T4.3, T4.4 e T4.5 juntas (**P4**) depois de T4.1/T4.2 (T4.4 só precisa de T4.1 + `inCheck`; T4.3/T4.5 precisam de T4.2).

---

## Fase 5 — Deploy GitHub Pages ✅

**Pré-requisito:** Fases 1–4 (MVP jogável).  
**Aceite da fase:** URL Pages abre e permite partida completa. — **validado**

| ID | Task | Depende de | Paralelo | Arquivos | Status |
|----|------|------------|----------|----------|--------|
| T5.1 | Ativar Pages: `main` / root | Fase 4 | **P5** | (GitHub Settings — fora do repo) | ✅ |
| T5.2 | Atualizar `README.md` (descrição, link Pages, como servir local) | Fase 4 | **P5** | `README.md` | ✅ |
| T5.3 | Smoke: paths relativos e partida no URL do Pages | T5.1, T5.2 | — | — | ✅ |

**Paralelização:** T5.1 e T5.2 juntas (**P5**); T5.3 por último.

---

## Resumo: o que pode / não pode em paralelo

| Pode paralelizar | Não paralelizar (ordem fixa) |
|------------------|------------------------------|
| Bugs da Fase 1 em arquivos distintos (P1) | Fases 1 → 2 → 3 → 4 → 5 |
| UI turno e status (P2) | T2.1 → T2.2 |
| Status “Xeque” e mate/afogamento (P3) | T3.1 → T3.2 → T3.3 → T3.6 |
| Promoção, roque, en passant (P4) | T4.1 → T4.2 antes de P4 |
| Ativar Pages + README (P5) | T5.3 depois de T5.1 e T5.2 |

## Fora desta lista

IA, relógio, PGN, multiplayer, empates avançados, libs, novos módulos/pastas de código, estado FEN-like paralelo ao DOM (pós-MVP opcional na spec).
