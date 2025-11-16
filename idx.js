// node server which will handle socket io connections
const express = require('express');
const http = require('http');
const app = express();
const server = http.createServer(app);
const path = require('path');
const { Server } = require('socket.io');
const io = new Server(server);
const { exec } = require('child_process');

app.use(express.static(path.join(__dirname, "public")));
// Track users by socket id with their room and name
const users = {};
// Track typing users per room: { room: Set(socket.id) }
const typingUsers = {};

function broadcastUserCount(room) {
    const count = Object.values(users).filter(u => u.room === room).length;
    io.to(room).emit('room-users', { count });
}

function getUser(socket) {
    return users[socket.id];
}

io.on('connection', (socket) => {
    // Join a room with a nickname
    socket.on('join-room', ({ room, name }) => {
        if (!room || !name) return;
        console.log('user joined:', name, 'room:', room);
        users[socket.id] = { name, room };
        socket.join(room);
        socket.to(room).emit('user-joined', name);
        broadcastUserCount(room);
    });

    // Relay messages to the user's room
    socket.on('send', (message) => {
        const user = getUser(socket);
        if (!user) return;
        const payload = { message, name: user.name, ts: Date.now() };
        socket.to(user.room).emit('receive', payload);
        // Acknowledge to sender (for consistent timestamp formatting)
        socket.emit('sent', payload);
    });

    socket.on('typing', () => {
        const user = getUser(socket);
        if (!user) return;
        if (!typingUsers[user.room]) typingUsers[user.room] = new Set();
        typingUsers[user.room].add(socket.id);
        emitTyping(user.room);
    });

    socket.on('stop-typing', () => {
        const user = getUser(socket);
        if (!user) return;
        if (typingUsers[user.room]) {
            typingUsers[user.room].delete(socket.id);
            if (typingUsers[user.room].size === 0) delete typingUsers[user.room];
        }
        emitTyping(user.room);
    });

    function emitTyping(room) {
        const ids = typingUsers[room] ? Array.from(typingUsers[room]) : [];
        const names = ids.map(id => users[id]?.name).filter(Boolean);
        socket.to(room).emit('typing-users', names);
    }

    socket.on('disconnect', () => {
        const user = users[socket.id];
        if (user) {
            socket.to(user.room).emit('left', user.name);
            // Clean typing state
            if (typingUsers[user.room]) {
                typingUsers[user.room].delete(socket.id);
                if (typingUsers[user.room].size === 0) delete typingUsers[user.room];
            }
            delete users[socket.id];
            broadcastUserCount(user.room);
        }
    });
});
app.get('/home', (req, res) => {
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
        if (process.argv.includes('--open')) {
            const url = 'http://localhost:9001/login';
            const cmd = process.platform === 'win32'
                ? `start "" "${url}"`
                : process.platform === 'darwin'
                ? `open "${url}"`
                : `xdg-open "${url}"`;
            exec(cmd, () => {});
        }
});