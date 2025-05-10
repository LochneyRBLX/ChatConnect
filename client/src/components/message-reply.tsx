import { MessageWithUser } from "@shared/schema";
import { useQuery } from "@tanstack/react-query";
import { getQueryFn } from "@/lib/queryClient";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowUpRight, Reply } from "lucide-react";
import UserAvatar from "@/components/user-avatar";
import { useRef } from "react";
import { motion } from "framer-motion";

interface MessageReplyProps {
  replyToId?: number | null;
  className?: string;
  onClick?: () => void;
}

export default function MessageReply({ replyToId, className = "", onClick }: MessageReplyProps) {
  // If no replyToId, don't fetch anything
  if (!replyToId) return null;
  
  // Using useQuery with detailed configuration for reliable message fetching
  const { data: repliedMessage, isLoading, isError, refetch } = useQuery<MessageWithUser>({
    queryKey: ['/api/messages', replyToId],
    // The queryFn provided will handle 401 errors by returning null
    queryFn: getQueryFn({ on401: 'returnNull' }),
    enabled: !!replyToId,
    retry: 3, // Retry three times for better chance of success
    retryDelay: (attemptIndex) => Math.min(1000 * (2 ** attemptIndex), 10000), // Exponential backoff with max 10s
    staleTime: 1000 * 60 * 5, // Cache for 5 minutes
    refetchOnMount: true, // Always refetch when component mounts
    refetchOnWindowFocus: true, // Refetch when window regains focus
    refetchOnReconnect: true // Refetch when network reconnects
  });

  // Auto-scroll to the referenced message when clicked
  const handleClick = () => {
    if (onClick) {
      onClick();
    } else if (repliedMessage) {
      // Find the element with the message ID and scroll to it
      const messageElement = document.getElementById(`message-${replyToId}`);
      if (messageElement) {
        messageElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
        
        // Add a temporary highlight effect
        messageElement.classList.add('bg-primary-100', 'dark:bg-primary-900/30');
        setTimeout(() => {
          messageElement.classList.remove('bg-primary-100', 'dark:bg-primary-900/30');
        }, 2000);
      }
    }
  };
  
  if (isLoading) {
    return (
      <div className={`flex items-center gap-2 px-2 py-1 bg-gray-100 dark:bg-gray-800/60 rounded-t border-l-2 border-gray-300 dark:border-gray-700 ${className}`}>
        <Skeleton className="h-4 w-4 rounded-full" />
        <Skeleton className="h-3 w-24" />
      </div>
    );
  }
  
  // If no message data, create a stub response for better UX
  if (!repliedMessage) {
    // Different messages based on the query state
    let messageContent = "Original message was deleted";
    let borderColor = "border-gray-300 dark:border-gray-700";
    let showRetryButton = false;
    
    if (isLoading) {
      messageContent = "Loading message...";
    } else if (isError) {
      messageContent = "Error loading message";
      borderColor = "border-red-300 dark:border-red-700";
      showRetryButton = true;
    }
    
    return (
      <div className={`flex items-center gap-2 px-2 py-1 bg-gray-100 dark:bg-gray-800/60 rounded-t border-l-2 ${borderColor} text-xs text-gray-500 dark:text-gray-400 ${className}`}>
        <Reply className="h-3 w-3" />
        {messageContent}
        {showRetryButton && (
          <button 
            onClick={(e) => {
              e.stopPropagation(); // Prevent the parent click handler
              refetch();
            }}
            className="ml-2 text-primary hover:text-primary-400 font-semibold"
          >
            Retry
          </button>
        )}
      </div>
    );
  }
  
  // Truncate long messages
  const truncateContent = (content: string, maxLength = 60) => {
    if (!content) return "";
    if (content.length <= maxLength) return content;
    return content.substring(0, maxLength) + "...";
  };
  
  const displayContent = repliedMessage.content 
    ? truncateContent(repliedMessage.content)
    : (repliedMessage.attachment ? "(attachment)" : "(empty message)");
  
  return (
    <motion.div 
      className={`flex items-center gap-2 px-2 py-1 bg-gray-100/80 dark:bg-gray-800/40 
                 hover:bg-gray-200 dark:hover:bg-gray-700/60 rounded-t border-l-2 
                 border-primary-400 dark:border-primary-600 cursor-pointer ${className}`}
      onClick={handleClick}
      whileHover={{ 
        scale: 1.01,
        backgroundColor: "rgba(var(--primary-200), 0.2)" 
      }}
      whileTap={{ scale: 0.99 }}
    >
      <div className="flex items-center gap-1 flex-shrink-0">
        <div className="h-4 w-4">
          <UserAvatar 
            username={repliedMessage.user.displayName}
            avatarUrl={repliedMessage.user.avatarUrl}
            size="xs"
          />
        </div>
        <span className="text-xs font-medium text-primary-600 dark:text-primary-400 max-w-24 truncate">
          {repliedMessage.user.displayName}
        </span>
      </div>
      
      <span className="text-xs text-gray-600 dark:text-gray-400 truncate flex-1">
        {displayContent}
      </span>
      
      <ArrowUpRight className="h-3 w-3 text-gray-400 dark:text-gray-500 flex-shrink-0" />
    </motion.div>
  );
}