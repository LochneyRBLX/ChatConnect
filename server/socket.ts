import { Server as HttpServer } from 'http';
import WebSocket, { WebSocketServer } from 'ws';
import { storage } from './storage';
import { parse } from 'url';

interface ClientInfo {
  userId: number;
  roomId: number | null;
}

export function setupWebSockets(server: HttpServer) {
  console.log('Setting up WebSocket server');
  const wss = new WebSocketServer({ noServer: true });
  const clients = new Map<WebSocket, ClientInfo>();

  server.on('upgrade', (request, socket, head) => {
    const { pathname } = parse(request.url || '', true);
    console.log(`WebSocket upgrade request for path: ${pathname}`);
    
    // Handle websocket connections
    if (pathname === '/ws') {
      console.log('WebSocket connection attempt for /ws path');
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    } else {
      console.log(`Rejecting WebSocket connection for invalid path: ${pathname}`);
      socket.destroy();
    }
  });

  wss.on('connection', (ws: WebSocket) => {
    console.log('New WebSocket connection established');
    // Initialize client with no room
    clients.set(ws, { userId: -1, roomId: null });

    ws.on('message', async (message) => {
      try {
        const data = JSON.parse(message.toString());
        
        if (data.type === 'auth') {
          // Authenticate user
          const user = await storage.getUser(data.userId);
          if (user) {
            clients.set(ws, { ...clients.get(ws)!, userId: user.id });
            ws.send(JSON.stringify({ type: 'auth_success' }));
          } else {
            ws.send(JSON.stringify({ type: 'auth_error', message: 'Invalid user' }));
          }
        } else if (data.type === 'join_room') {
          const client = clients.get(ws);
          if (!client || client.userId === -1) {
            ws.send(JSON.stringify({ type: 'error', message: 'Not authenticated' }));
            return;
          }

          const room = await storage.getRoomById(data.roomId);
          if (!room) {
            ws.send(JSON.stringify({ type: 'error', message: 'Room not found' }));
            return;
          }

          const isUserInRoom = await storage.isUserInRoom(client.userId, room.id);
          if (!isUserInRoom) {
            ws.send(JSON.stringify({ type: 'error', message: 'Not a member of this room' }));
            return;
          }

          // Update client room
          clients.set(ws, { ...client, roomId: room.id });
          
          // Set user as active in the room
          await storage.updateUserActiveStatus(client.userId, room.id, true);
          
          // Send recent messages
          const messages = await storage.getRoomMessages(room.id);
          ws.send(JSON.stringify({ 
            type: 'room_history', 
            messages 
          }));
          
          // Send active members
          const activeMembers = await storage.getActiveRoomMembers(room.id);
          broadcastToRoom(room.id, {
            type: 'active_members',
            members: activeMembers
          });
        } else if (data.type === 'leave_room') {
          const client = clients.get(ws);
          if (client && client.roomId) {
            await storage.updateUserActiveStatus(client.userId, client.roomId, false);
            
            // Update client room
            clients.set(ws, { ...client, roomId: null });
            
            // Broadcast updated active members
            const activeMembers = await storage.getActiveRoomMembers(client.roomId);
            broadcastToRoom(client.roomId, {
              type: 'active_members',
              members: activeMembers
            });
          }
        } else if (data.type === 'message') {
          const client = clients.get(ws);
          if (!client || client.userId === -1 || !client.roomId) {
            ws.send(JSON.stringify({ type: 'error', message: 'Not in a room' }));
            return;
          }

          if (!data.content || data.content.trim() === '') {
            ws.send(JSON.stringify({ type: 'error', message: 'Message cannot be empty' }));
            return;
          }

          // Create the message
          const message = await storage.createMessage({
            roomId: client.roomId,
            userId: client.userId,
            content: data.content.slice(0, 500), // Limit message length
            isSystemMessage: false
          });
          
          // Get the user for the response
          const user = await storage.getUser(client.userId);
          
          // Broadcast to all clients in the room
          const messageWithUser = {
            ...message,
            user: {
              id: user!.id,
              username: user!.username,
              displayName: user!.displayName
            }
          };
          
          broadcastToRoom(client.roomId, {
            type: 'new_message',
            message: messageWithUser
          });
        }
      } catch (err) {
        console.error('WebSocket message handling error:', err);
        ws.send(JSON.stringify({ type: 'error', message: 'Invalid message format' }));
      }
    });

    ws.on('close', async () => {
      const client = clients.get(ws);
      if (client && client.roomId) {
        // Mark user as inactive in the room
        await storage.updateUserActiveStatus(client.userId, client.roomId, false);
        
        // Broadcast updated active members
        const activeMembers = await storage.getActiveRoomMembers(client.roomId);
        broadcastToRoom(client.roomId, {
          type: 'active_members',
          members: activeMembers
        });
      }
      
      // Remove client from tracking
      clients.delete(ws);
    });
  });

  // Helper function to broadcast to all clients in a room
  function broadcastToRoom(roomId: number, data: any) {
    const message = JSON.stringify(data);
    clients.forEach((info, client) => {
      if (info.roomId === roomId) {
        client.send(message);
      }
    });
  }

  return wss;
}
