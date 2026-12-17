import type { Express } from "express";
import express from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth } from "./auth";
import { setupWebSockets } from "./socket";
import { setupDirectMessagesRoutes } from "./direct-messages";
import { setupFriendsRoutes } from "./friends";
import { insertRoomSchema } from "@shared/schema";
import { ZodError } from "zod";
import { fromZodError } from "zod-validation-error";
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';

// Function to check and fix ownership of existing rooms
async function fixRoomOwnership() {
  try {
    console.log("Checking for rooms that need ownership fixed...");
    
    // Get all rooms (we need to add this method to storage)
    const allRooms = await storage.getAllRooms();
    if (!allRooms || allRooms.length === 0) {
      console.log("No rooms found to fix ownership");
      return;
    }
    
    console.log(`Found ${allRooms.length} rooms, checking ownership...`);
    
    for (const room of allRooms) {
      console.log(`Checking room ${room.id} (${room.name})...`);
      
      // Get all members for this room
      const members = await storage.getAllRoomMembers(room.id);
      console.log(`Room ${room.id} has ${members.length} members`);
      
      // Check if there's any owner
      const hasOwner = members.some(m => m.isOwner);
      console.log(`Room ${room.id} has owner: ${hasOwner}`);
      
      // Force set the creator as owner regardless of current state
      if (room.createdBy) {
        console.log(`Room creator is user ${room.createdBy}, ensuring they have owner rights`);
        const isCreatorMember = members.some(m => m.userId === room.createdBy);
        
        if (isCreatorMember) {
          // Find the creator's member record
          const creatorMember = members.find(m => m.userId === room.createdBy);
          console.log(`Creator member found: ${JSON.stringify(creatorMember)}`);
          
          // Creator is already a member, just make them owner and moderator
          console.log(`Updating user ${room.createdBy} to be owner of room ${room.id}`);
          await storage.updateRoomMember(room.id, room.createdBy, {
            isOwner: true,
            isModerator: true
          });
          console.log(`Fixed: Made user ${room.createdBy} owner of room ${room.id}`);
          
          // Double-check that it worked
          const updatedMembers = await storage.getAllRoomMembers(room.id);
          const updatedCreator = updatedMembers.find(m => m.userId === room.createdBy);
          console.log(`After update, creator has isOwner=${updatedCreator?.isOwner} and isModerator=${updatedCreator?.isModerator}`);
        } else {
          // Creator is not a member, add them as owner and moderator
          console.log(`Creator is not a member, adding them to room ${room.id}`);
          await storage.addUserToRoom({
            roomId: room.id,
            userId: room.createdBy,
            isActive: false,
            isOwner: true,
            isModerator: true,
            isBanned: false
          });
          console.log(`Fixed: Added user ${room.createdBy} as owner of room ${room.id}`);
        }
      } else {
        console.log(`Warning: Room ${room.id} has no creator set, cannot fix ownership`);
      }
    }
    
    console.log("Room ownership check complete");
  } catch (error) {
    console.error("Error fixing room ownership:", error);
  }
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Set up authentication
  setupAuth(app);
  
  // Fix ownership for existing rooms
  try {
    await fixRoomOwnership();
  } catch (error) {
    console.error("Error fixing room ownership:", error);
  }

  // Create HTTP server
  const httpServer = createServer(app);
  
  // Set up WebSockets and get the WebSocket server object with helper functions
  const wsServer = setupWebSockets(httpServer);
  
  // Set up direct messages routes
  setupDirectMessagesRoutes(app);
  
  // Set up friends routes
  setupFriendsRoutes(app);

  // Middleware to check if user is authenticated
  const isAuthenticated = (req: any, res: any, next: any) => {
    console.log(`Authentication check for ${req.method} ${req.path}`);
    if (req.isAuthenticated()) {
      console.log(`User authenticated: ${req.user.id} (${req.user.username})`);
      storage.updateUserStatus(req.user.id).catch((error) => console.error("Failed to update last-active timestamp:", error));
      return next();
    }
    console.log(`Authentication failed for ${req.method} ${req.path}`);
    res.status(401).json({ message: "Unauthorized" });
  };
  
  // User API
  
  // Search users (must be defined before the :id route)
  app.get("/api/users/search", isAuthenticated, async (req, res) => {
    try {
      const query = req.query.q as string;
      if (!query || query.length < 2) {
        return res.status(400).json({ message: "Search query must be at least 2 characters" });
      }
      
      const users = await storage.getUsers(req.user!.id);
      
      // Simple search by username or display name
      const results = users.filter(user => 
        user.username.toLowerCase().includes(query.toLowerCase()) || 
        user.displayName.toLowerCase().includes(query.toLowerCase())
      );
      
      // Don't send password hashes to client
      const sanitizedResults = results.map(user => {
        const { password, ...userWithoutPassword } = user;
        return userWithoutPassword;
      });
      
      res.json(sanitizedResults);
    } catch (error) {
      console.error("Error searching users:", error);
      res.status(500).json({ message: "Failed to search users" });
    }
  });
  
  // Get user by ID
  app.get("/api/users/:id", isAuthenticated, async (req, res) => {
    try {
      const userId = parseInt(req.params.id);
      
      if (isNaN(userId)) {
        return res.status(400).json({ message: "Invalid user ID" });
      }
      
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      // Don't send password hash to client
      const { password, ...userWithoutPassword } = user;
      const friendships = await storage.getFriends(userId);
      const acceptedFriends = friendships.filter((item: any) => item.status === "accepted");
      const canSeeFriends = userId === req.user!.id || user.friendsListPublic !== false;
      const badges = [
        { id: "member", name: "Member", description: "Joined ChatConnect." },
        ...(acceptedFriends.length >= 1 ? [{ id: "first-friend", name: "First Friend", description: "Made your first friend." }] : []),
        ...(acceptedFriends.length >= 5 ? [{ id: "social-circle", name: "Social Circle", description: "Reached five friends." }] : []),
        ...(Boolean(user.aboutMe && user.avatarUrl) ? [{ id: "profile-complete", name: "Profile Builder", description: "Added an avatar and About Me." }] : [])
      ];
      res.json({
        ...userWithoutPassword,
        badges,
        friends: canSeeFriends ? acceptedFriends.map((item: any) => item.friend) : null,
        friendsHidden: !canSeeFriends
      });
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Rooms API
  app.get("/api/rooms", isAuthenticated, async (req, res) => {
    try {
      const rooms = await storage.getRoomsForUser(req.user!.id);
      res.json(rooms);
    } catch (error) {
      console.error("Error fetching rooms:", error);
      res.status(500).json({ message: "Failed to fetch rooms" });
    }
  });

  app.post("/api/rooms", isAuthenticated, async (req, res) => {
    try {
      // Validate request body
      const roomData = insertRoomSchema.parse({
        ...req.body,
        createdBy: req.user!.id
      });
      
      const room = await storage.createRoom(roomData);
      
      console.log(`Creating room: ID=${room.id}, Name=${room.name}, Created by user ${req.user!.id}`);
      
      // Add the creator as a room owner and member
      const addedMember = await storage.addUserToRoom({
        roomId: room.id,
        userId: req.user!.id,
        isActive: true,
        isOwner: true,  // Creator should be owner
        isModerator: true  // Owner should be moderator by default
      });
      
      console.log(`Room creator permissions: isOwner=${addedMember.isOwner}, isModerator=${addedMember.isModerator}`);
      
      // Double-check that the permissions were properly set
      const allMembers = await storage.getAllRoomMembers(room.id);
      const creatorMember = allMembers.find(m => m.userId === req.user!.id);
      
      console.log(`Verification check - creator member: ${JSON.stringify(creatorMember)}`);
      
      res.status(201).json(room);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      console.error("Error creating room:", error);
      res.status(500).json({ message: "Failed to create room" });
    }
  });

  app.get("/api/rooms/:id", isAuthenticated, async (req, res) => {
    try {
      const roomId = parseInt(req.params.id);
      if (isNaN(roomId)) {
        return res.status(400).json({ message: "Invalid room ID" });
      }
      
      const room = await storage.getRoomById(roomId);
      if (!room) {
        return res.status(404).json({ message: "Room not found" });
      }
      
      const isUserInRoom = await storage.isUserInRoom(req.user!.id, roomId);
      if (!isUserInRoom) {
        return res.status(403).json({ message: "You are not a member of this room" });
      }
      
      res.json(room);
    } catch (error) {
      console.error("Error fetching room:", error);
      res.status(500).json({ message: "Failed to fetch room" });
    }
  });

  app.get("/api/rooms/:id/messages", isAuthenticated, async (req, res) => {
    try {
      const roomId = parseInt(req.params.id);
      if (isNaN(roomId)) {
        return res.status(400).json({ message: "Invalid room ID" });
      }
      
      const room = await storage.getRoomById(roomId);
      if (!room) {
        return res.status(404).json({ message: "Room not found" });
      }
      
      const isUserInRoom = await storage.isUserInRoom(req.user!.id, roomId);
      if (!isUserInRoom) {
        return res.status(403).json({ message: "You are not a member of this room" });
      }
      
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 50;
      const messages = await storage.getRoomMessages(roomId, limit);
      
      res.json(messages);
    } catch (error) {
      console.error("Error fetching messages:", error);
      res.status(500).json({ message: "Failed to fetch messages" });
    }
  });

  app.get("/api/rooms/:id/members", isAuthenticated, async (req, res) => {
    try {
      const roomId = parseInt(req.params.id);
      if (isNaN(roomId)) {
        return res.status(400).json({ message: "Invalid room ID" });
      }
      
      const room = await storage.getRoomById(roomId);
      if (!room) {
        return res.status(404).json({ message: "Room not found" });
      }
      
      const isUserInRoom = await storage.isUserInRoom(req.user!.id, roomId);
      if (!isUserInRoom) {
        return res.status(403).json({ message: "You are not a member of this room" });
      }
      
      // Use getAllRoomMembers to get both active and inactive members
      const members = await storage.getAllRoomMembers(roomId);
      
      // Log the member data for debugging
      console.log(`Room ${roomId} members:`, members.map(m => ({
        userId: m.userId,
        isActive: m.isActive,
        username: m.user.username
      })));
      
      res.json(members);
    } catch (error) {
      console.error("Error fetching room members:", error);
      res.status(500).json({ message: "Failed to fetch room members" });
    }
  });
  
  // Update room member status (moderator/banned)
  app.patch("/api/rooms/:roomId/members/:userId", isAuthenticated, async (req, res) => {
    try {
      const roomId = parseInt(req.params.roomId);
      const targetUserId = parseInt(req.params.userId);
      const currentUserId = req.user!.id;
      
      if (isNaN(roomId) || isNaN(targetUserId)) {
        return res.status(400).json({ message: "Invalid room or user ID" });
      }
      
      // Check if room exists
      const room = await storage.getRoomById(roomId);
      if (!room) {
        return res.status(404).json({ message: "Room not found" });
      }
      
      // Check if the current user is in the room
      const isUserInRoom = await storage.isUserInRoom(currentUserId, roomId);
      if (!isUserInRoom) {
        return res.status(403).json({ message: "You are not a member of this room" });
      }
      
      // Get all room members to check permissions
      const members = await storage.getAllRoomMembers(roomId);
      
      // Check if the current user is a moderator or owner
      const currentUserMember = members.find(m => m.userId === currentUserId);
      if (!currentUserMember) {
        return res.status(403).json({ message: "You are not a member of this room" });
      }
      
      // Log the current user's permissions for debugging
      console.log(`Current user (${currentUserId}) permissions: isOwner=${currentUserMember.isOwner}, isModerator=${currentUserMember.isModerator}`);
      
      if (!currentUserMember.isModerator && !currentUserMember.isOwner) {
        return res.status(403).json({ message: "You don't have permission to modify room members" });
      }
      
      // Check if the target user is a member
      const targetUserMember = members.find(m => m.userId === targetUserId);
      if (!targetUserMember) {
        return res.status(404).json({ message: "Target user is not a member of this room" });
      }
      
      // Log the target user's permissions for debugging
      console.log(`Target user (${targetUserId}) permissions: isOwner=${targetUserMember.isOwner}, isModerator=${targetUserMember.isModerator}`);
      
      // Only owners can modify moderator status
      if (req.body.isModerator !== undefined && !currentUserMember.isOwner) {
        return res.status(403).json({ message: "Only room owners can assign moderators" });
      }
      
      // Cannot modify room owner unless you are the owner
      if (targetUserMember.isOwner && !currentUserMember.isOwner) {
        return res.status(403).json({ message: "Cannot modify the room owner's status" });
      }
      
      // Cannot modify other moderators unless you're the owner
      if (targetUserMember.isModerator && !currentUserMember.isOwner) {
        return res.status(403).json({ message: "Only room owners can modify moderator status" });
      }
      
      // Update member status
      const updates: {
        isModerator?: boolean;
        isBanned?: boolean;
        isOwner?: boolean;
        isMuted?: boolean;
        muteEndTime?: string | null;
      } = {};
      
      if (req.body.isModerator !== undefined) updates.isModerator = req.body.isModerator;
      
      // Handle mute status updates
      if (req.body.isMuted !== undefined) {
        updates.isMuted = req.body.isMuted;
        // If the user is being muted, set the mute end time
        if (req.body.isMuted === true && req.body.muteEndTime) {
          updates.muteEndTime = req.body.muteEndTime;
          console.log(`User ${targetUserId} muted until ${req.body.muteEndTime}`);
        } else if (req.body.isMuted === false) {
          // If the user is being unmuted, clear the mute end time
          updates.muteEndTime = null;
          console.log(`User ${targetUserId} unmuted`);
        }
      }
      
      // Handle ban status updates
      if (req.body.isBanned !== undefined) {
        updates.isBanned = req.body.isBanned;
        
        // If user is being banned, also set them as inactive and enforce removal via WebSockets
        if (req.body.isBanned === true) {
          // Mark as inactive
          await storage.updateUserActiveStatus(targetUserId, roomId, false);
          
          // Add a system message about the ban
          const banMessage = `${targetUserMember.user.displayName} has been banned from the room.`;
          await storage.createMessage({
            roomId: roomId,
            userId: currentUserId, // Moderator/owner who issued the ban
            content: banMessage,
            isSystemMessage: true
          });
          
          // Use the WebSocket server's handler to force disconnect banned user
          try {
            wsServer.handleUserBanned(roomId, targetUserId, room.name);
            console.log(`WebSocket handler called for banned user ${targetUserId} in room ${roomId}`);
          } catch (error) {
            console.error("Error calling WebSocket ban handler:", error);
          }
          
          console.log(`User ${targetUserId} was banned from room ${roomId}`);
        }
      }
      
      // Only allow owner transfers if current user is owner
      if (req.body.isOwner !== undefined && currentUserMember.isOwner) {
        updates.isOwner = req.body.isOwner;
        
        // If making someone else the owner, current user is no longer the owner
        if (req.body.isOwner === true && targetUserId !== currentUserId) {
          await storage.updateRoomMember(roomId, currentUserId, { isOwner: false });
          console.log(`Transferred ownership from user ${currentUserId} to user ${targetUserId}`);
        }
      }
      
      // For testing: Allow setting isActive status directly
      if (req.body.isActive !== undefined) {
        // Use the updateUserActiveStatus method
        console.log(`Setting user ${targetUserId} active status to: ${req.body.isActive}`);
        await storage.updateUserActiveStatus(targetUserId, roomId, req.body.isActive);
      }
      
      // Perform the other updates in storage
      await storage.updateRoomMember(roomId, targetUserId, updates);
      
      // Get updated member data
      const updatedMembers = await storage.getAllRoomMembers(roomId);
      const updatedMember = updatedMembers.find(m => m.userId === targetUserId);
      
      res.json(updatedMember);
    } catch (error) {
      console.error("Error updating room member:", error);
      res.status(500).json({ message: "Failed to update room member" });
    }
  });
  
  // Remove user from room (kick)
  app.delete("/api/rooms/:roomId/members/:userId", isAuthenticated, async (req, res) => {
    try {
      const roomId = parseInt(req.params.roomId);
      const targetUserId = parseInt(req.params.userId);
      const currentUserId = req.user!.id;
      
      if (isNaN(roomId) || isNaN(targetUserId)) {
        return res.status(400).json({ message: "Invalid room or user ID" });
      }
      
      // Check if room exists
      const room = await storage.getRoomById(roomId);
      if (!room) {
        return res.status(404).json({ message: "Room not found" });
      }
      
      // Check if the current user is in the room
      const isUserInRoom = await storage.isUserInRoom(currentUserId, roomId);
      if (!isUserInRoom) {
        return res.status(403).json({ message: "You are not a member of this room" });
      }
      
      // Get all room members to check permissions
      const members = await storage.getAllRoomMembers(roomId);
      
      // Check if the current user is a moderator or owner
      const currentUserMember = members.find(m => m.userId === currentUserId);
      if (!currentUserMember) {
        return res.status(403).json({ message: "You are not a member of this room" });
      }
      
      // Log the current user's permissions for debugging
      console.log(`Current user (${currentUserId}) permissions: isOwner=${currentUserMember.isOwner}, isModerator=${currentUserMember.isModerator}`);
      
      if (!currentUserMember.isModerator && !currentUserMember.isOwner) {
        return res.status(403).json({ message: "You don't have permission to remove room members" });
      }
      
      // Check if the target user is a member
      const targetUserMember = members.find(m => m.userId === targetUserId);
      if (!targetUserMember) {
        return res.status(404).json({ message: "Target user is not a member of this room" });
      }
      
      // Log the target user's permissions for debugging
      console.log(`Target user (${targetUserId}) permissions: isOwner=${targetUserMember.isOwner}, isModerator=${targetUserMember.isModerator}`);
      
      // Cannot remove room owner
      if (targetUserMember.isOwner) {
        return res.status(403).json({ message: "Cannot remove the room owner" });
      }
      
      // Cannot remove moderators unless you're the owner
      if (targetUserMember.isModerator && !currentUserMember.isOwner) {
        return res.status(403).json({ message: "Only room owners can remove moderators" });
      }
      
      // Remove user from room
      await storage.removeUserFromRoom(roomId, targetUserId);
      
      res.json({ message: "User removed from room successfully" });
    } catch (error) {
      console.error("Error removing user from room:", error);
      res.status(500).json({ message: "Failed to remove user from room" });
    }
  });

  // Invite code handling - Allow unauthenticated access for preview
  app.get("/api/invite/:code", async (req, res) => {
    try {
      const inviteCode = req.params.code;
      
      const room = await storage.getRoomByInviteCode(inviteCode);
      if (!room) {
        return res.status(404).json({ message: "Invalid invite code" });
      }
      
      // Just return basic room info, don't join yet
      res.json({
        id: room.id,
        name: room.name,
        description: room.description,
        isPrivate: room.isPrivate
      });
    } catch (error) {
      console.error("Error checking invite code:", error);
      res.status(500).json({ message: "Failed to process invite code" });
    }
  });

  app.post("/api/invite/:code/join", isAuthenticated, async (req, res) => {
    try {
      const inviteCode = decodeURIComponent(req.params.code);
      console.log("Received join request for invite code:", inviteCode);
      
      const room = await storage.getRoomByInviteCode(inviteCode);
      if (!room) {
        console.log("Room not found for invite code:", inviteCode);
        return res.status(404).json({ message: "Invalid invite code" });
      }
      
      console.log("Found room:", room.id, room.name);
      
      // First check if the user is banned from this room
      const allMembers = await storage.getAllRoomMembers(room.id);
      const existingMember = allMembers.find(m => m.userId === req.user!.id);
      
      if (existingMember && existingMember.isBanned) {
        console.log("User is banned from this room and cannot rejoin");
        return res.status(403).json({ message: "You are banned from this room and cannot join" });
      }
      
      // If not banned, check if they're already a member
      const isUserInRoom = existingMember !== undefined;
      if (isUserInRoom) {
        console.log("User already in room");
        return res.json({ message: "Already a member of this room", roomId: room.id });
      }
      
      // Add user to room
      console.log("Adding user to room:", req.user!.id, room.id);
      await storage.addUserToRoom({
        roomId: room.id,
        userId: req.user!.id,
        isActive: true,
        isOwner: false,
        isModerator: false,
        isBanned: false
      });
      
      console.log("User successfully joined room");
      res.json({ message: "Successfully joined room", roomId: room.id });
    } catch (error) {
      console.error("Error joining room:", error);
      res.status(500).json({ message: "Failed to join room" });
    }
  });

  // Message edit and delete endpoints
  app.patch("/api/messages/:id", isAuthenticated, async (req, res) => {
    try {
      const messageId = parseInt(req.params.id);
      const { content } = req.body;
      
      if (!content || typeof content !== 'string') {
        return res.status(400).json({ message: "Content is required" });
      }
      
      const message = await storage.getMessage(messageId);
      if (!message) {
        return res.status(404).json({ message: "Message not found" });
      }
      
      // Check if the user is the message author
      if (message.userId !== req.user!.id) {
        return res.status(403).json({ message: "You can only edit your own messages" });
      }
      
      const updatedMessage = await storage.updateMessage(messageId, { content });
      res.json(updatedMessage);
    } catch (error) {
      console.error("Error updating message:", error);
      res.status(500).json({ message: "Failed to update message" });
    }
  });
  
  app.delete("/api/messages/:id", isAuthenticated, async (req, res) => {
    try {
      const messageId = parseInt(req.params.id);
      
      const message = await storage.getMessage(messageId);
      if (!message) {
        return res.status(404).json({ message: "Message not found" });
      }
      
      // Check if the user is the message author
      if (message.userId !== req.user!.id) {
        return res.status(403).json({ message: "You can only delete your own messages" });
      }
      
      await storage.deleteMessage(messageId);
      res.sendStatus(200);
    } catch (error) {
      console.error("Error deleting message:", error);
      res.status(500).json({ message: "Failed to delete message" });
    }
  });
  
  // Special middleware for message replies - less strict for better UX
  const messageReplyAuthentication = (req: any, res: any, next: any) => {
    console.log(`Message reply authentication check for ${req.method} ${req.path}`);
    // Allow the request to proceed even for non-authenticated users
    // We'll just return limited data in this case
    if (!req.isAuthenticated()) {
      console.log(`Non-authenticated message fetch for ID: ${req.params.id}`);
      req.isMessageReplyAuth = false;
    } else {
      console.log(`Authenticated message fetch for ID: ${req.params.id} by user ${req.user.id}`);
      req.isMessageReplyAuth = true;
    }
    return next();
  };
  
  // Get message by ID endpoint - Used for replies and message content display
  app.get("/api/messages/:id", messageReplyAuthentication, async (req, res) => {
    try {
      const messageId = parseInt(req.params.id);
      if (isNaN(messageId)) {
        return res.status(400).json({ message: "Invalid message ID" });
      }
      
      const message = await storage.getMessage(messageId);
      
      if (!message) {
        return res.status(404).json({ message: "Message not found" });
      }

      // Get the user information for the message
      const user = await storage.getUser(message.userId);
      if (!user) {
        return res.status(404).json({ message: "Message author not found" });
      }

      // For non-authenticated requests, return a limited preview of the message
      // This prevents "Error loading message" for reply previews when not logged in
      if (!req.isAuthenticated()) {
        // Return a limited preview for security
        const previewMessage = {
          id: message.id,
          content: message.content,
          createdAt: message.createdAt,
          user: {
            id: user.id,
            username: user.username,
            displayName: user.displayName,
            avatarUrl: user.avatarUrl
          }
        };
        
        console.log(`Limited message ${messageId} preview returned for non-authenticated request`);
        return res.json(previewMessage);
      }

      // Full message data for authenticated users
      const messageWithUser = {
        ...message,
        user: {
          id: user.id,
          username: user.username,
          displayName: user.displayName,
          status: user.status,
          statusMessage: user.statusMessage,
          avatarUrl: user.avatarUrl
        }
      };

      // Log successful message fetch for debugging
      console.log(`Full message ${messageId} fetched successfully for user ${req.user!.id}`);
      
      res.json(messageWithUser);
    } catch (error) {
      console.error("Error getting message:", error);
      res.status(500).json({ message: "Failed to get message" });
    }
  });
  
  // Message reactions endpoints
  app.post("/api/messages/:id/reactions", isAuthenticated, async (req, res) => {
    try {
      const messageId = parseInt(req.params.id);
      const userId = req.user!.id;
      const { emoji } = req.body;
      
      if (!emoji || typeof emoji !== 'string') {
        return res.status(400).json({ message: "Emoji is required" });
      }
      
      const reaction = await storage.addReaction(messageId, userId, emoji);
      res.status(201).json(reaction);
    } catch (error) {
      console.error("Error adding reaction:", error);
      res.status(500).json({ message: "Failed to add reaction" });
    }
  });
  
  app.delete("/api/messages/:id/reactions/:emoji", isAuthenticated, async (req, res) => {
    try {
      const messageId = parseInt(req.params.id);
      const userId = req.user!.id;
      const emoji = decodeURIComponent(req.params.emoji);
      
      console.log(`Removing reaction: messageId=${messageId}, userId=${userId}, emoji=${emoji}`);
      
      // Get the message to verify it exists and user has access
      const message = await storage.getMessage(messageId);
      if (!message) {
        return res.status(404).json({ message: "Message not found" });
      }
      
      // Remove the reaction
      await storage.removeReaction(messageId, userId, emoji);
      
      // Log successful removal for debugging
      console.log(`Successfully removed reaction: messageId=${messageId}, userId=${userId}, emoji=${emoji}`);
      
      // Send success response
      res.sendStatus(200);
      
    } catch (error) {
      console.error("Error removing reaction:", error);
      res.status(500).json({ message: "Failed to remove reaction" });
    }
  });
  
  app.get("/api/messages/:id/reactions", isAuthenticated, async (req, res) => {
    try {
      const messageId = parseInt(req.params.id);
      
      const reactions = await storage.getMessageReactions(messageId);
      res.json(reactions);
    } catch (error) {
      console.error("Error getting reactions:", error);
      res.status(500).json({ message: "Failed to get reactions" });
    }
  });
  
  // This endpoint was a duplicate and has been merged with the previous one above
  
  // New API endpoints for message replies
  app.post("/api/rooms/:roomId/messages", isAuthenticated, async (req, res) => {
    try {
      const roomId = parseInt(req.params.roomId);
      const userId = req.user!.id;
      const { content, attachmentId, replyToId } = req.body;
      
      if ((!content || content.trim() === '') && !attachmentId) {
        return res.status(400).json({ message: "Message content or attachment is required" });
      }
      
      const isUserInRoom = await storage.isUserInRoom(userId, roomId);
      if (!isUserInRoom) {
        return res.status(403).json({ message: "You are not a member of this room" });
      }
      
      // Create the message with optional replyToId
      const message = await storage.createMessage({
        roomId,
        userId,
        content: content || '',
        attachmentId,
        replyToId: replyToId ? parseInt(replyToId) : undefined
      });
      
      res.status(201).json(message);
    } catch (error) {
      console.error("Error creating message with reply:", error);
      res.status(500).json({ message: "Failed to create message" });
    }
  });

  // User profile endpoints
  app.patch("/api/user/profile", isAuthenticated, async (req, res) => {
    try {
      const userId = req.user!.id;
      const { displayName, status, statusMessage, aboutMe, theme, profileAccentColor, friendsListPublic } = req.body;
      
      if (!displayName || typeof displayName !== 'string') {
        return res.status(400).json({ message: "Display name is required" });
      }
      
      if (profileAccentColor !== undefined && (typeof profileAccentColor !== "string" || !/^#[0-9A-Fa-f]{6}$/.test(profileAccentColor))) {
        return res.status(400).json({ message: "Profile accent color must be a six-digit hex color." });
      }

      // Update user profile
      const user = await storage.updateUserProfile(userId, {
        displayName,
        status,
        statusMessage,
        aboutMe,
        theme,
        profileAccentColor,
        friendsListPublic
      });
      
      res.json(user);
    } catch (error) {
      console.error("Error updating user profile:", error);
      res.status(500).json({ message: "Failed to update profile" });
    }
  });
  
  app.patch("/api/user/avatar", isAuthenticated, async (req, res) => {
    try {
      const userId = req.user!.id;
      const { avatarUrl } = req.body;
      
      if (!avatarUrl || typeof avatarUrl !== 'string') {
        return res.status(400).json({ message: "Avatar URL is required" });
      }
      
      // Update user avatar
      const user = await storage.updateUserAvatar(userId, avatarUrl);
      res.json(user);
    } catch (error) {
      console.error("Error updating user avatar:", error);
      res.status(500).json({ message: "Failed to update avatar" });
    }
  });

  // User status and theme endpoints
  app.patch("/api/user/status", isAuthenticated, async (req, res) => {
    try {
      const userId = req.user!.id;
      const { status, statusMessage } = req.body;
      
      // Update user status
      const user = await storage.updateUserStatus(userId, status, statusMessage);
      res.json(user);
    } catch (error) {
      console.error("Error updating user status:", error);
      res.status(500).json({ message: "Failed to update status" });
    }
  });

  app.patch("/api/user/theme", isAuthenticated, async (req, res) => {
    try {
      const userId = req.user!.id;
      const { theme } = req.body;
      
      // Update user theme
      const user = await storage.updateUserTheme(userId, theme);
      res.json(user);
    } catch (error) {
      console.error("Error updating user theme:", error);
      res.status(500).json({ message: "Failed to update theme" });
    }
  });
  
  // Get all users endpoint
  app.get("/api/users", isAuthenticated, async (req, res) => {
    try {
      // Get all users except the current user
      const users = await storage.getUsers(req.user!.id);
      res.json(users);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });
  
  // User search endpoint for finding friends
  app.get("/api/users/search", isAuthenticated, async (req, res) => {
    try {
      const query = req.query.query as string;
      
      if (!query || query.length < 2) {
        return res.status(400).json({ message: "Search query must be at least 2 characters long" });
      }
      
      // Get all users except the current user
      const allUsers = await storage.getUsers(req.user!.id);
      
      // Filter users based on the search query (username or display name)
      const filteredUsers = allUsers.filter(user => 
        user.username.toLowerCase().includes(query.toLowerCase()) || 
        user.displayName.toLowerCase().includes(query.toLowerCase())
      );
      
      // Return a limited number of results
      const results = filteredUsers.slice(0, 10);
      
      res.json(results);
    } catch (error) {
      console.error("Error searching users:", error);
      res.status(500).json({ message: "Failed to search users" });
    }
  });

  // Get user by ID - must be after other specific routes that start with /api/users/
  app.get("/api/users/:id", isAuthenticated, async (req, res) => {
    try {
      const userId = parseInt(req.params.id);
      if (isNaN(userId)) {
        return res.status(400).json({ message: "Invalid user ID" });
      }
      
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      // Don't return the password
      const { password, ...userWithoutPassword } = user;
      const friendships = await storage.getFriends(userId);
      const acceptedFriends = friendships.filter((item: any) => item.status === "accepted");
      const canSeeFriends = userId === req.user!.id || user.friendsListPublic !== false;
      const badges = [
        { id: "member", name: "Member", description: "Joined ChatConnect." },
        ...(acceptedFriends.length >= 1 ? [{ id: "first-friend", name: "First Friend", description: "Made your first friend." }] : []),
        ...(acceptedFriends.length >= 5 ? [{ id: "social-circle", name: "Social Circle", description: "Reached five friends." }] : []),
        ...(Boolean(user.aboutMe && user.avatarUrl) ? [{ id: "profile-complete", name: "Profile Builder", description: "Added an avatar and About Me." }] : [])
      ];
      res.json({
        ...userWithoutPassword,
        badges,
        friends: canSeeFriends ? acceptedFriends.map((item: any) => item.friend) : null,
        friendsHidden: !canSeeFriends
      });
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // File upload endpoints with file system storage
  
  // Create uploads directory if it doesn't exist
  const uploadDir = path.join(process.cwd(), 'uploads');
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }

  // Configure multer storage
  const multerStorage = multer.diskStorage({
    destination: function (req: Express.Request, file: Express.Multer.File, cb: Function) {
      cb(null, uploadDir);
    },
    filename: function (req: Express.Request, file: Express.Multer.File, cb: Function) {
      const uniqueFilename = `${uuidv4()}-${file.originalname}`;
      cb(null, uniqueFilename);
    }
  });

  const upload = multer({ 
    storage: multerStorage,
    // No file size limit 
    fileFilter: (req: Express.Request, file: Express.Multer.File, cb: Function) => {
      // Accept images, videos, PDFs, and text files
      const fileTypes = /jpeg|jpg|png|gif|webp|mp4|webm|pdf|txt/;
      const mimeType = fileTypes.test(file.mimetype);
      const extname = fileTypes.test(path.extname(file.originalname).toLowerCase());

      if (mimeType && extname) {
        return cb(null, true);
      }
      cb(new Error('Unsupported file format. Please upload an image, video, PDF, or text file.'));
    }
  });

  app.post("/api/attachments", isAuthenticated, upload.single('file'), async (req: any, res) => {
    try {
      console.log("File upload request received", {
        body: req.body,
        file: req.file,
        user: req.user?.id
      });
      
      if (!req.file) {
        console.log("No file in upload request");
        return res.status(400).json({ message: "No file uploaded" });
      }

      const fileUrl = `/uploads/${req.file.filename}`;
      console.log("File stored at:", fileUrl);
      
      // Save file metadata to database
      const attachment = await storage.createAttachment({
        fileName: req.file.originalname,
        fileType: req.file.mimetype,
        fileSize: req.file.size,
        fileUrl: fileUrl,
        createdBy: req.user!.id
      });
      
      console.log("Attachment created in database:", attachment);
      
      res.status(201).json(attachment);
    } catch (error) {
      console.error("Error uploading file:", error);
      res.status(500).json({ message: "Failed to upload file" });
    }
  });

  // Serve static files from uploads directory without authentication
  // This allows images to be loaded directly in <img> tags
  app.use('/uploads', express.static(uploadDir));

  return httpServer;
}
