import { useEffect, useState } from "react";
import { useRoute, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";
import { Room } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";

export default function InvitePage() {
  const [match, params] = useRoute("/invite/:code");
  const [_, navigate] = useLocation();
  const { user, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [room, setRoom] = useState<Partial<Room> | null>(null);
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    // Redirect to auth if not logged in
    if (!authLoading && !user) {
      navigate("/auth");
      return;
    }

    // If we have a user, check the invite code
    if (user && params?.code) {
      validateInviteCode(params.code);
    }
  }, [user, authLoading, params?.code]);

  const validateInviteCode = async (code: string) => {
    setIsLoading(true);
    setError(null);
    
    try {
      const response = await fetch(`/api/invite/${code}`, {
        credentials: "include",
      });
      
      if (response.ok) {
        const roomData = await response.json();
        setRoom(roomData);
      } else {
        const errorData = await response.json();
        setError(errorData.message || "Invalid invite code");
      }
    } catch (error) {
      console.error("Error validating invite code:", error);
      setError("Failed to validate invite code. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleJoinRoom = async () => {
    if (!params?.code || !room) return;
    
    setJoining(true);
    try {
      // Use fetch directly to better handle specific HTTP error codes
      const response = await fetch(`/api/invite/${params.code}/join`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include'
      });
      
      const data = await response.json();
      
      // Handle non-successful responses
      if (!response.ok) {
        if (response.status === 403) {
          throw new Error("You are banned from this room and cannot join");
        } else {
          throw new Error(data.message || "Failed to join room");
        }
      }
      
      toast({
        title: "Room joined",
        description: "You've successfully joined the room.",
      });
      
      // Navigate to the room
      navigate(`/room/${data.roomId}`);
    } catch (error) {
      console.error("Error joining room:", error);
      toast({
        title: "Access Denied",
        description: error instanceof Error ? error.message : "Please try again later",
        variant: "destructive",
      });
      
      // If the user is banned, take them back to the home page
      if (error instanceof Error && error.message.includes("banned")) {
        setTimeout(() => {
          navigate("/");
        }, 2000);
      }
    } finally {
      setJoining(false);
    }
  };

  if (authLoading || isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#e7e7e7] dark:bg-[#17191d]">
        <div className="flex flex-col items-center">
          <Loader2 className="h-10 w-10 animate-spin text-primary mb-4" />
          <p className="text-lg text-gray-600 dark:text-gray-400">
            {authLoading ? "Checking authentication..." : "Validating invite..."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-[#e7e7e7] p-4 dark:bg-[#17191d]">
      <Card className="w-full max-w-md rounded-none border border-[#b7c9d8] bg-white shadow-sm dark:border-[#343b44] dark:bg-[#22262d]">
        <CardHeader>
          <CardTitle className="text-xl font-bold text-[#245780] dark:text-[#b9d8f2]">Room Invitation</CardTitle>
          <CardDescription>
            {error ? "There was an issue with this invite" : "You've been invited to join a chat room"}
          </CardDescription>
        </CardHeader>
        
        <CardContent>
          {error ? (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-none p-4 text-red-600 dark:text-red-400">
              <p>{error}</p>
              <p className="text-sm mt-2">The invite code may be invalid or expired.</p>
            </div>
          ) : room ? (
            <div className="space-y-4">
              <div className="space-y-2">
                <h3 className="text-xl font-semibold">{room.name}</h3>
                {room.description && (
                  <p className="text-gray-600 dark:text-gray-400">{room.description}</p>
                )}
              </div>
              
              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4 text-blue-600 dark:text-blue-400">
                <p>
                  You're about to join the "{room.name}" room. 
                  {room.isPrivate 
                    ? " This is a private room and requires an invitation to join."
                    : " This is a public room that anyone with the invite can join."}
                </p>
              </div>
            </div>
          ) : null}
        </CardContent>
        
        <CardFooter className="flex justify-between">
          <Button variant="outline" onClick={() => navigate("/")}>
            Return Home
          </Button>
          
          {room && (
            <Button onClick={handleJoinRoom} disabled={joining}>
              {joining ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Joining...
                </>
              ) : (
                "Join Room"
              )}
            </Button>
          )}
        </CardFooter>
      </Card>
    </div>
  );
}