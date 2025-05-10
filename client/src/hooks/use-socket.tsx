import { createContext, ReactNode, useContext, useEffect, useRef, useState } from "react";
import { useToast } from "./use-toast";
import { useAuth } from "./use-auth";
import { ActiveRoomMember, DirectMessageWithUser, MessageWithUser } from "@shared/schema";
import { queryClient } from "../lib/queryClient";

type SocketContextType = {
  connected: boolean;
  socket: WebSocket | null;
  joinRoom: (roomId: number) => void;
  leaveRoom: () => void;
  sendMessage: (content: string, attachmentId?: number | null, replyToId?: number | null) => void;
  editMessage: (messageId: number, content: string) => void;
  deleteMessage: (messageId: number) => void;
  addReaction: (messageId: number, emoji: string) => void;
  removeReaction: (messageId: number, emoji: string) => void;
  sendDirectMessage: (receiverId: number, content: string, attachmentId?: number | null) => void;
  editDirectMessage: (messageId: number, content: string) => void;
  deleteDirectMessage: (messageId: number) => void;
  markDirectMessageAsRead: (messageId: number) => void;
  joinDirectChat: (userId: number) => void;
  leaveDirectChat: () => void;
  roomMessages: MessageWithUser[];
  directMessages: DirectMessageWithUser[];
  activeMembers: ActiveRoomMember[];
  isLoading: boolean;
  isMuted: boolean;
  muteEndTime: Date | null;
};

export const SocketContext = createContext<SocketContextType | null>(null);

export function SocketProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [connected, setConnected] = useState(false);
  const [roomMessages, setRoomMessages] = useState<MessageWithUser[]>([]);
  const [directMessages, setDirectMessages] = useState<DirectMessageWithUser[]>([]);
  const [activeMembers, setActiveMembers] = useState<ActiveRoomMember[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [currentRoomId, setCurrentRoomId] = useState<number | null>(null);
  const [currentDirectChatUserId, setCurrentDirectChatUserId] = useState<number | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [muteEndTime, setMuteEndTime] = useState<Date | null>(null);
  const socketRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const muteCheckIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Connect to WebSocket when user is authenticated
  useEffect(() => {
    if (!user) {
      // Disconnect if not authenticated
      if (socketRef.current) {
        socketRef.current.close();
        socketRef.current = null;
        setConnected(false);
      }
      return;
    }

    // Create WebSocket connection
    console.log("Attempting to connect to WebSocket...");
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    console.log("WebSocket URL:", wsUrl);
    
    const connectSocket = () => {
      try {
        console.log("Creating new WebSocket connection");
        const socket = new WebSocket(wsUrl);
        socketRef.current = socket;
        
        socket.onopen = () => {
          console.log("WebSocket connection established");
          setConnected(true);
          // Authenticate the socket connection
          socket.send(JSON.stringify({ type: 'auth', userId: user.id }));
        };
    
        socket.onclose = (event) => {
          console.log("WebSocket connection closed:", event);
          setConnected(false);
          
          // Attempt to reconnect after a delay
          if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
          reconnectTimeoutRef.current = setTimeout(() => {
            if (user) {
              console.log("Attempting to reconnect...");
              connectSocket();
            }
          }, 3000);
        };
    
        socket.onerror = (error) => {
          console.error('WebSocket error:', error);
          toast({
            title: "Connection error",
            description: "Failed to connect to chat server. Reconnecting...",
            variant: "destructive",
          });
          setConnected(false);
        };
    
        socket.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            console.log("WebSocket received message:", data);
            
            switch (data.type) {
              case 'auth_success':
                console.log('Authentication successful');
                break;
                
              case 'auth_error':
                toast({
                  title: "Authentication error",
                  description: "Please log in again",
                  variant: "destructive",
                });
                // Force navigate to auth page
                window.location.href = '/auth';
                break;
                
              case 'room_history':
                setRoomMessages(data.messages);
                setIsLoading(false);
                break;
                
              case 'new_message':
                setRoomMessages(prev => [...prev, data.message]);
                break;
                
              case 'message_updated':
                setRoomMessages(prev => 
                  prev.map(msg => 
                    msg.id === data.message.id ? data.message : msg
                  )
                );
                break;
                
              case 'message_deleted':
                setRoomMessages(prev => 
                  prev.filter(msg => msg.id !== data.messageId)
                );
                break;
                
              case 'active_members':
                console.log('Received active_members event:', data.members);
                console.log('Active members:', data.members.filter((m: any) => m.isActive).length);
                console.log('Inactive members:', data.members.filter((m: any) => !m.isActive).length);
                setActiveMembers(data.members);
                break;
                
              // Direct message handlers
              case 'direct_chat_history':
                setDirectMessages(data.messages);
                setIsLoading(false);
                break;
                
              case 'direct_message':
                setDirectMessages(prev => [...prev, data.message]);
                break;
                
              case 'direct_message_updated':
                setDirectMessages(prev => 
                  prev.map(msg => 
                    msg.id === data.message.id ? data.message : msg
                  )
                );
                break;
                
              case 'direct_message_deleted':
                setDirectMessages(prev => 
                  prev.filter(msg => msg.id !== data.messageId)
                );
                break;
                
              case 'direct_message_read':
                setDirectMessages(prev => 
                  prev.map(msg => 
                    msg.id === data.messageId 
                      ? { ...msg, isRead: true } 
                      : msg
                  )
                );
                break;
                
              case 'reaction_added':
                setRoomMessages(prev => 
                  prev.map(msg => {
                    if (msg.id === data.messageId) {
                      // Create a new reactions array or use existing one
                      const currentReactions = msg.reactions || [];
                      // Avoid duplicating reactions
                      const reactionExists = currentReactions.some(
                        r => r.userId === data.reaction.userId && r.emoji === data.reaction.emoji
                      );
                      
                      if (!reactionExists) {
                        return {
                          ...msg,
                          reactions: [...currentReactions, data.reaction]
                        };
                      }
                    }
                    return msg;
                  })
                );
                break;
                
              case 'reaction_removed':
                setRoomMessages(prev => 
                  prev.map(msg => {
                    if (msg.id === data.messageId && msg.reactions) {
                      return {
                        ...msg,
                        reactions: msg.reactions.filter(
                          r => !(r.userId === data.userId && r.emoji === data.emoji)
                        )
                      };
                    }
                    return msg;
                  })
                );
                break;
                
              case 'error':
                toast({
                  title: "Error",
                  description: data.message,
                  variant: "destructive",
                });
                break;
                
              case 'banned_from_room':
                // Notify the user they've been banned
                toast({
                  title: "Access Denied",
                  description: data.message || "You have been banned from this room",
                  variant: "destructive",
                });
                
                // Force leave the room
                if (currentRoomId === data.roomId) {
                  setCurrentRoomId(null);
                  setRoomMessages([]);
                  setActiveMembers([]);
                }
                
                // Use react-query cache invalidation to refresh the room list
                // This will trigger a room list reload and the banned room won't appear
                // since the server is filtering it out
                queryClient.invalidateQueries({ queryKey: ['/api/rooms'] });
                break;
                
              default:
                console.warn('Unknown message type:', data.type);
            }
          } catch (error) {
            console.error('Error parsing WebSocket message:', error);
          }
        };
      } catch (err) {
        console.error("Error creating WebSocket connection:", err);
        toast({
          title: "Connection error",
          description: "Failed to connect to chat server. Retrying...",
          variant: "destructive",
        });
        // Retry connection after a delay
        if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
        reconnectTimeoutRef.current = setTimeout(() => {
          if (user) connectSocket();
        }, 3000);
      }
    };
    
    // Start connection process
    connectSocket();

    // Clean up on unmount
    return () => {
      if (socketRef.current) {
        socketRef.current.close();
      }
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
    };
  }, [user, toast]);

  // Helper functions to interact with WebSocket
  const joinRoom = (roomId: number) => {
    if (!socketRef.current || !connected) {
      toast({
        title: "Connection error",
        description: "Not connected to chat server",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    setRoomMessages([]);
    setActiveMembers([]);
    setCurrentRoomId(roomId);
    
    socketRef.current.send(JSON.stringify({
      type: 'join_room',
      roomId
    }));
  };

  const leaveRoom = () => {
    if (!socketRef.current || !connected || !currentRoomId) {
      return;
    }

    socketRef.current.send(JSON.stringify({
      type: 'leave_room',
      roomId: currentRoomId
    }));
    
    setCurrentRoomId(null);
    setRoomMessages([]);
    setActiveMembers([]);
  };

  const sendMessage = (content: string, attachmentId?: number | null, replyToId?: number | null) => {
    if (!socketRef.current || !connected || !currentRoomId) {
      toast({
        title: "Connection error",
        description: "Not connected to chat server",
        variant: "destructive",
      });
      return;
    }

    if (!content.trim() && !attachmentId) {
      return;
    }
    
    // Check if user is muted
    if (isMuted) {
      const remainingTime = muteEndTime ? formatRemainingTime(muteEndTime) : '';
      toast({
        title: "You are muted",
        description: `You cannot send messages while muted${remainingTime ? ` (${remainingTime} remaining)` : ''}`,
        variant: "destructive",
      });
      return;
    }

    const messageData = {
      type: 'message',
      content,
      attachmentId: attachmentId || null,
      replyToId: replyToId || null
    };
    
    console.log("WebSocket sending message:", messageData);
    
    socketRef.current.send(JSON.stringify(messageData));
  };
  
  // Format remaining time for toast notifications
  const formatRemainingTime = (endTime: Date): string => {
    const now = new Date();
    if (now > endTime) return '';
    
    const diffMs = endTime.getTime() - now.getTime();
    const diffSec = Math.floor(diffMs / 1000);
    
    if (diffSec < 60) {
      return `${diffSec} second${diffSec !== 1 ? 's' : ''}`;
    } else if (diffSec < 3600) {
      const minutes = Math.floor(diffSec / 60);
      return `${minutes} minute${minutes !== 1 ? 's' : ''}`;
    } else if (diffSec < 86400) {
      const hours = Math.floor(diffSec / 3600);
      return `${hours} hour${hours !== 1 ? 's' : ''}`;
    } else {
      const days = Math.floor(diffSec / 86400);
      return `${days} day${days !== 1 ? 's' : ''}`;
    }
  };

  const editMessage = (messageId: number, content: string) => {
    if (!socketRef.current || !connected || !currentRoomId) {
      toast({
        title: "Connection error",
        description: "Not connected to chat server",
        variant: "destructive",
      });
      return;
    }

    if (!content.trim()) {
      return;
    }

    socketRef.current.send(JSON.stringify({
      type: 'edit_message',
      messageId,
      content
    }));
  };

  const deleteMessage = (messageId: number) => {
    if (!socketRef.current || !connected || !currentRoomId) {
      toast({
        title: "Connection error",
        description: "Not connected to chat server",
        variant: "destructive",
      });
      return;
    }

    socketRef.current.send(JSON.stringify({
      type: 'delete_message',
      messageId
    }));
  };
  
  const addReaction = (messageId: number, emoji: string) => {
    if (!socketRef.current || !connected || !currentRoomId) {
      toast({
        title: "Connection error",
        description: "Not connected to chat server",
        variant: "destructive",
      });
      return;
    }

    socketRef.current.send(JSON.stringify({
      type: 'add_reaction',
      messageId,
      emoji
    }));
  };
  
  const removeReaction = async (messageId: number, emoji: string) => {
    if (!socketRef.current || !connected || !currentRoomId) {
      toast({
        title: "Connection error",
        description: "Not connected to chat server",
        variant: "destructive",
      });
      return;
    }

    console.log(`Sending remove_reaction request for message ${messageId}, emoji ${emoji}`);
    
    // First try REST API since it's more reliable for this operation
    try {
      const encodedEmoji = encodeURIComponent(emoji);
      console.log(`Removing reaction via REST API: /api/messages/${messageId}/reactions/${encodedEmoji}`);
      
      const response = await fetch(`/api/messages/${messageId}/reactions/${encodedEmoji}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        }
      });
      
      if (response.ok) {
        console.log("REST API reaction removal successful");
        
        // Manually update the roomMessages state to reflect the removal
        // This ensures the UI updates even if the socket event is missed
        const userId = user?.id;
        if (userId) {
          setRoomMessages(prev => 
            prev.map(msg => {
              if (msg.id === messageId && msg.reactions) {
                return {
                  ...msg,
                  reactions: msg.reactions.filter(
                    r => !(r.userId === userId && r.emoji === emoji)
                  )
                };
              }
              return msg;
            })
          );
        }
      } else {
        console.error("REST API reaction removal failed with status:", response.status);
        
        // Fallback to socket if REST fails
        const messageData = {
          type: 'remove_reaction',
          messageId,
          emoji
        };
        
        console.log('Fallback: Sending reaction removal via socket:', messageData);
        socketRef.current.send(JSON.stringify(messageData));
      }
    } catch (error) {
      console.error("Error during reaction removal:", error);
      
      // Also try socket as a final fallback
      const messageData = {
        type: 'remove_reaction',
        messageId,
        emoji
      };
      
      console.log('Error fallback: Sending reaction removal via socket:', messageData);
      socketRef.current.send(JSON.stringify(messageData));
    }
  };
  
  // Direct message methods
  const joinDirectChat = (userId: number) => {
    if (!socketRef.current || !connected) {
      toast({
        title: "Connection error",
        description: "Not connected to chat server",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    setDirectMessages([]);
    setCurrentDirectChatUserId(userId);
    
    socketRef.current.send(JSON.stringify({
      type: 'join_direct_chat',
      userId
    }));
  };

  const leaveDirectChat = () => {
    if (!socketRef.current || !connected || !currentDirectChatUserId) {
      return;
    }

    socketRef.current.send(JSON.stringify({
      type: 'leave_direct_chat'
    }));
    
    setCurrentDirectChatUserId(null);
    setDirectMessages([]);
  };

  const sendDirectMessage = (receiverId: number, content: string, attachmentId?: number | null) => {
    if (!socketRef.current || !connected) {
      toast({
        title: "Connection error",
        description: "Not connected to chat server",
        variant: "destructive",
      });
      return;
    }

    if (!content.trim() && !attachmentId) {
      return;
    }

    const messageData = {
      type: 'direct_message',
      receiverId,
      content,
      attachmentId: attachmentId || null
    };
    
    console.log("WebSocket sending direct message:", messageData);
    
    socketRef.current.send(JSON.stringify(messageData));
  };

  const editDirectMessage = (messageId: number, content: string) => {
    if (!socketRef.current || !connected) {
      toast({
        title: "Connection error",
        description: "Not connected to chat server",
        variant: "destructive",
      });
      return;
    }

    if (!content.trim()) {
      return;
    }

    socketRef.current.send(JSON.stringify({
      type: 'edit_direct_message',
      messageId,
      content
    }));
  };

  const deleteDirectMessage = (messageId: number) => {
    if (!socketRef.current || !connected) {
      toast({
        title: "Connection error",
        description: "Not connected to chat server",
        variant: "destructive",
      });
      return;
    }

    socketRef.current.send(JSON.stringify({
      type: 'delete_direct_message',
      messageId
    }));
  };
  
  const markDirectMessageAsRead = (messageId: number) => {
    if (!socketRef.current || !connected) {
      toast({
        title: "Connection error",
        description: "Not connected to chat server",
        variant: "destructive",
      });
      return;
    }

    socketRef.current.send(JSON.stringify({
      type: 'mark_direct_message_read',
      messageId
    }));
  };

  // Check active_members for user mute status
  useEffect(() => {
    if (!user) return;
    
    const currentUserInRoom = activeMembers.find(member => 
      member.userId === user.id && member.roomId === currentRoomId
    );
    
    if (currentUserInRoom) {
      setIsMuted(!!currentUserInRoom.isMuted);
      setMuteEndTime(currentUserInRoom.muteEndTime ? new Date(currentUserInRoom.muteEndTime) : null);
    } else {
      setIsMuted(false);
      setMuteEndTime(null);
    }

    // Setup interval to check if mute has expired
    if (muteCheckIntervalRef.current) {
      clearInterval(muteCheckIntervalRef.current);
    }
    
    muteCheckIntervalRef.current = setInterval(() => {
      if (muteEndTime && new Date() > muteEndTime) {
        setIsMuted(false);
        setMuteEndTime(null);
      }
    }, 1000);
    
    return () => {
      if (muteCheckIntervalRef.current) {
        clearInterval(muteCheckIntervalRef.current);
      }
    };
  }, [activeMembers, currentRoomId, user, muteEndTime]);

  return (
    <SocketContext.Provider
      value={{
        connected,
        socket: socketRef.current,
        joinRoom,
        leaveRoom,
        sendMessage,
        editMessage,
        deleteMessage,
        addReaction,
        removeReaction,
        sendDirectMessage,
        editDirectMessage,
        deleteDirectMessage,
        markDirectMessageAsRead,
        joinDirectChat,
        leaveDirectChat,
        roomMessages,
        directMessages,
        activeMembers,
        isLoading,
        isMuted,
        muteEndTime
      }}
    >
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error("useSocket must be used within a SocketProvider");
  }
  return context;
}