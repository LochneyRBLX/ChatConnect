import React, { useState } from 'react';
import { MessageReactionWithUser } from '@shared/schema';
import { useMutation } from '@tanstack/react-query';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { cn } from '@/lib/utils';
import EmojiPicker from '@/components/emoji-picker';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useSocket } from '@/hooks/use-socket';

type MessageReactionsProps = {
  messageId: number;
  roomId: number;
  reactions: MessageReactionWithUser[];
  userId: number;
  className?: string;
}

export function MessageReactions({ messageId, roomId, reactions, userId, className }: MessageReactionsProps) {
  const { addReaction: socketAddReaction, removeReaction: socketRemoveReaction } = useSocket();
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  
  // Group reactions by emoji for more efficient display and interaction
  const groupedReactions = reactions.reduce<Record<string, MessageReactionWithUser[]>>((acc, reaction) => {
    if (!acc[reaction.emoji]) {
      acc[reaction.emoji] = [];
    }
    acc[reaction.emoji].push(reaction);
    return acc;
  }, {});
  
  const addReactionMutation = useMutation({
    mutationFn: async (emoji: string) => {
      const res = await apiRequest('POST', `/api/messages/${messageId}/reactions`, { emoji });
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/rooms/${roomId}/messages`] });
    }
  });
  
  const removeReactionMutation = useMutation({
    mutationFn: async (emoji: string) => {
      await apiRequest('DELETE', `/api/messages/${messageId}/reactions/${encodeURIComponent(emoji)}`);
      return emoji;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/rooms/${roomId}/messages`] });
    }
  });
  
  const handleEmojiSelect = (emoji: string) => {
    // First check if user already reacted with this emoji
    const userReacted = groupedReactions[emoji]?.some(r => r.userId === userId);
    
    if (userReacted) {
      // Remove reaction
      removeReactionMutation.mutate(emoji);
      if (socketRemoveReaction) {
        socketRemoveReaction(messageId, emoji);
      }
    } else {
      // Add reaction
      addReactionMutation.mutate(emoji);
      if (socketAddReaction) {
        socketAddReaction(messageId, emoji);
      }
    }
    
    setShowEmojiPicker(false);
  };
  
  const handleReactionClick = (emoji: string) => {
    const userReacted = groupedReactions[emoji]?.some(r => r.userId === userId);
    
    if (userReacted) {
      // Remove the reaction - both API and WebSocket for immediate feedback
      removeReactionMutation.mutate(emoji);
      if (socketRemoveReaction) {
        socketRemoveReaction(messageId, emoji);
      }
    } else {
      // Add the reaction - both API and WebSocket for immediate feedback
      addReactionMutation.mutate(emoji);
      if (socketAddReaction) {
        socketAddReaction(messageId, emoji);
      }
    }
  };
  
  const getReactionUsers = (emoji: string) => {
    return groupedReactions[emoji]?.map(r => r.user.displayName || r.user.username).join(', ');
  };
  
  return (
    <div className={cn('flex flex-wrap gap-1 mt-1', className)}>
      {/* Existing reactions in Discord style */}
      {Object.entries(groupedReactions).map(([emoji, users]) => {
        const userReacted = users.some(r => r.userId === userId);
        
        return (
          <TooltipProvider key={emoji}>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className={cn(
                    'h-6 px-1 py-0 rounded text-xs transition-colors border border-transparent',
                    userReacted 
                      ? 'bg-primary/10 dark:bg-primary/20 border-primary/30' 
                      : 'bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700'
                  )}
                  onClick={() => handleReactionClick(emoji)}
                >
                  <span>{emoji}</span>
                  <span className="ml-1 text-[10px] font-medium">{users.length}</span>
                </Button>
              </TooltipTrigger>
              <TooltipContent side="top" className="p-2 max-w-60">
                <div className="text-xs">
                  <p>{getReactionUsers(emoji)}</p>
                </div>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        );
      })}
      
      {/* Add reaction button */}
      <div className="relative">
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 w-6 px-0 py-0 rounded bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700"
                onClick={() => setShowEmojiPicker(prev => !prev)}
              >
                <Plus className="h-3 w-3" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="top">
              <p className="text-xs">Add Reaction</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
        
        {showEmojiPicker && (
          <div className="absolute bottom-7 right-0 z-50">
            <EmojiPicker 
              onSelect={handleEmojiSelect} 
              onClose={() => setShowEmojiPicker(false)} 
              className="shadow-lg"
            />
          </div>
        )}
      </div>
    </div>
  );
}

export default MessageReactions;