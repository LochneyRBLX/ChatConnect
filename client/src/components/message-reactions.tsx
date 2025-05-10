import React, { useState } from 'react';
import { MessageReactionWithUser } from '@shared/schema';
import { useMutation } from '@tanstack/react-query';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { cn } from '@/lib/utils';
import EmojiPicker from '@/components/emoji-picker';
import { Button } from '@/components/ui/button';
import { Plus, Smile } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useToast } from '@/hooks/use-toast';
import { useSocket } from '@/hooks/use-socket';

const COMMON_EMOJIS = ['👍', '❤️', '😂', '🎉', '👏', '🔥'];

type MessageReactionsProps = {
  messageId: number;
  roomId: number;
  reactions: MessageReactionWithUser[];
  userId: number;
  className?: string;
}

export function MessageReactions({ messageId, roomId, reactions, userId, className }: MessageReactionsProps) {
  const { toast } = useToast();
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
    },
    onError: (error: Error) => {
      toast({
        title: 'Error adding reaction',
        description: error.message,
        variant: 'destructive',
      });
    },
  });
  
  const removeReactionMutation = useMutation({
    mutationFn: async (emoji: string) => {
      // Using a try-catch since DELETE requests may not return JSON
      try {
        const res = await apiRequest('DELETE', `/api/messages/${messageId}/reactions/${encodeURIComponent(emoji)}`);
        if (res.ok) return { success: true, emoji };
        const errorData = await res.json();
        throw new Error(errorData.message || 'Failed to remove reaction');
      } catch (error: any) {
        if (error instanceof Error) {
          throw error;
        }
        throw new Error('Failed to remove reaction');
      }
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [`/api/rooms/${roomId}/messages`] });
      // Also use WebSocket for immediate reaction removal
      if (socketRemoveReaction && data?.emoji) {
        socketRemoveReaction(messageId, data.emoji);
      }
    },
    onError: (error: Error) => {
      toast({
        title: 'Error removing reaction',
        description: error.message,
        variant: 'destructive',
      });
    },
  });
  
  const handleEmojiSelect = (emoji: string) => {
    addReactionMutation.mutate(emoji);
    setShowEmojiPicker(false);
  };
  
  const handleReactionClick = (emoji: string) => {
    const userReacted = groupedReactions[emoji]?.some(r => r.userId === userId);
    
    if (userReacted) {
      // Use both API and WebSocket for reaction removal for immediate feedback
      removeReactionMutation.mutate(emoji);
      
      // Also directly use WebSocket for immediate UI update
      if (socketRemoveReaction) {
        socketRemoveReaction(messageId, emoji);
      }
      
      toast({
        title: "Reaction removed",
        description: `Removed ${emoji} reaction`,
        duration: 1500
      });
    } else {
      // Add the reaction and show feedback
      addReactionMutation.mutate(emoji);
      
      // Also directly use WebSocket for immediate UI update
      if (socketAddReaction) {
        socketAddReaction(messageId, emoji);
      }
      
      toast({
        title: "Reaction added",
        description: `Added ${emoji} reaction`,
        duration: 1500
      });
    }
  };
  
  const getReactionUsers = (emoji: string) => {
    return groupedReactions[emoji]?.map(r => r.user.displayName || r.user.username).join(', ');
  };
  
  return (
    <div className={cn('mt-1', className)}>
      <div className="grid grid-cols-8 gap-1.5 max-w-md">
        {Object.entries(groupedReactions).map(([emoji, users]) => {
          const userReacted = users.some(r => r.userId === userId);
          
          return (
            <TooltipProvider key={emoji}>
              <Tooltip delayDuration={300}>
                <TooltipTrigger asChild>
                  <Button
                    variant="secondary"
                    size="sm"
                    className={cn(
                      'h-7 px-2 text-xs rounded-full transition-all',
                      userReacted 
                        ? 'bg-primary/20 hover:bg-primary/30 border-primary/30 border' 
                        : 'bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700'
                    )}
                    onClick={() => handleReactionClick(emoji)}
                    title={userReacted ? "Click to remove your reaction" : "Click to add your reaction"}
                  >
                    <span className="mr-1">{emoji}</span>
                    <span>{users.length}</span>
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="top" className="p-2 max-w-60">
                  <div className="text-xs">
                    <p className="font-medium mb-1">{users.length} {users.length === 1 ? 'reaction' : 'reactions'}</p>
                    <p>{getReactionUsers(emoji)}</p>
                    <p className="text-gray-500 mt-1 text-[10px] italic">
                      {userReacted ? "Click to remove your reaction" : "Click to add this reaction"}
                    </p>
                  </div>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          );
        })}
        
        <div className="relative">
          <Button
            variant="ghost"
            size="sm"
            className="h-7 w-7 p-0 rounded-full bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700"
            onClick={() => setShowEmojiPicker(prev => !prev)}
            title="Add a reaction"
          >
            <Plus className="h-3.5 w-3.5" />
          </Button>
          
          {showEmojiPicker && (
            <div className="absolute bottom-8 right-0 z-10">
              <EmojiPicker 
                onSelect={handleEmojiSelect} 
                onClose={() => setShowEmojiPicker(false)} 
                className="shadow-md"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default MessageReactions;