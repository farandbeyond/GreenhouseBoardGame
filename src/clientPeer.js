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
    hand = handState.hand;
    // console.log(handState.objective1);
    // console.log(handState.objective2);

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