const Self_PeerConnection = new Peer(); // Uses free public PeerJS signaling server

let Username = "(You)";
let PeerID = "";
let isHost = true;
let playerIndex = 0;

// Class for the connections between host and peer
class RemoteConnection{
    Username = "Remote"
    playerIndex = 0;
    //Hand (by tileIDs)
    //Objective Cards (By CardIDs)
    //Player Index (Turn Order)

    constructor(connection){
        this.Peer_Connection = connection;
    }
}
let PeerConnections = new Map();

function getUsername(peerID){
    return PeerConnections.get(peerID).Username;
}

//Set up my Own Connection, to be ready for peers to join
Self_PeerConnection.on('open', id => {
    document.getElementById('my-id').textContent = id;
    PeerID = id;
    UpdateUserName(id, "Default Name");
});

// Set up my Own Connection, to be ready for a peer to connect
Self_PeerConnection.on('connection', connection => {
    console.log(connection);
    var connectionObject = new RemoteConnection(connection);
    PeerConnections.set(connection.peer, connectionObject);

    InitialHandshake(connection);

    // addMessageToChat(PeerID, "A new User has Connected");
    console.log("A new user has Connected");
    // changeName();
});

//Initiate an outgoing connection
function connectToPeer() {
    const remoteId = document.getElementById('peer-id').value;

    var connection = Self_PeerConnection.connect(remoteId);
    var connectionObject = new RemoteConnection(connection);

    PeerConnections.set(remoteId, connectionObject);

    InitialHandshake(connection);
}

//call this once 2 peers connect; Initial exchange of Data
function InitialHandshake(RemoteConnection){
    SetupDataResponse(RemoteConnection);
    UpdateUserName(RemoteConnection.peer,  "Connecting...");

    RemoteConnection.on('open', e => {
        sendUsername(PeerID, Username);
        if(isHost){
            PeerConnections.forEach((value, id, map) => {
                Host_ProliferateUsername(id, value.Username);
            });
        }else{
            setupNewGameAsGuest();
            requestGameStateFromHost();
            requestBoardStateFromHost();
        }
        UpdateConnectedUsers();
    });
}

class ResponseData{
    peer = "";
    type = "Undefined";
    content = "Blank";
}
function SetupDataResponse(RemoteConnection){
    RemoteConnection.on('data', data => {
        // console.log(data);
        switch(data.type){
            // case "Message":
            //     addMessageToChat(data.peer, data.content);
            //     if(isHost) Host_ProliferateChat(data.peer, data.content);
            //     break;
            case "Username":
                UpdateUserName(data.peer, data.content);
                if(isHost) Host_ProliferateUsername(data.peer, data.content);
                break;
            case "Request":
                if(isHost) Host_HandleRequest(data);
                else console.log("A non-host is being requested for data");
                break;
            case "NewGame":
                setupNewGameAsGuest();
                //then fall into Gamestate
            case "GameState":
                gameState = data.content;
                readGameState(gameState);
                console.log(gameState);
                break;
            case "HandState":
                readHandState(data.content);
                break;
            case "BoardState":
                readBoardState(data.content);
                break;
            case "Move":
                var playerIndex = gameState.turnPlayer;
                P2P_ReceiveMove(data.content);
                if(isHost){
                    var topDeck = tileDeck.pop();
                    playerStates[playerIndex].hand.setTile(topDeck, data.content.handX, 0);
                    sendHandStateTo(data.peer, playerStates[playerIndex].createSendable());
                    Host_ProliferateMove(data.content);
                } 
                break;
            case "Score":
                P2P_ReceiveScore(data.content);
                if(isHost){
                    Host_ProliferateScore(data.content);
                }
                break;
            case "Claim:Seat":
                gameState.claimedHandPlayerNames[data.content] = getUsername(data.peer);
                gameState.claimedHandPlayerPeerIDs[data.content] = data.peer;
                // chooseButtons[data.content].disabled = true;
                // chooseButtons[data.content].innerText = `Claimed by ${gameState.claimedHandPlayerNames[data.content]}`;
                // console.log(gameState);
                sendHandStateTo(data.peer, playerStates[data.content].createSendable());
                UpdatePlayerSelectButtons();
                Host_ProliferateGamestate();
                break;
        }
    });
}

//Host functions, for relaying data to all connected peers
function Host_ProliferateUsername(originID, name){
    sendUsername(originID, name);
}

function Host_ProliferateMove(move){
    if(!isHost) return;

    var data = new ResponseData();
    data.type = "Move";
    data.content = move;
    data.peer = PeerID;

    sendData(data);
}

function Host_ProliferateScore(Score){
    if(!isHost) return;

    var data = new ResponseData();
    data.type = "Score";
    data.content = Score;
    data.peer = PeerID;

    sendData(data);
}

function Host_ProliferateGamestate(){
    if(!isHost) return;

    var data = new ResponseData();
    data.type = "GameState";
    data.content = gameState;
    data.peer = PeerID;

    sendData(data);
}

function Host_ProliferateNewGame(){
    if(!isHost) return;

    var data = new ResponseData();
    data.type = "NewGame";
    data.content = gameState;
    data.peer = PeerID;

    sendData(data);
}

function Host_ProliferateEmptyHandstate(){
    if(!isHost) return;

    var data = new ResponseData();
    data.type = "HandState";
    data.content = null;
    data.peer = PeerID;

    sendData(data);
}

function Host_HandleRequest(requestData){
    console.log(requestData);
    switch(requestData.content){
        case "GameState":
            sendGameStateTo(requestData.peer, gameState);
            break;
        case "BoardState":
            sendBoardStateTo(requestData.peer, board);
            break;

    }
}



// Local Functions
// Used to send information locally, and not to anyone else

//change a local username.
function UpdateUserName(id, name){
    // connectionNames.set(id, name);

    if(id == PeerID){
        Username = name;
    }else if(PeerConnections.has(id)){
        PeerConnections.get(id).Username = name;
    }else{
        PeerConnections.set(id, new RemoteConnection());
        PeerConnections.get(id).Username = name;
    }
    UpdateConnectedUsers();
    UpdatePlayerSelectButtons();
}

//update the list local and remote usernames
function UpdateConnectedUsers(){
    document.getElementById("connectedUsers").replaceChildren();

    var myString = document.createElement("p");
    myString.innerText = `(You) ${Username}`;
    document.getElementById("connectedUsers").appendChild(myString);

    PeerConnections.forEach((value, key) => {
        var myString = document.createElement("p");
        myString.innerText = value.Username;
        document.getElementById("connectedUsers").appendChild(myString);
    });
    UpdatePlayerSelectButtons();
}

function changeName() {
    const text = document.getElementById('name').value;
    UpdateUserName(Self_PeerConnection.id, `${text}`);
    // sendSystemMessageToChat(`Username has been updated to ${text}`);
    sendUsername(PeerID, text);
}

//Send information to connected Peer
function requestGameStateFromHost(){
    if(isHost) return;

    var data = new ResponseData();
    data.type = "Request";
    data.content = "GameState";
    data.peer = PeerID;

    sendData(data);
}

function requestBoardStateFromHost(){
    if(isHost) return;

    var data = new ResponseData();
    data.type = "Request";
    data.content = "BoardState";
    data.peer = PeerID;

    sendData(data);
}

function claimPlayerNumber(playerNumber){
    if(isHost) return;

    var data = new ResponseData();
    data.type = "Claim:Seat";
    data.content = playerNumber;
    data.peer = PeerID;

    sendData(data);
}

function sendUsername(senderID, name){
    var data = new ResponseData();
    data.type = "Username";
    data.content = name;
    data.peer = senderID;

    sendData(data);
}

function P2P_SendMoveData(move){
    var data = new ResponseData();
    data.type = "Move";
    data.content = move;
    data.peer = PeerID;

    sendData(data);
}

function P2P_SendScoreData(score){
    var data = new ResponseData();
    data.type = "Score";
    data.content = score;
    data.peer = PeerID;

    sendData(data);
}

//host to client functions
function sendGameStateTo(senderID, gameState){
    var data = new ResponseData();
    data.type = "GameState";
    data.content = gameState;
    data.peer = PeerID;

    sendDataTo(senderID, data);
}

function sendBoardStateTo(senderID, board){
    var data = new ResponseData();
    data.type = "BoardState";

    var ids = [];
    var scores = [];
    for(var x = 0; x < board.tileWidth; x++){
        for(var y = 0; y < board.tileHeight; y++){
            ids[x * board.tileWidth + y] = board.getTile(x, y)?.tileIndex;
            scores[x * board.tileWidth + y] = board.getTile(x, y)?.scoreNote;
        }
    }
    
    // console.log(ids);
    data.content = [ids, scores];
    data.peer = PeerID;

    sendDataTo(senderID, data);
}

function sendHandStateTo(senderID, handState){
    var data = new ResponseData();
    data.type = "HandState";
    data.content = handState;
    data.peer = PeerID;

    sendDataTo(senderID, data);
}

//send a ResponseData object across the socket connection
function sendDataTo(peerID, data){
    PeerConnections.forEach((connection, id, map) => {
        if(id == peerID){
            if(connection.Peer_Connection && connection.Peer_Connection.open){
                connection.Peer_Connection.send(data);
            }
        }
    });
}
function sendData(data){
    PeerConnections.forEach((connection, id, map) => {
        if(id != data.peer){
            if(connection.Peer_Connection && connection.Peer_Connection.open){
                connection.Peer_Connection.send(data);
            }
        }
    });
}

// Set up HTML elements for Joining a Peer, or Hosting Peers
function toggleHosting(){
    isHost = !isHost;
    var hostingDiv = document.getElementById("Hosting");
    var connectingDiv = document.getElementById("Connecting");

    hostingDiv.style.display = isHost ? '':'none';
    connectingDiv.style.display = !isHost ? '':'none';

    document.getElementById("2Game").disabled = !isHost;
    document.getElementById("3Game").disabled = !isHost;
    document.getElementById("4Game").disabled = !isHost;
}
toggleHosting();