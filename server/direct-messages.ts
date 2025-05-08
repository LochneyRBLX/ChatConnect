import { Express } from "express";
import { storage } from "./storage";
import { insertDirectMessageSchema } from "@shared/schema";
import { ZodError } from "zod";
import { fromZodError } from "zod-validation-error";

export function setupDirectMessagesRoutes(app: Express) {
  // Middleware to check if user is authenticated
  const isAuthenticated = (req: any, res: any, next: any) => {
    if (req.isAuthenticated()) {
      return next();
    }
    res.status(401).json({ message: "Unauthorized" });
  };

  // Get all user conversations (chats)
  app.get("/api/direct-messages/conversations", isAuthenticated, async (req, res) => {
    try {
      const conversations = await storage.getUserConversations(req.user!.id);
      res.json(conversations);
    } catch (error) {
      console.error("Error fetching conversations:", error);
      res.status(500).json({ message: "Failed to fetch conversations" });
    }
  });

  // Get direct messages between current user and another user
  app.get("/api/messages/direct/:userId", isAuthenticated, async (req, res) => {
    try {
      const otherUserId = parseInt(req.params.userId);
      if (isNaN(otherUserId)) {
        return res.status(400).json({ message: "Invalid user ID" });
      }

      const currentUserId = req.user!.id;
      
      // Verify that the other user exists
      const otherUser = await storage.getUser(otherUserId);
      if (!otherUser) {
        return res.status(404).json({ message: "User not found" });
      }
      
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 50;
      const messages = await storage.getDirectMessages(currentUserId, otherUserId, limit);
      
      res.json(messages);
    } catch (error) {
      console.error("Error fetching direct messages:", error);
      res.status(500).json({ message: "Failed to fetch direct messages" });
    }
  });

  // Start a direct message conversation with another user
  app.post("/api/direct-messages/start", isAuthenticated, async (req, res) => {
    try {
      const { receiverId } = req.body;
      
      if (!receiverId || typeof receiverId !== 'number') {
        return res.status(400).json({ message: "Recipient ID is required" });
      }
      
      // Verify that the receiver exists
      const receiver = await storage.getUser(receiverId);
      if (!receiver) {
        return res.status(404).json({ message: "Recipient not found" });
      }
      
      // Return the user ID to navigate to
      res.json({ userId: receiverId });
    } catch (error) {
      console.error("Error starting direct message:", error);
      res.status(500).json({ message: "Failed to start conversation" });
    }
  });

  // Send a direct message to another user
  app.post("/api/messages/direct", isAuthenticated, async (req, res) => {
    try {
      const messageData = insertDirectMessageSchema.parse({
        ...req.body,
        senderId: req.user!.id,
        isRead: false,
      });
      
      // Verify that the receiver exists
      const receiver = await storage.getUser(messageData.receiverId);
      if (!receiver) {
        return res.status(404).json({ message: "Recipient not found" });
      }
      
      const message = await storage.createDirectMessage(messageData);
      res.status(201).json(message);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      console.error("Error creating direct message:", error);
      res.status(500).json({ message: "Failed to send message" });
    }
  });

  // Mark a direct message as read
  app.patch("/api/messages/direct/:id/read", isAuthenticated, async (req, res) => {
    try {
      const messageId = parseInt(req.params.id);
      if (isNaN(messageId)) {
        return res.status(400).json({ message: "Invalid message ID" });
      }
      
      // Get the message
      const message = await storage.getDirectMessage(messageId);
      if (!message) {
        return res.status(404).json({ message: "Message not found" });
      }
      
      // Verify that the current user is the receiver
      if (message.receiverId !== req.user!.id) {
        return res.status(403).json({ message: "You can only mark messages sent to you as read" });
      }
      
      // If it's already read, just return the message
      if (message.isRead) {
        return res.json(message);
      }
      
      // Mark the message as read
      const updatedMessage = await storage.markDirectMessageAsRead(messageId);
      res.json(updatedMessage);
    } catch (error) {
      console.error("Error marking message as read:", error);
      res.status(500).json({ message: "Failed to mark message as read" });
    }
  });

  // Edit a direct message
  app.patch("/api/messages/direct/:id", isAuthenticated, async (req, res) => {
    try {
      const messageId = parseInt(req.params.id);
      const { content } = req.body;
      
      if (!content || typeof content !== 'string') {
        return res.status(400).json({ message: "Content is required" });
      }
      
      const message = await storage.getDirectMessage(messageId);
      if (!message) {
        return res.status(404).json({ message: "Message not found" });
      }
      
      // Check if the user is the message sender
      if (message.senderId !== req.user!.id) {
        return res.status(403).json({ message: "You can only edit your own messages" });
      }
      
      const updatedMessage = await storage.updateDirectMessage(messageId, { content });
      res.json(updatedMessage);
    } catch (error) {
      console.error("Error updating direct message:", error);
      res.status(500).json({ message: "Failed to update message" });
    }
  });
  
  // Delete a direct message
  app.delete("/api/messages/direct/:id", isAuthenticated, async (req, res) => {
    try {
      const messageId = parseInt(req.params.id);
      
      const message = await storage.getDirectMessage(messageId);
      if (!message) {
        return res.status(404).json({ message: "Message not found" });
      }
      
      // Check if the user is the message sender
      if (message.senderId !== req.user!.id) {
        return res.status(403).json({ message: "You can only delete your own messages" });
      }
      
      await storage.deleteDirectMessage(messageId);
      res.sendStatus(200);
    } catch (error) {
      console.error("Error deleting direct message:", error);
      res.status(500).json({ message: "Failed to delete message" });
    }
  });
}