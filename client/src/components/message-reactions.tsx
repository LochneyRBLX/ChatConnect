import React, { useState } from 'react';
import { MessageReactionWithUser } from '@shared/schema';
import { cn } from '@/lib/utils';
import EmojiPicker from '@/components/emoji-picker';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useSocket } from '@/hooks/use-socket';
import { motion, AnimatePresence } from 'framer-motion';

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
  
  const handleEmojiAction = async (emoji: string) => {
    // Check if the user has already reacted with this emoji
    const userReactions = Object.entries(groupedReactions).find(
      ([emojiKey, reactions]) => emojiKey === emoji && reactions.some(r => r.userId === userId)
    );
    
    const userReacted = !!userReactions;
    console.log(`Message ${messageId}, emoji ${emoji}, user ${userId} has reacted: ${userReacted}`);
    
    if (userReacted) {
      // Remove the reaction - try both socket and REST API
      console.log(`Attempting to remove reaction from message ${messageId}, emoji: ${emoji}, user: ${userId}`);
      
      // First try socket
      socketRemoveReaction(messageId, emoji);
      
      // Also try REST API as a fallback
      try {
        const encodedEmoji = encodeURIComponent(emoji);
        await fetch(`/api/messages/${messageId}/reactions/${encodedEmoji}`, {
          method: 'DELETE',
          credentials: 'include'
        });
        console.log(`REST API reaction removal attempt successful`);
      } catch (error) {
        console.error("Failed to remove reaction via REST API:", error);
      }
    } else {
      // Add the reaction
      console.log(`Adding reaction to message ${messageId}: ${emoji}`);
      socketAddReaction(messageId, emoji);
    }
  };
  
  const handleEmojiSelect = (emoji: string) => {
    handleEmojiAction(emoji);
    setShowEmojiPicker(false);
  };
  
  const getReactionUsers = (emoji: string): string => {
    return groupedReactions[emoji]
      ?.map(r => r.user.displayName || r.user.username)
      .join(', ') || '';
  };
  
  return (
    <div className={cn('flex flex-wrap gap-1 mt-1', className)}>
      {/* Display existing reactions */}
      {Object.entries(groupedReactions).map(([emoji, users], index) => {
        const userReacted = users.some(r => r.userId === userId);
        
        return (
          <motion.div
            key={emoji}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{
              duration: 0.2,
              delay: index * 0.03,
              ease: [0.25, 0.1, 0.25, 1.0]
            }}
            whileHover={{ 
              scale: 1.05,
              transition: { duration: 0.1 }
            }}
            whileTap={{ scale: 0.95 }}
          >
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    className={cn(
                      'h-6 px-1.5 py-0 rounded text-xs flex items-center space-x-1',
                      'border transition-colors',
                      userReacted 
                        ? 'bg-blue-600 dark:bg-blue-700 border-blue-700 dark:border-blue-800 hover:bg-blue-700 dark:hover:bg-blue-800 text-white font-medium shadow-sm' 
                        : 'bg-gray-100 dark:bg-gray-800 border-gray-200 dark:border-gray-700 hover:bg-gray-200 dark:hover:bg-gray-700'
                    )}
                    onClick={() => handleEmojiAction(emoji)}
                  >
                    <span>{emoji}</span>
                    <span className={`text-[10px] font-medium ${userReacted ? 'text-white' : ''}`}>{users.length}</span>
                  </button>
                </TooltipTrigger>
                <TooltipContent side="top" className="p-2">
                  <div className="text-xs">
                    <p>{getReactionUsers(emoji)}</p>
                  </div>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </motion.div>
        );
      })}
      
      {/* Add reaction button */}
      <motion.div 
        className="relative"
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{
          duration: 0.2,
          delay: Object.keys(groupedReactions).length * 0.03,
          ease: [0.25, 0.1, 0.25, 1.0]
        }}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
      >
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                className="h-6 w-6 flex items-center justify-center rounded bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 border border-gray-200 dark:border-gray-700"
                onClick={() => setShowEmojiPicker(prev => !prev)}
              >
                <Plus className="h-3 w-3" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="top">
              <p className="text-xs">Add Reaction</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
        
        <AnimatePresence>
          {showEmojiPicker && (
            <motion.div 
              className="absolute bottom-8 z-50"
              style={{ right: '-40px' }}
              initial={{ opacity: 0, scale: 0.8, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.8, y: 10 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
            >
              <EmojiPicker 
                onSelect={handleEmojiSelect} 
                onClose={() => setShowEmojiPicker(false)} 
                className="shadow-lg"
              />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}

export default MessageReactions;