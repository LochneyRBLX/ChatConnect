import { Express } from 'express';
import { storage } from './storage';
import { FRIEND_STATUS } from '@shared/schema';

// Middleware to ensure user is authenticated
function isAuthenticated(req: any, res: any, next: any) {
  if (req.isAuthenticated()) {
    return next();
  }
  res.status(401).json({ message: "Unauthorized" });
}

export function setupFriendsRoutes(app: Express) {
  // Get all friends (accepted and pending)
  app.get('/api/friends', isAuthenticated, async (req, res) => {
    try {
      const userId = req.user!.id;
      const friends = await storage.getFriends(userId);
      res.json(friends);
    } catch (error) {
      console.error("Error getting friends:", error);
      res.status(500).json({ message: "Failed to get friends" });
    }
  });

  // Send a friend request
  app.post('/api/friends/request', isAuthenticated, async (req, res) => {
    try {
      const { friendId } = req.body;
      const userId = req.user!.id;

      if (userId === friendId) {
        return res.status(400).json({ message: "You cannot add yourself as a friend" });
      }

      // Check if this friendship already exists
      const existingFriendship = await storage.getFriendship(userId, friendId);
      if (existingFriendship) {
        return res.status(400).json({ message: "Friend request already exists" });
      }

      // Create new friendship with pending status
      const friendship = await storage.createFriendship({
        userId: userId,
        friendId: friendId,
        status: FRIEND_STATUS.PENDING
      });

      res.status(201).json(friendship);
    } catch (error) {
      console.error("Error sending friend request:", error);
      res.status(500).json({ message: "Failed to send friend request" });
    }
  });

  // Accept a friend request
  app.post('/api/friends/accept', isAuthenticated, async (req, res) => {
    try {
      const { friendId } = req.body;
      const userId = req.user!.id;

      // Check if this friendship exists and is pending
      const existingFriendship = await storage.getFriendship(friendId, userId);
      if (!existingFriendship) {
        return res.status(404).json({ message: "Friend request not found" });
      }

      if (existingFriendship.status !== FRIEND_STATUS.PENDING) {
        return res.status(400).json({ message: "This friendship is not pending" });
      }

      // Update friendship to accepted
      const updatedFriendship = await storage.updateFriendship(friendId, userId, FRIEND_STATUS.ACCEPTED);
      res.json(updatedFriendship);
    } catch (error) {
      console.error("Error accepting friend request:", error);
      res.status(500).json({ message: "Failed to accept friend request" });
    }
  });

  // Decline/cancel a friend request
  app.post('/api/friends/decline', isAuthenticated, async (req, res) => {
    try {
      const { friendId } = req.body;
      const userId = req.user!.id;

      // Check if an incoming request exists
      const incomingRequest = await storage.getFriendship(friendId, userId);
      if (incomingRequest) {
        await storage.deleteFriendship(friendId, userId);
        return res.json({ success: true });
      }

      // Check if an outgoing request exists
      const outgoingRequest = await storage.getFriendship(userId, friendId);
      if (outgoingRequest) {
        await storage.deleteFriendship(userId, friendId);
        return res.json({ success: true });
      }

      return res.status(404).json({ message: "Friend request not found" });
    } catch (error) {
      console.error("Error declining friend request:", error);
      res.status(500).json({ message: "Failed to decline friend request" });
    }
  });

  // Remove a friend
  app.delete('/api/friends/:friendId', isAuthenticated, async (req, res) => {
    try {
      const friendId = parseInt(req.params.friendId);
      const userId = req.user!.id;

      // Check if friendship exists as user -> friend
      const friendship1 = await storage.getFriendship(userId, friendId);
      if (friendship1 && friendship1.status === FRIEND_STATUS.ACCEPTED) {
        await storage.deleteFriendship(userId, friendId);
        return res.json({ success: true });
      }

      // Check if friendship exists as friend -> user
      const friendship2 = await storage.getFriendship(friendId, userId);
      if (friendship2 && friendship2.status === FRIEND_STATUS.ACCEPTED) {
        await storage.deleteFriendship(friendId, userId);
        return res.json({ success: true });
      }

      return res.status(404).json({ message: "Friendship not found" });
    } catch (error) {
      console.error("Error removing friend:", error);
      res.status(500).json({ message: "Failed to remove friend" });
    }
  });
}