import { Pieces } from './pieces.js'

function BoardFactory (){
    const tiles = []
    const BOARDSIZE = 8
    const board = document.querySelector(".board")
    const turnEl = document.getElementById('turn-indicator')
    const statusEl = document.getElementById('status')
    const restartBtn = document.getElementById('restart-btn')
    const promotionUi = document.getElementById('promotion-ui')
    const onMouse = {
        piece : '',
        element : undefined
    }
    let currentTurn = 'white'
    let gameOver = false
    let lastMove = null
    let pendingMoves = new Map()
    let awaitingPromotion = null
     
    // create slots in array
    for (let i = 0; i < BOARDSIZE; i ++ ){
        tiles[i] = []
        for (let j = 0; j < BOARDSIZE; j++){
            tiles[i][j] = undefined
        }
    }

    
    let colorInvert = false
    for (let i = 0; i < BOARDSIZE; i ++ ){
        colorInvert = !colorInvert
        for (let j = 0; j < BOARDSIZE; j++){
            let slot = document.createElement('div')
            slot.className = 'slot'
            slot.id = i + '-' + j 
            slot.style.backgroundColor = colorInvert ? '#746A9C' : '#E8D5C5';
            slot.addEventListener('click',_onClick)
            colorInvert = !colorInvert;
            tiles[i][j] = slot;
            board.appendChild(tiles[i][j])
        }
    }

    function getPiece(tile){
        if (!tile) return null
        for (const cls of tile.classList){
            const match = cls.match(/^(horse|tower|bishop|king|queen|pawns)-(white|black)$/)
            if (match) return { type: match[1], color: match[2] }
        }
        return null
    }

    function clearPiece(tile){
        const piece = getPiece(tile)
        if (piece) tile.classList.remove(`${piece.type}-${piece.color}`)
        delete tile.dataset.moved
    }

    function setPiece(tile, type, color, moved = false){
        clearPiece(tile)
        tile.classList.add(`${type}-${color}`)
        tile.dataset.moved = moved ? 'true' : 'false'
    }

    function pieceClass(piece){
        return `${piece.type}-${piece.color}`
    }

    function turnLabel(color){
        return color === 'white' ? 'Brancas' : 'Pretas'
    }

    function opponentColor(color){
        return color === 'white' ? 'black' : 'white'
    }

    function updateTurnUI(){
        if (turnEl) turnEl.textContent = `Vez: ${turnLabel(currentTurn)}`
    }

    function setStatus(message){
        if (statusEl) statusEl.textContent = message || ''
    }

    function findKing(color){
        for (let i = 0; i < BOARDSIZE; i++){
            for (let j = 0; j < BOARDSIZE; j++){
                const piece = getPiece(tiles[i][j])
                if (piece && piece.type === 'king' && piece.color === color){
                    return tiles[i][j]
                }
            }
        }
        return null
    }

    function inCheck(color){
        const kingTile = findKing(color)
        if (!kingTile) return false
        const enemy = opponentColor(color)
        for (let i = 0; i < BOARDSIZE; i++){
            for (let j = 0; j < BOARDSIZE; j++){
                const tile = tiles[i][j]
                const piece = getPiece(tile)
                if (!piece || piece.color !== enemy) continue
                const moves = pieces.getMoves(piece.type, tile, piece.color)
                for (const { tile: target, kind } of moves){
                    if (kind === 'attack' && target === kingTile) return true
                }
            }
        }
        return false
    }

    const pieces = Pieces(tiles, inCheck, getPiece, () => lastMove)

    function snapshotMoved(tile){
        return tile.dataset.moved
    }

    function restoreMoved(tile, value){
        if (value === undefined) delete tile.dataset.moved
        else tile.dataset.moved = value
    }

    function simulateMove(from, to, meta = {}){
        const moving = getPiece(from)
        const captured = getPiece(to)
        const fromMoved = snapshotMoved(from)
        const toMoved = snapshotMoved(to)

        let epTile = null
        let epPiece = null
        let epMoved = undefined
        if (meta.enPassant && meta.captureTile){
            epTile = meta.captureTile
            epPiece = getPiece(epTile)
            epMoved = snapshotMoved(epTile)
            clearPiece(epTile)
        }

        let rookFrom = null
        let rookTo = null
        let rookMovedFrom = undefined
        let rookMovedTo = undefined
        if (meta.castle){
            const row = parseInt(from.id.split('-')[0], 10)
            if (meta.castle === 'king'){
                rookFrom = tiles[row][7]
                rookTo = tiles[row][5]
            } else {
                rookFrom = tiles[row][0]
                rookTo = tiles[row][3]
            }
            rookMovedFrom = snapshotMoved(rookFrom)
            rookMovedTo = snapshotMoved(rookTo)
            const rook = getPiece(rookFrom)
            clearPiece(rookFrom)
            if (rook) setPiece(rookTo, rook.type, rook.color, true)
        }

        clearPiece(from)
        if (captured) clearPiece(to)
        setPiece(to, moving.type, moving.color, true)

        return function undo(){
            clearPiece(to)
            setPiece(from, moving.type, moving.color, fromMoved === 'true')
            restoreMoved(from, fromMoved)
            if (captured){
                setPiece(to, captured.type, captured.color, toMoved === 'true')
                restoreMoved(to, toMoved)
            } else {
                restoreMoved(to, toMoved)
            }
            if (epTile && epPiece){
                setPiece(epTile, epPiece.type, epPiece.color, epMoved === 'true')
                restoreMoved(epTile, epMoved)
            }
            if (rookFrom && rookTo){
                const rook = getPiece(rookTo)
                clearPiece(rookTo)
                restoreMoved(rookTo, rookMovedTo)
                if (rook){
                    setPiece(rookFrom, rook.type, rook.color, rookMovedFrom === 'true')
                    restoreMoved(rookFrom, rookMovedFrom)
                }
            }
        }
    }

    function filterLegalMoves(from, candidates, color){
        const legal = []
        for (const candidate of candidates){
            if (candidate.castle){
                // cannot castle out of check; cannot pass through check
                if (inCheck(color)) continue
                if (candidate.through){
                    const undoMid = simulateMove(from, candidate.through)
                    const throughCheck = inCheck(color)
                    undoMid()
                    if (throughCheck) continue
                }
            }
            const undo = simulateMove(from, candidate.tile, candidate)
            const leavesInCheck = inCheck(color)
            undo()
            if (!leavesInCheck) legal.push(candidate)
        }
        return legal
    }

    function showLegalMoves(tile, type, color){
        pendingMoves.clear()
        const candidates = pieces.getMoves(type, tile, color)
        const legal = filterLegalMoves(tile, candidates, color)
        for (const move of legal) pendingMoves.set(move.tile, move)
        pieces.paintMoves(legal)
    }

    function hasLegalMoves(color){
        for (let i = 0; i < BOARDSIZE; i++){
            for (let j = 0; j < BOARDSIZE; j++){
                const tile = tiles[i][j]
                const piece = getPiece(tile)
                if (!piece || piece.color !== color) continue
                const candidates = pieces.getMoves(piece.type, tile, piece.color)
                if (filterLegalMoves(tile, candidates, color).length > 0) return true
            }
        }
        return false
    }

    function needsPromotion(type, color, toTile){
        if (type !== 'pawns') return false
        const row = parseInt(toTile.id.split('-')[0], 10)
        return (color === 'white' && row === 0) || (color === 'black' && row === 7)
    }

    function showPromotionUI(color){
        if (!promotionUi) return
        promotionUi.hidden = false
        promotionUi.dataset.color = color
        setStatus('Escolha a promoção')
    }

    function hidePromotionUI(){
        if (!promotionUi) return
        promotionUi.hidden = true
        delete promotionUi.dataset.color
    }

    function recordLastMove(from, to, type, color){
        const fromRow = parseInt(from.id.split('-')[0], 10)
        const toRow = parseInt(to.id.split('-')[0], 10)
        lastMove = {
            from: from.id,
            to: to.id,
            type,
            color,
            doublePawn: type === 'pawns' && Math.abs(fromRow - toRow) === 2,
        }
    }

    function applyMove(from, to, meta = {}){
        const moving = getPiece(from)
        if (!moving) return null

        if (meta.enPassant && meta.captureTile){
            clearPiece(meta.captureTile)
        }

        const captured = getPiece(to)
        clearPiece(from)
        if (captured) clearPiece(to)
        setPiece(to, moving.type, moving.color, true)

        if (meta.castle){
            const row = parseInt(from.id.split('-')[0], 10)
            if (meta.castle === 'king'){
                clearPiece(tiles[row][7])
                setPiece(tiles[row][5], 'tower', moving.color, true)
            } else if (meta.castle === 'queen'){
                clearPiece(tiles[row][0])
                setPiece(tiles[row][3], 'tower', moving.color, true)
            }
        }

        recordLastMove(from, to, moving.type, moving.color)

        if (needsPromotion(moving.type, moving.color, to)){
            return { promoted: false, tile: to, color: moving.color }
        }
        return { promoted: true }
    }

    function afterValidMove(){
        currentTurn = opponentColor(currentTurn)
        updateTurnUI()

        const checked = inCheck(currentTurn)
        const canMove = hasLegalMoves(currentTurn)

        if (!canMove){
            gameOver = true
            if (checked){
                setStatus(`Xeque-mate — ${turnLabel(opponentColor(currentTurn))} vencem`)
            } else {
                setStatus('Afogamento — empate')
            }
            return
        }

        if (checked){
            setStatus('Xeque')
        } else {
            setStatus(`Lance das ${turnLabel(currentTurn)}`)
        }
    }

    function completePromotion(type){
        if (!awaitingPromotion) return
        const { tile, color } = awaitingPromotion
        setPiece(tile, type, color, true)
        if (lastMove) lastMove.type = type
        awaitingPromotion = null
        hidePromotionUI()
        afterValidMove()
    }

    function verifyPosMove(){
        // kept for call-site compatibility; check/status handled in afterValidMove
        disableOthersSelected()
    }

    function finishMove(from, to, meta){
        const result = applyMove(from, to, meta)
        onMouse.piece = ''
        onMouse.element = undefined
        pendingMoves.clear()
        disableOthersSelected()
        verifyPosMove()

        if (result && result.promoted === false){
            awaitingPromotion = { tile: result.tile, color: result.color }
            showPromotionUI(result.color)
            return
        }
        afterValidMove()
    }

    function _onClick(event){
        if (gameOver || awaitingPromotion) return

        const tile = event.target
        const classes = tile.className.split(' ')

        //attack (incl. en passant)
        if (classes.includes('attack')){
            const meta = pendingMoves.get(tile) || {}
            finishMove(onMouse.element, tile, meta)
            return
        }

        const pieceOnTile = getPiece(tile)
        if (pieceOnTile){ //selecionar uma peça
            if (classes.includes('selected')){
                tile.classList.remove('selected')
                onMouse.piece = '';
                onMouse.element = undefined;
                pendingMoves.clear()
                disableOthersSelected()
            }else{
                if (pieceOnTile.color !== currentTurn) return
                onMouse.piece = pieceClass(pieceOnTile)
                onMouse.element = tile
                disableOthersSelected()
                tile.classList.add('selected')
                showLegalMoves(tile, pieceOnTile.type, pieceOnTile.color)
            }
        }else{
            if (onMouse.piece != '' && onMouse.element){    //movendo para uma casa sem captura
                if (classes.includes('move')){              //pode mover para la (incl. roque)
                    const meta = pendingMoves.get(tile) || {}
                    finishMove(onMouse.element, tile, meta)
                }
            }
        }
    }

    function disableOthersSelected(){
        const selecteds = document.getElementsByClassName('selected')
        for (let selectd of selecteds){
            selectd.classList.remove('selected')
        }
        disableOthersMove()
    }
    function disableOthersMove(){
        const moveds = document.querySelectorAll('.move')
        for (let moved of moveds){
            moved.classList.remove('move')
        }
        const attacks = document.querySelectorAll('.attack')
        for (let attack of attacks){
            attack.classList.remove('attack')
        }
    }


    // "horse" "tower" "bishop" "king" "queen" "pawns"
    // setAtribute
    // getAtribute

    function createHorse(position, color='white'){
        setPiece(tiles[position[0]][position[1]], 'horse', color, false)
    }
    function createTower(position, color='white'){
        setPiece(tiles[position[0]][position[1]], 'tower', color, false)
    }
    function createBishop(position, color='white'){
        setPiece(tiles[position[0]][position[1]], 'bishop', color, false)
    }
    function createKing(position, color='white'){
        setPiece(tiles[position[0]][position[1]], 'king', color, false)
    }
    function createQueen(position, color='white'){
        setPiece(tiles[position[0]][position[1]], 'queen', color, false)
    }
    function createPawns(position, color='white'){
        setPiece(tiles[position[0]][position[1]], 'pawns', color, false)
    }

    function clearBoard(){
        for (let i = 0; i < BOARDSIZE; i++){
            for (let j = 0; j < BOARDSIZE; j++){
                const tile = tiles[i][j]
                clearPiece(tile)
                tile.classList.remove('selected', 'move', 'attack')
            }
        }
        onMouse.piece = ''
        onMouse.element = undefined
        pendingMoves.clear()
        awaitingPromotion = null
        hidePromotionUI()
        lastMove = null
    }

    function createBoard(){
        for (let i = 0;  i < BOARDSIZE; i++){
            createPawns([6,i],'white')
            createPawns([1,i],'black')
        }
        createTower([7,0],'white')
        createTower([7,7],'white')

        createTower([0,0],'black')
        createTower([0,7],'black')

        createHorse([7,1],'white')
        createHorse([7,6],'white')

        createHorse([0,1],'black')
        createHorse([0,6],'black')

        createBishop([7,2],'white')
        createBishop([7,5],'white')

        createBishop([0,2],'black')
        createBishop([0,5],'black')
        
        createKing([7,4],'white')
        createQueen([7,3],'white')

        createKing([0,4],'black')
        createQueen([0,3],'black')

    }

    function restartGame(){
        clearBoard()
        createBoard()
        currentTurn = 'white'
        gameOver = false
        lastMove = null
        updateTurnUI()
        setStatus('Partida reiniciada')
    }

    if (restartBtn) restartBtn.addEventListener('click', restartGame)

    if (promotionUi){
        promotionUi.addEventListener('click', (event) => {
            const btn = event.target.closest('[data-piece]')
            if (!btn || !awaitingPromotion) return
            completePromotion(btn.dataset.piece)
        })
    }
    
    //debug
    createBoard()
    updateTurnUI()
    setStatus(`Lance das ${turnLabel(currentTurn)}`)
    window.createBoard = createBoard
    window.restartGame = restartGame
    
    return {
        tiles,
        getPiece,
        setPiece,
        clearPiece,
        createHorse,
        createTower,
        createBishop,
        createKing,
        createQueen,
        createPawns,
        restartGame,
        inCheck,
        hasLegalMoves,
    }
}

export  {BoardFactory}
