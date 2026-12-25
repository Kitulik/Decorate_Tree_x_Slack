const firebaseConfig = { //change
    apiKey: "AIzaSyDbqx1XWr2c20ihxU04CWht-8HouPxH27k",
    authDomain: "christmasstree-slack.firebaseapp.com",
    databaseURL: "https://christmasstree-slack-default-rtdb.europe-west1.firebasedatabase.app",
    projectId: "christmasstree-slack",
    appId: "1:1074446768273:web:5666dc7ae6b258e6c20730"
};

firebase.initializeApp(firebaseConfig);
const notebook = firebase.database().ref("gifts");

const tree = document.getElementById("tree");
const count = document.getElementById("count");
const hint = document.getElementById("hint");
const position = document.getElementById("getPosition");
const cancelButton = document.getElementById("cancelButton");

const positionBox = document.getElementById("positionBox");
const positionDisplay = document.getElementById("positionDisplay");
const closeButton = document.getElementById("closeButton");

const readBox = document.getElementById("readBox");
const readGift = document.getElementById("readGift");
const readMessage = document.getElementById("readMessage");
const readName = document.getElementById("readName");
const closeButtonRead = document.getElementById("closeButtonRead");

let tapX = 0;
let tapY = 0;
let giftCount = 0;
let placing = false;

function showGift(gift) {
    const image = document.createElement("img");
    image.src = gift.picture;
    image.className = "gift";
    image.style.left = gift.x + "%";
    image.style.top = gift.y + "%";
 
    image.addEventListener("click", function () {
        readGift.src = gift.picture;
        readMessage.textContent = gift.message;
        readName.textContent = "from " + gift.name;
        readBox.showModal();
    });
 
    tree.appendChild(image);
 
    giftCount = giftCount + 1;
    count.textContent = "gifts: " + giftCount;
}

notebook.on("child_added", function (snapshot) {
    showGift(snapshot.val());
});

position.addEventListener("click", function () {
    placing = true;
    tree.classList.add("placing");
    hint.hidden = false;
    position.hidden = true;
    cancelButton.hidden = false;
});

function stopPlacing() {
    placing = false;
    tree.classList.remove("placing");
    hint.hidden = true;
    position.hidden = false;
    cancelButton.hidden = true;
}

cancelButton.addEventListener("click", stopPlacing);

tree.addEventListener("click", function (event) {
    if (!placing) return;
 
    const box = tree.getBoundingClientRect();
    tapX = Math.round((event.clientX - box.left) / box.width * 100);
    tapY = Math.round((event.clientY - box.top) / box.height * 100);
 
    stopPlacing();
    positionBox.showModal();
    positionDisplay.textContent = tapX + " " + tapY;
});

closeButton.addEventListener("click", function () {
    positionBox.close();
});

closeButtonRead.addEventListener("click", function () {
    readBox.close();
})