// src/socket/signalingServer.js
const { Server } = require('socket.io');

function setupSignaling(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: 'http://localhost:5173',
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  // rooms: Map of roomId → Set of socket ids
  const rooms = new Map();

  io.on('connection', (socket) => {
    console.log('Socket connected:', socket.id);

    // User joins a call room (roomId = meetingId from your Meeting model)
    socket.on('join-room', (roomId) => {
      socket.join(roomId);

      if (!rooms.has(roomId)) rooms.set(roomId, new Set());
      rooms.get(roomId).add(socket.id);

      const peers = [...rooms.get(roomId)].filter(id => id !== socket.id);

      // Tell the new user who is already in the room
      socket.emit('room-peers', peers);

      // Tell existing users someone new joined
      socket.to(roomId).emit('peer-joined', socket.id);

      console.log(`${socket.id} joined room ${roomId}. Peers: ${peers.length}`);
    });

    // WebRTC offer (sent from the caller to a specific peer)
    socket.on('offer', ({ to, offer }) => {
      io.to(to).emit('offer', { from: socket.id, offer });
    });

    // WebRTC answer (sent back from the callee)
    socket.on('answer', ({ to, answer }) => {
      io.to(to).emit('answer', { from: socket.id, answer });
    });

    // ICE candidates (network path info — sent as they're discovered)
    socket.on('ice-candidate', ({ to, candidate }) => {
      io.to(to).emit('ice-candidate', { from: socket.id, candidate });
    });

    // Clean up when someone leaves
    socket.on('disconnect', () => {
      rooms.forEach((members, roomId) => {
        if (members.has(socket.id)) {
          members.delete(socket.id);
          socket.to(roomId).emit('peer-left', socket.id);
          if (members.size === 0) rooms.delete(roomId);
        }
      });
      console.log('Socket disconnected:', socket.id);
    });
  });
}

module.exports = { setupSignaling };