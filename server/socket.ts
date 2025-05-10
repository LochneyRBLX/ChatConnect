import { Server as HttpServer } from 'http';
import WebSocket, { WebSocketServer } from 'ws';
import { storage } from './storage';
import { parse } from 'url';

interface ClientInfo {
  userId: number;
  roomId: number | null;
  directChatUserId: number | null;
}

export function setupWebSockets(server: HttpServer) {
  console.log('Setting up WebSocket server');
  // Create a WebSocket server directly with the path option
  const wss = new WebSocketServer({ 
    server, 
    path: '/ws' 
  });
  
  const clients = new Map<WebSocket, ClientInfo>();
  
  console.log('WebSocket server configured with path: /ws');

  wss.on('connection', (ws: WebSocket) => {
    console.log('New WebSocket connection established');
    console.log('Test user is available with ID=1, username=test, password=password');
    // Initialize client with no room or direct chat
    clients.set(ws, { userId: -1, roomId: null, directChatUserId: null });

    ws.on('message', async (message) => {
      try {
        const rawData = message.toString();
        console.log('WebSocket received raw message:', rawData);
        const data = JSON.parse(rawData);
        
        if (data.type === 'auth') {
          // Authenticate user - attempt with more detailed error handling
          try {
            console.log(`Attempting to authenticate user with ID: ${data.userId}`);
            const user = await storage.getUser(data.userId);
            
            if (user) {
              console.log(`User authenticated successfully: ${user.username}`);
              clients.set(ws, { ...clients.get(ws)!, userId: user.id });
              ws.send(JSON.stringify({ type: 'auth_success' }));
              
              // Check for any room bans after authentication
              try {
                const userRooms = await storage.getRoomsForUser(user.id);
                // Check each room that the user is a member of
                for (const room of userRooms) {
                  const allMembers = await storage.getAllRoomMembers(room.id);
                  const memberRecord = allMembers.find(m => m.userId === user.id);
                  
                  // If the user is banned from this room, send a notification
                  if (memberRecord && memberRecord.isBanned) {
                    ws.send(JSON.stringify({
                      type: 'banned_from_room',
                      roomId: room.id,
                      roomName: room.name,
                      message: 'You are banned from this room'
                    }));
                  }
                }
              } catch (err) {
                console.error('Error checking for room bans:', err);
              }
            } else {
              console.log(`Authentication failed: User with ID ${data.userId} not found`);
              ws.send(JSON.stringify({ type: 'auth_error', message: 'Invalid user' }));
            }
          } catch (error) {
            console.error('Error during authentication:', error);
            ws.send(JSON.stringify({ type: 'auth_error', message: 'Authentication error' }));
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
          
          // Check if the user is banned from the room
          const roomMembers = await storage.getAllRoomMembers(data.roomId);
          const memberRecord = roomMembers.find(m => m.userId === client.userId);
          
          if (memberRecord?.isBanned) {
            // Send a specific ban notice
            ws.send(JSON.stringify({ 
              type: 'banned_from_room', 
              message: 'You have been banned from this room and cannot join or send messages',
              roomId: data.roomId
            }));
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
          
          // Send all members (both active and inactive)
          const allMembers = await storage.getAllRoomMembers(room.id);
          broadcastToRoom(room.id, {
            type: 'active_members',
            members: allMembers
          });
        } else if (data.type === 'leave_room') {
          const client = clients.get(ws);
          if (client && client.roomId) {
            await storage.updateUserActiveStatus(client.userId, client.roomId, false);
            
            // Update client room
            clients.set(ws, { ...client, roomId: null });
            
            // Broadcast updated members (both active and inactive)
            const allMembers = await storage.getAllRoomMembers(client.roomId);
            broadcastToRoom(client.roomId, {
              type: 'active_members',
              members: allMembers
            });
          }
        } else if (data.type === 'message') {
          const client = clients.get(ws);
          if (!client || client.userId === -1 || !client.roomId) {
            ws.send(JSON.stringify({ type: 'error', message: 'Not in a room' }));
            return;
          }
          
          // Get all the room members (we'll use this for multiple checks)
          const roomMembers = await storage.getAllRoomMembers(client.roomId);
          const memberData = roomMembers.find(m => m.userId === client.userId);
          
          // Check if user is still a member or if banned
          if (!memberData || memberData.isBanned) {
            ws.send(JSON.stringify({ 
              type: 'error', 
              message: 'You cannot send messages to this room (you may have been banned or kicked)' 
            }));
            
            // Force client to leave the room
            clients.set(ws, { ...client, roomId: null });
            // Notify client they've been removed
            ws.send(JSON.stringify({ 
              type: 'room_removed', 
              message: 'You have been removed from this room' 
            }));
            return;
          }
          
          // Check if the user is muted
          if (memberData.isMuted) {
            // Check if mute has expired
            if (memberData.muteEndTime) {
              const muteEndTime = new Date(memberData.muteEndTime);
              const now = new Date();
              
              if (now < muteEndTime) {
                // User is still muted
                ws.send(JSON.stringify({ 
                  type: 'error', 
                  message: 'You are muted in this room',
                  muteEndTime: memberData.muteEndTime
                }));
                return;
              } else {
                // Mute has expired, remove it
                await storage.updateRoomMember(client.roomId, client.userId, { 
                  isMuted: false,
                  muteEndTime: null
                });
              }
            } else {
              // Indefinite mute
              ws.send(JSON.stringify({ 
                type: 'error', 
                message: 'You are muted in this room' 
              }));
              return;
            }
          }

          if (!data.content || data.content.trim() === '') {
            ws.send(JSON.stringify({ type: 'error', message: 'Message cannot be empty' }));
            return;
          }
          
          // Check if the user is banned from the room
          try {
            // Get all the room members
            const allMembers = await storage.getAllRoomMembers(client.roomId);
            // Find the current user's room membership
            const userMembership = allMembers.find(m => m.userId === client.userId);
            
            // If user is banned, reject the message
            if (userMembership && userMembership.isBanned) {
              ws.send(JSON.stringify({ 
                type: 'error', 
                message: 'You are banned from this room and cannot send messages' 
              }));
              return;
            }
          } catch (error) {
            console.error("Error checking if user is banned:", error);
            ws.send(JSON.stringify({ 
              type: 'error', 
              message: 'Failed to check permissions' 
            }));
            return;
          }
          
          // Process content for @mentions
          const content = data.content.slice(0, 500); // Limit message length
          const mentionedUsers = [];
          
          // Extract @mentions using regex 
          const mentionRegex = /@([a-zA-Z0-9_]+)/g;
          const matches = content.match(mentionRegex);
          
          if (matches) {
            for (const match of matches) {
              const username = match.substring(1); // Remove the @ symbol
              const user = await storage.getUserByUsername(username);
              if (user) {
                mentionedUsers.push({
                  id: user.id,
                  username: user.username,
                  displayName: user.displayName
                });
              }
            }
          }

          // Create the message with attachment if provided
          console.log("Creating message with attachmentId:", data.attachmentId, "replyToId:", data.replyToId);
          
          // Create message with reply support
          const message = await storage.createMessage({
            roomId: client.roomId,
            userId: client.userId,
            content: content,
            isSystemMessage: false,
            attachmentId: data.attachmentId || undefined,
            replyToId: data.replyToId || undefined
          });
          
          console.log("Message created:", message);
          
          // Fetch attachment if it exists to include in response
          let attachment = undefined;
          if (message.attachmentId) {
            attachment = await storage.getAttachment(message.attachmentId);
            console.log("Attachment fetched for message:", attachment);
          }
          
          // Get the user for the response
          const user = await storage.getUser(client.userId);
          
          // Broadcast to all clients in the room
          const messageWithUser = {
            ...message,
            user: {
              id: user!.id,
              username: user!.username,
              displayName: user!.displayName
            },
            mentions: mentionedUsers,
            attachment: attachment  // Include the attachment if it exists
          };
          
          broadcastToRoom(client.roomId, {
            type: 'new_message',
            message: messageWithUser
          });
        
        } else if (data.type === 'edit_message') {
          const client = clients.get(ws);
          if (!client || client.userId === -1 || !client.roomId) {
            ws.send(JSON.stringify({ type: 'error', message: 'Not in a room' }));
            return;
          }
          
          if (!data.messageId || !data.content || data.content.trim() === '') {
            ws.send(JSON.stringify({ type: 'error', message: 'Invalid edit request' }));
            return;
          }
          
          // Get the message
          const message = await storage.getMessage(data.messageId);
          
          // Check if message exists and belongs to the user
          if (!message || message.userId !== client.userId) {
            ws.send(JSON.stringify({ 
              type: 'error', 
              message: 'Cannot edit this message' 
            }));
            return;
          }
          
          // Process content for @mentions
          const content = data.content.slice(0, 500);
          const mentionedUsers = [];
          
          // Extract @mentions using regex
          const mentionRegex = /@([a-zA-Z0-9_]+)/g;
          const matches = content.match(mentionRegex);
          
          if (matches) {
            for (const match of matches) {
              const username = match.substring(1);
              const user = await storage.getUserByUsername(username);
              if (user) {
                mentionedUsers.push({
                  id: user.id,
                  username: user.username,
                  displayName: user.displayName
                });
              }
            }
          }
          
          // Update the message
          const updatedMessage = await storage.updateMessage(data.messageId, {
            content: content
          });
          
          // Get the user for the response
          const user = await storage.getUser(client.userId);
          
          // Broadcast the edit to all clients in the room
          const messageWithUser = {
            ...updatedMessage,
            user: {
              id: user!.id,
              username: user!.username,
              displayName: user!.displayName
            },
            mentions: mentionedUsers,
            edited: true
          };
          
          broadcastToRoom(client.roomId, {
            type: 'message_updated',
            message: messageWithUser
          });
        
        } else if (data.type === 'delete_message') {
          const client = clients.get(ws);
          if (!client || client.userId === -1 || !client.roomId) {
            ws.send(JSON.stringify({ type: 'error', message: 'Not in a room' }));
            return;
          }
          
          if (!data.messageId) {
            ws.send(JSON.stringify({ type: 'error', message: 'Invalid delete request' }));
            return;
          }
          
          // Get the message
          const message = await storage.getMessage(data.messageId);
          
          // Check if message exists and belongs to the user
          if (!message || message.userId !== client.userId) {
            ws.send(JSON.stringify({ 
              type: 'error', 
              message: 'Cannot delete this message' 
            }));
            return;
          }
          
          // Delete the message
          await storage.deleteMessage(data.messageId);
          
          // Broadcast the deletion to all clients in the room
          broadcastToRoom(client.roomId, {
            type: 'message_deleted',
            messageId: data.messageId
          });
        } else if (data.type === 'add_reaction') {
          const client = clients.get(ws);
          if (!client || client.userId === -1 || !client.roomId) {
            ws.send(JSON.stringify({ type: 'error', message: 'Not in a room' }));
            return;
          }
          
          if (!data.messageId || !data.emoji) {
            ws.send(JSON.stringify({ type: 'error', message: 'Invalid reaction request' }));
            return;
          }
          
          // Get the message
          const message = await storage.getMessage(data.messageId);
          
          // Check if message exists and is in the current room
          if (!message || message.roomId !== client.roomId) {
            ws.send(JSON.stringify({ 
              type: 'error', 
              message: 'Cannot react to this message' 
            }));
            return;
          }
          
          // Add the reaction
          const reaction = await storage.addReaction(data.messageId, client.userId, data.emoji);
          
          // Get the user for the response
          const user = await storage.getUser(client.userId);
          
          // Broadcast the reaction to all clients in the room
          broadcastToRoom(client.roomId, {
            type: 'reaction_added',
            messageId: data.messageId,
            reaction: {
              ...reaction,
              user: {
                id: user!.id,
                username: user!.username,
                displayName: user!.displayName
              }
            }
          });
        } else if (data.type === 'remove_reaction' || data.type === 'removeReaction') {
          const client = clients.get(ws);
          if (!client || client.userId === -1 || !client.roomId) {
            ws.send(JSON.stringify({ type: 'error', message: 'Not in a room' }));
            return;
          }
          
          if (!data.messageId || !data.emoji) {
            ws.send(JSON.stringify({ type: 'error', message: 'Invalid reaction removal request' }));
            return;
          }
          
          console.log(`Attempting to remove reaction: messageId=${data.messageId}, userId=${client.userId}, emoji=${data.emoji}`);
          
          // Get the message
          const message = await storage.getMessage(data.messageId);
          
          // Check if message exists and is in the current room
          if (!message || message.roomId !== client.roomId) {
            ws.send(JSON.stringify({ 
              type: 'error', 
              message: 'Cannot remove reaction from this message' 
            }));
            return;
          }
          
          try {
            // Remove the reaction
            await storage.removeReaction(data.messageId, client.userId, data.emoji);
            
            console.log(`Successfully removed reaction: messageId=${data.messageId}, userId=${client.userId}, emoji=${data.emoji}`);
            
            // Broadcast the reaction removal to all clients in the room
            broadcastToRoom(client.roomId, {
              type: 'reaction_removed',
              messageId: data.messageId,
              userId: client.userId,
              emoji: data.emoji
            });
          } catch (error) {
            console.error('Error removing reaction:', error);
            ws.send(JSON.stringify({ 
              type: 'error', 
              message: 'Failed to remove reaction' 
            }));
          }
        } else if (data.type === 'join_direct_chat') {
          const client = clients.get(ws);
          if (!client || client.userId === -1) {
            ws.send(JSON.stringify({ type: 'error', message: 'Not authenticated' }));
            return;
          }

          const otherUserId = parseInt(data.userId);
          if (isNaN(otherUserId)) {
            ws.send(JSON.stringify({ type: 'error', message: 'Invalid user ID' }));
            return;
          }

          // Check if other user exists
          const otherUser = await storage.getUser(otherUserId);
          if (!otherUser) {
            ws.send(JSON.stringify({ type: 'error', message: 'User not found' }));
            return;
          }

          // Update client direct chat user
          clients.set(ws, { ...client, directChatUserId: otherUserId, roomId: null });
          
          // Send message history
          const messages = await storage.getDirectMessages(client.userId, otherUserId);
          ws.send(JSON.stringify({ 
            type: 'direct_chat_history', 
            userId: otherUserId,
            messages 
          }));
        } else if (data.type === 'leave_direct_chat') {
          const client = clients.get(ws);
          if (client && client.directChatUserId) {
            // Update client direct chat user
            clients.set(ws, { ...client, directChatUserId: null });
          }
        } else if (data.type === 'direct_message') {
          const client = clients.get(ws);
          if (!client || client.userId === -1) {
            ws.send(JSON.stringify({ type: 'error', message: 'Not authenticated' }));
            return;
          }

          const receiverId = parseInt(data.receiverId);
          if (isNaN(receiverId)) {
            ws.send(JSON.stringify({ type: 'error', message: 'Invalid receiver ID' }));
            return;
          }

          if (!data.content || data.content.trim() === '') {
            ws.send(JSON.stringify({ type: 'error', message: 'Message cannot be empty' }));
            return;
          }
          
          // Get receiver user
          const receiver = await storage.getUser(receiverId);
          if (!receiver) {
            ws.send(JSON.stringify({ type: 'error', message: 'Receiver not found' }));
            return;
          }

          // Process content
          const content = data.content.slice(0, 500); // Limit message length
          
          // Create the direct message with attachment if provided
          console.log("Creating direct message with attachmentId:", data.attachmentId);
          
          const message = await storage.createDirectMessage({
            senderId: client.userId,
            receiverId: receiverId,
            content: content,
            isRead: false,
            attachmentId: data.attachmentId || undefined
          });
          
          console.log("Direct message created:", message);
          
          // Fetch attachment if it exists to include in response
          let attachment = undefined;
          if (message.attachmentId) {
            attachment = await storage.getAttachment(message.attachmentId);
            console.log("Attachment fetched for direct message:", attachment);
          }
          
          // Get the sender info for the response
          const sender = await storage.getUser(client.userId);
          
          // Format the message with sender info
          const messageWithUser = {
            ...message,
            sender: {
              id: sender!.id,
              username: sender!.username,
              displayName: sender!.displayName,
              status: sender!.status,
              statusMessage: sender!.statusMessage
            },
            attachment: attachment  // Include the attachment if it exists
          };
          
          // Send to both sender and receiver
          sendToUser(client.userId, {
            type: 'direct_message',
            message: messageWithUser
          });

          sendToUser(receiverId, {
            type: 'direct_message',
            message: messageWithUser
          });
        } else if (data.type === 'mark_direct_message_read') {
          const client = clients.get(ws);
          if (!client || client.userId === -1) {
            ws.send(JSON.stringify({ type: 'error', message: 'Not authenticated' }));
            return;
          }
          
          const messageId = parseInt(data.messageId);
          if (isNaN(messageId)) {
            ws.send(JSON.stringify({ type: 'error', message: 'Invalid message ID' }));
            return;
          }
          
          // Get the message
          const message = await storage.getDirectMessage(messageId);
          if (!message) {
            ws.send(JSON.stringify({ type: 'error', message: 'Message not found' }));
            return;
          }
          
          // Verify the current user is the receiver
          if (message.receiverId !== client.userId) {
            ws.send(JSON.stringify({ 
              type: 'error', 
              message: 'You can only mark messages you received as read' 
            }));
            return;
          }
          
          // Mark as read
          const updatedMessage = await storage.markDirectMessageAsRead(messageId);
          
          // Notify both users
          sendToUser(message.senderId, {
            type: 'direct_message_read',
            messageId: messageId
          });
          
          sendToUser(message.receiverId, {
            type: 'direct_message_read',
            messageId: messageId
          });
        } else if (data.type === 'edit_direct_message') {
          const client = clients.get(ws);
          if (!client || client.userId === -1) {
            ws.send(JSON.stringify({ type: 'error', message: 'Not authenticated' }));
            return;
          }
          
          const messageId = parseInt(data.messageId);
          if (isNaN(messageId) || !data.content || data.content.trim() === '') {
            ws.send(JSON.stringify({ type: 'error', message: 'Invalid edit request' }));
            return;
          }
          
          // Get the message
          const message = await storage.getDirectMessage(messageId);
          if (!message) {
            ws.send(JSON.stringify({ type: 'error', message: 'Message not found' }));
            return;
          }
          
          // Verify the current user is the sender
          if (message.senderId !== client.userId) {
            ws.send(JSON.stringify({ 
              type: 'error', 
              message: 'You can only edit messages you sent' 
            }));
            return;
          }
          
          // Update the message
          const content = data.content.slice(0, 500);
          const updatedMessage = await storage.updateDirectMessage(messageId, { content });
          
          // Get the sender info
          const sender = await storage.getUser(client.userId);
          
          // Format the message
          const messageWithUser = {
            ...updatedMessage,
            sender: {
              id: sender!.id,
              username: sender!.username,
              displayName: sender!.displayName,
              status: sender!.status,
              statusMessage: sender!.statusMessage
            }
          };
          
          // Notify both users
          sendToUser(message.senderId, {
            type: 'direct_message_updated',
            message: messageWithUser
          });
          
          sendToUser(message.receiverId, {
            type: 'direct_message_updated',
            message: messageWithUser
          });
        } else if (data.type === 'delete_direct_message') {
          const client = clients.get(ws);
          if (!client || client.userId === -1) {
            ws.send(JSON.stringify({ type: 'error', message: 'Not authenticated' }));
            return;
          }
          
          const messageId = parseInt(data.messageId);
          if (isNaN(messageId)) {
            ws.send(JSON.stringify({ type: 'error', message: 'Invalid delete request' }));
            return;
          }
          
          // Get the message
          const message = await storage.getDirectMessage(messageId);
          if (!message) {
            ws.send(JSON.stringify({ type: 'error', message: 'Message not found' }));
            return;
          }
          
          // Verify the current user is the sender
          if (message.senderId !== client.userId) {
            ws.send(JSON.stringify({ 
              type: 'error', 
              message: 'You can only delete messages you sent' 
            }));
            return;
          }
          
          // Delete the message
          await storage.deleteDirectMessage(messageId);
          
          // Notify both users
          sendToUser(message.senderId, {
            type: 'direct_message_deleted',
            messageId: messageId
          });
          
          sendToUser(message.receiverId, {
            type: 'direct_message_deleted',
            messageId: messageId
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
        
        // Broadcast updated members (both active and inactive)
        const allMembers = await storage.getAllRoomMembers(client.roomId);
        broadcastToRoom(client.roomId, {
          type: 'active_members',
          members: allMembers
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
  
  // Helper function to send a message to a specific user
  function sendToUser(userId: number, data: any) {
    const message = JSON.stringify(data);
    clients.forEach((info, client) => {
      if (info.userId === userId && client.readyState === WebSocket.OPEN) {
        client.send(message);
      }
    });
  }
  
  // Function to handle when a user is banned from a room
  async function handleUserBanned(roomId: number, bannedUserId: number, roomName: string) {
    console.log(`Handling ban for user ${bannedUserId} in room ${roomId}`);
    
    // 1. Notify all clients in the room about the ban
    broadcastToRoom(roomId, {
      type: 'user_banned',
      userId: bannedUserId,
      roomId: roomId,
      roomName: roomName
    });
    
    // 2. Force disconnect banned user from the room if they're currently connected
    clients.forEach((client, ws) => {
      if (client.userId === bannedUserId && client.roomId === roomId && ws.readyState === WebSocket.OPEN) {
        console.log(`Found banned user's connection, forcing disconnect from room ${roomId}`);
        
        // Update client data to remove them from the room
        clients.set(ws, { ...client, roomId: null });
        
        // Send ban notification to the user
        ws.send(JSON.stringify({
          type: 'banned_from_room',
          roomId: roomId,
          roomName: roomName,
          message: 'You have been banned from this room and can no longer access it'
        }));
      }
    });
    
    // 3. Mark the user as inactive in the room
    await storage.updateUserActiveStatus(bannedUserId, roomId, false);
    
    // 4. Broadcast updated member list to all clients in the room
    const updatedMembers = await storage.getAllRoomMembers(roomId);
    broadcastToRoom(roomId, {
      type: 'active_members',
      members: updatedMembers
    });
  }

  // Expose the needed functions
  return {
    server: wss,
    handleUserBanned
  };
}
