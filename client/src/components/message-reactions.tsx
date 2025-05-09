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
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  
  // Group reactions by emoji
  const groupedReactions = reactions.reduce<Record<string, MessageReactionWithUser[]>>((acc, reaction) => {
    if (!acc[reaction.emoji]) {
      acc[reaction.emoji] = [];
    }
    acc[reaction.emoji].push(reaction);
    return acc;
  }, {});
  
  const addReactionMutation = useMutation({
    mutationFn: async (emoji: string) => {
      const res = await apiRequest('POST', `/api/rooms/${roomId}/messages/${messageId}/reactions`, { emoji });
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
      const res = await apiRequest('DELETE', `/api/rooms/${roomId}/messages/${messageId}/reactions/${emoji}`, {});
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/rooms/${roomId}/messages`] });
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
      removeReactionMutation.mutate(emoji);
    } else {
      addReactionMutation.mutate(emoji);
    }
  };
  
  const getReactionUsers = (emoji: string) => {
    return groupedReactions[emoji]?.map(r => r.user.displayName || r.user.username).join(', ');
  };
  
  return (
    <div className={cn('flex flex-wrap gap-1.5 mt-1', className)}>
      {Object.entries(groupedReactions).map(([emoji, users]) => {
        const userReacted = users.some(r => r.userId === userId);
        
        return (
          <TooltipProvider key={emoji}>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="secondary"
                  size="sm"
                  className={cn(
                    'h-6 px-2 text-xs rounded-full',
                    userReacted && 'bg-primary/20 hover:bg-primary/30'
                  )}
                  onClick={() => handleReactionClick(emoji)}
                >
                  <span className="mr-1">{emoji}</span>
                  <span>{users.length}</span>
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>{getReactionUsers(emoji)}</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        );
      })}
      
      <div className="relative">
        <Button
          variant="ghost"
          size="sm"
          className="h-6 w-6 p-0 rounded-full"
          onClick={() => setShowEmojiPicker(prev => !prev)}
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
  );
}

export default MessageReactions;