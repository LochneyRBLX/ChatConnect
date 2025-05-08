import { storage } from "./storage";
import type { Express } from "express";
import { z } from "zod";
import { insertDirectMessageSchema } from "@shared/schema";

const sendMessageSchema = insertDirectMessageSchema.extend({
  receiverId: z.number().int().positive()
});

export function setupDirectMessagesRoutes(app: Express) {
  // Send a direct message
  app.post("/api/direct-messages", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    try {
      const data = sendMessageSchema.parse(req.body);
      
      // Create the message with the current user as sender
      const message = await storage.createDirectMessage({
        ...data,
        senderId: req.user.id
      });
      
      // Get the full message with sender info
      const fullMessage = await storage.getDirectMessage(message.id);
      
      res.status(201).json(fullMessage);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      res.status(500).json({ error: "Failed to send message" });
    }
  });

  // Get conversations for the authenticated user
  app.get("/api/direct-messages/conversations", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    
    try {
      const conversations = await storage.getUserConversations(req.user.id);
      res.status(200).json(conversations);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch conversations" });
    }
  });

  // Get messages between the current user and another user
  app.get("/api/direct-messages/:userId", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    
    try {
      const otherUserId = parseInt(req.params.userId);
      if (isNaN(otherUserId)) {
        return res.status(400).json({ error: "Invalid user ID" });
      }
      
      const messages = await storage.getDirectMessages(req.user.id, otherUserId);
      
      // Mark all messages from the other user as read
      for (const message of messages) {
        if (message.senderId === otherUserId && !message.isRead) {
          await storage.markDirectMessageAsRead(message.id);
        }
      }
      
      res.status(200).json(messages);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch messages" });
    }
  });

  // Mark a message as read
  app.patch("/api/direct-messages/:messageId/read", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    
    try {
      const messageId = parseInt(req.params.messageId);
      if (isNaN(messageId)) {
        return res.status(400).json({ error: "Invalid message ID" });
      }
      
      const message = await storage.getDirectMessage(messageId);
      if (!message) {
        return res.status(404).json({ error: "Message not found" });
      }
      
      // Only the receiver can mark a message as read
      if (message.receiverId !== req.user.id) {
        return res.status(403).json({ error: "Forbidden" });
      }
      
      const updatedMessage = await storage.markDirectMessageAsRead(messageId);
      res.status(200).json(updatedMessage);
    } catch (error) {
      res.status(500).json({ error: "Failed to mark message as read" });
    }
  });

  // Update a direct message's content
  app.patch("/api/direct-messages/:messageId", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    
    try {
      const messageId = parseInt(req.params.messageId);
      if (isNaN(messageId)) {
        return res.status(400).json({ error: "Invalid message ID" });
      }
      
      const { content } = req.body;
      if (!content || typeof content !== 'string') {
        return res.status(400).json({ error: "Invalid content" });
      }
      
      const message = await storage.getDirectMessage(messageId);
      if (!message) {
        return res.status(404).json({ error: "Message not found" });
      }
      
      // Only the sender can edit a message
      if (message.senderId !== req.user.id) {
        return res.status(403).json({ error: "Forbidden" });
      }
      
      const updatedMessage = await storage.updateDirectMessage(messageId, { content });
      res.status(200).json(updatedMessage);
    } catch (error) {
      res.status(500).json({ error: "Failed to update message" });
    }
  });

  // Delete a direct message
  app.delete("/api/direct-messages/:messageId", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    
    try {
      const messageId = parseInt(req.params.messageId);
      if (isNaN(messageId)) {
        return res.status(400).json({ error: "Invalid message ID" });
      }
      
      const message = await storage.getDirectMessage(messageId);
      if (!message) {
        return res.status(404).json({ error: "Message not found" });
      }
      
      // Only the sender can delete a message
      if (message.senderId !== req.user.id) {
        return res.status(403).json({ error: "Forbidden" });
      }
      
      await storage.deleteDirectMessage(messageId);
      res.status(204).end();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete message" });
    }
  });
}