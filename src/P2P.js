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
        switch(data.type){
            // case "Message":
            //     addMessageToChat(data.peer, data.content);
            //     if(isHost) Host_ProliferateChat(data.peer, data.content);
            //     break;
            case "Username":
                UpdateUserName(data.peer, data.content);
                if(isHost) Host_ProliferateUsername(data.peer, data.content);
                break;
        }
    });
}

//Host functions, for relaying data to all connected peers
function Host_ProliferateUsername(originID, name){
    sendUsername(originID, name);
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
}

function changeName() {
    const text = document.getElementById('name').value;
    UpdateUserName(Self_PeerConnection.id, `${text}`);
    // sendSystemMessageToChat(`Username has been updated to ${text}`);
    sendUsername(PeerID, text);
}

//Send information to connected Peer
function sendUsername(senderID, name){
    PeerConnections.forEach((connection, id, map) => {
        // console.log(connection);
        if(id != senderID){
            if(connection.Peer_Connection && connection.Peer_Connection.open){
                var data = new ResponseData();
                data.type = "Username";
                data.content = name;
                data.peer = senderID;
                connection.Peer_Connection.send(data);
                // console.log("Sent Data");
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