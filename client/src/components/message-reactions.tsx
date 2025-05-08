import { useState } from "react";
import { MessageReactionWithUser } from "@shared/schema";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import UserAvatar from "@/components/user-avatar";
import { Smile, Plus } from "lucide-react";
import { useSocket } from "@/hooks/use-socket";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";

// Common emoji set for reactions
const commonEmojis = ["👍", "❤️", "😂", "😮", "😢", "👏", "🎉", "🔥"];

interface MessageReactionsProps {
  messageId: number;
  reactions: MessageReactionWithUser[];
}

export default function MessageReactions({ messageId, reactions }: MessageReactionsProps) {
  const { user } = useAuth();
  const { addReaction, removeReaction } = useSocket();
  const [emojiPickerOpen, setEmojiPickerOpen] = useState(false);

  // Group reactions by emoji
  const groupedReactions = reactions.reduce((acc, reaction) => {
    if (!acc[reaction.emoji]) {
      acc[reaction.emoji] = [];
    }
    acc[reaction.emoji].push(reaction);
    return acc;
  }, {} as Record<string, MessageReactionWithUser[]>);

  const handleAddReaction = (emoji: string) => {
    addReaction(messageId, emoji);
    setEmojiPickerOpen(false);
  };

  const handleRemoveReaction = (emoji: string) => {
    removeReaction(messageId, emoji);
  };

  // Check if the current user has already reacted with a specific emoji
  const hasUserReactedWith = (emoji: string) => {
    return groupedReactions[emoji]?.some(reaction => reaction.userId === user?.id);
  };

  // Check if there are any reactions to display
  const hasExistingReactions = Object.keys(groupedReactions).length > 0;

  return (
    <div className="flex flex-wrap gap-1 mt-1">
      {Object.entries(groupedReactions).map(([emoji, reactions]) => (
        <Popover key={emoji}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              className={cn(
                "h-6 px-2 rounded-full text-xs flex items-center gap-1",
                hasUserReactedWith(emoji) && "bg-primary/10"
              )}
              onClick={() => {
                // Toggle the reaction
                if (hasUserReactedWith(emoji)) {
                  handleRemoveReaction(emoji);
                } else {
                  handleAddReaction(emoji);
                }
              }}
            >
              <span>{emoji}</span>
              <span>{reactions.length}</span>
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-2" align="start">
            <div className="text-xs font-medium mb-1">Reacted with {emoji}</div>
            <div className="flex flex-col gap-1 max-h-40 overflow-y-auto">
              {reactions.map((reaction) => (
                <div key={reaction.id} className="flex items-center gap-2">
                  <UserAvatar username={reaction.user.username} size="small" />
                  <span className="text-sm">{reaction.user.displayName}</span>
                </div>
              ))}
            </div>
          </PopoverContent>
        </Popover>
      ))}

      {/* Only show the reaction button on hover */}
      <Popover open={emojiPickerOpen} onOpenChange={setEmojiPickerOpen}>
        <PopoverTrigger asChild>
          <Button 
            variant="ghost" 
            size="sm" 
            className="h-6 w-6 p-0 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <Smile className="h-4 w-4" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-2" align="start">
          <div className="grid grid-cols-4 gap-1">
            {commonEmojis.map((emoji) => (
              <Button
                key={emoji}
                variant="ghost"
                size="sm"
                className="h-8 w-8 p-0"
                onClick={() => handleAddReaction(emoji)}
              >
                {emoji}
              </Button>
            ))}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}