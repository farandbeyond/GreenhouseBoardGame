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
    claimedHandPlayerPeerIDs = [];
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
        });

        div.appendChild(title);
        div.appendChild(toggle);
        
        objectiveCardHolder.appendChild(div);

        activeObjectiveToggles[i] = toggle;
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
    //TODO: Implement this
    turnIndicator.innerText = "Player "+(gameState.turnPlayer+1)+"'s turn";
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

    // //find the click
    var scaledClick = scaleMouseClick(event.offsetX, event.offsetY, canvas);
    
    // //convert it into tile space
    var tileX = Math.floor(scaledClick[0] / squareSize);
    var tileY = Math.floor(scaledClick[1] / squareSize);

    //check1: if we click a previously hilighted tile, cancel the hilight
    if(hand.highlightX == tileX && hand.highlightY == tileY){
        hand.unhilight();
    }else{
        //otherwise, hilight that tile
        hand.hilight(tileX, tileY);
        var tile = hand.getTileHilighted();
        if(tile){
            document.getElementById("tileImg").src = tile.fullImgPath;
        }
    }

    //then, redraw the hand, so we see the hilight, unhilight, or placed tile
    hand.draw(event.target);
}
function onClickBoard(event){
    var scaledClick = scaleMouseClick(event.offsetX, event.offsetY, boardCanvas);

    var tileX = Math.floor(scaledClick[0] / squareSize);
    var tileY = Math.floor(scaledClick[1] / squareSize);

    //if we ControlClick or ShiftClick, bring up the Score Display Editing stuff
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
        P2P_SendScore();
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
        if(board.isHilighted){
            if(board.getTileHilighted() != null && safeMode) return;
            else if(hand.isHilighted){
                P2P_SendMove(hand);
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
    hand.draw(handCanvas);
    board.draw(boardCanvas);
    
    passTurn();
    updateDeckIndicator();
    updateBoardIndicator();
}

function redrawAll(){
    board.draw(boardCanvas);
    hand.draw(handCanvas);
}

//game functions
function setupNewGameAsHost(){
    //setup Board
    board = new Board(tileWidth, tileHeight);
    board.drawBackground = true;

    //get Canvases for drawing purposes
    boardCanvas = document.getElementById("board");
    boardCanvas.onclick = onClickBoard;

    document.getElementById("PlayerSelectButtons").replaceChildren();
    document.getElementById("objectiveInformer").replaceChildren();
    chooseButtons = [];
    
    //for each player, set up a button to 'take their seat'
    for(var i = 0; i < gameState.numPlayers; i++){
        var chooseButton = document.createElement("button");

        chooseButton.innerText = `Join as Player ${i+1}`;
        chooseButton.addEventListener('click', e => {
            playerIndex = e.target.value;
            
            playerStates[playerIndex].claimed = true;
            
            myPlayerState = playerStates[playerIndex];
            hand = myPlayerState.hand;
            hand.draw(handCanvas);
            
            gameState.claimedHandPlayerNames[playerIndex] = Username;
            gameState.claimedHandPlayerPeerIDs[playerIndex] = PeerID;

            // UpdatePlayerSelectButtons();
            updateHandCanvas();
            Host_ProliferateGamestate();
            updateTurnIndicator();

            e.target.innerText = `Claimed by ${Username}`;
            e.target.disabled = true;

            var goal1 = document.createElement("h2");
            goal1.innerText = myPlayerState.objective1;

            var goal2 = document.createElement("h2");
            goal2.innerText = myPlayerState.objective2;

            document.getElementById("objectiveInformer").appendChild(goal1);
            document.getElementById("objectiveInformer").appendChild(goal2);
        });
        chooseButton.value = i;
        chooseButtons[i] = chooseButton;
        document.getElementById("PlayerSelectButtons").append(chooseButton);

        gameState.claimedHandPlayerNames[i] = "";
        gameState.claimedHandPlayerPeerIDs[i] = "";
        playerStates[i] = new PlayerState();
        playerStates[i].playerNumber = i;
        playerStates[i].hand = new Board(5,1);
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

    for(var i = 0; i < gameState.numPlayers; i++){
        playerStates[i].objective1 = objectiveDeck.pop();
        playerStates[i].objective2 = objectiveDeck.pop();
    }

    //setup the "board"
    // board.setTile(new Tile("Fountain", "Starting Position",true, true, true, true), 3, 3);
    board.setTile(new BlankTile(), 3, 3);

    //do the inital draw
    board.draw(boardCanvas);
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
    Host_ProliferateNewGame();
    Host_ProliferateGamestate();
    Host_ProliferateEmptyHandstate();
}

function UpdatePlayerSelectButtons(){
    if(isHost){
        for(var i = 0; i < gameState.numPlayers; i++){
            if(gameState.claimedHandPlayerPeerIDs[i] == ""){
                chooseButtons[i].innerText = `Join as Player ${i+1}`;
            }else{
                var username = gameState.claimedHandPlayerPeerIDs[i] == PeerID ? Username : getUsername(gameState.claimedHandPlayerPeerIDs[i]);
                chooseButtons[i].innerText = `Claimed by ${username}`;
                chooseButtons[i].disabled = true;
            }
        }
    }else{
        document.getElementById("PlayerSelectButtons").replaceChildren();
        for(var i = 0; i < gameState.numPlayers; i++){
            var chooseButton = document.createElement("button");
            if(gameState.claimedHandPlayerPeerIDs[i] == ""){
                chooseButton.innerText = `Join as Player ${i+1}`;
            }else{
                var username = gameState.claimedHandPlayerPeerIDs[i] == PeerID ? Username : getUsername(gameState.claimedHandPlayerPeerIDs[i]);
                chooseButton.innerText = `Claimed by ${username}`;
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
}

function setupNewGameAsGuest(){
    //setup Board and Hand
    board = new Board(7,7);
    board.drawBackground = true;

    //get Canvases for drawing purposes
    boardCanvas = document.getElementById("board");
    boardCanvas.onclick = onClickBoard;

    createHand();
    tileDict.forEach(tile => {tile.scoreNote = 0});

    //setup the "board"
    // board.setTile(new Tile("Fountain", "Starting Position",true, true, true, true), 3, 3);
    board.setTile(new BlankTile(), 3, 3);

    //do the inital draw
    redrawAll();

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

    var handCombo = document.createElement("div");
    handCombo.id = "handCombo";
    handCombo.append(thisPlayersName);
    handCombo.append(thisHand);

    //add it to the main, at the end
    document.getElementById("PlayerSelect").replaceChildren(handCombo);

    hand = new Board(5,1);
    handCanvas = thisHand;
    hand.draw(handCanvas);
    
}
function passTurn(){
    gameState.turnPlayer++;
    if(gameState.turnPlayer >= gameState.numPlayers) gameState.turnPlayer = 0;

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
    document.getElementById("rulebookButton").onclick = (e => {window.open("assets/Instruction Manual - v2 - Topsoil Turmoil.pdf", "_blank")});

    //draw everything for the first time
    board = new Board(tileWidth, tileHeight);
    board.drawBackground = true;

    boardCanvas = document.getElementById("board");
    boardCanvas.width = squareSize * tileWidth;
    boardCanvas.height = squareSize * tileHeight;

    board.draw(boardCanvas);

    createHand();
}

main();
//redraw everything 2 seconds after the page loads
setTimeout(redrawAll, 750);