import React, { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';

// Common emoji categories and emojis
const emojiCategories = [
  {
    name: 'Smileys',
    emojis: ['😀', '😃', '😄', '😁', '😆', '😅', '😂', '🤣', '🥲', '😊', '😇', '🙂', '🙃', '😉', '😌', '😍', '🥰', '😘']
  },
  {
    name: 'Hands',
    emojis: ['👍', '👎', '👌', '✌️', '🤞', '🤙', '👋', '🤚', '🖐️', '✋', '🖖', '👏', '🙌', '🤝', '💪', '🤲', '🤟', '🤘']
  },
  {
    name: 'Animals',
    emojis: ['🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼', '🐨', '🐯', '🦁', '🐮', '🐷', '🐸', '🐵', '🐺', '🦄', '🐴']
  },
  {
    name: 'Food',
    emojis: ['🍎', '🍐', '🍊', '🍋', '🍌', '🍉', '🍇', '🍓', '🍈', '🍒', '🍑', '🥭', '🍍', '🥥', '🥝', '🍅', '🥑', '🍔']
  },
  {
    name: 'Activities',
    emojis: ['⚽', '🏀', '🏈', '⚾', '🥎', '🎾', '🏐', '🏉', '🎱', '🏓', '🏸', '🏒', '🏑', '🥍', '🏏', '🥅', '⛳', '🎮']
  }
];

// Common reaction emojis that are displayed at the top
const commonReactions = ['👍', '❤️', '😂', '😢', '😡', '🎉', '👏', '🙏'];

interface EmojiPickerProps {
  onSelect: (emoji: string) => void;
  onClose?: () => void;
  className?: string;
}

export default function EmojiPicker({ onSelect, onClose, className }: EmojiPickerProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const pickerRef = useRef<HTMLDivElement>(null);
  
  // Close picker when clicking outside
  useEffect(() => {
    if (!onClose) return;
    
    const handleClickOutside = (event: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(event.target as Node)) {
        onClose();
      }
    };
    
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [onClose]);
  
  // Filter emojis based on search
  const filteredCategories = searchQuery.trim() === '' 
    ? emojiCategories 
    : emojiCategories.map(category => ({
        name: category.name,
        emojis: category.emojis.filter(emoji => 
          emoji.includes(searchQuery) || 
          category.name.toLowerCase().includes(searchQuery.toLowerCase())
        )
      })).filter(category => category.emojis.length > 0);

  return (
    <div ref={pickerRef} className={cn("p-2 w-full max-w-xs bg-white dark:bg-gray-900 border rounded-md shadow-lg", className)}>
      <div className="flex items-center justify-between mb-3">
        <div className="relative flex-1">
          <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-500" />
          <Input
            placeholder="Search emoji..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8"
          />
        </div>
        {onClose && (
          <Button 
            variant="ghost" 
            size="icon" 
            className="h-8 w-8 ml-2" 
            onClick={onClose}
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      {searchQuery.trim() === '' && (
        <div className="mb-3">
          <h4 className="text-sm font-medium mb-2 text-gray-500">Frequently Used</h4>
          <div className="flex flex-wrap gap-1">
            {commonReactions.map((emoji, index) => (
              <Button
                key={index}
                variant="ghost"
                size="sm"
                className="h-8 w-8 p-0"
                onClick={() => onSelect(emoji)}
              >
                <span className="text-lg">{emoji}</span>
              </Button>
            ))}
          </div>
        </div>
      )}

      <ScrollArea className="h-56 rounded-md">
        <div className="p-1">
          {filteredCategories.map((category, categoryIndex) => (
            category.emojis.length > 0 && (
              <div key={categoryIndex} className="mb-3">
                <h4 className="text-sm font-medium mb-2 text-gray-500">{category.name}</h4>
                <div className="flex flex-wrap gap-1">
                  {category.emojis.map((emoji, emojiIndex) => (
                    <Button
                      key={`${categoryIndex}-${emojiIndex}`}
                      variant="ghost"
                      size="sm"
                      className="h-8 w-8 p-0 hover:bg-accent hover:text-accent-foreground"
                      onClick={() => onSelect(emoji)}
                    >
                      <span className="text-lg">{emoji}</span>
                    </Button>
                  ))}
                </div>
              </div>
            )
          ))}
          
          {filteredCategories.length === 0 && (
            <div className="flex flex-col items-center justify-center h-40 text-gray-500">
              <span className="text-2xl mb-2">🔍</span>
              <p className="text-sm">No emojis found</p>
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}