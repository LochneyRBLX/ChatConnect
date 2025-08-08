import { useSocket } from "@/hooks/use-socket";
import { useEffect, useRef, useState } from "react";
import { format } from "date-fns";
import { MessageWithUser, User } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, X } from "lucide-react";
import UserAvatar from "@/components/user-avatar";
import MessageItem from "@/components/message-item";
import EmojiPicker from "@/components/emoji-picker";
import FileUploader from "@/components/file-uploader";
import MessageReply from "@/components/message-reply";

interface ChatWindowProps {
  roomName: string;
  currentUser: Omit<User, "password">;
}

export default function ChatWindow({ roomName, currentUser }: ChatWindowProps) {
  const { sendMessage, roomMessages, isLoading, isMuted, muteEndTime } = useSocket();
  const [message, setMessage] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [charactersCount, setCharactersCount] = useState(0);
  const [currentAttachmentId, setCurrentAttachmentId] = useState<number | null>(null);
  const [replyingTo, setReplyingTo] = useState<MessageWithUser | null>(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const MAX_CHARACTERS = 500;
  
  // Format remaining mute time
  const formatRemainingMuteTime = () => {
    if (!muteEndTime) return "";
    
    const now = new Date();
    if (now > muteEndTime) return "";
    
    const diffMs = muteEndTime.getTime() - now.getTime();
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

  // Scroll to bottom when new messages arrive
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [roomMessages]);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (message.trim() || currentAttachmentId) {
      console.log("Sending message with attachment:", {
        messageText: message,
        attachmentId: currentAttachmentId,
        replyToId: replyingTo?.id
      });
      
      sendMessage(message, currentAttachmentId, replyingTo?.id);
      setMessage("");
      setCharactersCount(0);
      setCurrentAttachmentId(null);
      setReplyingTo(null);
    }
  };
  
  const handleEmojiSelect = (emoji: string) => {
    setMessage(prev => prev + emoji);
    setCharactersCount(prev => prev + emoji.length);
  };
  
  const handleReply = (messageToReply: MessageWithUser) => {
    setReplyingTo(messageToReply);
  };
  
  const handleFileUploaded = (attachmentId: number) => {
    setCurrentAttachmentId(attachmentId);
  };

  const handleMessageChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    if (value.length <= MAX_CHARACTERS) {
      setMessage(value);
      setCharactersCount(value.length);
    }
  };

  // Auto-resize textarea
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [message]);

  // Group messages by date for displaying date separators
  const groupedMessages = roomMessages.reduce((groups, message) => {
    try {
      const messageDate = new Date(message.createdAt);
      // Skip messages with invalid dates
      if (isNaN(messageDate.getTime())) {
        return groups;
      }
      
      const date = format(messageDate, 'yyyy-MM-dd');
      if (!groups[date]) {
        groups[date] = [];
      }
      groups[date].push(message);
    } catch (error) {
      console.error("Error processing message date:", error);
    }
    return groups;
  }, {} as Record<string, typeof roomMessages>);

  return (
    <div className="chat-container">
      {/* Messages area with fixed height and proper scrolling */}
      <div className="chat-messages">
        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <span className="ml-2">Loading messages...</span>
          </div>
        ) : roomMessages.length === 0 ? (
          <div className="chat-messages-inner flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 bg-primary-100 dark:bg-primary-900/30 rounded-full flex items-center justify-center mb-4">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-primary-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
              </svg>
            </div>
            <h3 className="text-lg font-medium mb-2">Welcome to {roomName} on ChillZone!</h3>
            <p className="text-gray-500 dark:text-gray-400 mb-6">
              This is the beginning of the room. Send a message, emoji, or file to start the conversation!
            </p>
          </div>
        ) : (
          <div className="chat-messages-inner">
            {Object.entries(groupedMessages).map(([date, messages]) => (
              <div key={date} className="space-y-4 w-full">
                {/* Date separator */}
                <div className="flex justify-center">
                  <div className="bg-gray-100 dark:bg-gray-800 rounded-full px-3 py-1 text-xs text-gray-500 dark:text-gray-400">
                    {(() => {
                      try {
                        const dateObj = new Date(date);
                        return !isNaN(dateObj.getTime()) 
                          ? format(dateObj, 'EEEE, MMMM d, yyyy')
                          : 'Unknown date';
                      } catch (e) {
                        return 'Unknown date';
                      }
                    })()}
                  </div>
                </div>
                
                {/* Messages */}
                {messages.map((msg, index) => (
                  <MessageItem
                    key={msg.id}
                    message={msg}
                    currentUserId={currentUser.id}
                    isCurrentUser={msg.user.id === currentUser.id}
                    showUserInfo={index === 0 || messages[index - 1]?.user.id !== msg.user.id}
                    onReply={handleReply}
                  />
                ))}
              </div>
            ))}
            <div ref={messagesEndRef} id="messages-end" />
          </div>
        )}
      </div>
      
      {/* Message input area */}
      <div className="chat-input">
        {currentAttachmentId && (
          <div className="mb-2 px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded flex items-center justify-between">
            <span className="text-sm">Attachment ready to send</span>
            <Button
              variant="ghost"
              size="sm"
              className="h-6 w-6 p-0 rounded-full"
              onClick={() => setCurrentAttachmentId(null)}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
              <span className="sr-only">Remove attachment</span>
            </Button>
          </div>
        )}
        
        {replyingTo && (
          <div className="mb-2 px-3 py-2 bg-gray-100 dark:bg-gray-800 rounded-lg border-l-4 border-primary flex items-start justify-between">
            <div className="flex-1">
              <p className="text-xs text-primary font-medium mb-1">
                Replying to {replyingTo.user.displayName}
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-300 truncate">
                {replyingTo.content.length > 50 
                  ? replyingTo.content.substring(0, 50) + "..." 
                  : replyingTo.content}
              </p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="h-6 w-6 p-0 rounded-full"
              onClick={() => setReplyingTo(null)}
            >
              <X className="h-4 w-4" />
              <span className="sr-only">Cancel reply</span>
            </Button>
          </div>
        )}
        
        {isMuted && (
          <div className="mb-2 px-3 py-2 bg-red-50 dark:bg-red-900/20 rounded-lg border-l-4 border-red-500 flex items-center justify-between">
            <div className="flex-1">
              <p className="text-sm text-red-600 dark:text-red-400 font-medium">
                You are muted in this chat{muteEndTime ? ` for ${formatRemainingMuteTime()}` : ''}
              </p>
            </div>
          </div>
        )}
        
        <form className="flex items-end gap-2" onSubmit={handleSendMessage}>
          <FileUploader onFileUploaded={handleFileUploaded} />
          <div className="flex-1 bg-gray-100 dark:bg-gray-700 rounded-lg px-3 py-2 focus-within:ring-2 focus-within:ring-primary-500 dark:focus-within:ring-primary-400">
            <div className="relative">
              <Textarea
                ref={textareaRef}
                value={message}
                onChange={handleMessageChange}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    if ((message.trim() || currentAttachmentId) && !isMuted) {
                      handleSendMessage(e as any);
                    }
                  }
                }}
                placeholder="Type a message..."
                className="w-full bg-transparent border-0 focus:ring-0 p-0 text-sm max-h-32 resize-none outline-none"
                rows={1}
                maxLength={MAX_CHARACTERS}
              />
              <div className="absolute right-0 bottom-0 text-xs text-gray-500 dark:text-gray-400">
                <span>{charactersCount}</span>/{MAX_CHARACTERS}
              </div>
            </div>
          </div>
          <div className="relative">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="rounded-full"
              onClick={() => setShowEmojiPicker(!showEmojiPicker)}
            >
              <span className="text-xl">😊</span>
            </Button>
            
            {showEmojiPicker && (
              <div className="absolute bottom-12 right-0 z-10">
                <EmojiPicker 
                  onSelect={(emoji) => {
                    handleEmojiSelect(emoji);
                    setShowEmojiPicker(false);
                  }}
                  onClose={() => setShowEmojiPicker(false)}
                />
              </div>
            )}
          </div>
          <Button 
            type="submit" 
            size="icon"
            className="rounded-full"
            disabled={!message.trim() && !currentAttachmentId}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="22" y1="2" x2="11" y2="13"></line>
              <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
            </svg>
          </Button>
        </form>
      </div>
    </div>
  );
}
