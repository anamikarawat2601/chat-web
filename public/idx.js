
const socket = io();        
const form = document.getElementById('send-container');
const msginput = document.getElementById('messageinp');
const msgcontainer = document.querySelector('.chat-messages');
const nickname=document.getElementById('nickname');


const append = (message, position) => {
    const msgelement = document.createElement('div');
    msgelement.innerHTML = message;
    msgelement.classList.add('message', position);
    msgcontainer.append(msgelement);
    msgcontainer.scrollTop = msgcontainer.scrollHeight; // Auto scroll to bottom
};
//let name1=getname();
/*let name1 = prompt("Enter your name to join");
while (!name1) {
    name1 = prompt("Name is required! Enter your name to join:");
}*/
let name1 = localStorage.getItem('nickname');

// If no name is found in localStorage, provide a fallback
if (!name1) {
    name1 = "Anonymous";  // Or you can redirect to the login page if necessary
}
socket.emit('new-user-joined', name1);

socket.on('user-joined', name => {
    append(`${name} joined the chat`, 'left');
});

socket.on('receive', data => {
    append(`${data.name}: ${data.message}`, 'left');
});

socket.on('left', name => {
    append(`${name} left the chat`, 'left');
});

form.addEventListener('submit', (e) => {
    e.preventDefault();
    const msg = msginput.value;
    append(`You: ${msg}`, 'right');
    socket.emit('send', msg);
    msginput.value = ''; 
});