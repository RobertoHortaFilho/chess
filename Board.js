import { Pieces } from './pieces.js'

function BoardFactory (){
    const tiles = []
    const BOARDSIZE = 8
    const board = document.querySelector(".board")
    const turnEl = document.getElementById('turn-indicator')
    const statusEl = document.getElementById('status')
    const restartBtn = document.getElementById('restart-btn')
    const onMouse = {
        piece : '',
        element : undefined
    }
    let currentTurn = 'white'
    let gameOver = false
     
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
    }

    function setPiece(tile, type, color){
        clearPiece(tile)
        tile.classList.add(`${type}-${color}`)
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

    const pieces = Pieces(tiles, inCheck, getPiece)

    function simulateMove(from, to){
        const moving = getPiece(from)
        const captured = getPiece(to)
        clearPiece(from)
        if (captured) clearPiece(to)
        setPiece(to, moving.type, moving.color)
        return function undo(){
            clearPiece(to)
            setPiece(from, moving.type, moving.color)
            if (captured) setPiece(to, captured.type, captured.color)
        }
    }

    function filterLegalMoves(from, candidates, color){
        const legal = []
        for (const candidate of candidates){
            const undo = simulateMove(from, candidate.tile)
            const leavesInCheck = inCheck(color)
            undo()
            if (!leavesInCheck) legal.push(candidate)
        }
        return legal
    }

    function showLegalMoves(tile, type, color){
        const candidates = pieces.getMoves(type, tile, color)
        const legal = filterLegalMoves(tile, candidates, color)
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

    function verifyPosMove(){
        // kept for call-site compatibility; check/status handled in afterValidMove
        disableOthersSelected()
    }

    function _onClick(event){
        if (gameOver) return

        const tile = event.target
        const classes = tile.className.split(' ')

        //attack
        if (classes.includes('attack')){ //mover para capturar a peça
            const captured = getPiece(tile)
            const pieceNameColor = onMouse.piece
            onMouse.element.classList.remove(onMouse.piece)
            if (captured) clearPiece(tile)
            tile.classList.add(pieceNameColor)
            onMouse.piece = ''
            onMouse.element = undefined
            disableOthersSelected()
            verifyPosMove()
            afterValidMove()
            return
        }

        const pieceOnTile = getPiece(tile)
        if (pieceOnTile){ //selecionar uma peça
            if (classes.includes('selected')){
                tile.classList.remove('selected')
                onMouse.piece = '';
                onMouse.element = undefined;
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
                if (classes.includes('move')){              //pode mover para la
                    onMouse.element.classList.remove(onMouse.piece)
                    tile.classList.add(onMouse.piece)
                    onMouse.piece = ''
                    onMouse.element = undefined
                    disableOthersSelected()

                    verifyPosMove()
                    afterValidMove()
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
        setPiece(tiles[position[0]][position[1]], 'horse', color)
    }
    function createTower(position, color='white'){
        setPiece(tiles[position[0]][position[1]], 'tower', color)
    }
    function createBishop(position, color='white'){
        setPiece(tiles[position[0]][position[1]], 'bishop', color)
    }
    function createKing(position, color='white'){
        setPiece(tiles[position[0]][position[1]], 'king', color)
    }
    function createQueen(position, color='white'){
        setPiece(tiles[position[0]][position[1]], 'queen', color)
    }
    function createPawns(position, color='white'){
        setPiece(tiles[position[0]][position[1]], 'pawns', color)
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
        updateTurnUI()
        setStatus('Partida reiniciada')
    }

    if (restartBtn) restartBtn.addEventListener('click', restartGame)
    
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
