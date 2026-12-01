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

    function updateTurnUI(){
        if (turnEl) turnEl.textContent = `Vez: ${turnLabel(currentTurn)}`
    }

    function setStatus(message){
        if (statusEl) statusEl.textContent = message || ''
    }

    function inCheck(){
        // stub — Fase 3
    }

    const pieces = Pieces(tiles, inCheck, getPiece)

    function verifyPosMove(tile, pieceName){
        pieces[pieceName.split('-')[0]](tile, pieceName.split('-')[1])
        disableOthersSelected()
    }

    function afterValidMove(){
        currentTurn = currentTurn === 'white' ? 'black' : 'white'
        updateTurnUI()
        setStatus(`Lance das ${turnLabel(currentTurn)}`)
    }

    function _onClick(event){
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
            verifyPosMove(tile, pieceNameColor)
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
                pieces[pieceOnTile.type](tile, pieceOnTile.color)
            }
        }else{
            if (onMouse.piece != '' && onMouse.element){    //movendo para uma casa sem captura
                if (classes.includes('move')){              //pode mover para la
                    onMouse.element.classList.remove(onMouse.piece)
                    tile.classList.add(onMouse.piece)
                    const pieceNameColor = onMouse.piece
                    onMouse.piece = ''
                    onMouse.element = undefined
                    disableOthersSelected()

                    verifyPosMove(tile, pieceNameColor)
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
    }
}

export  {BoardFactory}
