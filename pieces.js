function Pieces(boardTiles, inCheck, getPiece, getLastMove){
    const tiles = boardTiles
    const BOARDSIZE = 8

    function resolvePiece(tile){
        if (typeof getPiece === 'function') return getPiece(tile)
        for (const cls of tile.classList){
            const match = cls.match(/^(horse|tower|bishop|king|queen|pawns)-(white|black)$/)
            if (match) return { type: match[1], color: match[2] }
        }
        return null
    }

    function cleanTile(tile){
        return !resolvePiece(tile)
    }

    /** Enemy piece (incl. king) — used for attack generation without side effects. */
    function isEnemy(tile, color = 'white'){
        const piece = resolvePiece(tile)
        if (!piece) return false
        return piece.color !== color
    }

    function pushMove(results, tile, extra = {}){
        results.push({ tile, kind: 'move', ...extra })
    }

    function pushAttack(results, tile, extra = {}){
        results.push({ tile, kind: 'attack', ...extra })
    }

    function paintMoves(results){
        for (const { tile, kind } of results){
            tile.classList.add(kind)
        }
    }

    function horseMoves(tile, color = 'white'){
        const results = []
        const pos = tile.id.split('-')
        const x = parseInt(pos[0])
        const y = parseInt(pos[1])
        const offsets = [
            [1, 2], [-1, 2], [1, -2], [-1, -2],
            [2, 1], [2, -1], [-2, 1], [-2, -1],
        ]
        for (const [dx, dy] of offsets){
            const nx = x + dx
            const ny = y + dy
            if (nx < 0 || nx >= BOARDSIZE || ny < 0 || ny >= BOARDSIZE) continue
            const target = tiles[nx][ny]
            if (cleanTile(target)) pushMove(results, target)
            else if (isEnemy(target, color)) pushAttack(results, target)
        }
        return results
    }

    function pawnsMoves(tile, color = 'white'){
        const results = []
        const pos = tile.id.split('-')
        const x = parseInt(pos[0])
        const y = parseInt(pos[1])
        if ((color === 'white' && x - 1 < 0) || (color === 'black' && x + 1 >= BOARDSIZE)) return results

        const dir = color === 'white' ? -1 : 1
        const forward = tiles[x + dir][y]

        if (y + 1 < BOARDSIZE){
            const atk = tiles[x + dir][y + 1]
            if (isEnemy(atk, color)) pushAttack(results, atk)
        }
        if (y - 1 >= 0){
            const atk = tiles[x + dir][y - 1]
            if (isEnemy(atk, color)) pushAttack(results, atk)
        }

        // En passant: last move was opponent double pawn step beside us
        const last = typeof getLastMove === 'function' ? getLastMove() : null
        if (last && last.doublePawn && last.color !== color){
            const [lx, ly] = String(last.to).split('-').map(Number)
            if (x === lx && Math.abs(y - ly) === 1){
                const epTile = tiles[x + dir][ly]
                if (epTile && cleanTile(epTile)){
                    pushAttack(results, epTile, {
                        enPassant: true,
                        captureTile: tiles[lx][ly],
                    })
                }
            }
        }

        if (!cleanTile(forward)) return results
        pushMove(results, forward)

        if (color === 'white' && x === 6){
            const doubleMove = tiles[x - 2][y]
            if (cleanTile(doubleMove)) pushMove(results, doubleMove)
        } else if (color === 'black' && x === 1){
            const doubleMove = tiles[x + 2][y]
            if (cleanTile(doubleMove)) pushMove(results, doubleMove)
        }
        return results
    }

    function kingMoves(tile, color = 'white'){
        const results = []
        const pos = tile.id.split('-')
        const x = parseInt(pos[0])
        const y = parseInt(pos[1])
        for (let dx = -1; dx <= 1; dx++){
            for (let dy = -1; dy <= 1; dy++){
                if (dx === 0 && dy === 0) continue
                const nx = x + dx
                const ny = y + dy
                if (nx < 0 || nx >= BOARDSIZE || ny < 0 || ny >= BOARDSIZE) continue
                const target = tiles[nx][ny]
                if (cleanTile(target)) pushMove(results, target)
                else if (isEnemy(target, color)) pushAttack(results, target)
            }
        }

        // Castling — king/rook unmoved, path clear; check safety filtered in Board
        // (do not call inCheck here — inCheck uses getMoves and would recurse)
        if (tile.dataset.moved !== 'true' && y === 4){
            const rookKing = tiles[x][7]
            const rookKingPiece = resolvePiece(rookKing)
            if (
                rookKingPiece &&
                rookKingPiece.type === 'tower' &&
                rookKingPiece.color === color &&
                rookKing.dataset.moved !== 'true' &&
                cleanTile(tiles[x][5]) &&
                cleanTile(tiles[x][6])
            ){
                pushMove(results, tiles[x][6], { castle: 'king', through: tiles[x][5] })
            }

            const rookQueen = tiles[x][0]
            const rookQueenPiece = resolvePiece(rookQueen)
            if (
                rookQueenPiece &&
                rookQueenPiece.type === 'tower' &&
                rookQueenPiece.color === color &&
                rookQueen.dataset.moved !== 'true' &&
                cleanTile(tiles[x][1]) &&
                cleanTile(tiles[x][2]) &&
                cleanTile(tiles[x][3])
            ){
                pushMove(results, tiles[x][2], { castle: 'queen', through: tiles[x][3] })
            }
        }

        return results
    }

    function bishopMoves(tile, color = 'white'){
        const results = []
        const pos = tile.id.split('-')
        const startX = parseInt(pos[0])
        const startY = parseInt(pos[1])
        const dirs = [[1, 1], [-1, -1], [-1, 1], [1, -1]]
        for (const [dx, dy] of dirs){
            let x = startX + dx
            let y = startY + dy
            while (x >= 0 && x < BOARDSIZE && y >= 0 && y < BOARDSIZE){
                const target = tiles[x][y]
                if (!cleanTile(target)){
                    if (isEnemy(target, color)) pushAttack(results, target)
                    break
                }
                pushMove(results, target)
                x += dx
                y += dy
            }
        }
        return results
    }

    function towerMoves(tile, color = 'white'){
        const results = []
        const pos = tile.id.split('-')
        const startX = parseInt(pos[0])
        const startY = parseInt(pos[1])
        const dirs = [[1, 0], [-1, 0], [0, -1], [0, 1]]
        for (const [dx, dy] of dirs){
            let x = startX + dx
            let y = startY + dy
            while (x >= 0 && x < BOARDSIZE && y >= 0 && y < BOARDSIZE){
                const target = tiles[x][y]
                if (!cleanTile(target)){
                    if (isEnemy(target, color)) pushAttack(results, target)
                    break
                }
                pushMove(results, target)
                x += dx
                y += dy
            }
        }
        return results
    }

    function queenMoves(tile, color = 'white'){
        return bishopMoves(tile, color).concat(towerMoves(tile, color))
    }

    const generators = {
        horse: horseMoves,
        bishop: bishopMoves,
        tower: towerMoves,
        king: kingMoves,
        pawns: pawnsMoves,
        queen: queenMoves,
    }

    function getMoves(type, tile, color = 'white'){
        const gen = generators[type]
        if (!gen) return []
        return gen(tile, color)
    }

    function highlight(type, tile, color = 'white'){
        paintMoves(getMoves(type, tile, color))
    }

    // Public map keeps paint-by-default API for Board selection path
    const pieceMovement = {
        horse: (tile, color) => highlight('horse', tile, color),
        bishop: (tile, color) => highlight('bishop', tile, color),
        tower: (tile, color) => highlight('tower', tile, color),
        king: (tile, color) => highlight('king', tile, color),
        pawns: (tile, color) => highlight('pawns', tile, color),
        queen: (tile, color) => highlight('queen', tile, color),
        getMoves,
        paintMoves,
    }

    return pieceMovement
}


export { Pieces }
