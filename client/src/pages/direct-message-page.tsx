import { useState, useEffect, useRef } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useSocket } from "@/hooks/use-socket";
import { DirectMessageWithUser, User, RoomWithDetails } from "@shared/schema";
import { Loader2, ArrowLeft, Paperclip, Send, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import UserAvatar from "@/components/user-avatar";
import MessageItem from "@/components/message-item";
import EmojiPicker from "@/components/emoji-picker";
import FileUploader from "@/components/file-uploader";
import StartDmModal from "@/components/start-dm-modal";
import { format } from "date-fns";

export default function DirectMessagePage() {
  const { userId } = useParams();
  const [, navigate] = useLocation();
  const { user: currentUser, logoutMutation } = useAuth();
  const { 
    socket, 
    connected, 
    sendDirectMessage, 
    editDirectMessage, 
    deleteDirectMessage,
    joinDirectChat,
    leaveDirectChat,
    directMessages
  } = useSocket();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [messageInput, setMessageInput] = useState("");
  // Use messages from the socket context but maintain local state for transitional messages
  const [messages, setMessages] = useState<DirectMessageWithUser[]>([]);
  
  // Sync with directMessages from socket context when it changes
  useEffect(() => {
    if (directMessages.length > 0) {
      setMessages(directMessages);
    }
  }, [directMessages]);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showFileUploader, setShowFileUploader] = useState(false);
  const [showStartDmModal, setShowStartDmModal] = useState(false);
  const [attachmentId, setAttachmentId] = useState<number | null>(null);
  
  // Fetch rooms for the sidebar
  const {
    data: rooms = [] as RoomWithDetails[],
    refetch: refetchRooms
  } = useQuery<RoomWithDetails[]>({
    queryKey: ["/api/rooms"],
  });
  
  // Fetch the other user's details
  const {
    data: otherUser,
    isLoading: isLoadingUser,
    isError: isErrorUser
  } = useQuery<Omit<User, "password">>({
    queryKey: [`/api/users/${userId}`],
    enabled: !!userId,
  });
  
  useEffect(() => {
    if (connected && userId) {
      // Join the direct chat using the socket hook method
      joinDirectChat(parseInt(userId));
      
      // Clean up when leaving
      return () => {
        leaveDirectChat();
      };
    }
  }, [connected, userId, joinDirectChat, leaveDirectChat]);
  
  useEffect(() => {
    if (socket && connected) {
      const handleMessage = (event: MessageEvent) => {
        const data = JSON.parse(event.data);
        
        if (data.type === 'direct_chat_history') {
          setMessages(data.messages);
          setTimeout(() => scrollToBottom(), 100);
        } else if (data.type === 'direct_message') {
          if (
            userId && (
              data.message.senderId === parseInt(userId) || 
              data.message.receiverId === parseInt(userId)
            )
          ) {
            setMessages(prev => [...prev, data.message]);
            
            // Mark as read if the current user is the receiver
            if (currentUser && data.message.receiverId === currentUser.id && !data.message.isRead) {
              // Send message to mark as read
              socket.send(JSON.stringify({
                type: 'mark_direct_message_read',
                messageId: data.message.id
              }));
            }
            
            setTimeout(() => scrollToBottom(), 100);
          }
        } else if (data.type === 'direct_message_read') {
          setMessages(prev => 
            prev.map(m => 
              m.id === data.messageId 
                ? { ...m, isRead: true } 
                : m
            )
          );
        } else if (data.type === 'direct_message_updated') {
          setMessages(prev =>
            prev.map(m =>
              m.id === data.message.id
                ? data.message
                : m
            )
          );
        } else if (data.type === 'direct_message_deleted') {
          setMessages(prev => prev.filter(m => m.id !== data.messageId));
        }
      };
      
      socket.addEventListener('message', handleMessage);
      
      return () => {
        socket.removeEventListener('message', handleMessage);
      };
    }
  }, [socket, connected, userId, currentUser?.id]);
  
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };
  
  const handleSendMessage = () => {
    if (!socket || !connected || (!messageInput.trim() && !attachmentId)) return;
    
    if (userId) {
      // Use the sendDirectMessage method from the socket hook
      sendDirectMessage(parseInt(userId), messageInput.trim(), attachmentId);
    }
    
    setMessageInput("");
    setAttachmentId(null);
    setShowFileUploader(false);
  };
  
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };
  
  const handleEmojiSelect = (emoji: string) => {
    setMessageInput(prev => prev + emoji);
    setShowEmojiPicker(false);
  };
  
  const handleFileUploaded = (id: number) => {
    setAttachmentId(id);
    setShowFileUploader(false);
  };
  
  const handleDeleteMessage = (messageId: number) => {
    if (!socket || !connected) return;
    
    // Use the deleteDirectMessage method from the socket hook
    deleteDirectMessage(messageId);
  };
  
  const handleEditMessage = (messageId: number, newContent: string) => {
    if (!socket || !connected) return;
    
    // Use the editDirectMessage method from the socket hook
    editDirectMessage(messageId, newContent);
  };
  
  // Group messages by date
  const groupedMessages: { [date: string]: DirectMessageWithUser[] } = {};
  messages.forEach(message => {
    const date = format(new Date(message.createdAt), 'MMMM d, yyyy');
    if (!groupedMessages[date]) {
      groupedMessages[date] = [];
    }
    groupedMessages[date].push(message);
  });
  
  const handleStartDmSuccess = (newUserId: number) => {
    setShowStartDmModal(false);
    // Navigate to the new DM chat
    navigate(`/dm/${newUserId}`);
  };

  return (
    <div className="app-container">
      {/* Start DM Modal */}
      {showStartDmModal && currentUser && (
        <StartDmModal 
          onClose={() => setShowStartDmModal(false)}
          onSuccess={handleStartDmSuccess}
        />
      )}
      
      <div className="min-h-screen bg-[#e7e7e7] text-[#333] dark:bg-[#17191d] dark:text-[#ddd]">
        {/* Main content */}
        <main className="flex min-h-screen w-full flex-col bg-[#e7e7e7] dark:bg-[#17191d]">
          <header className="sticky top-0 z-30 flex h-11 shrink-0 items-center justify-between border-b border-[#174f82] bg-[#286090] px-5 text-white shadow-sm"><div className="flex items-center gap-5"><button onClick={() => navigate("/")} className="text-lg font-black tracking-tight">CHATCONNECT</button><nav className="hidden items-center gap-4 text-xs font-bold sm:flex"><a href="/" className="opacity-80 hover:opacity-100">HOME</a><a href="/friends" className="opacity-80 hover:opacity-100">FRIENDS</a><a href="/profile" className="opacity-80 hover:opacity-100">PROFILE</a></nav></div><span className="text-xs">COMMUNITY</span></header>
          {/* Header */}
          <header className="bg-white dark:bg-[#22262d] border-b border-[#c4c4c4] dark:border-[#343b44] py-2 px-4 flex items-center flex-shrink-0">
            <Button 
              variant="ghost" 
              size="icon" 
              className="mr-2 md:hidden"
              onClick={() => navigate("/")}
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            
            {isLoadingUser ? (
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 rounded-full bg-gray-200 dark:bg-gray-700 animate-pulse"></div>
                <div className="h-4 w-32 bg-gray-200 dark:bg-gray-700 rounded animate-pulse"></div>
              </div>
            ) : isErrorUser ? (
              <div className="text-red-500">Failed to load user</div>
            ) : (
              <div className="flex items-center space-x-3">
                <div className="relative">
                  <UserAvatar username={otherUser?.displayName || ''} />
                  <div className={`absolute bottom-0 right-0 w-3 h-3 ${
                    otherUser?.status === 'ONLINE' ? 'status-online' :
                    otherUser?.status === 'AWAY' ? 'status-away' :
                    otherUser?.status === 'BUSY' ? 'status-busy' :
                    'status-offline'
                  } rounded-full border-2 border-white dark:border-gray-800`}></div>
                </div>
                <div>
                  <p className="font-medium">{otherUser?.displayName}</p>
                  <p className="text-xs text-[#777] dark:text-[#aaa]">
                    {otherUser?.statusMessage || (
                      <>
                        <span className={`inline-block w-2 h-2 ${
                          otherUser?.status === 'ONLINE' ? 'status-online' :
                          otherUser?.status === 'AWAY' ? 'status-away' :
                          otherUser?.status === 'BUSY' ? 'status-busy' :
                          'status-offline'
                        } rounded-full mr-1`}></span>
                        {otherUser?.status === 'ONLINE' ? 'Online' :
                         otherUser?.status === 'AWAY' ? 'Away' :
                         otherUser?.status === 'BUSY' ? 'Busy' : 'Offline'}
                      </>
                    )}
                  </p>
                </div>
              </div>
            )}
          </header>
          
          {/* Messages area with improved layout structure to fix the black void */}
          <div className="chat-container">
            <div className="chat-messages p-4">
              {messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-gray-500 dark:text-gray-400">
                  {isLoadingUser ? (
                    <Loader2 className="h-6 w-6 animate-spin mb-2" />
                  ) : (
                    <>
                      <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mb-4">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-gray-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                        </svg>
                      </div>
                      <p className="text-lg font-medium mb-1">No messages yet</p>
                      <p className="text-sm text-center">Say hello to start the conversation!</p>
                    </>
                  )}
                </div>
              ) : (
                <div className="space-y-6">
                  {Object.keys(groupedMessages).map(date => (
                    <div key={date}>
                      <div className="relative mb-4">
                        <div className="absolute inset-0 flex items-center">
                          <div className="w-full border-t border-gray-200 dark:border-gray-700"></div>
                        </div>
                        <div className="relative flex justify-center">
                          <span className="bg-gray-50 dark:bg-gray-900 px-2 text-xs text-gray-500 dark:text-gray-400">
                            {date}
                          </span>
                        </div>
                      </div>
                      
                      <div className="space-y-3">
                        {groupedMessages[date].map((message) => (
                          <div key={message.id} className={`flex ${message.senderId === currentUser?.id ? 'justify-end' : 'justify-start'}`}>
                            <div className={`max-w-[80%] ${message.senderId === currentUser?.id ? 'order-2' : 'order-1'}`}>
                              <MessageItem
                                message={{
                                  id: message.id,
                                  content: message.content,
                                  userId: message.senderId,
                                  createdAt: new Date(message.createdAt),
                                  isSystemMessage: false,
                                  edited: message.edited,
                                  isForwarded: message.isForwarded || false,
                                  user: message.sender, // Map sender directly to user
                                  attachment: message.attachment
                                }}
                                isCurrentUser={message.senderId === currentUser?.id}
                                currentUserId={currentUser?.id || 0}
                                onDeleteMessage={handleDeleteMessage}
                                onEditMessage={handleEditMessage}
                                showAvatar={message.senderId !== currentUser?.id}
                                showUserInfo={true}
                                isDirectMessage={true}
                                isRead={message.isRead}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                  <div ref={messagesEndRef} id="messages-end" />
                </div>
              )}
            </div>
          </div>
        
          {/* Input area */}
          <div className="chat-input bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 p-3">
            {showEmojiPicker && (
              <div className="mb-2">
                <EmojiPicker onSelect={handleEmojiSelect} />
              </div>
            )}
            
            {showFileUploader && (
              <div className="mb-2">
                <FileUploader onFileUploaded={handleFileUploaded} />
              </div>
            )}
            
            {attachmentId && (
              <div className="mb-2 px-3 py-1.5 bg-gray-100 dark:bg-gray-700 rounded-md flex items-center justify-between">
                <span className="text-sm">Attachment ready to send</span>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-6 w-6"
                  onClick={() => setAttachmentId(null)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            )}
            
            <div className="flex gap-2">
              <Button
                variant="ghost"
                size="icon"
                className="flex-shrink-0"
                onClick={() => {
                  setShowEmojiPicker(!showEmojiPicker);
                  setShowFileUploader(false);
                }}
              >
                <span className="text-xl">😊</span>
              </Button>
              
              <Button
                variant="ghost"
                size="icon"
                className="flex-shrink-0"
                onClick={() => {
                  setShowFileUploader(!showFileUploader);
                  setShowEmojiPicker(false);
                }}
              >
                <Paperclip className="h-5 w-5" />
              </Button>
              
              <Textarea
                placeholder="Type a message..."
                className="min-h-10 resize-none flex-1"
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                onKeyDown={handleKeyDown}
              />
              
              <Button
                className="flex-shrink-0"
                onClick={handleSendMessage}
                disabled={!messageInput.trim() && !attachmentId}
              >
                <Send className="h-5 w-5" />
              </Button>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}