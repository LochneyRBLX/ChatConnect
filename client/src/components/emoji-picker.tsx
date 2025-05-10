import React, { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';

// Define interface for searchable emoji data
interface EmojiData {
  emoji: string;
  keywords: string[];
}

interface EmojiCategory {
  name: string;
  emojis: EmojiData[];
}

// More comprehensive set of emojis with searchable keywords
const emojiCategories: EmojiCategory[] = [
  {
    name: 'Smileys & Emotions',
    emojis: [
      { emoji: '😀', keywords: ['smile', 'happy', 'grin', 'grinning'] },
      { emoji: '😃', keywords: ['happy', 'joy', 'smile', 'grin', 'smiley'] },
      { emoji: '😄', keywords: ['laugh', 'happy', 'joy', 'smile', 'grin'] },
      { emoji: '😁', keywords: ['happy', 'joy', 'grin', 'beam', 'beaming'] },
      { emoji: '😆', keywords: ['laugh', 'joy', 'happy', 'lol'] },
      { emoji: '😅', keywords: ['sweat', 'smile', 'relief', 'laugh'] },
      { emoji: '😂', keywords: ['laugh', 'joy', 'tears', 'lol', 'laughing'] },
      { emoji: '🤣', keywords: ['rofl', 'laugh', 'lol', 'rolling', 'lmao'] },
      { emoji: '🙂', keywords: ['smile', 'slight', 'small'] },
      { emoji: '🙃', keywords: ['upside', 'down', 'silly', 'sarcasm'] },
      { emoji: '😉', keywords: ['wink', 'flirt', 'joking'] },
      { emoji: '😊', keywords: ['blush', 'happy', 'smile', 'grateful'] },
      { emoji: '😇', keywords: ['innocent', 'angel', 'halo'] },
      { emoji: '😍', keywords: ['love', 'heart', 'eyes', 'adore'] },
      { emoji: '🥰', keywords: ['love', 'hearts', 'affection', 'adore'] },
      { emoji: '😘', keywords: ['kiss', 'love', 'flirt', 'blow kiss'] },
      { emoji: '😗', keywords: ['kiss', 'peck'] },
      { emoji: '😚', keywords: ['kiss', 'blush', 'shy'] },
      { emoji: '😋', keywords: ['yum', 'tasty', 'food', 'delicious'] },
      { emoji: '😛', keywords: ['tongue', 'silly', 'playful', 'tease'] },
      { emoji: '😝', keywords: ['wink', 'tongue', 'silly', 'joke', 'playful'] },
      { emoji: '😜', keywords: ['tongue', 'silly', 'joke', 'playful', 'wink'] },
      { emoji: '🤪', keywords: ['crazy', 'wild', 'silly', 'zany'] },
      { emoji: '😎', keywords: ['cool', 'sunglasses', 'awesome'] },
      { emoji: '🤩', keywords: ['star', 'eyes', 'excited', 'wow'] },
      { emoji: '🥳', keywords: ['party', 'celebrate', 'celebration', 'birthday'] },
      { emoji: '😏', keywords: ['smirk', 'flirt', 'smug'] },
      { emoji: '😒', keywords: ['unamused', 'meh', 'annoyed'] },
      { emoji: '😔', keywords: ['sad', 'pensive', 'disappointed'] },
      { emoji: '😟', keywords: ['worried', 'concern', 'nervous'] },
      { emoji: '😕', keywords: ['confused', 'puzzled', 'unsure'] },
      { emoji: '☹️', keywords: ['sad', 'frown', 'upset'] },
      { emoji: '😣', keywords: ['persevere', 'struggle', 'stressed'] },
      { emoji: '😖', keywords: ['confounded', 'troubled', 'stressed'] },
      { emoji: '😩', keywords: ['tired', 'weary', 'exhausted'] },
      { emoji: '😫', keywords: ['tired', 'sleepy', 'exhausted'] }
    ]
  },
  {
    name: 'Gestures & People',
    emojis: [
      { emoji: '👋', keywords: ['wave', 'hello', 'goodbye', 'hand'] },
      { emoji: '🤚', keywords: ['hand', 'raised', 'high five'] },
      { emoji: '👌', keywords: ['ok', 'okay', 'perfect', 'hand'] },
      { emoji: '✌️', keywords: ['peace', 'victory', 'hand', 'fingers'] },
      { emoji: '🤞', keywords: ['fingers crossed', 'luck', 'hopeful'] },
      { emoji: '👍', keywords: ['thumbs up', 'approve', 'like', 'good', 'yes'] },
      { emoji: '👎', keywords: ['thumbs down', 'disapprove', 'dislike', 'bad', 'no'] },
      { emoji: '👏', keywords: ['clap', 'applause', 'praise', 'hands'] },
      { emoji: '🙌', keywords: ['hooray', 'celebration', 'hands', 'praise'] },
      { emoji: '👐', keywords: ['open hands', 'welcome', 'offer'] },
      { emoji: '🤝', keywords: ['handshake', 'deal', 'agreement', 'meeting'] },
      { emoji: '🙏', keywords: ['pray', 'please', 'hope', 'thank', 'hands'] },
      { emoji: '👨', keywords: ['man', 'male', 'guy', 'person'] },
      { emoji: '👩', keywords: ['woman', 'female', 'lady', 'person'] },
      { emoji: '👶', keywords: ['baby', 'child', 'infant'] },
      { emoji: '👦', keywords: ['boy', 'child', 'kid'] },
      { emoji: '👧', keywords: ['girl', 'child', 'kid'] },
      { emoji: '👴', keywords: ['old man', 'elder', 'senior'] },
      { emoji: '👵', keywords: ['old woman', 'elder', 'senior'] }
    ]
  },
  {
    name: 'Animals & Nature',
    emojis: [
      { emoji: '🐶', keywords: ['dog', 'puppy', 'pet', 'animal'] },
      { emoji: '🐱', keywords: ['cat', 'kitten', 'pet', 'animal'] },
      { emoji: '🐭', keywords: ['mouse', 'rodent', 'animal'] },
      { emoji: '🐹', keywords: ['hamster', 'rodent', 'pet'] },
      { emoji: '🐰', keywords: ['rabbit', 'bunny', 'animal', 'pet'] },
      { emoji: '🦊', keywords: ['fox', 'animal', 'face'] },
      { emoji: '🐻', keywords: ['bear', 'animal', 'grizzly'] },
      { emoji: '🐼', keywords: ['panda', 'animal', 'bear'] },
      { emoji: '🐨', keywords: ['koala', 'animal', 'australia'] },
      { emoji: '🦁', keywords: ['lion', 'animal', 'cat', 'face'] },
      { emoji: '🐮', keywords: ['cow', 'farm', 'animal'] },
      { emoji: '🐷', keywords: ['pig', 'farm', 'animal'] },
      { emoji: '🐸', keywords: ['frog', 'animal', 'toad'] },
      { emoji: '🐵', keywords: ['monkey', 'animal', 'face'] },
      { emoji: '🙈', keywords: ['see no evil', 'monkey', 'blind', 'ignore'] },
      { emoji: '🙉', keywords: ['hear no evil', 'monkey', 'deaf'] },
      { emoji: '🙊', keywords: ['speak no evil', 'monkey', 'mute', 'silent'] },
      { emoji: '🦄', keywords: ['unicorn', 'fantasy', 'horse', 'magic'] },
      { emoji: '🦋', keywords: ['butterfly', 'insect', 'pretty', 'nature'] },
      { emoji: '🐞', keywords: ['ladybug', 'insect', 'beetle'] }
    ]
  },
  {
    name: 'Food & Drink',
    emojis: [
      { emoji: '🍎', keywords: ['apple', 'fruit', 'red', 'food'] },
      { emoji: '🍏', keywords: ['green apple', 'fruit', 'food'] },
      { emoji: '🍌', keywords: ['banana', 'fruit', 'food', 'yellow'] },
      { emoji: '🍉', keywords: ['watermelon', 'fruit', 'food', 'summer'] },
      { emoji: '🍇', keywords: ['grapes', 'fruit', 'food', 'wine'] },
      { emoji: '🍓', keywords: ['strawberry', 'fruit', 'food', 'berry'] },
      { emoji: '🍕', keywords: ['pizza', 'food', 'italian', 'slice'] },
      { emoji: '🍔', keywords: ['hamburger', 'burger', 'food', 'fast food'] },
      { emoji: '🍟', keywords: ['fries', 'french fries', 'food', 'fast food'] },
      { emoji: '🌭', keywords: ['hot dog', 'food', 'fast food', 'sausage'] },
      { emoji: '🍦', keywords: ['ice cream', 'dessert', 'food', 'sweet'] },
      { emoji: '🍩', keywords: ['donut', 'doughnut', 'dessert', 'sweet'] },
      { emoji: '🍪', keywords: ['cookie', 'dessert', 'sweet', 'food'] },
      { emoji: '🎂', keywords: ['cake', 'birthday', 'dessert', 'celebration'] },
      { emoji: '🍰', keywords: ['cake', 'dessert', 'sweet', 'birthday'] },
      { emoji: '🧁', keywords: ['cupcake', 'sweet', 'dessert', 'muffin'] },
      { emoji: '🍫', keywords: ['chocolate', 'sweet', 'dessert', 'candy'] },
      { emoji: '☕', keywords: ['coffee', 'drink', 'hot', 'caffeine'] }
    ]
  },
  {
    name: 'Activities & Objects',
    emojis: [
      { emoji: '⚽', keywords: ['soccer', 'football', 'sport', 'ball'] },
      { emoji: '🏀', keywords: ['basketball', 'sport', 'ball', 'nba'] },
      { emoji: '🏈', keywords: ['football', 'american', 'sport', 'nfl'] },
      { emoji: '⚾', keywords: ['baseball', 'sport', 'ball', 'mlb'] },
      { emoji: '🎾', keywords: ['tennis', 'sport', 'ball', 'racket'] },
      { emoji: '🎱', keywords: ['pool', 'billiards', 'game', '8 ball'] },
      { emoji: '🏓', keywords: ['ping pong', 'table tennis', 'paddle'] },
      { emoji: '🎮', keywords: ['video game', 'play', 'controller', 'gaming'] },
      { emoji: '🎭', keywords: ['theater', 'drama', 'acting', 'arts'] },
      { emoji: '🎨', keywords: ['art', 'painting', 'draw', 'artist'] },
      { emoji: '🎬', keywords: ['movie', 'film', 'clapperboard', 'action'] },
      { emoji: '🎤', keywords: ['microphone', 'singing', 'karaoke'] },
      { emoji: '🎧', keywords: ['headphones', 'music', 'audio'] },
      { emoji: '🚗', keywords: ['car', 'vehicle', 'automobile', 'drive'] },
      { emoji: '🚲', keywords: ['bicycle', 'bike', 'cycling'] }
    ]
  },
  {
    name: 'Symbols',
    emojis: [
      { emoji: '❤️', keywords: ['heart', 'love', 'red', 'valentine'] },
      { emoji: '🧡', keywords: ['heart', 'love', 'orange'] },
      { emoji: '💛', keywords: ['heart', 'love', 'yellow'] },
      { emoji: '💚', keywords: ['heart', 'love', 'green'] },
      { emoji: '💙', keywords: ['heart', 'love', 'blue'] },
      { emoji: '💜', keywords: ['heart', 'love', 'purple'] },
      { emoji: '🖤', keywords: ['heart', 'love', 'black'] },
      { emoji: '🤍', keywords: ['heart', 'love', 'white'] },
      { emoji: '🤎', keywords: ['heart', 'love', 'brown'] },
      { emoji: '💔', keywords: ['broken heart', 'sad', 'breakup'] },
      { emoji: '💕', keywords: ['two hearts', 'love', 'couple', 'relationship'] },
      { emoji: '💖', keywords: ['sparkling heart', 'love', 'excited'] },
      { emoji: '💗', keywords: ['growing heart', 'love', 'excited'] },
      { emoji: '💘', keywords: ['heart with arrow', 'love', 'cupid'] },
      { emoji: '💝', keywords: ['heart with ribbon', 'gift', 'love', 'present'] },
      { emoji: '🎀', keywords: ['ribbon', 'bow', 'gift', 'decoration', 'pink'] }
    ]
  }
];

// Common reaction emojis displayed at the top 
const commonReactions = [
  '👍', '❤️', '😂', '🎉', '😍', '👏', 
  '🙏', '🔥', '🥰', '✨', '🎀', '😊'
];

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
  
  // Filter emojis based on search with keyword support
  const filteredCategories = searchQuery.trim() === '' 
    ? emojiCategories 
    : emojiCategories.map(category => {
        const query = searchQuery.toLowerCase();
        return {
          name: category.name,
          emojis: category.emojis.filter(emojiData => 
            // Search in emoji itself
            emojiData.emoji.includes(searchQuery) || 
            // Search in category name
            category.name.toLowerCase().includes(query) ||
            // Search in emoji keywords
            emojiData.keywords.some(keyword => 
              keyword.toLowerCase().includes(query)
            )
          )
        };
      }).filter(category => category.emojis.length > 0);

  return (
    <motion.div 
      ref={pickerRef} 
      className={cn("p-2 w-64 bg-white dark:bg-gray-800 border rounded-md shadow-lg", className)}
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.15, ease: "easeOut" }}
    >
      <div className="flex items-center justify-between mb-3">
        <div className="relative flex-1">
          <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-500" />
          <Input
            placeholder="Search emoji..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8 bg-gray-100 dark:bg-gray-700 border-gray-200 dark:border-gray-600"
          />
        </div>
        {onClose && (
          <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
            <Button 
              variant="ghost" 
              size="icon" 
              className="h-8 w-8 ml-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200" 
              onClick={onClose}
            >
              <X className="h-4 w-4" />
            </Button>
          </motion.div>
        )}
      </div>

      {searchQuery.trim() === '' && (
        <div className="mb-3">
          <h4 className="text-xs font-medium mb-2 text-gray-500 dark:text-gray-400">Frequently Used</h4>
          <div className="grid grid-cols-6 gap-1">
            {commonReactions.map((emoji, index) => (
              <motion.div
                key={index}
                whileHover={{ scale: 1.2 }}
                whileTap={{ scale: 0.9 }}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.2,
                  delay: index * 0.02,
                  ease: "easeOut"
                }}
              >
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 w-8 p-0 rounded hover:bg-gray-100 dark:hover:bg-gray-700"
                  onClick={() => onSelect(emoji)}
                >
                  <span className="text-lg">{emoji}</span>
                </Button>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      <ScrollArea className="h-64 rounded-md">
        <div className="p-1">
          {filteredCategories.map((category, categoryIndex) => (
            category.emojis.length > 0 && (
              <div key={categoryIndex} className="mb-4">
                <h4 className="text-xs font-medium mb-2 text-gray-500 dark:text-gray-400">{category.name}</h4>
                <div className="grid grid-cols-6 gap-1">
                  {category.emojis.map((emojiData, emojiIndex) => (
                    <motion.div
                      key={`${categoryIndex}-${emojiIndex}`}
                      whileHover={{ scale: 1.2 }}
                      whileTap={{ scale: 0.9 }}
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.2,
                        delay: emojiIndex * 0.005,
                        ease: "easeOut"
                      }}
                    >
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 rounded hover:bg-gray-100 dark:hover:bg-gray-700"
                        onClick={() => onSelect(emojiData.emoji)}
                        title={emojiData.keywords.join(', ')}
                      >
                        <span className="text-lg">{emojiData.emoji}</span>
                      </Button>
                    </motion.div>
                  ))}
                </div>
              </div>
            )
          ))}
          
          {filteredCategories.length === 0 && (
            <div className="flex flex-col items-center justify-center h-40 text-gray-500">
              <span className="text-2xl mb-2">🔍</span>
              <p className="text-sm">No emojis found for "{searchQuery}"</p>
              <p className="text-xs mt-2">Try searching for emotions, objects, or actions</p>
            </div>
          )}
        </div>
      </ScrollArea>
    </motion.div>
  );
}