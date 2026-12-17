import { 
  messages, rooms, roomMembers, messageReactions, users, attachments, directMessages, friends,
  type User, type InsertUser, 
  type Room, type InsertRoom, 
  type RoomMember, type InsertRoomMember, 
  type Message, type InsertMessage, 
  type MessageReaction, type InsertMessageReaction, type MessageReactionWithUser,
  type RoomWithDetails, type MessageWithUser, type ActiveRoomMember,
  type Attachment, type InsertAttachment,
  type DirectMessage, type InsertDirectMessage, type DirectMessageWithUser, type DirectConversation,
  type Friend, type InsertFriend, type FriendWithUser, type FriendStatus,
  USER_STATUS, FRIEND_STATUS, type UserStatus, type ThemeOption
} from "@shared/schema";
import { randomBytes } from "crypto";
import { db, pool } from "./db";
import { eq, and, or, desc, asc, sql, isNull, count, ne } from "drizzle-orm";
import session from "express-session";
import memorystore from "memorystore";
import pg from "connect-pg-simple";

const MemoryStore = memorystore(session);
const PostgresSessionStore = pg(session);

export interface IStorage {
  // User operations
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUsers(excludeUserId?: number): Promise<User[]>;
  createUser(user: InsertUser): Promise<User>;
  updateUserProfile(userId: number, profile: {
    displayName: string;
    status?: UserStatus;
    statusMessage?: string;
    aboutMe?: string;
    theme?: ThemeOption;
    profileAccentColor?: string;
    friendsListPublic?: boolean;
  }): Promise<User>;
  updateUserAvatar(userId: number, avatarUrl: string): Promise<User>;
  updateUserStatus(userId: number, status?: UserStatus, statusMessage?: string): Promise<User>;
  updateUserTheme(userId: number, theme: ThemeOption): Promise<User>;
  
  // Friend operations
  createFriendship(data: InsertFriend): Promise<Friend>;
  getFriendship(userId: number, friendId: number): Promise<Friend | undefined>;
  updateFriendship(userId: number, friendId: number, status: FriendStatus): Promise<Friend>;
  deleteFriendship(userId: number, friendId: number): Promise<void>;
  getFriends(userId: number): Promise<FriendWithUser[]>;
  
  // Room operations
  createRoom(room: InsertRoom): Promise<Room>;
  getRoomById(id: number): Promise<Room | undefined>;
  getRoomByInviteCode(inviteCode: string): Promise<Room | undefined>;
  getRoomsForUser(userId: number): Promise<RoomWithDetails[]>;
  getAllRooms(): Promise<Room[]>;
  
  // Room member operations
  addUserToRoom(member: InsertRoomMember): Promise<RoomMember>;
  isUserInRoom(userId: number, roomId: number): Promise<boolean>;
  updateUserActiveStatus(userId: number, roomId: number, isActive: boolean): Promise<void>;
  getActiveRoomMembers(roomId: number): Promise<ActiveRoomMember[]>;
  getAllRoomMembers(roomId: number): Promise<ActiveRoomMember[]>;
  updateRoomMember(roomId: number, userId: number, updates: {
    isModerator?: boolean;
    isBanned?: boolean;
    isOwner?: boolean;
  }): Promise<RoomMember>;
  removeUserFromRoom(roomId: number, userId: number): Promise<void>;
  
  // Message operations
  createMessage(message: InsertMessage): Promise<Message>;
  getMessage(messageId: number): Promise<Message | undefined>;
  updateMessage(messageId: number, updates: {content: string}): Promise<Message>;
  deleteMessage(messageId: number): Promise<void>;
  getRoomMessages(roomId: number, limit?: number): Promise<MessageWithUser[]>;
  
  // Direct Message operations
  createDirectMessage(message: InsertDirectMessage): Promise<DirectMessage>;
  getDirectMessage(messageId: number): Promise<DirectMessage | undefined>;
  updateDirectMessage(messageId: number, updates: {content: string}): Promise<DirectMessage>;
  deleteDirectMessage(messageId: number): Promise<void>;
  markDirectMessageAsRead(messageId: number): Promise<DirectMessage>;
  getDirectMessages(userId1: number, userId2: number, limit?: number): Promise<DirectMessageWithUser[]>;
  getUserConversations(userId: number): Promise<DirectConversation[]>;
  
  // Message Reaction operations
  addReaction(messageId: number, userId: number, emoji: string): Promise<MessageReaction>;
  removeReaction(messageId: number, userId: number, emoji: string): Promise<void>;
  getMessageReactions(messageId: number): Promise<MessageReactionWithUser[]>;
  
  // Attachment operations
  createAttachment(attachment: InsertAttachment): Promise<Attachment>;
  getAttachment(attachmentId: number): Promise<Attachment | undefined>;
  
  // Other operations
  generateInviteCode(): string;

  // Session store for authentication
  sessionStore: any;
}

export class MemStorage implements IStorage {
  async getAllRooms(): Promise<Room[]> {
    return Array.from(this.rooms.values());
  }

  private users: Map<number, User>;
  private rooms: Map<number, Room>;
  private roomMembers: Map<number, RoomMember>;
  private messages: Map<number, Message>;
  private directMessages: Map<number, DirectMessage>;
  private messageReactions: Map<number, MessageReaction>;
  private attachments: Map<number, Attachment>;
  private nextUserId: number;
  private nextRoomId: number;
  private nextRoomMemberId: number;
  private nextMessageId: number;
  private nextDirectMessageId: number;
  private nextReactionId: number;
  private nextAttachmentId: number;
  sessionStore: any;

  private friends: Map<number, Friend>;
  private nextFriendId: number;
  
  constructor() {
    this.users = new Map();
    this.rooms = new Map();
    this.roomMembers = new Map();
    this.messages = new Map();
    this.directMessages = new Map();
    this.messageReactions = new Map();
    this.attachments = new Map();
    this.friends = new Map();
    this.nextUserId = 1;
    this.nextRoomId = 1;
    this.nextRoomMemberId = 1;
    this.nextMessageId = 1;
    this.nextDirectMessageId = 1;
    this.nextReactionId = 1;
    this.nextAttachmentId = 1;
    this.nextFriendId = 1;
    this.sessionStore = new MemoryStore({
      checkPeriod: 86400000 // prune expired entries every 24h
    });
  }

  // User operations
  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username.toLowerCase() === username.toLowerCase()
    );
  }
  
  async getUsers(excludeUserId?: number): Promise<User[]> {
    let users = Array.from(this.users.values());
    
    if (excludeUserId !== undefined) {
      users = users.filter(user => user.id !== excludeUserId);
    }
    
    return users;
  }
  
  async updateUserProfile(userId: number, profile: {
    displayName: string;
    status?: UserStatus;
    statusMessage?: string;
    theme?: ThemeOption;
    aboutMe?: string;
    profileAccentColor?: string;
    friendsListPublic?: boolean;
  }): Promise<User> {
    const user = this.users.get(userId);
    if (!user) {
      throw new Error('User not found');
    }
    
    const updatedUser: User = {
      ...user,
      displayName: profile.displayName,
      status: profile.status !== undefined ? profile.status : user.status,
      statusMessage: profile.statusMessage !== undefined ? profile.statusMessage : user.statusMessage,
      aboutMe: profile.aboutMe !== undefined ? profile.aboutMe : user.aboutMe,
      theme: profile.theme !== undefined ? profile.theme : user.theme,
      profileAccentColor: profile.profileAccentColor !== undefined ? profile.profileAccentColor : user.profileAccentColor,
      friendsListPublic: profile.friendsListPublic !== undefined ? profile.friendsListPublic : user.friendsListPublic,
      lastActiveAt: new Date()
    };
    
    this.users.set(userId, updatedUser);
    return updatedUser;
  }
  
  async updateUserAvatar(userId: number, avatarUrl: string): Promise<User> {
    const user = this.users.get(userId);
    if (!user) {
      throw new Error('User not found');
    }
    
    const updatedUser: User = {
      ...user,
      avatarUrl
    };
    
    this.users.set(userId, updatedUser);
    return updatedUser;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = this.nextUserId++;
    const createdAt = new Date();
    const user: User = { 
      ...insertUser, 
      id, 
      createdAt,
      status: insertUser.status || USER_STATUS.ONLINE,
      statusMessage: insertUser.statusMessage || null,
      aboutMe: insertUser.aboutMe || null,
      profileAccentColor: insertUser.profileAccentColor || "#337ab7",
      friendsListPublic: insertUser.friendsListPublic ?? true,
      lastActiveAt: new Date(),
      theme: insertUser.theme || 'dark',
      avatarUrl: insertUser.avatarUrl || null
    };
    this.users.set(id, user);
    return user;
  }
  
  async updateUserStatus(userId: number, status?: UserStatus, statusMessage?: string): Promise<User> {
    const user = this.users.get(userId);
    if (!user) {
      throw new Error('User not found');
    }
    
    const updatedUser: User = {
      ...user,
      status: status || user.status,
      statusMessage: statusMessage !== undefined ? statusMessage : user.statusMessage,
      lastActiveAt: new Date()
    };
    
    this.users.set(userId, updatedUser);
    return updatedUser;
  }
  
  async updateUserTheme(userId: number, theme: ThemeOption): Promise<User> {
    const user = this.users.get(userId);
    if (!user) {
      throw new Error('User not found');
    }
    
    const updatedUser: User = {
      ...user,
      theme
    };
    
    this.users.set(userId, updatedUser);
    return updatedUser;
  }
  
  // Friend operations
  async createFriendship(data: InsertFriend): Promise<Friend> {
    const id = this.nextFriendId++;
    const createdAt = new Date();
    const updatedAt = new Date();
    
    const friendship: Friend = {
      ...data,
      id,
      createdAt,
      updatedAt,
      status: data.status || FRIEND_STATUS.PENDING
    };
    
    this.friends.set(id, friendship);
    return friendship;
  }
  
  async getFriendship(userId: number, friendId: number): Promise<Friend | undefined> {
    return Array.from(this.friends.values()).find(
      friendship => friendship.userId === userId && friendship.friendId === friendId
    );
  }
  
  async updateFriendship(userId: number, friendId: number, status: FriendStatus): Promise<Friend> {
    const friendship = await this.getFriendship(userId, friendId);
    if (!friendship) {
      throw new Error('Friendship not found');
    }
    
    const updatedFriendship: Friend = {
      ...friendship,
      status,
      updatedAt: new Date()
    };
    
    this.friends.set(friendship.id, updatedFriendship);
    return updatedFriendship;
  }
  
  async deleteFriendship(userId: number, friendId: number): Promise<void> {
    const friendship = await this.getFriendship(userId, friendId);
    if (friendship) {
      this.friends.delete(friendship.id);
    }
  }
  
  async getFriends(userId: number): Promise<FriendWithUser[]> {
    // Get all friendships where this user is the requester
    const friendships1 = Array.from(this.friends.values()).filter(
      friendship => friendship.userId === userId && friendship.status === FRIEND_STATUS.ACCEPTED
    );
    
    // Get all friendships where this user is the recipient
    const friendships2 = Array.from(this.friends.values()).filter(
      friendship => friendship.friendId === userId && friendship.status === FRIEND_STATUS.ACCEPTED
    );
    
    // Get all pending friend requests to this user
    const pendingRequests = Array.from(this.friends.values()).filter(
      friendship => friendship.friendId === userId && friendship.status === FRIEND_STATUS.PENDING
    );
    
    // Transform to FriendWithUser type for accepted friendships (as requester)
    const friends1 = await Promise.all(friendships1.map(async (friendship) => {
      const friendUser = this.users.get(friendship.friendId);
      if (!friendUser) throw new Error('Friend user not found');
      
      return {
        ...friendship,
        friend: {
          id: friendUser.id,
          username: friendUser.username,
          displayName: friendUser.displayName,
          status: friendUser.status,
          statusMessage: friendUser.statusMessage,
          avatarUrl: friendUser.avatarUrl
        }
      };
    }));
    
    // Transform to FriendWithUser type for accepted friendships (as recipient)
    const friends2 = await Promise.all(friendships2.map(async (friendship) => {
      const friendUser = this.users.get(friendship.userId);
      if (!friendUser) throw new Error('Friend user not found');
      
      return {
        ...friendship,
        friend: {
          id: friendUser.id,
          username: friendUser.username,
          displayName: friendUser.displayName,
          status: friendUser.status,
          statusMessage: friendUser.statusMessage,
          avatarUrl: friendUser.avatarUrl
        }
      };
    }));
    
    // Transform to FriendWithUser type for pending requests
    const pending = await Promise.all(pendingRequests.map(async (friendship) => {
      const friendUser = this.users.get(friendship.userId);
      if (!friendUser) throw new Error('Friend user not found');
      
      return {
        ...friendship,
        friend: {
          id: friendUser.id,
          username: friendUser.username,
          displayName: friendUser.displayName,
          status: friendUser.status,
          statusMessage: friendUser.statusMessage,
          avatarUrl: friendUser.avatarUrl
        }
      };
    }));
    
    // Combine all friendship data
    return [...friends1, ...friends2, ...pending];
  }

  // Room operations
  async createRoom(insertRoom: InsertRoom): Promise<Room> {
    const id = this.nextRoomId++;
    const createdAt = new Date();
    const inviteCode = this.generateInviteCode();
    
    const room: Room = {
      ...insertRoom,
      id,
      createdAt,
      inviteCode,
      description: insertRoom.description ?? null,
      isPrivate: insertRoom.isPrivate ?? false
    };
    
    this.rooms.set(id, room);
    
    // Auto-add creator to room
    await this.addUserToRoom({
      roomId: id,
      userId: insertRoom.createdBy,
      isActive: true
    });
    
    // No longer creating system message for room creation
    
    return room;
  }

  async getRoomById(id: number): Promise<Room | undefined> {
    return this.rooms.get(id);
  }

  async getRoomByInviteCode(inviteCode: string): Promise<Room | undefined> {
    return Array.from(this.rooms.values()).find(
      (room) => room.inviteCode.toLowerCase() === inviteCode.toLowerCase()
    );
  }

  async getRoomsForUser(userId: number): Promise<RoomWithDetails[]> {
    const userRoomIds = Array.from(this.roomMembers.values())
      .filter(member => member.userId === userId && !member.isBanned)
      .map(member => member.roomId);
    
    return Promise.all(
      Array.from(this.rooms.values())
        .filter(room => userRoomIds.includes(room.id))
        .map(async room => {
          const memberCount = Array.from(this.roomMembers.values())
            .filter(member => member.roomId === room.id)
            .length;
          
          const roomMessages = Array.from(this.messages.values())
            .filter(message => message.roomId === room.id)
            .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
          
          let lastMessage = undefined;
          if (roomMessages.length > 0) {
            const lastMsg = roomMessages[0];
            const user = this.users.get(lastMsg.userId);
            lastMessage = {
              content: lastMsg.content,
              username: user?.displayName || "Unknown user",
              createdAt: lastMsg.createdAt
            };
          }
          
          // Count unread messages (this is simplistic; in a real app, you'd track read receipts)
          const unreadCount = 0; // Placeholder for demo
          
          return {
            ...room,
            memberCount,
            lastMessage,
            unreadCount
          };
        })
    );
  }

  // Room member operations
  async addUserToRoom(insertMember: InsertRoomMember): Promise<RoomMember> {
    // Check if user is already in the room
    const existing = Array.from(this.roomMembers.values()).find(
      member => member.roomId === insertMember.roomId && member.userId === insertMember.userId
    );
    
    if (existing) {
      // Update member data with new values
      existing.isActive = insertMember.isActive ?? existing.isActive;
      existing.isModerator = insertMember.isModerator ?? existing.isModerator;
      existing.isOwner = insertMember.isOwner ?? existing.isOwner;
      existing.isBanned = insertMember.isBanned ?? existing.isBanned;
      existing.lastActive = new Date();
      
      console.log(`IMPORTANT: Updated member ${insertMember.userId} in room ${insertMember.roomId}: isOwner=${existing.isOwner}, isModerator=${existing.isModerator}`);
      
      return existing;
    }
    
    const id = this.nextRoomMemberId++;
    const joinedAt = new Date();
    const lastActive = new Date();
    
    const member: RoomMember = {
      ...insertMember,
      id,
      joinedAt,
      lastActive,
      isActive: insertMember.isActive ?? true,
      isModerator: insertMember.isModerator ?? false,
      isOwner: insertMember.isOwner ?? false,
      isBanned: insertMember.isBanned ?? false,
      isMuted: insertMember.isMuted ?? false,
      muteEndTime: null
    };
    
    this.roomMembers.set(id, member);
    
    // No longer creating system messages when users join rooms
    
    return member;
  }

  async isUserInRoom(userId: number, roomId: number): Promise<boolean> {
    return Array.from(this.roomMembers.values()).some(
      member => member.roomId === roomId && member.userId === userId
    );
  }

  async updateUserActiveStatus(userId: number, roomId: number, isActive: boolean): Promise<void> {
    const member = Array.from(this.roomMembers.values()).find(
      m => m.roomId === roomId && m.userId === userId
    );
    
    if (member) {
      member.isActive = isActive;
      member.lastActive = new Date();
      
      // No longer creating system messages when users leave rooms
    }
  }
  
  async updateRoomMember(roomId: number, userId: number, updates: {
    isModerator?: boolean;
    isBanned?: boolean;
    isOwner?: boolean;
    isMuted?: boolean;
    muteEndTime?: string | null;
  }): Promise<RoomMember> {
    const member = Array.from(this.roomMembers.values()).find(
      m => m.roomId === roomId && m.userId === userId
    );
    
    if (!member) {
      throw new Error(`Member not found for user ${userId} in room ${roomId}`);
    }
    
    if (updates.isModerator !== undefined) {
      member.isModerator = updates.isModerator;
    }
    
    if (updates.isBanned !== undefined) {
      member.isBanned = updates.isBanned;
    }
    
    if (updates.isOwner !== undefined) {
      member.isOwner = updates.isOwner;
    }
    
    if (updates.isMuted !== undefined) {
      member.isMuted = updates.isMuted === true;
    }
    
    if (updates.muteEndTime !== undefined) {
      // Convert string to Date if needed
      if (updates.muteEndTime !== null && typeof updates.muteEndTime === 'string') {
        member.muteEndTime = new Date(updates.muteEndTime);
      } else {
        member.muteEndTime = null;
      }
    }
    
    member.lastActive = new Date();
    return member;
  }
  
  async removeUserFromRoom(roomId: number, userId: number): Promise<void> {
    const memberIndex = Array.from(this.roomMembers.values()).findIndex(
      m => m.roomId === roomId && m.userId === userId
    );
    
    if (memberIndex === -1) {
      throw new Error(`Member not found for user ${userId} in room ${roomId}`);
    }
    
    // Get the array of members
    const members = Array.from(this.roomMembers.values());
    
    // Get the member's ID and remove from the map
    const member = members[memberIndex];
    this.roomMembers.delete(member.id);
    
    // No longer creating system messages when users are removed from rooms
  }

  async getActiveRoomMembers(roomId: number): Promise<ActiveRoomMember[]> {
    const activeMembers = Array.from(this.roomMembers.values())
      .filter(member => member.roomId === roomId && member.isActive);
    
    return activeMembers.map(member => {
      const user = this.users.get(member.userId);
      return {
        ...member,
        user: {
          id: user!.id,
          username: user!.username,
          displayName: user!.displayName,
          status: user!.status,
          statusMessage: user!.statusMessage,
          avatarUrl: user!.avatarUrl
        }
      };
    });
  }

  async getAllRoomMembers(roomId: number): Promise<ActiveRoomMember[]> {
    // Get all members of the room regardless of active status
    const allMembers = Array.from(this.roomMembers.values())
      .filter(member => member.roomId === roomId);
    
    return allMembers.map(member => {
      const user = this.users.get(member.userId);
      return {
        ...member,
        user: {
          id: user!.id,
          username: user!.username,
          displayName: user!.displayName,
          status: user!.status,
          statusMessage: user!.statusMessage,
          avatarUrl: user!.avatarUrl
        }
      };
    });
  }

  // Message operations
  async createMessage(insertMessage: InsertMessage): Promise<Message> {
    const id = this.nextMessageId++;
    const createdAt = new Date();
    
    const message: Message = {
      ...insertMessage,
      id,
      createdAt,
      isSystemMessage: insertMessage.isSystemMessage ?? false,
      edited: false,
      isForwarded: insertMessage.isForwarded ?? false,
      attachmentId: insertMessage.attachmentId || null,
      replyToId: insertMessage.replyToId || null
    };
    
    this.messages.set(id, message);
    return message;
  }

  async getMessage(messageId: number): Promise<Message | undefined> {
    return this.messages.get(messageId);
  }

  async updateMessage(messageId: number, updates: {content: string}): Promise<Message> {
    const message = this.messages.get(messageId);
    if (!message) {
      throw new Error('Message not found');
    }
    
    const updatedMessage: Message = {
      ...message,
      content: updates.content,
      edited: true
    };
    
    this.messages.set(messageId, updatedMessage);
    return updatedMessage;
  }

  async deleteMessage(messageId: number): Promise<void> {
    this.messages.delete(messageId);
  }

  async getRoomMessages(roomId: number, limit: number = 50): Promise<MessageWithUser[]> {
    const roomMessages = Array.from(this.messages.values())
      .filter(message => message.roomId === roomId)
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
      .slice(-limit);
    
    return Promise.all(roomMessages.map(async message => {
      const user = this.users.get(message.userId);
      const reactions = await this.getMessageReactions(message.id);
      let attachment = undefined;
      
      if (message.attachmentId) {
        attachment = await this.getAttachment(message.attachmentId);
      }
      
      return {
        ...message,
        user: {
          id: user!.id,
          username: user!.username,
          displayName: user!.displayName,
          status: user!.status,
          statusMessage: user!.statusMessage,
          avatarUrl: user!.avatarUrl
        },
        reactions,
        attachment
      };
    }));
  }
  
  // Message Reaction operations
  async addReaction(messageId: number, userId: number, emoji: string): Promise<MessageReaction> {
    // Check if the message exists
    const message = this.messages.get(messageId);
    if (!message) {
      throw new Error('Message not found');
    }
    
    // Check if the user exists
    const user = this.users.get(userId);
    if (!user) {
      throw new Error('User not found');
    }
    
    // Check if this exact reaction already exists
    const existingReaction = Array.from(this.messageReactions.values()).find(
      r => r.messageId === messageId && r.userId === userId && r.emoji === emoji
    );
    
    if (existingReaction) {
      return existingReaction;
    }
    
    // Create a new reaction
    const id = this.nextReactionId++;
    const createdAt = new Date();
    
    const reaction: MessageReaction = {
      id,
      messageId,
      userId,
      emoji,
      createdAt
    };
    
    this.messageReactions.set(id, reaction);
    return reaction;
  }
  
  async removeReaction(messageId: number, userId: number, emoji: string): Promise<void> {
    const reactionToRemove = Array.from(this.messageReactions.values()).find(
      r => r.messageId === messageId && r.userId === userId && r.emoji === emoji
    );
    
    if (reactionToRemove) {
      this.messageReactions.delete(reactionToRemove.id);
    }
  }
  
  async getMessageReactions(messageId: number): Promise<MessageReactionWithUser[]> {
    const reactions = Array.from(this.messageReactions.values())
      .filter(reaction => reaction.messageId === messageId);
    
    return reactions.map(reaction => {
      const user = this.users.get(reaction.userId)!;
      return {
        ...reaction,
        user: {
          id: user.id,
          username: user.username,
          displayName: user.displayName,
          status: user.status,
          statusMessage: user.statusMessage,
          avatarUrl: user.avatarUrl
        }
      };
    });
  }
  
  // Direct Message operations
  async createDirectMessage(insertMessage: InsertDirectMessage): Promise<DirectMessage> {
    const id = this.nextDirectMessageId++;
    const createdAt = new Date();
    
    // Handle the attachment ID, ensuring it's either a number or null (not undefined)
    const attachmentId = insertMessage.attachmentId !== undefined ? insertMessage.attachmentId : null;
    
    const message: DirectMessage = {
      ...insertMessage,
      id,
      createdAt,
      isRead: false,
      edited: false,
      isForwarded: insertMessage.isForwarded ?? false,
      attachmentId
    };
    
    this.directMessages.set(id, message);
    return message;
  }

  async getDirectMessage(messageId: number): Promise<DirectMessage | undefined> {
    return this.directMessages.get(messageId);
  }

  async updateDirectMessage(messageId: number, updates: {content: string}): Promise<DirectMessage> {
    const message = this.directMessages.get(messageId);
    if (!message) {
      throw new Error('Direct message not found');
    }
    
    const updatedMessage: DirectMessage = {
      ...message,
      content: updates.content,
      edited: true
    };
    
    this.directMessages.set(messageId, updatedMessage);
    return updatedMessage;
  }

  async deleteDirectMessage(messageId: number): Promise<void> {
    this.directMessages.delete(messageId);
  }

  async markDirectMessageAsRead(messageId: number): Promise<DirectMessage> {
    const message = this.directMessages.get(messageId);
    if (!message) {
      throw new Error('Direct message not found');
    }
    
    const updatedMessage: DirectMessage = {
      ...message,
      isRead: true
    };
    
    this.directMessages.set(messageId, updatedMessage);
    return updatedMessage;
  }

  async getDirectMessages(userId1: number, userId2: number, limit: number = 50): Promise<DirectMessageWithUser[]> {
    const messages = Array.from(this.directMessages.values())
      .filter(msg => 
        (msg.senderId === userId1 && msg.receiverId === userId2) || 
        (msg.senderId === userId2 && msg.receiverId === userId1)
      )
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
      .slice(-limit);
    
    return Promise.all(messages.map(async message => {
      const sender = this.users.get(message.senderId)!;
      const senderData = {
        id: sender.id,
        username: sender.username,
        displayName: sender.displayName,
        status: sender.status,
        statusMessage: sender.statusMessage,
        avatarUrl: sender.avatarUrl
      };
      
      let attachment = undefined;
      
      if (message.attachmentId) {
        attachment = await this.getAttachment(message.attachmentId);
      }
      
      return {
        ...message,
        sender: senderData,
        attachment
      };
    }));
  }

  async getUserConversations(userId: number): Promise<DirectConversation[]> {
    // Get all users this user has exchanged messages with
    const messages = Array.from(this.directMessages.values())
      .filter(msg => msg.senderId === userId || msg.receiverId === userId);
    
    // Get unique user IDs the current user has conversed with
    const conversationUserIds = new Set<number>();
    messages.forEach(msg => {
      if (msg.senderId === userId) {
        conversationUserIds.add(msg.receiverId);
      } else {
        conversationUserIds.add(msg.senderId);
      }
    });
    
    // Create conversation objects for each user
    return Promise.all(Array.from(conversationUserIds).map(async otherUserId => {
      const otherUser = this.users.get(otherUserId)!;
      
      // Get the most recent message between these users
      const conversationMessages = messages
        .filter(msg => 
          (msg.senderId === userId && msg.receiverId === otherUserId) || 
          (msg.senderId === otherUserId && msg.receiverId === userId)
        )
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
      
      const lastMessage = conversationMessages.length > 0 ? conversationMessages[0] : undefined;
      
      // Count unread messages
      const unreadCount = conversationMessages.filter(
        msg => msg.senderId === otherUserId && !msg.isRead
      ).length;
      
      return {
        userId: otherUser.id,
        username: otherUser.username,
        displayName: otherUser.displayName,
        status: otherUser.status,
        statusMessage: otherUser.statusMessage,
        lastMessage: lastMessage ? {
          content: lastMessage.content,
          createdAt: lastMessage.createdAt,
          senderId: lastMessage.senderId,
          isRead: lastMessage.isRead
        } : undefined,
        unreadCount
      };
    }));
  }

  // Attachment operations
  async createAttachment(attachment: InsertAttachment): Promise<Attachment> {
    const id = this.nextAttachmentId++;
    const createdAt = new Date();
    
    const newAttachment: Attachment = {
      ...attachment,
      id,
      createdAt
    };
    
    this.attachments.set(id, newAttachment);
    return newAttachment;
  }
  
  async getAttachment(attachmentId: number): Promise<Attachment | undefined> {
    return this.attachments.get(attachmentId);
  }

  // Helper methods
  generateInviteCode(): string {
    // Generate a random 8-character code
    return randomBytes(4).toString('hex').toUpperCase();
  }
}

export class DatabaseStorage implements IStorage {
  sessionStore: any;

  constructor() {
    this.sessionStore = new PostgresSessionStore({
      pool,
      createTableIfMissing: true
    });
  }
  
  // Friend operations
  async createFriendship(data: InsertFriend): Promise<Friend> {
    const [friendship] = await db.insert(friends)
      .values(data)
      .returning();
    return friendship;
  }
  
  async getFriendship(userId: number, friendId: number): Promise<Friend | undefined> {
    const [friendship] = await db.select()
      .from(friends)
      .where(and(
        eq(friends.userId, userId),
        eq(friends.friendId, friendId)
      ));
    return friendship;
  }
  
  async updateFriendship(userId: number, friendId: number, status: FriendStatus): Promise<Friend> {
    const [updatedFriendship] = await db.update(friends)
      .set({
        status,
        updatedAt: new Date()
      })
      .where(and(
        eq(friends.userId, userId),
        eq(friends.friendId, friendId)
      ))
      .returning();
      
    if (!updatedFriendship) {
      throw new Error('Friendship not found');
    }
    
    return updatedFriendship;
  }
  
  async deleteFriendship(userId: number, friendId: number): Promise<void> {
    await db.delete(friends)
      .where(and(
        eq(friends.userId, userId),
        eq(friends.friendId, friendId)
      ));
  }
  
  async getFriends(userId: number): Promise<FriendWithUser[]> {
    // Get accepted friendships where user is requester
    const acceptedAsRequester = await db.select({
      friendship: friends,
      friend: users
    })
    .from(friends)
    .where(and(
      eq(friends.userId, userId),
      eq(friends.status, FRIEND_STATUS.ACCEPTED)
    ))
    .innerJoin(users, eq(friends.friendId, users.id));
    
    // Get accepted friendships where user is recipient
    const acceptedAsRecipient = await db.select({
      friendship: friends,
      friend: users
    })
    .from(friends)
    .where(and(
      eq(friends.friendId, userId),
      eq(friends.status, FRIEND_STATUS.ACCEPTED)
    ))
    .innerJoin(users, eq(friends.userId, users.id));
    
    // Get pending requests to this user
    const pendingRequests = await db.select({
      friendship: friends,
      friend: users
    })
    .from(friends)
    .where(and(
      eq(friends.friendId, userId),
      eq(friends.status, FRIEND_STATUS.PENDING)
    ))
    .innerJoin(users, eq(friends.userId, users.id));
    
    // Combine all friendship data
    return [
      ...acceptedAsRequester.map(({ friendship, friend }) => ({
        ...friendship,
        friend: {
          id: friend.id,
          username: friend.username,
          displayName: friend.displayName,
          status: friend.status,
          statusMessage: friend.statusMessage,
          avatarUrl: friend.avatarUrl
        }
      })),
      ...acceptedAsRecipient.map(({ friendship, friend }) => ({
        ...friendship,
        friend: {
          id: friend.id,
          username: friend.username,
          displayName: friend.displayName,
          status: friend.status,
          statusMessage: friend.statusMessage,
          avatarUrl: friend.avatarUrl
        }
      })),
      ...pendingRequests.map(({ friendship, friend }) => ({
        ...friendship,
        friend: {
          id: friend.id,
          username: friend.username,
          displayName: friend.displayName,
          status: friend.status,
          statusMessage: friend.statusMessage,
          avatarUrl: friend.avatarUrl
        }
      }))
    ];
  }
  
  async getUsers(excludeUserId?: number): Promise<User[]> {
    const query = excludeUserId !== undefined 
      ? db.select().from(users).where(ne(users.id, excludeUserId))
      : db.select().from(users);
    
    return await query;
  }
  
  async updateUserProfile(userId: number, profile: {
    displayName: string;
    status?: UserStatus;
    statusMessage?: string;
    theme?: ThemeOption;
    aboutMe?: string;
    profileAccentColor?: string;
    friendsListPublic?: boolean;
  }): Promise<User> {
    const updateData: Partial<User> = { displayName: profile.displayName, lastActiveAt: new Date() };
    
    if (profile.status !== undefined) {
      updateData.status = profile.status;
    }
    
    if (profile.statusMessage !== undefined) {
      updateData.statusMessage = profile.statusMessage;
    }
    
    if (profile.theme !== undefined) {
      updateData.theme = profile.theme;
    }
    if (profile.aboutMe !== undefined) {
      updateData.aboutMe = profile.aboutMe;
    }
    if (profile.profileAccentColor !== undefined) {
      updateData.profileAccentColor = profile.profileAccentColor;
    }
    if (profile.friendsListPublic !== undefined) {
      updateData.friendsListPublic = profile.friendsListPublic;
    }
    
    const [updatedUser] = await db
      .update(users)
      .set(updateData)
      .where(eq(users.id, userId))
      .returning();
      
    if (!updatedUser) {
      throw new Error('User not found');
    }
    
    return updatedUser;
  }
  
  async updateUserAvatar(userId: number, avatarUrl: string): Promise<User> {
    const [updatedUser] = await db
      .update(users)
      .set({ avatarUrl })
      .where(eq(users.id, userId))
      .returning();
      
    if (!updatedUser) {
      throw new Error('User not found');
    }
    
    return updatedUser;
  }
  
  // Direct Message operations
  async createDirectMessage(insertMessage: InsertDirectMessage): Promise<DirectMessage> {
    const [message] = await db.insert(directMessages)
      .values(insertMessage)
      .returning();
    return message;
  }

  async getDirectMessage(messageId: number): Promise<DirectMessage | undefined> {
    const result = await db.select()
      .from(directMessages)
      .where(eq(directMessages.id, messageId));
    return result[0];
  }

  async updateDirectMessage(messageId: number, updates: {content: string}): Promise<DirectMessage> {
    const [updatedMessage] = await db.update(directMessages)
      .set({
        content: updates.content,
        edited: true
      })
      .where(eq(directMessages.id, messageId))
      .returning();
      
    if (!updatedMessage) {
      throw new Error('Direct message not found');
    }
    
    return updatedMessage;
  }

  async deleteDirectMessage(messageId: number): Promise<void> {
    await db.delete(directMessages)
      .where(eq(directMessages.id, messageId));
  }

  async markDirectMessageAsRead(messageId: number): Promise<DirectMessage> {
    const [updatedMessage] = await db.update(directMessages)
      .set({ isRead: true })
      .where(eq(directMessages.id, messageId))
      .returning();
      
    if (!updatedMessage) {
      throw new Error('Direct message not found');
    }
    
    return updatedMessage;
  }

  async getDirectMessages(userId1: number, userId2: number, limit: number = 50): Promise<DirectMessageWithUser[]> {
    const messages = await db.select({
      message: directMessages,
      sender: users
    })
    .from(directMessages)
    .innerJoin(users, eq(directMessages.senderId, users.id))
    .where(
      or(
        and(
          eq(directMessages.senderId, userId1),
          eq(directMessages.receiverId, userId2)
        ),
        and(
          eq(directMessages.senderId, userId2),
          eq(directMessages.receiverId, userId1)
        )
      )
    )
    .orderBy(asc(directMessages.createdAt))
    .limit(limit);
    
    return Promise.all(messages.map(async ({ message, sender }) => {
      let attachment = undefined;
      
      if (message.attachmentId) {
        attachment = await this.getAttachment(message.attachmentId);
      }
      
      return {
        ...message,
        sender: {
          id: sender.id,
          username: sender.username,
          displayName: sender.displayName,
          status: sender.status,
          statusMessage: sender.statusMessage,
          avatarUrl: sender.avatarUrl
        },
        attachment
      };
    }));
  }

  async getUserConversations(userId: number): Promise<DirectConversation[]> {
    // Get all users this user has sent messages to
    const sentUsers = await db.select({ otherId: directMessages.receiverId })
      .from(directMessages)
      .where(eq(directMessages.senderId, userId))
      .groupBy(directMessages.receiverId);
      
    // Get all users who have sent messages to this user
    const receivedUsers = await db.select({ otherId: directMessages.senderId })
      .from(directMessages)
      .where(eq(directMessages.receiverId, userId))
      .groupBy(directMessages.senderId);
    
    // Combine the lists and remove duplicates
    const userIdSet = new Set<number>();
    sentUsers.forEach(u => userIdSet.add(u.otherId));
    receivedUsers.forEach(u => userIdSet.add(u.otherId));
    
    const conversationUserIds = Array.from(userIdSet).map(id => ({ otherId: id }));
    
    // Get conversation details for each user
    return Promise.all(conversationUserIds.map(async ({ otherId }) => {
      const otherUser = await this.getUser(otherId);
      if (!otherUser) {
        throw new Error('User not found');
      }
      
      // Get the most recent message
      const [lastMessage] = await db.select()
        .from(directMessages)
        .where(
          or(
            and(
              eq(directMessages.senderId, userId),
              eq(directMessages.receiverId, otherId)
            ),
            and(
              eq(directMessages.senderId, otherId),
              eq(directMessages.receiverId, userId)
            )
          )
        )
        .orderBy(desc(directMessages.createdAt))
        .limit(1);
      
      // Count unread messages
      const [{ count: unreadCount }] = await db.select({
        count: count()
      })
      .from(directMessages)
      .where(
        and(
          eq(directMessages.senderId, otherId),
          eq(directMessages.receiverId, userId),
          eq(directMessages.isRead, false)
        )
      );
      
      return {
        userId: otherUser.id,
        username: otherUser.username,
        displayName: otherUser.displayName,
        status: otherUser.status,
        statusMessage: otherUser.statusMessage,
        lastMessage: lastMessage ? {
          content: lastMessage.content,
          createdAt: lastMessage.createdAt,
          senderId: lastMessage.senderId,
          isRead: lastMessage.isRead
        } : undefined,
        unreadCount: Number(unreadCount) || 0
      };
    }));
  }

  // User operations
  async getUser(id: number): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.id, id));
    return result[0];
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const result = await db.select()
      .from(users)
      .where(eq(users.username, username));
    return result[0];
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const result = await db.insert(users)
      .values({ ...insertUser, theme: insertUser.theme || 'dark' })
      .returning();
    return result[0];
  }
  
  async updateUserStatus(userId: number, status?: UserStatus, statusMessage?: string): Promise<User> {
    const updates: any = {};
    if (status) updates.status = status;
    if (statusMessage !== undefined) updates.statusMessage = statusMessage;
    
    const [updatedUser] = await db.update(users)
      .set(updates)
      .where(eq(users.id, userId))
      .returning();
      
    if (!updatedUser) {
      throw new Error('User not found');
    }
    
    return updatedUser;
  }
  
  async updateUserTheme(userId: number, theme: ThemeOption): Promise<User> {
    const [updatedUser] = await db.update(users)
      .set({ theme })
      .where(eq(users.id, userId))
      .returning();
      
    if (!updatedUser) {
      throw new Error('User not found');
    }
    
    return updatedUser;
  }

  // Room operations
  async createRoom(insertRoom: InsertRoom): Promise<Room> {
    const inviteCode = this.generateInviteCode();
    const roomToInsert = {
      ...insertRoom,
      inviteCode
    };

    const [room] = await db.insert(rooms)
      .values(roomToInsert)
      .returning();

    // Auto-add creator to room
    await this.addUserToRoom({
      roomId: room.id,
      userId: insertRoom.createdBy,
      isActive: true
    });

    // Add system message for room creation
    const user = await this.getUser(insertRoom.createdBy);
    await this.createMessage({
      roomId: room.id,
      userId: insertRoom.createdBy,
      content: `Room created by ${user?.displayName || "Unknown user"}`,
      isSystemMessage: true
    });

    return room;
  }

  async getRoomById(id: number): Promise<Room | undefined> {
    const result = await db.select()
      .from(rooms)
      .where(eq(rooms.id, id));
    return result[0];
  }

  async getRoomByInviteCode(inviteCode: string): Promise<Room | undefined> {
    const result = await db.select()
      .from(rooms)
      .where(eq(rooms.inviteCode, inviteCode));
    return result[0];
  }

  async getAllRooms(): Promise<Room[]> {
    return await db.select().from(rooms);
  }

  async getRoomsForUser(userId: number): Promise<RoomWithDetails[]> {
    // Get rooms the user is a member of, but not banned from
    const userRooms = await db.select({
      room: rooms
    })
    .from(rooms)
    .innerJoin(roomMembers, eq(rooms.id, roomMembers.roomId))
    .where(and(
      eq(roomMembers.userId, userId),
      eq(roomMembers.isBanned, false)
    ));

    // Map rooms to include details
    return Promise.all(userRooms.map(async ({ room }) => {
      // Count members in the room
      const [{ memberCount }] = await db.select({
        memberCount: count()
      })
      .from(roomMembers)
      .where(eq(roomMembers.roomId, room.id));

      // Get the last message
      const lastMessageQuery = await db.select({
        message: messages,
        username: users.displayName
      })
      .from(messages)
      .innerJoin(users, eq(messages.userId, users.id))
      .where(eq(messages.roomId, room.id))
      .orderBy(desc(messages.createdAt))
      .limit(1);

      let lastMessage = undefined;
      if (lastMessageQuery.length > 0) {
        const { message, username } = lastMessageQuery[0];
        lastMessage = {
          content: message.content,
          username,
          createdAt: message.createdAt
        };
      }

      // For simplicity, we're not implementing read receipts in this example
      const unreadCount = 0;

      return {
        ...room,
        memberCount,
        lastMessage,
        unreadCount
      };
    }));
  }

  // Room member operations
  async addUserToRoom(insertMember: InsertRoomMember): Promise<RoomMember> {
    // Check if user is already in the room
    const existingMember = await db.select()
      .from(roomMembers)
      .where(
        and(
          eq(roomMembers.userId, insertMember.userId),
          eq(roomMembers.roomId, insertMember.roomId)
        )
      );

    if (existingMember.length > 0) {
      // Update the existing member with all provided fields
      const [updated] = await db.update(roomMembers)
        .set({
          isActive: insertMember.isActive ?? existingMember[0].isActive,
          isOwner: insertMember.isOwner ?? existingMember[0].isOwner,
          isModerator: insertMember.isModerator ?? existingMember[0].isModerator,
          isBanned: insertMember.isBanned ?? existingMember[0].isBanned,
          lastActive: new Date()
        })
        .where(eq(roomMembers.id, existingMember[0].id))
        .returning();
      
      console.log(`IMPORTANT: Updated DB member ${insertMember.userId} in room ${insertMember.roomId}: isOwner=${updated.isOwner}, isModerator=${updated.isModerator}`);
      
      return updated;
    }

    // Create new member
    const [member] = await db.insert(roomMembers)
      .values({
        ...insertMember,
        joinedAt: new Date(),
        lastActive: new Date()
      })
      .returning();

    // Add system message for user joining
    const user = await this.getUser(insertMember.userId);
    await this.createMessage({
      roomId: insertMember.roomId,
      userId: insertMember.userId,
      content: `${user?.displayName || "A user"} joined the room`,
      isSystemMessage: true
    });

    return member;
  }

  async isUserInRoom(userId: number, roomId: number): Promise<boolean> {
    const result = await db.select()
      .from(roomMembers)
      .where(
        and(
          eq(roomMembers.userId, userId),
          eq(roomMembers.roomId, roomId)
        )
      );
    return result.length > 0;
  }

  async updateUserActiveStatus(userId: number, roomId: number, isActive: boolean): Promise<void> {
    const memberResult = await db.select()
      .from(roomMembers)
      .where(
        and(
          eq(roomMembers.userId, userId),
          eq(roomMembers.roomId, roomId)
        )
      );

    if (memberResult.length > 0) {
      await db.update(roomMembers)
        .set({
          isActive,
          lastActive: new Date()
        })
        .where(eq(roomMembers.id, memberResult[0].id));

      if (!isActive) {
        // Add system message for user leaving
        const user = await this.getUser(userId);
        await this.createMessage({
          roomId,
          userId,
          content: `${user?.displayName || "A user"} left the room`,
          isSystemMessage: true
        });
      }
    }
  }

  async getActiveRoomMembers(roomId: number): Promise<ActiveRoomMember[]> {
    const result = await db.select({
      member: roomMembers,
      user: {
        id: users.id,
        username: users.username,
        displayName: users.displayName,
        status: users.status,
        statusMessage: users.statusMessage,
        avatarUrl: users.avatarUrl
      }
    })
    .from(roomMembers)
    .innerJoin(users, eq(roomMembers.userId, users.id))
    .where(
      and(
        eq(roomMembers.roomId, roomId),
        eq(roomMembers.isActive, true)
      )
    );

    return result.map(({ member, user }) => ({
      ...member,
      user
    }));
  }
  
  async getAllRoomMembers(roomId: number): Promise<ActiveRoomMember[]> {
    const result = await db.select({
      member: roomMembers,
      user: {
        id: users.id,
        username: users.username,
        displayName: users.displayName,
        status: users.status,
        statusMessage: users.statusMessage,
        avatarUrl: users.avatarUrl
      }
    })
    .from(roomMembers)
    .innerJoin(users, eq(roomMembers.userId, users.id))
    .where(eq(roomMembers.roomId, roomId));

    return result.map(({ member, user }) => ({
      ...member,
      user
    }));
  }
  
  async updateRoomMember(roomId: number, userId: number, updates: {
    isModerator?: boolean;
    isBanned?: boolean;
    isOwner?: boolean;
  }): Promise<RoomMember> {
    const updateData: any = {};
    if (updates.isModerator !== undefined) updateData.isModerator = updates.isModerator;
    if (updates.isBanned !== undefined) updateData.isBanned = updates.isBanned;
    if (updates.isOwner !== undefined) updateData.isOwner = updates.isOwner;
    updateData.lastActive = new Date();
    
    const [updatedMember] = await db
      .update(roomMembers)
      .set(updateData)
      .where(
        and(
          eq(roomMembers.roomId, roomId),
          eq(roomMembers.userId, userId)
        )
      )
      .returning();
      
    if (!updatedMember) {
      throw new Error(`Member not found for user ${userId} in room ${roomId}`);
    }
    
    return updatedMember;
  }
  
  async removeUserFromRoom(roomId: number, userId: number): Promise<void> {
    // Find the member first to ensure they exist
    const memberResult = await db.select()
      .from(roomMembers)
      .where(
        and(
          eq(roomMembers.roomId, roomId),
          eq(roomMembers.userId, userId)
        )
      );
      
    if (memberResult.length === 0) {
      throw new Error(`Member not found for user ${userId} in room ${roomId}`);
    }
    
    // Delete the member
    await db.delete(roomMembers)
      .where(
        and(
          eq(roomMembers.roomId, roomId),
          eq(roomMembers.userId, userId)
        )
      );
    
    // Add system message for user being removed
    const user = await this.getUser(userId);
    await this.createMessage({
      roomId,
      userId,
      content: `${user?.displayName || "A user"} was removed from the room`,
      isSystemMessage: true
    });
  }

  // Message operations
  async createMessage(insertMessage: InsertMessage): Promise<Message> {
    // Add edited: false by default
    const [message] = await db.insert(messages)
      .values({
        ...insertMessage,
        edited: false
      })
      .returning();
    return message;
  }

  async getMessage(messageId: number): Promise<Message | undefined> {
    const [message] = await db.select()
      .from(messages)
      .where(eq(messages.id, messageId));
    return message;
  }

  async updateMessage(messageId: number, updates: {content: string}): Promise<Message> {
    const [updatedMessage] = await db.update(messages)
      .set({
        content: updates.content,
        edited: true
      })
      .where(eq(messages.id, messageId))
      .returning();
    return updatedMessage;
  }

  async deleteMessage(messageId: number): Promise<void> {
    await db.delete(messages)
      .where(eq(messages.id, messageId));
  }

  async getRoomMessages(roomId: number, limit: number = 50): Promise<MessageWithUser[]> {
    const result = await db.select({
      message: messages,
      user: {
        id: users.id,
        username: users.username,
        displayName: users.displayName,
        status: users.status,
        statusMessage: users.statusMessage,
        avatarUrl: users.avatarUrl
      }
    })
    .from(messages)
    .innerJoin(users, eq(messages.userId, users.id))
    .where(eq(messages.roomId, roomId))
    .orderBy(asc(messages.createdAt))
    .limit(limit);

    return Promise.all(result.map(async ({ message, user }) => {
      const reactions = await this.getMessageReactions(message.id);
      let attachment = undefined;
      let replyTo = undefined;
      
      if (message.attachmentId) {
        attachment = await this.getAttachment(message.attachmentId);
      }
      
      if (message.replyToId) {
        const replyMessage = await this.getMessage(message.replyToId);
        if (replyMessage) {
          const replyUser = await this.getUser(replyMessage.userId);
          if (replyUser) {
            replyTo = {
              id: replyMessage.id,
              content: replyMessage.content,
              user: {
                id: replyUser.id,
                username: replyUser.username,
                displayName: replyUser.displayName,
                avatarUrl: replyUser.avatarUrl
              }
            };
          }
        }
      }
      
      return {
        ...message,
        user,
        reactions,
        attachment,
        replyTo
      };
    }));
  }
  
  // Message Reaction operations
  async addReaction(messageId: number, userId: number, emoji: string): Promise<MessageReaction> {
    // Check if the message exists
    const message = await this.getMessage(messageId);
    if (!message) {
      throw new Error('Message not found');
    }
    
    // Check if the user exists
    const user = await this.getUser(userId);
    if (!user) {
      throw new Error('User not found');
    }
    
    try {
      // Check if this reaction already exists (will fail because of unique constraint if it does)
      const [reaction] = await db.insert(messageReactions)
        .values({
          messageId,
          userId,
          emoji,
          createdAt: new Date()
        })
        .returning();
      
      return reaction;
    } catch (error) {
      // If we hit the unique constraint, just return the existing reaction
      const [existingReaction] = await db.select()
        .from(messageReactions)
        .where(
          and(
            eq(messageReactions.messageId, messageId),
            eq(messageReactions.userId, userId),
            eq(messageReactions.emoji, emoji)
          )
        );
      
      if (existingReaction) {
        return existingReaction;
      }
      
      // If it was a different error, rethrow it
      throw error;
    }
  }
  
  async removeReaction(messageId: number, userId: number, emoji: string): Promise<void> {
    await db.delete(messageReactions)
      .where(
        and(
          eq(messageReactions.messageId, messageId),
          eq(messageReactions.userId, userId),
          eq(messageReactions.emoji, emoji)
        )
      );
  }
  
  async getMessageReactions(messageId: number): Promise<MessageReactionWithUser[]> {
    const result = await db.select({
      reaction: messageReactions,
      user: {
        id: users.id,
        username: users.username,
        displayName: users.displayName,
        status: users.status,
        statusMessage: users.statusMessage,
        avatarUrl: users.avatarUrl
      }
    })
    .from(messageReactions)
    .innerJoin(users, eq(messageReactions.userId, users.id))
    .where(eq(messageReactions.messageId, messageId));
    
    return result.map(({ reaction, user }) => ({
      ...reaction,
      user
    }));
  }

  // Attachment operations
  async createAttachment(attachment: InsertAttachment): Promise<Attachment> {
    const [newAttachment] = await db.insert(attachments)
      .values(attachment)
      .returning();
    
    return newAttachment;
  }
  
  async getAttachment(attachmentId: number): Promise<Attachment | undefined> {
    const [attachment] = await db.select()
      .from(attachments)
      .where(eq(attachments.id, attachmentId));
    
    return attachment;
  }

  // Helper methods
  generateInviteCode(): string {
    // Generate a random 8-character code
    return randomBytes(4).toString('hex').toUpperCase();
  }
}

// Use memory storage instead of database storage to resolve session issues
// Using in-memory storage until database schema is properly synchronized
export const storage = new MemStorage();
