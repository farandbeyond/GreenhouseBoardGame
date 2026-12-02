class HandSendable{
    objective1 = "";
    objective2 = "";
    tileIDs = [];
}

class PlayerState{
    claimed = false;
    playerNumber = 0;
    name = "";
    hand = null;
    objective1 = "";
    objective2 = "";

    createSendable(){
        var obj = new HandSendable();
        obj.objective1 = this.objective1;
        obj.objective2 = this.objective2;
        obj.tileIDs = [];
        this.hand.tiles.forEach(element => {
            obj.tileIDs.push(element.tileIndex);
        });
        console.log(obj);
        return obj;
    }

    unwrapSendable(obj){
        this.hand = new Board(5, 1);
        if(obj == null) return;
        this.objective1 = obj.objective1;
        this.objective2 = obj.objective2;
        for(var i=0; i<obj.tileIDs.length; i++){
            this.hand.setTile(tileDict[obj.tileIDs[i]], i, 0);
        }
    }
}

class Move{
    tileIndex = 0;

    handX = 0;
    boardX = 0;
    boardY = 0;
    
    playerNumber = 0;
}

class ScoreUpdate{
    boardX = 0;
    boardY = 0;
    tileScore = 0;
    totalScore = 0;
}



function readGameState(hostGameState){
    gameState = hostGameState;

    for(var i = 0; i < objectiveDict.length; i++){
        if(gameState.activeObjectiveToggles[i]){
            activeObjectiveToggles[i].checked = true;
        }else{
            activeObjectiveToggles[i].checked = false;
        }
    }

    UpdatePlayerSelectButtons();

    updateTurnIndicator();
    updateDeckIndicator();
    updateBoardIndicator();
    updateHandCanvas();
    redrawAll();
}

function readHandState(hostHandState){
    var handState = new PlayerState();
    handState.unwrapSendable(hostHandState);
    myPlayerState = handState;
    hand = handState.hand;
    // console.log(handState.objective1);
    // console.log(handState.objective2);

    document.getElementById("objectiveInformer").replaceChildren();
    var goal1 = document.createElement("h2");
    goal1.innerText = myPlayerState.objective1;

    var goal2 = document.createElement("h2");
    goal2.innerText = myPlayerState.objective2;

    document.getElementById("objectiveInformer").appendChild(goal1);
    document.getElementById("objectiveInformer").appendChild(goal2);

    redrawAll();
}

function readBoardState(hostBoardState){
    // console.log(hostBoardState);
    var ids = hostBoardState[0];
    var scores = hostBoardState[1];

    for(var x = 0; x < board.tileWidth; x++){
        for(var y = 0; y < board.tileHeight; y++){
            board.setTile(tileDict[ids[x * board.tileWidth + y]], x, y);
            if(board.getTile(x, y))
                board.getTile(x, y).scoreNote = scores[x * board.tileWidth + y];
        }
    }
    updateTurnIndicator();
    updateHandCanvas();
    updateScoreIndicator(board.getMarkedScore());
    updateBoardIndicator();
    redrawAll();
}


function P2P_SendScore(){
    var scoreUpdate = new ScoreUpdate();
    scoreUpdate.boardX = board.highlightX;
    scoreUpdate.boardY = board.highlightY;
    scoreUpdate.tileScore = board.getTileHilighted().scoreNote;
    scoreUpdate.totalScore = board.getMarkedScore();

    if(isHost){
        P2P_ReceiveScore(scoreUpdate);
        Host_ProliferateScore(scoreUpdate);
        redrawAll();
    }else{
        P2P_SendScoreData(scoreUpdate);
    }
}

function P2P_ReceiveScore(Score){
    board.getTile(Score.boardX, Score.boardY).scoreNote = Score.tileScore;
    updateScoreIndicator(Score.totalScore);
    redrawAll();
}


function P2P_SendMove(hand){
    //check that it's the active player making a move
    if(gameState.turnPlayer != playerIndex){
        console.log(gameState.turnPlayer + "/" + playerIndex);
        console.log("Not Your Turn!");
        return;
    }

    //if it is, process their move into a Move class
    if(!board.isHilighted) return;

    var tile = hand.getTileHilighted();

    var move = new Move();
    move.playerNumber = playerIndex;
    move.boardX = board.highlightX;
    move.boardY = board.highlightY;
    move.handX = hand.highlightX;
    move.tileIndex = tile.tileIndex;

    console.log(move);

    if(isHost){
        P2P_ReceiveMove(move);
        Host_ProliferateMove(move);
        hand.setTileHilighted(tileDeck.shift());
        hand.unhilight();
        hand.draw(handCanvas);
        board.draw(boardCanvas);
    }else{
        P2P_SendMoveData(move);
    }

}
function P2P_ReceiveMove(Move){
    board.setTile(tileDict[Move.tileIndex], Move.boardX, Move.boardY);
    gameState.tilesPlaced++;
    updateBoardIndicator();

    passTurn();
    redrawAll();
}