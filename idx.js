// node server which will handle socket io connections
const express = require('express');
const http = require("http");
const app = express();
const server = http.createServer(app);
const path = require("path");
//                                                                 import socket.io
const {Server}=require("socket.io");
const io= new Server(server);

app.use(express.static(path.join(__dirname, "public")));
const users={}

io.on('connection',socket=>{
     //socket.broadcast.emit('user-joined', name);
    socket.on('new-user-joined',name=>{
        console.log("neew user",name);
        users[socket.id]=name;
        socket.broadcast.emit('user-joined',name);

    });
    socket.on('send',message=>{
        socket.broadcast.emit('receive',{message:message, name:users[socket.id]})
    });
    socket.on('disconnect', () => {
        if (users[socket.id]) {
            socket.broadcast.emit('left', users[socket.id]);
            delete users[socket.id];
        }
    });
     
})
app.get('/baate', (req, res) => {
    return res.sendFile(path.join(__dirname,"public", "home.html"));
});
app.get('/login', (req, res) => {
    return res.sendFile(path.join(__dirname,"public", "login.html"));
});


app.post('/login',(req,res)=>{
    return res.sendFile(path.join(__dirname,"public", "idx.html"));  
})




server.listen(9001, () => {
    console.log("Server started on port 9001");
});