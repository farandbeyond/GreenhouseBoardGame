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
}

function readHandState(hostHandState){
    var handState = new PlayerState();
    handState.unwrapSendable(hostHandState);
    hand = handState.hand;
    console.log(handState.objective1);
    console.log(handState.objective2);

    redrawAll();
}