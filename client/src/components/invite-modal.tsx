import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Room } from "@shared/schema";
import { useState } from "react";
import { toast } from "@/hooks/use-toast";
import { Copy } from "lucide-react";

interface InviteModalProps {
  room: Room;
  onClose: () => void;
}

export default function InviteModal({ room, onClose }: InviteModalProps) {
  const [copied, setCopied] = useState(false);
  
  const inviteLink = `${window.location.origin}/invite/${room.inviteCode}`;
  
  const copyToClipboard = (text: string, type: 'link' | 'code') => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      toast({
        title: `${type === 'link' ? 'Invite link' : 'Room code'} copied!`,
        description: "You can now share it with others."
      });
      
      // Reset copied state after 2 seconds
      setTimeout(() => setCopied(false), 2000);
    }).catch(err => {
      console.error('Failed to copy:', err);
      toast({
        title: "Failed to copy",
        description: "Please try again or copy manually.",
        variant: "destructive"
      });
    });
  };

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Invite to {room.name}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Share this link or code with others to invite them to this room.
          </p>
          
          <div className="space-y-2">
            <Label htmlFor="inviteLink">Invite Link</Label>
            <div className="flex space-x-2">
              <Input
                id="inviteLink"
                value={inviteLink}
                readOnly
                onClick={(e) => (e.target as HTMLInputElement).select()}
              />
              <Button 
                variant="outline" 
                size="icon"
                onClick={() => copyToClipboard(inviteLink, 'link')}
              >
                <Copy className="h-4 w-4" />
              </Button>
            </div>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="inviteCode">Room Code</Label>
            <div className="flex items-center space-x-2">
              <code className="px-4 py-2 bg-gray-100 dark:bg-gray-800 rounded-lg font-mono text-lg w-full">
                {room.inviteCode}
              </code>
              <Button 
                variant="outline" 
                size="icon"
                onClick={() => copyToClipboard(room.inviteCode, 'code')}
              >
                <Copy className="h-4 w-4" />
              </Button>
            </div>
          </div>
          
          <div className="pt-4">
            <Button className="w-full" onClick={onClose}>
              Done
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
