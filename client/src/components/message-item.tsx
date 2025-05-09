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
  Smile,
  MessageSquare,
  UserPlus,
  User
} from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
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
  
  // Debug attachment info when it exists
  useEffect(() => {
    if (message.attachment) {
      console.log("Message has attachment:", message.attachment);
    }
  }, [message]);
  const { editMessage: socketEditMessage, deleteMessage: socketDeleteMessage } = useSocket();
  const { toast } = useToast();
  const [, navigate] = useLocation();
  
  // Handle isCurrentUser if it's not directly provided (for backward compatibility)
  const isCurrentUserMessage = isCurrentUser !== undefined 
    ? isCurrentUser 
    : (currentUserId !== undefined && message.userId === currentUserId);
    
  // Always show usernames for other people's messages
  // If showUserInfo is directly provided, use that value, otherwise show for non-current user messages
  const shouldShowUserInfo = showUserInfo !== undefined 
    ? showUserInfo 
    : !isCurrentUserMessage;
    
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
              <span className="font-medium text-sm">
                You
                <span className="text-xs text-gray-500 ml-1">@{message.user.username}</span>
              </span>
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
                    {message.attachment && (
                      <div className="mb-2">
                        {message.attachment.fileType.startsWith('image/') ? (
                          <div className="relative">
                            <img 
                              src={message.attachment.fileUrl} 
                              alt={message.attachment.fileName || "Attached image"} 
                              className="message-image rounded-lg max-h-[300px] w-auto object-contain bg-gray-50 dark:bg-gray-700"
                              onLoad={(e) => {
                                console.log("Image loaded successfully (current user):", message.attachment.fileUrl);
                                // Ensure the image is visible
                                const target = e.target as HTMLImageElement;
                                target.style.display = 'block';
                              }}
                              onError={() => {
                                console.error("Error loading image (current user):", message.attachment.fileUrl);
                                
                                // Add fallback for error
                                const target = document.querySelector(`img[src="${message.attachment.fileUrl}"]`) as HTMLImageElement;
                                if (!target) return;
                                
                                target.onerror = null; // Prevent infinite loop
                                target.style.display = 'none';
                                
                                // Try with absolute URL
                                let absoluteUrl = message.attachment.fileUrl;
                                if (!absoluteUrl.startsWith('http')) {
                                  const baseUrl = window.location.origin;
                                  absoluteUrl = baseUrl + (absoluteUrl.startsWith('/') ? '' : '/') + absoluteUrl;
                                  console.log("Trying with absolute URL:", absoluteUrl);
                                  
                                  // Create error message
                                  const errorDiv = document.createElement('div');
                                  errorDiv.className = 'image-error bg-gray-100 dark:bg-gray-700 rounded-lg p-3 text-center text-sm';
                                  errorDiv.innerHTML = `
                                    <div class="flex flex-col items-center">
                                      <svg xmlns="http://www.w3.org/2000/svg" class="h-8 w-8 text-gray-400 mb-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                        <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                                        <circle cx="8.5" cy="8.5" r="1.5"></circle>
                                        <polyline points="21 15 16 10 5 21"></polyline>
                                      </svg>
                                      <span>Retrying image...</span>
                                    </div>
                                  `;
                                  
                                  if (target.parentNode) {
                                    target.parentNode.appendChild(errorDiv);
                                  }
                                  
                                  // Create new image with absolute URL
                                  const retryImg = document.createElement('img');
                                  retryImg.src = absoluteUrl;
                                  retryImg.alt = message.attachment.fileName || "Attached image";
                                  retryImg.className = "message-image rounded-lg max-h-[300px] w-auto object-contain bg-gray-50 dark:bg-gray-700";
                                  
                                  // Handle success or failure
                                  retryImg.onload = () => {
                                    console.log("Retry successful with absolute URL:", absoluteUrl);
                                    errorDiv.remove();
                                    retryImg.style.display = 'block';
                                  };
                                  
                                  retryImg.onerror = () => {
                                    console.error("Retry also failed with absolute URL:", absoluteUrl);
                                    errorDiv.innerHTML = `
                                      <div class="flex flex-col items-center">
                                        <svg xmlns="http://www.w3.org/2000/svg" class="h-8 w-8 text-gray-400 mb-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                          <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                                          <circle cx="8.5" cy="8.5" r="1.5"></circle>
                                          <polyline points="21 15 16 10 5 21"></polyline>
                                        </svg>
                                        <span>Image failed to load</span>
                                        <span class="text-xs mt-1">${message.attachment.fileName || ""}</span>
                                      </div>
                                    `;
                                  };
                                  
                                  // Replace the original image
                                  if (target.parentNode) {
                                    target.parentNode.appendChild(retryImg);
                                  }
                                }
                              }}
                            />
                            <div className="text-xs text-gray-500 mt-1 truncate max-w-full">
                              {message.attachment.fileName}
                              <a 
                                href={message.attachment.fileUrl} 
                                download={message.attachment.fileName}
                                className="ml-2 text-primary-600 dark:text-primary-400 hover:underline"
                              >
                                Download
                              </a>
                            </div>
                          </div>
                        ) : message.attachment.fileType.startsWith('video/') ? (
                          <div className="relative">
                            <video 
                              src={message.attachment.fileUrl} 
                              controls
                              className="max-w-full rounded-lg max-h-[300px]"
                            />
                            <div className="text-xs text-gray-500 mt-1 truncate max-w-full flex items-center">
                              {message.attachment.fileName}
                              <a 
                                href={message.attachment.fileUrl} 
                                download={message.attachment.fileName}
                                className="ml-2 text-primary-600 dark:text-primary-400 hover:underline"
                              >
                                Download
                              </a>
                            </div>
                          </div>
                        ) : (
                          <a 
                            href={message.attachment.fileUrl} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="flex items-center p-2 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2 text-gray-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                              <polyline points="14 2 14 8 20 8" />
                              <line x1="16" y1="13" x2="8" y2="13" />
                              <line x1="16" y1="17" x2="8" y2="17" />
                              <polyline points="10 9 9 9 8 9" />
                            </svg>
                            <div className="overflow-hidden">
                              <div className="text-sm font-medium truncate">{message.attachment.fileName}</div>
                              <div className="text-xs text-gray-500">{(message.attachment.fileSize / 1024).toFixed(1)} KB</div>
                            </div>
                          </a>
                        )}
                      </div>
                    )}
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
          <Popover>
            <PopoverTrigger asChild>
              <button className="font-medium text-sm hover:text-primary hover:underline focus:outline-none focus:text-primary focus:underline cursor-pointer">
                {message.user.displayName}
                <span className="text-xs text-gray-500 ml-1">@{message.user.username}</span>
              </button>
            </PopoverTrigger>
            <PopoverContent className="w-64 p-3">
              <div className="flex items-center gap-2 mb-2 pb-2 border-b border-gray-200 dark:border-gray-700">
                <UserAvatar username={message.user.displayName} size="small" />
                <div>
                  <div className="font-medium">{message.user.displayName}</div>
                  <div className="text-xs text-gray-500">@{message.user.username}</div>
                </div>
              </div>
              <div className="flex flex-col gap-1">
                <button 
                  className="text-sm text-left px-2 py-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md flex items-center gap-2"
                  onClick={() => navigate(`/dm/${message.user.id}`)}
                >
                  <MessageSquare className="w-4 h-4" />
                  Send Direct Message
                </button>
                <button 
                  className="text-sm text-left px-2 py-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md flex items-center gap-2"
                  onClick={async () => {
                    try {
                      const response = await apiRequest('POST', `/api/friends/request`, { 
                        friendId: message.user.id 
                      });
                      
                      if (response.ok) {
                        toast({
                          title: "Friend request sent",
                          description: `Friend request sent to ${message.user.displayName}`,
                        });
                      } else {
                        const data = await response.json();
                        toast({
                          title: "Error",
                          description: data.message || "Failed to send friend request",
                          variant: "destructive"
                        });
                      }
                    } catch (error) {
                      console.error("Error sending friend request:", error);
                      toast({
                        title: "Error",
                        description: "Failed to send friend request",
                        variant: "destructive"
                      });
                    }
                  }}
                >
                  <UserPlus className="w-4 h-4" />
                  Add Friend
                </button>
                <button 
                  className="text-sm text-left px-2 py-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md flex items-center gap-2"
                  onClick={() => navigate(`/profile/${message.user.id}`)}
                >
                  <User className="w-4 h-4" />
                  View Profile
                </button>
              </div>
            </PopoverContent>
          </Popover>
          <span className="ml-2 text-xs text-gray-500 dark:text-gray-400" title={formattedDate}>{formattedTime}</span>
        </div>
        
        {/* No longer needed - replaced with Popover above */}
        <div id={`user-actions-${message.user.id}`} className="hidden mb-2 p-2 bg-white dark:bg-gray-800 rounded-md shadow-md border border-gray-200 dark:border-gray-700">
            <div className="flex items-center gap-2 mb-2 pb-2 border-b border-gray-200 dark:border-gray-700">
              <UserAvatar username={message.user.displayName} size="small" />
              <div>
                <div className="font-medium">{message.user.displayName}</div>
                <div className="text-xs text-gray-500">@{message.user.username}</div>
              </div>
            </div>
            <div className="flex flex-col gap-1">
              <button 
                className="text-sm text-left px-2 py-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md flex items-center gap-2"
                onClick={() => {
                  // Close the menu
                  const userElement = document.getElementById(`user-actions-${message.user.id}`);
                  if (userElement) {
                    userElement.classList.add('hidden');
                  }
                  // Navigate to direct message
                  navigate(`/dm/${message.user.id}`);
                }}
              >
                <MessageSquare className="w-4 h-4" />
                Send Direct Message
              </button>
              
              <button 
                className="text-sm text-left px-2 py-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md flex items-center gap-2"
                onClick={async () => {
                  try {
                    // Close the menu
                    const userElement = document.getElementById(`user-actions-${message.user.id}`);
                    if (userElement) {
                      userElement.classList.add('hidden');
                    }
                    
                    // Add friend API call
                    const response = await apiRequest('POST', `/api/friends/request`, { 
                      friendId: message.user.id 
                    });
                    
                    if (response.ok) {
                      toast({
                        title: "Friend request sent",
                        description: `Friend request sent to ${message.user.displayName}`,
                      });
                    } else {
                      const data = await response.json();
                      toast({
                        title: "Error",
                        description: data.message || "Failed to send friend request",
                        variant: "destructive"
                      });
                    }
                  } catch (error) {
                    console.error("Error sending friend request:", error);
                    toast({
                      title: "Error",
                      description: "Failed to send friend request",
                      variant: "destructive"
                    });
                  }
                }}
              >
                <UserPlus className="w-4 h-4" />
                Add Friend
              </button>
              
              <button 
                className="text-sm text-left px-2 py-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md flex items-center gap-2"
                onClick={() => {
                  // Close the menu
                  const userElement = document.getElementById(`user-actions-${message.user.id}`);
                  if (userElement) {
                    userElement.classList.add('hidden');
                  }
                  // Navigate to profile page
                  navigate(`/profile/${message.user.id}`);
                }}
              >
                <User className="w-4 h-4" />
                View Profile
              </button>
            </div>
          </div>
        
        <div className="bg-white dark:bg-gray-800 rounded-2xl rounded-tl-none py-2 px-3 inline-block shadow-sm">
          {message.attachment && (
            <div className="mb-2">
              {message.attachment.fileType.startsWith('image/') ? (
                <div className="relative">
                  <img 
                    src={message.attachment.fileUrl} 
                    alt={message.attachment.fileName || "Attached image"} 
                    className="message-image rounded-lg max-h-[300px] w-auto object-contain bg-gray-50 dark:bg-gray-700"
                    onLoad={(e) => {
                      console.log("Image loaded successfully:", message.attachment.fileUrl);
                      // Force scroll to bottom when image loads
                      const messagesEnd = document.getElementById('messages-end');
                      if (messagesEnd) messagesEnd.scrollIntoView({ behavior: 'smooth' });
                      
                      // Ensure the image is visible
                      const target = e.target as HTMLImageElement;
                      target.style.display = 'block';
                    }}
                    onError={() => {
                      console.error("Error loading image:", message.attachment.fileUrl);
                      
                      // Add fallback for error
                      const target = document.querySelector(`img[src="${message.attachment.fileUrl}"]`) as HTMLImageElement;
                      if (!target) return;
                      
                      target.onerror = null; // Prevent infinite loop
                      target.style.display = 'none';
                      
                      const parent = target.parentElement;
                      if (parent) {
                        // Remove any existing error message first
                        const existingError = parent.querySelector('.image-error');
                        if (existingError) {
                          parent.removeChild(existingError);
                        }
                        
                        // Create new error message
                        const errorDiv = document.createElement('div');
                        errorDiv.className = 'image-error bg-gray-100 dark:bg-gray-700 rounded-lg p-3 text-center text-sm';
                        errorDiv.innerHTML = `
                          <div class="flex flex-col items-center">
                            <svg xmlns="http://www.w3.org/2000/svg" class="h-8 w-8 text-gray-400 mb-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                              <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                              <circle cx="8.5" cy="8.5" r="1.5"></circle>
                              <polyline points="21 15 16 10 5 21"></polyline>
                            </svg>
                            <span>Retrying image...</span>
                          </div>
                        `;
                        
                        parent.appendChild(errorDiv);
                        
                        // Try loading again with absolute URL
                        const retryImage = document.createElement('img');
                        retryImage.className = 'message-image';
                        retryImage.style.display = 'none';
                        
                        // Build absolute URL if needed
                        let absoluteUrl = message.attachment.fileUrl;
                        if (!absoluteUrl.startsWith('http')) {
                          const baseUrl = window.location.origin;
                          absoluteUrl = baseUrl + (absoluteUrl.startsWith('/') ? '' : '/') + absoluteUrl;
                        }
                        
                        retryImage.src = absoluteUrl;
                        retryImage.onload = () => {
                          // It worked with the absolute URL, show it
                          retryImage.classList.remove('hidden');
                          errorDiv.remove();
                        };
                        
                        parent.appendChild(errorDiv);
                        parent.appendChild(retryImage);
                      }
                    }}
                  />
                  <div className="text-xs text-gray-500 mt-1 truncate max-w-full flex items-center">
                    {message.attachment.fileName}
                    <a 
                      href={message.attachment.fileUrl} 
                      download={message.attachment.fileName}
                      className="ml-2 text-primary-600 dark:text-primary-400 hover:underline"
                    >
                      Download
                    </a>
                  </div>
                </div>
              ) : message.attachment.fileType.startsWith('video/') ? (
                <div className="relative">
                  <video 
                    src={message.attachment.fileUrl} 
                    controls
                    className="max-w-full rounded-lg max-h-[300px]"
                  />
                  <div className="text-xs text-gray-500 mt-1 truncate max-w-full flex items-center">
                    {message.attachment.fileName}
                    <a 
                      href={message.attachment.fileUrl} 
                      download={message.attachment.fileName}
                      className="ml-2 text-primary-600 dark:text-primary-400 hover:underline"
                    >
                      Download
                    </a>
                  </div>
                </div>
              ) : (
                <a 
                  href={message.attachment.fileUrl} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex items-center p-2 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2 text-gray-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                    <line x1="16" y1="13" x2="8" y2="13" />
                    <line x1="16" y1="17" x2="8" y2="17" />
                    <polyline points="10 9 9 9 8 9" />
                  </svg>
                  <div className="overflow-hidden">
                    <div className="text-sm font-medium truncate">{message.attachment.fileName}</div>
                    <div className="text-xs text-gray-500">{(message.attachment.fileSize / 1024).toFixed(1)} KB</div>
                  </div>
                </a>
              )}
            </div>
          )}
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
