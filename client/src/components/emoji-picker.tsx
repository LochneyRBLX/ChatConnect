import { useState } from "react";
import { Smile } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";

// Emoji categories
const emojiCategories = {
  smileys: ["😀", "😃", "😄", "😁", "😆", "😅", "🤣", "😂", "🙂", "🙃", "😉", "😊", "😇", "🥰", "😍", "🤩", "😘", "😗", "😚", "😙"],
  gestures: ["👍", "👎", "👌", "✌️", "🤞", "🤟", "🤘", "🤙", "👈", "👉", "👆", "👇", "☝️", "👋", "🤚", "🖐️", "✋", "🖖", "👏", "🙌"],
  people: ["👶", "👧", "🧒", "👦", "👩", "🧑", "👨", "👵", "🧓", "👴", "👲", "👳‍♀️", "👳‍♂️", "🧕", "👮‍♀️", "👮‍♂️", "👷‍♀️", "👷‍♂️", "💂‍♀️", "💂‍♂️"],
  animals: ["🐶", "🐱", "🐭", "🐹", "🐰", "🦊", "🐻", "🐼", "🐨", "🐯", "🦁", "🐮", "🐷", "🐸", "🐵", "🙈", "🙉", "🙊", "🐒", "🦍"],
  food: ["🍎", "🍐", "🍊", "🍋", "🍌", "🍉", "🍇", "🍓", "🫐", "🍈", "🍒", "🍑", "🥭", "🍍", "🥥", "🥝", "🍅", "🍆", "🥑", "🥦"],
  travel: ["🚗", "🚕", "🚙", "🚌", "🚎", "🏎️", "🚓", "🚑", "🚒", "🚐", "🛻", "🚚", "🚛", "🚜", "🛴", "🚲", "🛵", "🏍️", "🛺", "🚨"],
  symbols: ["❤️", "🧡", "💛", "💚", "💙", "💜", "🖤", "🤍", "🤎", "💔", "❣️", "💕", "💞", "💓", "💗", "💖", "💘", "💝", "💟", "☮️"],
};

// Recently used emojis (could be stored in localStorage in a production app)
const recentlyUsed = ["👍", "❤️", "😊", "👋", "🔥", "👏", "😂", "🚀", "✅", "🎉"];

interface EmojiPickerProps {
  onEmojiSelect: (emoji: string) => void;
}

export default function EmojiPicker({ onEmojiSelect }: EmojiPickerProps) {
  const [open, setOpen] = useState(false);

  const handleEmojiClick = (emoji: string) => {
    onEmojiSelect(emoji);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full">
          <Smile className="h-5 w-5" />
          <span className="sr-only">Emoji picker</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="end">
        <Tabs defaultValue="recent">
          <div className="border-b p-2">
            <TabsList className="grid grid-cols-8 h-9">
              <TabsTrigger value="recent">
                <span className="sr-only">Recently Used</span>
                <span className="text-base">🕒</span>
              </TabsTrigger>
              <TabsTrigger value="smileys">
                <span className="sr-only">Smileys & Emotions</span>
                <span className="text-base">😀</span>
              </TabsTrigger>
              <TabsTrigger value="gestures">
                <span className="sr-only">Gestures & Body Parts</span>
                <span className="text-base">👍</span>
              </TabsTrigger>
              <TabsTrigger value="people">
                <span className="sr-only">People & Clothing</span>
                <span className="text-base">👨</span>
              </TabsTrigger>
              <TabsTrigger value="animals">
                <span className="sr-only">Animals & Nature</span>
                <span className="text-base">🐶</span>
              </TabsTrigger>
              <TabsTrigger value="food">
                <span className="sr-only">Food & Drink</span>
                <span className="text-base">🍎</span>
              </TabsTrigger>
              <TabsTrigger value="travel">
                <span className="sr-only">Travel & Places</span>
                <span className="text-base">🚗</span>
              </TabsTrigger>
              <TabsTrigger value="symbols">
                <span className="sr-only">Symbols & Flags</span>
                <span className="text-base">❤️</span>
              </TabsTrigger>
            </TabsList>
          </div>
          <ScrollArea className="h-60">
            <TabsContent value="recent" className="m-0 p-3">
              <div className="grid grid-cols-8 gap-2">
                {recentlyUsed.map((emoji, index) => (
                  <Button 
                    key={`recent-${index}`}
                    variant="ghost" 
                    className="h-8 w-8 p-0"
                    onClick={() => handleEmojiClick(emoji)}
                  >
                    <span className="text-xl">{emoji}</span>
                  </Button>
                ))}
              </div>
            </TabsContent>
            
            {Object.entries(emojiCategories).map(([category, emojis]) => (
              <TabsContent key={category} value={category} className="m-0 p-3">
                <div className="grid grid-cols-8 gap-2">
                  {emojis.map((emoji, index) => (
                    <Button 
                      key={`${category}-${index}`}
                      variant="ghost" 
                      className="h-8 w-8 p-0"
                      onClick={() => handleEmojiClick(emoji)}
                    >
                      <span className="text-xl">{emoji}</span>
                    </Button>
                  ))}
                </div>
              </TabsContent>
            ))}
          </ScrollArea>
        </Tabs>
      </PopoverContent>
    </Popover>
  );
}