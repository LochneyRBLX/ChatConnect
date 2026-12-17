import { pgTable, text, serial, integer, timestamp, boolean, jsonb } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// User status enum
export const USER_STATUS = {
  ONLINE: 'online',
  AWAY: 'away',
  BUSY: 'busy',
  OFFLINE: 'offline'
} as const;
export type UserStatus = typeof USER_STATUS[keyof typeof USER_STATUS];

// Friend request status enum
export const FRIEND_STATUS = {
  PENDING: 'pending',
  ACCEPTED: 'accepted',
  DECLINED: 'declined',
  BLOCKED: 'blocked'
} as const;
export type FriendStatus = typeof FRIEND_STATUS[keyof typeof FRIEND_STATUS];

// Theme options enum
export const THEME_OPTIONS = {
  DEFAULT: 'default',
  DARK: 'dark',
  LIGHT: 'light',
  CLASSIC: 'classic',
  BLUE: 'blue',
  INDIGO: 'indigo',
  VIOLET: 'violet',
  PLUM: 'plum',
  PINK: 'pink',
  ROSE: 'rose',
  CRIMSON: 'crimson',
  ORANGE: 'orange',
  AMBER: 'amber',
  GOLD: 'gold',
  LIME: 'lime',
  GREEN: 'green',
  EMERALD: 'emerald',
  TEAL: 'teal',
  CYAN: 'cyan',
  SKY: 'sky',
  SLATE: 'slate',
  GRAPHITE: 'graphite',
  MIDNIGHT: 'midnight',
} as const;
export type ThemeOption = typeof THEME_OPTIONS[keyof typeof THEME_OPTIONS];

// User table
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  displayName: text("display_name").notNull(),
  avatarUrl: text("avatar_url"), // URL to profile picture
  status: text("status").default(USER_STATUS.OFFLINE).notNull(),
  statusMessage: text("status_message"),
  aboutMe: text("about_me"),
  profileAccentColor: text("profile_accent_color").default("#337ab7").notNull(),
  friendsListPublic: boolean("friends_list_public").default(true).notNull(),
  lastActiveAt: timestamp("last_active_at").defaultNow().notNull(),
  theme: text("theme").default(THEME_OPTIONS.DARK).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

// Room table
export const rooms = pgTable("rooms", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  createdBy: integer("created_by").notNull(),
  inviteCode: text("invite_code").notNull().unique(),
  isPrivate: boolean("is_private").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertRoomSchema = createInsertSchema(rooms).omit({
  id: true,
  createdAt: true,
  inviteCode: true,
});

export type InsertRoom = z.infer<typeof insertRoomSchema>;
export type Room = typeof rooms.$inferSelect;

// Room Member table (users in rooms)
export const roomMembers = pgTable("room_members", {
  id: serial("id").primaryKey(),
  roomId: integer("room_id").notNull(),
  userId: integer("user_id").notNull(),
  joinedAt: timestamp("joined_at").defaultNow().notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  lastActive: timestamp("last_active").defaultNow().notNull(),
  isModerator: boolean("is_moderator").default(false).notNull(),
  isOwner: boolean("is_owner").default(false).notNull(),
  isBanned: boolean("is_banned").default(false).notNull(),
  isMuted: boolean("is_muted").default(false),
  muteEndTime: timestamp("mute_end_time"),
});

export const insertRoomMemberSchema = createInsertSchema(roomMembers).omit({
  id: true,
  joinedAt: true,
  lastActive: true,
});

export type InsertRoomMember = z.infer<typeof insertRoomMemberSchema>;
export type RoomMember = typeof roomMembers.$inferSelect;

// File attachments table
export const attachments = pgTable("attachments", {
  id: serial("id").primaryKey(),
  fileName: text("file_name").notNull(),
  fileType: text("file_type").notNull(),
  fileSize: integer("file_size").notNull(),
  fileUrl: text("file_url").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  createdBy: integer("created_by").notNull(),
});

export const insertAttachmentSchema = createInsertSchema(attachments).omit({
  id: true,
  createdAt: true,
});

export type InsertAttachment = z.infer<typeof insertAttachmentSchema>;
export type Attachment = typeof attachments.$inferSelect;

// Message table
export const messages = pgTable("messages", {
  id: serial("id").primaryKey(),
  roomId: integer("room_id").notNull(),
  userId: integer("user_id").notNull(),
  content: text("content").notNull(),
  attachmentId: integer("attachment_id"),
  replyToId: integer("reply_to_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  isSystemMessage: boolean("is_system_message").default(false).notNull(),
  edited: boolean("edited").default(false).notNull(),
  isForwarded: boolean("is_forwarded").default(false).notNull(),
});

export const insertMessageSchema = createInsertSchema(messages).omit({
  id: true,
  createdAt: true,
});

export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type Message = typeof messages.$inferSelect;

// Message Reactions table
export const messageReactions = pgTable("message_reactions", {
  id: serial("id").primaryKey(),
  messageId: integer("message_id").notNull(),
  userId: integer("user_id").notNull(),
  emoji: text("emoji").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertMessageReactionSchema = createInsertSchema(messageReactions).omit({
  id: true,
  createdAt: true,
});

export type InsertMessageReaction = z.infer<typeof insertMessageReactionSchema>;
export type MessageReaction = typeof messageReactions.$inferSelect;

// Friends table
export const friends = pgTable("friends", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  friendId: integer("friend_id").notNull(),
  status: text("status").default(FRIEND_STATUS.PENDING).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertFriendSchema = createInsertSchema(friends).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertFriend = z.infer<typeof insertFriendSchema>;
export type Friend = typeof friends.$inferSelect;

// Direct Messages table
export const directMessages = pgTable("direct_messages", {
  id: serial("id").primaryKey(),
  senderId: integer("sender_id").notNull(),
  receiverId: integer("receiver_id").notNull(),
  content: text("content").notNull(),
  attachmentId: integer("attachment_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  isRead: boolean("is_read").default(false).notNull(),
  edited: boolean("edited").default(false).notNull(),
  isForwarded: boolean("is_forwarded").default(false).notNull(),
});

export const insertDirectMessageSchema = createInsertSchema(directMessages).omit({
  id: true,
  createdAt: true,
});

export type InsertDirectMessage = z.infer<typeof insertDirectMessageSchema>;
export type DirectMessage = typeof directMessages.$inferSelect;

// Combined types for API responses
export type MessageWithUser = Message & {
  user: Pick<User, "id" | "username" | "displayName" | "status" | "statusMessage" | "avatarUrl">;
  reactions?: MessageReactionWithUser[];
  attachment?: Attachment;
  replyTo?: {
    id: number;
    content: string;
    user: Pick<User, "id" | "username" | "displayName" | "avatarUrl">;
  };
};

export type DirectMessageWithUser = DirectMessage & {
  sender: Pick<User, "id" | "username" | "displayName" | "status" | "statusMessage" | "avatarUrl">;
  attachment?: Attachment;
};

export type DirectConversation = {
  userId: number;
  username: string;
  displayName: string;
  status: string;
  statusMessage?: string | null;
  lastMessage?: {
    content: string;
    createdAt: Date;
    senderId: number;
    isRead: boolean;
  };
  unreadCount: number;
};

export type MessageReactionWithUser = MessageReaction & {
  user: Pick<User, "id" | "username" | "displayName" | "avatarUrl">;
};

export type RoomWithDetails = Room & {
  memberCount: number;
  lastMessage?: {
    content: string;
    username: string;
    createdAt: Date;
  };
  unreadCount: number;
};

export type ActiveRoomMember = RoomMember & {
  user: Pick<User, "id" | "username" | "displayName" | "status" | "statusMessage" | "avatarUrl">;
};

export type FriendWithUser = Friend & {
  friend: Pick<User, "id" | "username" | "displayName" | "status" | "statusMessage" | "avatarUrl">;
};

// Define table relationships
export const usersRelations = relations(users, ({ many }) => ({
  messages: many(messages),
  roomMembers: many(roomMembers),
  messageReactions: many(messageReactions),
  sentDirectMessages: many(directMessages, { relationName: "sender" }),
  receivedDirectMessages: many(directMessages, { relationName: "receiver" }),
  sentFriendRequests: many(friends, { relationName: "requester" }),
  receivedFriendRequests: many(friends, { relationName: "recipient" })
}));

export const roomsRelations = relations(rooms, ({ many, one }) => ({
  messages: many(messages),
  members: many(roomMembers),
  creator: one(users, {
    fields: [rooms.createdBy],
    references: [users.id]
  })
}));

export const roomMembersRelations = relations(roomMembers, ({ one }) => ({
  user: one(users, {
    fields: [roomMembers.userId],
    references: [users.id]
  }),
  room: one(rooms, {
    fields: [roomMembers.roomId],
    references: [rooms.id]
  })
}));

export const attachmentsRelations = relations(attachments, ({ one }) => ({
  creator: one(users, {
    fields: [attachments.createdBy],
    references: [users.id]
  })
}));

export const messagesRelations = relations(messages, ({ one, many }) => ({
  user: one(users, {
    fields: [messages.userId],
    references: [users.id]
  }),
  room: one(rooms, {
    fields: [messages.roomId],
    references: [rooms.id]
  }),
  attachment: one(attachments, {
    fields: [messages.attachmentId],
    references: [attachments.id]
  }),
  replyTo: one(messages, {
    fields: [messages.replyToId],
    references: [messages.id]
  }),
  reactions: many(messageReactions)
}));

export const messageReactionsRelations = relations(messageReactions, ({ one }) => ({
  message: one(messages, {
    fields: [messageReactions.messageId],
    references: [messages.id]
  }),
  user: one(users, {
    fields: [messageReactions.userId],
    references: [users.id]
  })
}));

export const friendsRelations = relations(friends, ({ one }) => ({
  user: one(users, {
    fields: [friends.userId],
    references: [users.id],
    relationName: "requester"
  }),
  friend: one(users, {
    fields: [friends.friendId],
    references: [users.id],
    relationName: "recipient"
  })
}));

export const directMessagesRelations = relations(directMessages, ({ one }) => ({
  sender: one(users, {
    fields: [directMessages.senderId],
    references: [users.id],
    relationName: "sender"
  }),
  receiver: one(users, {
    fields: [directMessages.receiverId],
    references: [users.id],
    relationName: "receiver"
  }),
  attachment: one(attachments, {
    fields: [directMessages.attachmentId],
    references: [attachments.id]
  })
}));
