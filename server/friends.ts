import { Express } from "express";
import { storage } from "./storage";
import { FRIEND_STATUS } from "@shared/schema";

export function setupFriendsRoutes(app: Express) {
  // Get all friends and friend requests
  app.get("/api/friends", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    try {
      const userId = req.user!.id;
      const friends = await storage.getFriends(userId);
      res.json(friends);
    } catch (error) {
      console.error("Error fetching friends:", error);
      res.status(500).json({ message: "Failed to get friends" });
    }
  });

  // Send a friend request
  app.post("/api/friends/request", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    try {
      const userId = req.user!.id;
      const { friendId } = req.body;

      if (userId === friendId) {
        return res.status(400).json({ message: "Cannot send friend request to yourself" });
      }

      // Check if this user exists
      const friend = await storage.getUser(friendId);
      if (!friend) {
        return res.status(404).json({ message: "User not found" });
      }

      // Check if there's already a friend request or existing friendship
      const existingFriendship = await storage.getFriendship(userId, friendId);
      if (existingFriendship) {
        if (existingFriendship.status === FRIEND_STATUS.ACCEPTED) {
          return res.status(400).json({ message: "Already friends" });
        } else if (existingFriendship.status === FRIEND_STATUS.PENDING) {
          return res.status(400).json({ message: "Friend request already sent" });
        } else if (existingFriendship.status === FRIEND_STATUS.BLOCKED) {
          return res.status(400).json({ message: "Cannot send friend request" });
        }
      }

      // Check if there's a reverse friend request (the other user already sent a request)
      const reverseRequest = await storage.getFriendship(friendId, userId);
      if (reverseRequest && reverseRequest.status === FRIEND_STATUS.PENDING) {
        // Auto-accept if the other user already sent a request
        const updatedFriendship = await storage.updateFriendship(friendId, userId, FRIEND_STATUS.ACCEPTED);
        return res.status(200).json({ 
          message: "Friend request accepted automatically", 
          friendship: updatedFriendship 
        });
      }

      // Create a new friend request
      const friendRequest = await storage.createFriendship({
        userId,
        friendId,
        status: FRIEND_STATUS.PENDING
      });

      res.status(201).json(friendRequest);
    } catch (error) {
      console.error("Error sending friend request:", error);
      res.status(500).json({ message: "Failed to send friend request" });
    }
  });

  // Accept a friend request
  app.post("/api/friends/accept", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    try {
      const userId = req.user!.id;
      const { friendId } = req.body;

      // Check if there's a pending friend request
      const friendRequest = await storage.getFriendship(friendId, userId);
      if (!friendRequest) {
        return res.status(404).json({ message: "Friend request not found" });
      }

      if (friendRequest.status !== FRIEND_STATUS.PENDING) {
        return res.status(400).json({ message: "Friend request is not pending" });
      }

      // Accept the friend request
      const friendship = await storage.updateFriendship(friendId, userId, FRIEND_STATUS.ACCEPTED);
      res.json(friendship);
    } catch (error) {
      console.error("Error accepting friend request:", error);
      res.status(500).json({ message: "Failed to accept friend request" });
    }
  });

  // Decline a friend request
  app.post("/api/friends/decline", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    try {
      const userId = req.user!.id;
      const { friendId } = req.body;

      // Check if there's a pending friend request
      const friendRequest = await storage.getFriendship(friendId, userId);
      if (!friendRequest) {
        return res.status(404).json({ message: "Friend request not found" });
      }

      if (friendRequest.status !== FRIEND_STATUS.PENDING) {
        return res.status(400).json({ message: "Friend request is not pending" });
      }

      // Decline the friend request
      await storage.updateFriendship(friendId, userId, FRIEND_STATUS.DECLINED);
      res.json({ message: "Friend request declined" });
    } catch (error) {
      console.error("Error declining friend request:", error);
      res.status(500).json({ message: "Failed to decline friend request" });
    }
  });

  // Remove a friend
  app.delete("/api/friends/:friendId", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    try {
      const userId = req.user!.id;
      const friendId = parseInt(req.params.friendId);

      // Check if they are actually friends
      const friendship1 = await storage.getFriendship(userId, friendId);
      const friendship2 = await storage.getFriendship(friendId, userId);

      if ((!friendship1 || friendship1.status !== FRIEND_STATUS.ACCEPTED) && 
          (!friendship2 || friendship2.status !== FRIEND_STATUS.ACCEPTED)) {
        return res.status(400).json({ message: "Not friends with this user" });
      }

      // Remove the friendship in both directions
      if (friendship1) {
        await storage.deleteFriendship(userId, friendId);
      }
      if (friendship2) {
        await storage.deleteFriendship(friendId, userId);
      }

      res.json({ message: "Friend removed" });
    } catch (error) {
      console.error("Error removing friend:", error);
      res.status(500).json({ message: "Failed to remove friend" });
    }
  });

  // Block a user
  app.post("/api/friends/block", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    try {
      const userId = req.user!.id;
      const { friendId } = req.body;

      // Delete any existing friendship in both directions
      const friendship1 = await storage.getFriendship(userId, friendId);
      const friendship2 = await storage.getFriendship(friendId, userId);

      if (friendship1) {
        await storage.deleteFriendship(userId, friendId);
      }
      if (friendship2) {
        await storage.deleteFriendship(friendId, userId);
      }

      // Create a block relationship
      const block = await storage.createFriendship({
        userId,
        friendId,
        status: FRIEND_STATUS.BLOCKED
      });

      res.json(block);
    } catch (error) {
      console.error("Error blocking user:", error);
      res.status(500).json({ message: "Failed to block user" });
    }
  });

  // Unblock a user
  app.post("/api/friends/unblock", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    try {
      const userId = req.user!.id;
      const { friendId } = req.body;

      // Check if the user is blocked
      const block = await storage.getFriendship(userId, friendId);
      if (!block || block.status !== FRIEND_STATUS.BLOCKED) {
        return res.status(400).json({ message: "User is not blocked" });
      }

      // Remove the block
      await storage.deleteFriendship(userId, friendId);
      res.json({ message: "User unblocked" });
    } catch (error) {
      console.error("Error unblocking user:", error);
      res.status(500).json({ message: "Failed to unblock user" });
    }
  });
}