const socket = io();
const form = document.getElementById('send-container');
const msginput = document.getElementById('messageinp');
const msgcontainer = document.querySelector('.chat-messages');
const roomNameEl = document.getElementById('roomName');
const userCountEl = document.getElementById('userCount');
const typingEl = document.getElementById('typing');
const leaveBtn = document.getElementById('leaveBtn');
const changeRoomBtn = document.getElementById('changeRoomBtn');
const soundToggle = document.getElementById('soundToggle');
const emojiBtn = document.getElementById('emojiBtn');
const emojiPanel = document.getElementById('emojiPanel');

const name1 = localStorage.getItem('nickname');
const room = localStorage.getItem('room');

if (!name1 || !room) {
    window.location.href = 'login.html';
}

roomNameEl.textContent = `Room: ${room}`;

// Simple emoji set
const emojis = ['😀','😃','😄','😁','😆','😊','😉','😍','🤔','😭','👍','🙌','🎉','🔥','💯'];
emojiPanel.innerHTML = emojis.map(e => `<button type="button" class="ep-btn" style="background:transparent;border:none;cursor:pointer;padding:4px;font-size:20px;">${e}</button>`).join('');
emojiPanel.querySelectorAll('button').forEach(btn => {
    btn.addEventListener('click', () => {
        msginput.value += btn.textContent;
        msginput.focus();
    });
});

emojiBtn.addEventListener('click', () => {
    emojiPanel.style.display = emojiPanel.style.display === 'none' ? 'flex' : 'none';
});

// Desktop notification permission
if ("Notification" in window && Notification.permission === 'default') {
    Notification.requestPermission().catch(()=>{});
}

let lastSender = null;
let lastDate = null;

function formatTime(ts) {
    const d = new Date(ts); return d.toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'});
}
function formatDate(ts) {
    const d = new Date(ts); return d.toDateString();
}
function isToday(ts){const d=new Date(ts);const now=new Date();return d.toDateString()===now.toDateString();}
function isYesterday(ts){const d=new Date(ts);const y=new Date(Date.now()-86400000);return d.toDateString()===y.toDateString();}

function maybeInsertDaySeparator(ts) {
    const dateStr = formatDate(ts);
    if (lastDate !== dateStr) {
        const label = isToday(ts) ? 'Today' : isYesterday(ts) ? 'Yesterday' : dateStr;
        const sep = document.createElement('div');
        sep.textContent = label;
        sep.style.cssText = 'text-align:center;margin:16px 0;font-size:12px;color:#ccc;font-weight:500;';
        msgcontainer.append(sep);
        lastDate = dateStr;
    }
}

function buildMessageHTML({ name, message, ts }, outgoing=false) {
  const time = formatTime(ts);
  const initial = name ? name.charAt(0).toUpperCase() : '?';
  const continued = lastSender === name;
  lastSender = name;
  const rowClass = outgoing ? 'row outgoing' : 'row incoming';
  const bubbleClass = outgoing ? 'bubble outgoing' : 'bubble incoming';
  const avatar = continued ? '' : `<div class="avatar">${initial}</div>`;
  const header = continued ? '' : `<div class="m-header">${outgoing?'You':escapeHtml(name)}</div>`;
  return `<div class="${rowClass}">${outgoing?'':avatar}<div class="${bubbleClass}">${header}<div class="m-content"><div class="m-body">${escapeHtml(message)}</div><div class="time">${time}</div></div></div>${outgoing?avatar:''}</div>`;
}function escapeHtml(str){return str.replace(/[&<>]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[c]));}

function appendMessage(payload, outgoing=false) {
    maybeInsertDaySeparator(payload.ts);
    const wrapper = document.createElement('div');
    wrapper.innerHTML = buildMessageHTML(payload, outgoing);
    msgcontainer.append(wrapper);
    msgcontainer.scrollTop = msgcontainer.scrollHeight;
    if (!outgoing && soundToggle.checked) playSound();
    if (!outgoing && document.hidden && 'Notification' in window && Notification.permission==='granted') {
        try { new Notification(`${payload.name}`, { body: payload.message }); } catch(e){}
    }
}

function appendSystem(text){
    const div = document.createElement('div');
    div.textContent = text;
    div.style.cssText='text-align:center;font-size:12px;color:#bbb;margin:8px 0;';
    msgcontainer.append(div);
    msgcontainer.scrollTop = msgcontainer.scrollHeight;
}

let typingTimeout = null;
function startTyping(){
    socket.emit('typing');
    if (typingTimeout) clearTimeout(typingTimeout);
    typingTimeout = setTimeout(()=>socket.emit('stop-typing'),1200);
}

msginput.addEventListener('input', startTyping);

form.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        form.dispatchEvent(new Event('submit'));
    }
});

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const msg = msginput.value.trim();
  if (!msg) return;
  socket.emit('send', msg);
  msginput.value='';
  socket.emit('stop-typing');
  emojiPanel.style.display = 'none';
});leaveBtn.addEventListener('click', () => {
    localStorage.removeItem('room');
    window.location.href='login.html';
});
changeRoomBtn.addEventListener('click', () => {
    const newRoom = prompt('Enter new room name');
    if (!newRoom) return;
    localStorage.setItem('room', newRoom.trim());
    window.location.reload();
});

function playSound(){
    const ctx = new (window.AudioContext||window.webkitAudioContext)();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type='sine';
    o.frequency.value=880;
    o.connect(g); g.connect(ctx.destination);
    o.start();
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime+0.25);
    o.stop(ctx.currentTime+0.25);
}

// Join room
socket.emit('join-room', { room, name: name1 });

socket.on('user-joined', (name) => {
    lastSender = null; // break grouping for system events
    appendSystem(`${name} joined`);
});
socket.on('receive', (data) => {
    appendMessage(data, false);
});
socket.on('sent', (data) => {
    appendMessage(data, true);
});
socket.on('left', (name) => {
    lastSender = null;
    appendSystem(`${name} left`);
});
socket.on('room-users', ({ count }) => {
    userCountEl.textContent = `${count} participant${count===1?'':'s'}`;
});
socket.on('typing-users', (names) => {
    if (!names.length) { typingEl.textContent=''; return; }
    typingEl.textContent = `${names.join(', ')} typing...`;
});