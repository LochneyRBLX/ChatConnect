import React, { useState } from 'react';
import { Plus, Forward, CornerUpLeft } from 'lucide-react';
import { cn } from '@/lib/utils';
import { MessageWithUser } from '@shared/schema';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import EmojiPicker from '@/components/emoji-picker';
import { useSocket } from '@/hooks/use-socket';
import { useToast } from '@/hooks/use-toast';

interface MessageHoverMenuProps {
  message: MessageWithUser;
  isCurrentUser: boolean;
  onReply: (message: MessageWithUser) => void;
  onForward?: (message: MessageWithUser) => void;
  className?: string;
}

export default function MessageHoverMenu({
  message,
  isCurrentUser,
  onReply,
  onForward,
  className
}: MessageHoverMenuProps) {
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const { addReaction } = useSocket();
  const { toast } = useToast();
  
  // Handle emoji selection
  const handleEmojiSelect = (emoji: string) => {
    if (message.id && addReaction) {
      addReaction(message.id, emoji);
      setShowEmojiPicker(false);
      
      // Check if user already reacted with this emoji
      const alreadyReacted = message.reactions?.some(r => 
        r.userId === message.user.id && r.emoji === emoji
      );
      
      // Show a subtle toast notification
      toast({
        title: alreadyReacted ? "Reaction removed" : "Reaction added",
        description: alreadyReacted 
          ? `You removed your ${emoji} reaction` 
          : `You reacted with ${emoji}`,
        duration: 1500,
      });
    }
  };
  
  // Handle forwarding message
  const handleForward = () => {
    if (onForward) {
      onForward(message);
    } else {
      toast({
        title: "Coming soon",
        description: "Message forwarding will be available soon!",
        duration: 3000,
      });
    }
  };
  
  // Handle replying to message
  const handleReply = () => {
    onReply(message);
  };

  // Position the menu differently based on whether it's the current user's message
  const menuPosition = isCurrentUser 
    ? "absolute left-0 top-0 transform translate-y-[-25px]" 
    : "absolute right-0 top-0 transform translate-y-[-25px]";

  return (
    <div 
      className={cn(
        menuPosition,
        "flex items-center space-x-1 bg-gray-800/90 dark:bg-gray-900/90 rounded-full py-1 px-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity",
        className
      )}
    >
      {/* Emoji reaction button */}
      <Popover open={showEmojiPicker} onOpenChange={setShowEmojiPicker}>
        <PopoverTrigger asChild>
          <button 
            className="flex items-center justify-center h-7 w-7 rounded-full bg-gray-700 hover:bg-gray-600 transition-colors"
            title="Add reaction"
          >
            <Plus className="h-3.5 w-3.5 text-white" />
          </button>
        </PopoverTrigger>
        <PopoverContent side="top" align="start" sideOffset={16} className="p-0 border-gray-300 dark:border-gray-600">
          <EmojiPicker 
            onSelect={handleEmojiSelect} 
            onClose={() => setShowEmojiPicker(false)}
          />
        </PopoverContent>
      </Popover>
      
      {/* Forward button */}
      <button 
        onClick={handleForward}
        className="flex items-center justify-center h-7 w-7 rounded-full bg-gray-700 hover:bg-gray-600 transition-colors"
        title="Forward message"
      >
        <Forward className="h-3.5 w-3.5 text-white" />
      </button>
      
      {/* Reply button */}
      <button 
        onClick={handleReply}
        className="flex items-center justify-center h-7 w-7 rounded-full bg-gray-700 hover:bg-gray-600 transition-colors"
        title="Reply to message"
      >
        <CornerUpLeft className="h-3.5 w-3.5 text-white" />
      </button>
    </div>
  );
}