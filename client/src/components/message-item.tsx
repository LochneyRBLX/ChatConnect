import { MessageWithUser } from "@shared/schema";
import { format } from "date-fns";
import UserAvatar from "@/components/user-avatar";
import { useState, useRef, useEffect } from "react";
import { useSocket } from "@/hooks/use-socket";
import { Button } from "@/components/ui/button";
import { 
  MoreHorizontal, 
  Pencil, 
  Trash2, 
  Check, 
  X,
  Smile 
} from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import MessageReactions from "@/components/message-reactions";

interface MessageItemProps {
  message: MessageWithUser | any; // Using any temporarily to handle direct messages
  currentUserId?: number;
  showAvatar?: boolean;
  isDirectMessage?: boolean;
  isRead?: boolean;
  onDeleteMessage?: (messageId: number) => void;
  onEditMessage?: (messageId: number, content: string) => void;
  isCurrentUser?: boolean;
  showUserInfo?: boolean;
}

export default function MessageItem({
  message,
  currentUserId,
  showAvatar,
  isDirectMessage = false,
  isRead,
  onDeleteMessage,
  onEditMessage,
  isCurrentUser,
  showUserInfo
}: MessageItemProps) {
  const { editMessage: socketEditMessage, deleteMessage: socketDeleteMessage } = useSocket();
  
  // Handle isCurrentUser if it's not directly provided (for backward compatibility)
  const isCurrentUserMessage = isCurrentUser !== undefined 
    ? isCurrentUser 
    : (currentUserId !== undefined && message.userId === currentUserId);
    
  // Handle showUserInfo if it's not directly provided (for backward compatibility)
  const shouldShowUserInfo = showUserInfo !== undefined 
    ? showUserInfo 
    : showAvatar;
    
  // Use the appropriate edit/delete functions
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(message.content);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  
  // Handle the date properly (fix possible invalid date issue)
  const messageDate = typeof message.createdAt === 'string' ? 
    new Date(message.createdAt) : message.createdAt;
    
  const formattedTime = !isNaN(messageDate.getTime()) 
    ? format(messageDate, 'h:mm a') 
    : '—';
  const formattedDate = !isNaN(messageDate.getTime()) 
    ? format(messageDate, 'MMM d, yyyy') 
    : 'Date unknown';
  
  useEffect(() => {
    if (isEditing && textareaRef.current) {
      textareaRef.current.focus();
      textareaRef.current.setSelectionRange(
        textareaRef.current.value.length,
        textareaRef.current.value.length
      );
    }
  }, [isEditing]);
  
  const handleEditStart = () => {
    setIsEditing(true);
  };
  
  const handleDeleteMessage = () => {
    if (onDeleteMessage) {
      onDeleteMessage(message.id);
    } else if (socketDeleteMessage) {
      socketDeleteMessage(message.id);
    }
  };
  
  const handleSaveEdit = () => {
    if (editContent.trim() !== '') {
      if (onEditMessage) {
        onEditMessage(message.id, editContent);
      } else if (socketEditMessage) {
        socketEditMessage(message.id, editContent);
      }
      setIsEditing(false);
    }
  };
  
  const handleCancelEdit = () => {
    setEditContent(message.content);
    setIsEditing(false);
  };

  // Highlight @mentions in the content
  const renderContent = (content: string) => {
    // Regular expression to find @username mentions with word boundaries
    // This will match @username but not something@username or @username123text
    const parts = content.split(/(\s@[a-zA-Z0-9_]+\b|^@[a-zA-Z0-9_]+\b)/g);
    
    return parts.map((part, index) => {
      const trimmedPart = part.trim();
      if (trimmedPart.startsWith('@')) {
        // Return the original part (with spaces) but highlight the actual mention
        return (
          <span key={index}>
            {part.startsWith(' ') ? ' ' : ''}
            <span className="bg-primary-100 dark:bg-primary-900/50 text-primary-700 dark:text-primary-300 px-1 py-0.5 rounded font-medium">
              {trimmedPart}
            </span>
          </span>
        );
      }
      return part;
    });
  };
  
  // Read status indicator for direct messages
  const ReadStatus = () => {
    if (!isDirectMessage || !isCurrentUserMessage) return null;
    
    return (
      <div className="text-xs text-gray-500 dark:text-gray-400 mt-1 text-right">
        {isRead ? (
          <span>Read</span>
        ) : (
          <span>Sent</span>
        )}
      </div>
    );
  };
  
  // Message Options Dropdown for current user's messages
  const MessageOptions = () => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity">
          <MoreHorizontal className="h-4 w-4" />
          <span className="sr-only">More options</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => handleEditStart()} className="flex items-center gap-2">
          <Pencil className="h-4 w-4" />
          <span>Edit</span>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={() => handleDeleteMessage()}
          className="text-red-500 flex items-center gap-2"
        >
          <Trash2 className="h-4 w-4" />
          <span>Delete</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
  
  // System messages have a different style
  if (message.isSystemMessage) {
    return (
      <div className="flex justify-center">
        <div className="bg-gray-100 dark:bg-gray-800 rounded-full px-3 py-1 text-xs text-gray-500 dark:text-gray-400">
          {message.content}
        </div>
      </div>
    );
  }
  
  if (isCurrentUserMessage) {
    return (
      <div className="flex items-start justify-end space-x-3 group">
        <div className="flex-1 flex justify-end">
          <div className="space-y-2 max-w-md">
            <div className="flex items-baseline justify-end">
              <span className="mr-2 text-xs text-gray-500 dark:text-gray-400" title={formattedDate}>{formattedTime}</span>
              <span className="font-medium text-sm">{shouldShowUserInfo ? "You" : ""}</span>
            </div>
            
            <div className="flex items-start space-x-2">
              {!isEditing && (
                <MessageOptions />
              )}
              
              <div className="bg-primary-100 dark:bg-primary-900/30 rounded-2xl rounded-tr-none py-2 px-3 inline-block ml-auto shadow-sm">
                {isEditing ? (
                  <div className="space-y-2">
                    <Textarea
                      ref={textareaRef}
                      value={editContent}
                      onChange={(e) => setEditContent(e.target.value)}
                      className="min-h-[60px] w-full bg-transparent border-0 focus:ring-0 p-0 text-sm resize-none outline-none"
                    />
                    <div className="flex justify-end space-x-2">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={handleCancelEdit}
                        className="h-7 px-2 text-xs"
                      >
                        <X className="h-3 w-3 mr-1" />
                        Cancel
                      </Button>
                      <Button
                        size="sm"
                        onClick={handleSaveEdit}
                        className="h-7 px-2 text-xs"
                      >
                        <Check className="h-3 w-3 mr-1" />
                        Save
                      </Button>
                    </div>
                  </div>
                ) : (
                  <>
                    <p className="text-sm whitespace-pre-wrap">{renderContent(message.content)}</p>
                    {message.edited && (
                      <span className="text-xs text-gray-500 dark:text-gray-400 ml-1">(edited)</span>
                    )}
                    {message.reactions && message.reactions.length > 0 && (
                      <MessageReactions messageId={message.id} reactions={message.reactions} />
                    )}
                  </>
                )}
              </div>
            </div>
            <ReadStatus />
          </div>
        </div>
        {shouldShowUserInfo && (
          <UserAvatar username={message.user.displayName} size="small" />
        )}
      </div>
    );
  }
  
  return (
    <div className="flex items-start space-x-3">
      {shouldShowUserInfo ? (
        <UserAvatar username={message.user.displayName} size="small" />
      ) : (
        <div className="w-8 h-8 flex-shrink-0"></div> // Placeholder for alignment
      )}
      <div className="flex-1 space-y-2">
        <div className="flex items-baseline">
          {shouldShowUserInfo && (
            <span className="font-medium text-sm">{message.user.displayName}</span>
          )}
          <span className="ml-2 text-xs text-gray-500 dark:text-gray-400" title={formattedDate}>{formattedTime}</span>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-2xl rounded-tl-none py-2 px-3 inline-block shadow-sm">
          <p className="text-sm whitespace-pre-wrap">{renderContent(message.content)}</p>
          {message.edited && (
            <span className="text-xs text-gray-500 dark:text-gray-400 ml-1">(edited)</span>
          )}
          {message.reactions && message.reactions.length > 0 && (
            <MessageReactions messageId={message.id} reactions={message.reactions} />
          )}
        </div>
      </div>
    </div>
  );
}
