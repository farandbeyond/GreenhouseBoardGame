//conversion between tile and canvas
var squareSize = 512;

//tile amount(s) on main board
var tileWidth = 7;
var tileHeight = 7;

//canvas dimensions
var canvasWidth = squareSize * tileWidth;
var canvasHeight = squareSize * tileHeight;

//dictionaries
var objectiveDict = [];

//component arrays
var names = [];
var chooseButtons = [];
var activeObjectiveToggles = [];
//var handCanvases = [];


//Decks
var tileDeck = [];
var objectiveDeck = [];



//control variables
var safeMode = true;
var legacyTiles = false;

//global access: Board and Hand(s)
var board;
var boardCanvas;

var handSize = 5;
var hand;
var handCanvas;

//global access: player indicators
var deckIndicator;
var turnIndicator;
var boardIndicator;
var scoreIndicator;

//image library
var boardImage;

// Game State class
class GameState{
    turnPlayer = 0;
    numPlayers = 0;
    tilesPlaced = 0;
    score = 0;

    activeObjectiveToggles = [];
    claimedHandPlayerNames = [];
}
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

var gameState = new GameState();
var playerStates = [];
var myPlayerState;

//helper functions
function Shuffle(array){
    let currentIndex = array.length;

    // While there remain elements to shuffle...
    while (currentIndex != 0) {
        // Pick a remaining element...
        let randomIndex = Math.floor(Math.random() * currentIndex);
        currentIndex--;

        // And swap it with the current element.
        [array[currentIndex], array[randomIndex]] = [array[randomIndex], array[currentIndex]];
    }
}

function makeObjectiveDictionary(){
    //declare the objective cards (they only need to be strings)
    objectiveDict = [
        "(1) Have 8+ Plants (of any preference) in Shade Zones",
        "(2) Have 8+ Plants (of any preference) in Sun Zones",
        "(3) Have 8+ Plants (of any preference) in Damp Zones",
        "(4) Have 8+ Plants (of any preference) in Dry Zones",
        "(5) Have 8+ Plants (of any preference) in Hybrid Zones",
        "(6) Attain a total Greenhouse score of 35 or more",
        "(7) Attain a total Greenhouse score of 21 or less",
        "(8) Have 6+ Plants with a negative score",
        "(9) Have 4+ Plants with a +3 or greater score",
        "(10) Have a single Mushroom Cluster score 2+ points",
        "(11) Have a Plant with no preferred zone score 0 points",
        "(12) Have 12+ Plants in (one or more of) their preferred zone(s)",
        "(13) Have a Decoration score 3+",
        "(14) Have 2+ Plants without a preferred zone in a Strength 3+ tile",
        "(15) Each other player attains an objective this round",
        "(16) Have a tile placed in each corner"
    ];
    //find the html object that will hold toggles for the objective cards
    var objectiveCardHolder = document.getElementById("objective-cards");
    for(var i = 0; i < objectiveDict.length; i++){
        //for each objective, set it to be active
        //and create a toggle button element, that is toggled on by default
        var div = document.createElement("div");
        div.id = `objective${i+1}Div`;
        div.title = `${(i+1)}: ${objectiveDict[i]}`;
        div.classList += "card-div";

        var toggle = document.createElement("input");
        toggle.id = `objective${i+1}Toggle`;
        toggle.type = "checkbox";
        toggle.title = objectiveDict[i];
        toggle.checked = true;
        toggle.number = i;        

        var title = document.createElement("label");
        title.for = `objective{i+1}Toggle`;
        title.innerText = i + 1;
        title.title = objectiveDict[i]; 

        //then, if we click the div, or the checkbox, enable or disable the objective card for this round.
        div.addEventListener("click", e => {
            var checkbox;
            if(e.target.children.length == 0){
                checkbox = e.target.parentElement.children[1];
            }else{
                checkbox = e.target.children[1];
            }
            checkbox.checked = !checkbox.checked;
            // activeObjectives[checkbox.number] = checkbox.checked;
        });
        // toggle.addEventListener("change", e => {activeObjectives[e.target.number] = e.target.checked});

        div.appendChild(title);
        div.appendChild(toggle);
        
        objectiveCardHolder.appendChild(div);

        activeObjectiveToggles[i] = toggle;

        // objectiveCardHolder.appendChild(title);
        // objectiveCardHolder.appendChild(toggle);
    }
}
function loadImage(url, rotation){
    var img = new Image();
    img.src = url;
    if(rotation > 0){
        img.style = `transform: rotate(${rotation % 360}deg)`;
    }
    img.addEventListener('load', e => {
        // console.log(e.src);
        redrawAll();
    });
    return img;
}
//update the player view
function updateDeckIndicator(){
    deckIndicator.innerText = "Remaining Tiles: "+tileDeck.length;
}
function updateTurnIndicator(){
    // if(names[turnPlayer].value != ""){
        // turnIndicator.innerText = names[turnPlayer].value+"'s turn";
    // }else{
       turnIndicator.innerText = "Player "+(gameState.turnPlayer+1)+"'s turn";
    // }
    // turnIndicator.innerText = (playerStates[gameState.turnPlayer].name)+"'s turn";
}
function updateBoardIndicator(){
    boardIndicator.innerText = gameState.tilesPlaced+" tiles Placed";
}
function updateScoreIndicator(score){
    scoreIndicator.innerText = `Marked Score: ${score}`;
    gameState.score = score;
}
//functional: onClicks
function scaleMouseClick(mouseClickX, mouseClickY, canvas){
        var clickX = mouseClickX;
        var clickY = mouseClickY;

        var scaleX = canvas.scrollWidth / canvas.width;
        var scaleY = canvas.scrollHeight / canvas.height;

        clickX /= scaleX;
        clickY /= scaleY;

        //invert Y, so it visually matches our click (top Left is 0/0)
        // clickY = canvas.height - clickY;

        //since we are modifying the offset grid, add half the tilesize
        // clickX -= tileSize / 2;
        // clickY -= tileSize / 2;

        return [clickX, clickY];
}

function onClickHand(event){
    //grab the hand that was clicked on
    var canvas = event.target;
    var index = 0;

    // //find the click
    // var clickX = event.offsetX;
    // var clickY = event.offsetY;

    var scaledClick = scaleMouseClick(event.offsetX, event.offsetY, canvas);
    
    // //convert it into tile space
    var tileX = Math.floor(scaledClick[0] / squareSize);
    var tileY = Math.floor(scaledClick[1] / squareSize);

    //check1: if we click a previously hilighted tile, cancel the hilight
    // if(hands[playerIndex].highlightX == tileX && hands[playerIndex].highlightY == tileY){
    if(hand.highlightX == tileX && hand.highlightY == tileY){
        // hands[playerIndex].unhilight();
        hand.unhilight();
    }else{
        //otherwise, hilight that tile
        // hands[playerIndex].hilight(tileX, tileY);
        hand.hilight(tileX, tileY);
        // var tile = hands[playerIndex].getTileHilighted();
        var tile = hand.getTileHilighted();
        if(tile){
            document.getElementById("tileImg").src = tile.fullImgPath;
        }
    }

    //check2: if we hilighted the board and a hand, place the tile from the hand onto the board.
    // if(board.isHilighted){
    //     placeTile();
    // }
        

    //then, redraw the hand, so we see the hilight, unhilight, or placed tile
    // hands[playerIndex].draw(event.target);
    hand.draw(event.target);
}
function onClickBoard(event){
    // var clickX = event.offsetX;
    // var clickY = event.offsetY;

    var scaledClick = scaleMouseClick(event.offsetX, event.offsetY, boardCanvas);

    var tileX = Math.floor(scaledClick[0] / squareSize);
    var tileY = Math.floor(scaledClick[1] / squareSize);

    // console.log(event);
    //if we ControlClick, bring up the Score Display Editing stuff
    if(event.ctrlKey || event.shiftKey){
        //first: hilite the tile we are editing
        board.hilight(tileX, tileY);
        if(board.getTileHilighted() == null) return;
        if(event.shiftKey && event.ctrlKey){
            board.getTileHilighted().scoreNote = 0;
        }else if (event.ctrlKey){
            board.getTileHilighted().scoreNote -= 1;
        }else{ //if shiftKey
            board.getTileHilighted().scoreNote += 1;
        }
        // updateScoreIndicator(board.getMarkedScore());

        var scoreUpdate = new ScoreUpdate();
        scoreUpdate.boardX = board.highlightX;
        scoreUpdate.boardY = board.highlightY;
        scoreUpdate.tileScore = board.getTileHilighted().scoreNote;
        scoreUpdate.totalScore = board.getMarkedScore();

        // if(isHost){
        //     ReceiveScore(scoreUpdate);
        // }else{
        sendScore(scoreUpdate);
        // }
    }else{
        //otherwise, we do normal things
        //check1: if we click a previously hilighted tile, cancel the hilight
        if(board.highlightX == tileX && board.highlightY == tileY){
            board.unhilight();
        }else{
            //otherwise, hilight that tile
            board.hilight(tileX, tileY);
            var tile = board.getTileHilighted();
            if(tile){
                document.getElementById("tileImg").src = tile.fullImgPath;
            }
        }

        //check2: if we have a hilighted tile in hand, try to place it on the board
        // if(board.isHilighted && hand.isHilighted){
        //     placeTile();
        // }
        if(board.isHilighted){
            if(board.getTileHilighted() != null && safeMode) return;
            // else hands.forEach(hand => {
            //     if(hand.isHilighted) placeTile(hand);
            // });
            else if(hand.isHilighted){
                // placeTile(hand);
                sendMove(hand);
            }
        }
    }

    

    //then, redraw the board so we see the hilight, unhilight, or placed tile
    board.draw(event.target);
}
function placeTile(hand){
    //check condition: if the board already has a tile, dont place unless a setting is checked
    //TODO: update this with a checkbox condition
    if(gameState.turnPlayer != playerIndex){
        console.log(gameState.turnPlayer + "/" + playerIndex);
        console.log("Not Your Turn!");
        return;
    }

    if(!board.isHilighted) return;

    //get the tile from hand
    var tile = hand.getTileHilighted();

    //add it to the board
    board.setTileHilighted(tile);
    gameState.tilesPlaced++;
    
    //unhilight the board
    board.unhilight();

    //fill the hand from the deck
    hand.setTileHilighted(tileDeck.shift());
    // console.log("Remaining Tiles: "+tileDeck.length);

    //and unhilight the hand
    hand.unhilight();

    //then redraw both board and hand
    // hand.draw(handCanvas);
    // for(var i=0;i<hands.length;i++){
    // hands[playerIndex].draw(handCanvases[0]);
    hand.draw(handCanvas);
    // }
    board.draw(boardCanvas);
    
    passTurn();
    updateDeckIndicator();
    updateBoardIndicator();
}

function sendMove(hand){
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
        ReceiveMove(move);
        Host_ProliferateMove(move);
        hand.setTileHilighted(tileDeck.shift());
        hand.unhilight();
        hand.draw(handCanvas);
        board.draw(boardCanvas);
    }else{
        P2P_sendMove(move);
    }

}
function ReceiveMove(Move){
    // console.log(Move);

    board.setTile(tileDict[Move.tileIndex], Move.boardX, Move.boardY);
    gameState.tilesPlaced++;
    updateBoardIndicator();
    // gameState.turnPlayer = (gameState.turnPlayer + 1) % gameState.numPlayers;

    // if(isHost) Host_ProliferateMove(Move);

    passTurn();
    redrawAll();
}

function sendScore(Score){
    if(isHost){
        ReceiveScore(Score);
        Host_ProliferateScore(Score);
        redrawAll();
    }else{
        P2P_sendScore(Score);
    }
}
function ReceiveScore(Score){
    board.getTile(Score.boardX, Score.boardY).scoreNote = Score.tileScore;
    updateScoreIndicator(Score.totalScore);
    redrawAll();
}

function redrawAll(){
    board.draw(boardCanvas);
    // for(var i=0;i<hands.length;i++){
    //     hands[playerIndex].draw(handCanvases[0]);
    // }
    hand.draw(handCanvas);
}

//game functions
function setupNewGameAsHost(){
    //setup Board and Hand
    board = new Board(tileWidth, tileHeight);
    board.drawBackground = true;
    //hand = new Board(5,1);

    //get Canvases for drawing purposes
    boardCanvas = document.getElementById("board");
    boardCanvas.onclick = onClickBoard;

    // handCanvas = document.getElementById("hand");
    // handCanvas.onclick = onClickHand;

    //get a number of hands, equal to the number of selected players
    // console.log(names);
    // var oldNames = [];
    // for(var i=0;i<names.length;i++){
    //     // console.log(names[i].value);
    //     oldNames[i] = names[i].value;
    // }
    // document.getElementById("hands").replaceChildren();
    // handCanvases.forEach(e => {
    //     e.remove();
    // });
    // names.forEach(e => {e.remove();});

    // hands = [];
    // handCanvases = [];
    // names = [];
    document.getElementById("PlayerSelectButtons").replaceChildren();
    chooseButtons = [];
    for(var i = 0; i < gameState.numPlayers; i++){
        var chooseButton = document.createElement("button");
        chooseButton.innerText = `Join as Player ${i+1}`;
        chooseButton.addEventListener('click', e => {
            // document.getElementById("PlayerSelect").append(handCanvases[e.target.value]);
            playerIndex = e.target.value;
            
            playerStates[playerIndex].claimed = true;
            
            myPlayerState = playerStates[playerIndex];
            // hand = playerStates[i].hand; //hands[playerIndex];
            hand = myPlayerState.hand;
            hand.draw(handCanvas);
            
            // console.log(e.target);
            gameState.claimedHandPlayerNames[playerIndex] = Username;

            // UpdatePlayerSelectButtons();
            updateHandCanvas();
            Host_ProliferateGamestate();
            updateTurnIndicator();
            // hands[playerIndex].draw(handCanvases[0]);
            e.target.innerText = `Claimed by ${Username}`;
            e.target.disabled = true;
        });
        chooseButton.value = i;
        chooseButtons[i] = chooseButton;
        document.getElementById("PlayerSelectButtons").append(chooseButton);

        gameState.claimedHandPlayerNames[i] = "";
        playerStates[i] = new PlayerState();
        playerStates[i].playerNumber = i;
        playerStates[i].hand = new Board(5,1);


        // 
    }
    //make the Canvas Element
    createHand();

    //setup the "deck" and the "hand"
    tileDeck = [...tileDict];
    tileDeck.forEach(tile => {tile.scoreNote = 0});

    Shuffle(tileDeck);
    for(var i = 0; i<handSize;i++){
        playerStates.forEach(state => state.hand.setTile(tileDeck.shift(), i, 0));
    }

    //set up the objective cards
    objectiveDeck = [];
    for(var i = 0; i < objectiveDict.length; i++){
        if(activeObjectiveToggles[i].checked){
            objectiveDeck.push(objectiveDict[i]);
            gameState.activeObjectiveToggles[i] = true;
        }else{
            gameState.activeObjectiveToggles[i] = false;
        }
    }
    Shuffle(objectiveDeck);
    // handCanvases.forEach(canvas => {
    //     canvas.title = "Objectives Are: \n"
    //     canvas.title += "1 - " + objectiveDeck.pop() + "\n";
    //     canvas.title += "2 - " + objectiveDeck.pop() + "\n";

    //     canvas.objectiveText = canvas.title;
    // });

    for(var i = 0; i < gameState.numPlayers; i++){
        playerStates[i].objective1 = objectiveDeck.pop();
        playerStates[i].objective2 = objectiveDeck.pop();
    }

    // console.log(playerStates);

    //setup the "board"
    // board.setTile(new Tile("Fountain", "Starting Position",true, true, true, true), 3, 3);
    board.setTile(new BlankTile(), 3, 3);

    //do the inital draw
    board.draw(boardCanvas);
    // for(var i=0;i<hands.length;i++){
    //     hands[playerIndex].draw(handCanvases[0]);
    // }

    hand.draw(handCanvas);
    //set up the variables to display to the player
    gameState.tilesPlaced = 0;
    gameState.turnPlayer = -1;
    passTurn();

    updateTurnIndicator();
    updateDeckIndicator();
    updateBoardIndicator();
    updateScoreIndicator(0);
    //debug: set up the board with random shit
    // board.setTile(tileDict[2], 1, 1);
    // board.setTile(tileDict[3], 3, 1);
    // board.setTile(tileDict[0], 1, 6);
    // board.setTile(tileDict[5], 2, 6);
    // board.setTile(tileDict[8], 5, 6);
    // board.setTile(tileDict[12], 4, 6);
    Host_ProliferateGamestate();
    Host_ProliferateEmptyHandstate();
}

function UpdatePlayerSelectButtons(){
    document.getElementById("PlayerSelectButtons").replaceChildren();
    for(var i = 0; i < gameState.numPlayers; i++){
        var chooseButton = document.createElement("button");
        if(gameState.claimedHandPlayerNames[i] == ""){
            chooseButton.innerText = `Join as Player ${i+1}`;
        }else{
            chooseButton.innerText = `Claimed by ${gameState.claimedHandPlayerNames[i]}`;
            chooseButton.disabled = true;
        }
        chooseButton.addEventListener('click', e => {
            console.log("Claiming " + e.target.value);
            playerIndex = e.target.value;
            claimPlayerNumber(e.target.value);
        });
        chooseButton.value = i;
        document.getElementById("PlayerSelectButtons").append(chooseButton);
    }
}

function setupNewGameAsGuest(){
    //setup Board and Hand
    board = new Board(7,7);
    board.drawBackground = true;
    //hand = new Board(5,1);

    //get Canvases for drawing purposes
    boardCanvas = document.getElementById("board");
    boardCanvas.onclick = onClickBoard;

    createHand();

    //setup the "board"
    // board.setTile(new Tile("Fountain", "Starting Position",true, true, true, true), 3, 3);
    board.setTile(new BlankTile(), 3, 3);

    //do the inital draw
    board.draw(boardCanvas);
    // for(var i=0;i<hands.length;i++){
    //     hands[playerIndex].draw(handCanvases[0]);
    // }
    hand.draw(handCanvas);

    updateTurnIndicator();
    updateDeckIndicator();
    updateBoardIndicator();
    updateScoreIndicator(0);
}
function createHand(){
    var thisHand = document.createElement("canvas");
    thisHand.name = "hand";
    thisHand.id = "hand";
    thisHand.width = 5 * squareSize; //5 tiles wide
    thisHand.height = 1 * squareSize; //1 tile tall
    thisHand.style = "";
    // thisHand.number = i;
    thisHand.onclick = onClickHand;

    //make the player name field
    var thisPlayersName = document.createElement("Input");
    thisPlayersName.type="text";
    thisPlayersName.id = "name";
    thisPlayersName.value = Username;
    thisPlayersName.addEventListener("change", e => {
        updateTurnIndicator();
        changeName();
    });
    
    // if(oldNames[i]){
    //     thisPlayersName.value = oldNames[i];
    // }
    // names[i] = thisPlayersName;

    var handCombo = document.createElement("div");
    // handCombo.class = "handCombo";
    handCombo.id = "handCombo";
    handCombo.append(thisPlayersName);
    handCombo.append(thisHand);

    //add it to the main, at the end
    document.getElementById("PlayerSelect").replaceChildren(handCombo);
    // document.getElementById("PlayerSelect").append(handCombo);

    //record the canvas, and make the board
    // handCanvases[0] = thisHand;
    // hands[0] = new Board(5, 1);
    hand = new Board(5,1);
    // hands[0].draw(thisHand);
    handCanvas = thisHand;
    hand.draw(handCanvas);
    
}
function passTurn(){
    // if(gameState.turnPlayer != -1){
    //     // handCanvases[0].style = "border: 1px solid #000000; margin: 1em;";
    //     handCanvas.style = "border: 1px solid #000000; margin: 1em;";
    // }
    gameState.turnPlayer++;
    if(gameState.turnPlayer >= gameState.numPlayers) gameState.turnPlayer = 0;
    // if(gameState.turnPlayer == playerIndex){
    //     // handCanvases[0].style = "border: 1em solid #FF0000; margin: 1px;";
    //     handCanvas.style = "border: 1em solid #FF0000; margin: 1px;";
    // }
    updateHandCanvas();
    updateTurnIndicator();
}
function updateHandCanvas(){
    if(gameState.turnPlayer == playerIndex){
        handCanvas.style = "border: 1em solid #FF0000; margin: 1px;";
    }else{
        handCanvas.style = "border: 1px solid #000000; margin: 1em;";
    }
}


function main(){
    //grab static UI from the webpage
    turnIndicator = document.getElementById("turnIndicator");
    deckIndicator = document.getElementById("deckIndicator");
    boardIndicator = document.getElementById("boardIndicator");
    scoreIndicator = document.getElementById("scoreIndicator");
    
    //make the predefined tiles and cards
    makeTileDictionary();
    makeObjectiveDictionary();

    boardImage = loadImage("./assets/BoardBackground2.png", 0);
    //setup a fresh gamestate
    // setupNewGame();

    //element hooks: for the Buttons
    document.getElementById("2Game").onclick = (e => {gameState.numPlayers = 2; setupNewGameAsHost()});
    document.getElementById("3Game").onclick = (e => {gameState.numPlayers = 3; setupNewGameAsHost()});
    document.getElementById("4Game").onclick = (e => {gameState.numPlayers = 4; setupNewGameAsHost()});

    document.getElementById("resetObjectiveCards").onclick = (e => {
        for(var i=0;i<objectiveDict.length;i++) {
            activeObjectiveToggles[i].checked = true;
            gameState.activeObjectiveToggles[i] = true;
        }
    });

    //...and the checkboxes
    document.getElementById("safeModeCheck").onchange = (e => safeMode = e.target.checked);
    document.getElementById("legacyGraphicsCheck").onchange = (e => {legacyTiles = e.target.checked; redrawAll();});
    // document.getElementById("hideObjectiveCards").onchange = (e => {
    //     handCanvases.forEach(canvas => {
    //         if(e.target.checked){
    //             canvas.title = "";
    //         }else{
    //             canvas.title = canvas.objectiveText;
    //         }
    //     });
    // });
    // safeMode = document.getElementById("safeModeCheck").checked;
    document.getElementById("rulebookButton").onclick = (e => {window.open("assets/Instruction Manual - v2 - Topsoil Turmoil.pdf", "_blank")});

    //draw everything for the first time
    board = new Board(tileWidth, tileHeight);
    board.drawBackground = true;

    boardCanvas = document.getElementById("board");
    boardCanvas.width = squareSize * tileWidth;
    boardCanvas.height = squareSize * tileHeight;

    board.draw(boardCanvas);
    // for(var i=0;i<hands.length;i++){
    //     hands[playerIndex].draw(handCanvases[0]);
    // }
    // hand = new Board(5, 1);
    createHand();
    // hand.draw(handCanvas);
}

main();
//redraw everything 2 seconds after the page loads
setTimeout(redrawAll, 750);