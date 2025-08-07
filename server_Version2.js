const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*" }
});

let waiting = null;

io.on('connection', socket => {
  if (waiting) {
    // Pair the two users
    const peer = waiting;
    waiting = null;
    socket.peer = peer;
    peer.peer = socket;

    peer.emit('signal', { type: 'ready' });
    socket.emit('signal', { type: 'ready' });

    // Relay signaling messages
    socket.on('signal', data => {
      if (socket.peer) socket.peer.emit('signal', data);
    });
    peer.on('signal', data => {
      if (peer.peer) peer.peer.emit('signal', data);
    });

    socket.on('disconnect', () => {
      if (socket.peer) socket.peer.peer = null;
    });
    peer.on('disconnect', () => {
      if (peer.peer) peer.peer.peer = null;
    });

  } else {
    waiting = socket;
    socket.on('disconnect', () => {
      if (waiting === socket) waiting = null;
    });
  }
});

server.listen(3000, () => {
  console.log("Signaling server running on http://localhost:3000");
});