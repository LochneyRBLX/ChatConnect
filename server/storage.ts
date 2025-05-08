import { messages, rooms, roomMembers, users, type User, type InsertUser, type Room, type InsertRoom, type RoomMember, type InsertRoomMember, type Message, type InsertMessage, type RoomWithDetails, type MessageWithUser, type ActiveRoomMember } from "@shared/schema";
import session from "express-session";
import { randomBytes } from "crypto";
import createMemoryStore from "memorystore";

const MemoryStore = createMemoryStore(session);

export interface IStorage {
  // User operations
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Room operations
  createRoom(room: InsertRoom): Promise<Room>;
  getRoomById(id: number): Promise<Room | undefined>;
  getRoomByInviteCode(inviteCode: string): Promise<Room | undefined>;
  getRoomsForUser(userId: number): Promise<RoomWithDetails[]>;
  
  // Room member operations
  addUserToRoom(member: InsertRoomMember): Promise<RoomMember>;
  isUserInRoom(userId: number, roomId: number): Promise<boolean>;
  updateUserActiveStatus(userId: number, roomId: number, isActive: boolean): Promise<void>;
  getActiveRoomMembers(roomId: number): Promise<ActiveRoomMember[]>;
  
  // Message operations
  createMessage(message: InsertMessage): Promise<Message>;
  getRoomMessages(roomId: number, limit?: number): Promise<MessageWithUser[]>;
  
  // Other operations
  generateInviteCode(): string;

  // Session store for authentication
  sessionStore: session.SessionStore;
}

export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private rooms: Map<number, Room>;
  private roomMembers: Map<number, RoomMember>;
  private messages: Map<number, Message>;
  private nextUserId: number;
  private nextRoomId: number;
  private nextRoomMemberId: number;
  private nextMessageId: number;
  sessionStore: session.SessionStore;

  constructor() {
    this.users = new Map();
    this.rooms = new Map();
    this.roomMembers = new Map();
    this.messages = new Map();
    this.nextUserId = 1;
    this.nextRoomId = 1;
    this.nextRoomMemberId = 1;
    this.nextMessageId = 1;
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

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = this.nextUserId++;
    const createdAt = new Date();
    const user: User = { ...insertUser, id, createdAt };
    this.users.set(id, user);
    return user;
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
      inviteCode
    };
    
    this.rooms.set(id, room);
    
    // Auto-add creator to room
    await this.addUserToRoom({
      roomId: id,
      userId: insertRoom.createdBy,
      isActive: true
    });
    
    // Add system message for room creation
    await this.createMessage({
      roomId: id,
      userId: insertRoom.createdBy,
      content: `Room created by ${this.users.get(insertRoom.createdBy)?.displayName || "Unknown user"}`,
      isSystemMessage: true
    });
    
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
      .filter(member => member.userId === userId)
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
      // If they are, just update their active status
      existing.isActive = insertMember.isActive;
      existing.lastActive = new Date();
      return existing;
    }
    
    const id = this.nextRoomMemberId++;
    const joinedAt = new Date();
    const lastActive = new Date();
    
    const member: RoomMember = {
      ...insertMember,
      id,
      joinedAt,
      lastActive
    };
    
    this.roomMembers.set(id, member);
    
    // Add system message for user joining
    const user = this.users.get(insertMember.userId);
    await this.createMessage({
      roomId: insertMember.roomId,
      userId: insertMember.userId,
      content: `${user?.displayName || "A user"} joined the room`,
      isSystemMessage: true
    });
    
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
      
      if (!isActive) {
        // Add system message for user leaving
        const user = this.users.get(userId);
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
    const activeMembers = Array.from(this.roomMembers.values())
      .filter(member => member.roomId === roomId && member.isActive);
    
    return activeMembers.map(member => {
      const user = this.users.get(member.userId);
      return {
        ...member,
        user: {
          id: user!.id,
          username: user!.username,
          displayName: user!.displayName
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
      createdAt
    };
    
    this.messages.set(id, message);
    return message;
  }

  async getRoomMessages(roomId: number, limit: number = 50): Promise<MessageWithUser[]> {
    const roomMessages = Array.from(this.messages.values())
      .filter(message => message.roomId === roomId)
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
      .slice(-limit);
    
    return roomMessages.map(message => {
      const user = this.users.get(message.userId);
      return {
        ...message,
        user: {
          id: user!.id,
          username: user!.username,
          displayName: user!.displayName
        }
      };
    });
  }

  // Helper methods
  generateInviteCode(): string {
    // Generate a random 8-character code
    return randomBytes(4).toString('hex').toUpperCase();
  }
}

export const storage = new MemStorage();
