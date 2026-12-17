import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { RoomWithDetails, DirectConversation } from "@shared/schema";
import { Link, useLocation } from "wouter";
import { Loader2, Plus, Link as LinkIcon, MessageSquare } from "lucide-react";
import { format, isToday, isYesterday } from "date-fns";
import { Separator } from "@/components/ui/separator";
import CreateRoomModal from "@/components/create-room-modal";
import JoinRoomModal from "@/components/join-room-modal";
import StartDmModal from "@/components/start-dm-modal";
import ThemeToggle from "@/components/theme-toggle";
import ThemeSelector from "@/components/theme-selector";
import StatusSelector from "@/components/status-selector";
import UserAvatar from "@/components/user-avatar";

export default function HomePage() {
  const { user, logoutMutation } = useAuth();
  const [, navigate] = useLocation();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [showStartDmModal, setShowStartDmModal] = useState(false);

  const {
    data: rooms = [],
    isLoading,
    isError,
    refetch
  } = useQuery<RoomWithDetails[]>({
    queryKey: ["/api/rooms"],
  });

  const { data: conversations = [], isLoading: isLoadingConversations } = useQuery<DirectConversation[]>({ queryKey: ["/api/direct-messages/conversations"] });

  const handleLogout = () => {
    logoutMutation.mutate();
  };

  const formatTime = (date: Date) => {
    if (isToday(date)) {
      return format(date, 'h:mm a');
    } else if (isYesterday(date)) {
      return 'Yesterday';
    } else {
      return format(date, 'MMM d');
    }
  };

  const handleCreateRoomSuccess = () => {
    setShowCreateModal(false);
    refetch();
  };

  const handleJoinRoomSuccess = (roomId: number) => {
    setShowJoinModal(false);
    refetch();
    navigate(`/room/${roomId}`);
  };

  return (
    <div className="flex h-screen overflow-hidden bg-[#e7e7e7] text-[#333] dark:bg-[#17191d] dark:text-[#ddd]">
      <main className="min-w-0 flex-1 overflow-y-auto">
        <div className="sticky top-0 z-20 flex h-11 items-center justify-between border-b border-[#174f82] bg-[#286090] px-5 text-white shadow-sm">
          <div className="flex items-center gap-5">
            <span className="text-lg font-black tracking-tight">CHATCONNECT</span>
            <nav className="hidden items-center gap-4 text-xs font-bold sm:flex">
              <Link href="/" className="border-b-2 border-white py-3">HOME</Link>
              <Link href="/friends" className="py-3 opacity-80 hover:opacity-100">FRIENDS</Link>
              <Link href="/profile" className="py-3 opacity-80 hover:opacity-100">PROFILE</Link>
              <button onClick={() => setShowStartDmModal(true)} className="py-3 opacity-80 hover:opacity-100">MESSAGES</button>
            </nav>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="hidden sm:inline">Welcome, {user?.displayName}</span>
            <ThemeToggle />
            <ThemeSelector />
            <button onClick={handleLogout} className="border border-white/50 bg-white/10 px-3 py-1 font-bold hover:bg-white/20">Sign Out</button>
          </div>
        </div>

        <div className="mx-auto max-w-[1180px] p-4 md:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border border-[#c4c4c4] bg-white px-3 py-2 dark:border-[#343b44] dark:bg-[#22262d]">
            <div className="flex items-center gap-2"><UserAvatar username={user?.displayName || "User"} avatarUrl={user?.avatarUrl} size="small" /><div><p className="text-xs font-bold">{user?.displayName}</p><p className="text-[11px] text-[#777] dark:text-[#aaa]">Account & presence</p></div></div>
            <StatusSelector />
          </div>
          <div className="mb-4 border border-[#b7c9d8] bg-white dark:border-[#343b44] dark:bg-[#22262d]">
            <div className="border-b border-[#b7c9d8] bg-[#dceaf5] px-4 py-2 dark:border-[#343b44] dark:bg-[#2b3b4b]">
              <h1 className="text-base font-bold text-[#245780] dark:text-[#b9d8f2]">Home</h1>
            </div>
            <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-xl font-bold">Welcome back, {user?.displayName}.</h2>
                <p className="mt-1 text-sm text-[#666] dark:text-[#aaa]">Your conversations, rooms, and people—all in one place.</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button onClick={() => setShowCreateModal(true)} className="h-9 rounded-sm border border-[#1b5689] bg-[#337ab7] px-4 text-sm font-bold text-white shadow-sm hover:bg-[#286090]"><Plus className="mr-2 h-4 w-4" /> Create Room</Button>
                <Button variant="outline" onClick={() => setShowJoinModal(true)} className="h-9 rounded-sm border-[#aaa] bg-[#f7f7f7] px-4 text-sm font-bold text-[#333] hover:bg-[#eee] dark:border-[#555] dark:bg-[#30343b] dark:text-white"><LinkIcon className="mr-2 h-4 w-4" /> Join Room</Button>
                <Button variant="outline" onClick={() => setShowStartDmModal(true)} className="h-9 rounded-sm border-[#aaa] bg-[#f7f7f7] px-4 text-sm font-bold text-[#333] hover:bg-[#eee] dark:border-[#555] dark:bg-[#30343b] dark:text-white"><MessageSquare className="mr-2 h-4 w-4" /> Message</Button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(240px,1fr)]">
            <section className="border border-[#c4c4c4] bg-white dark:border-[#343b44] dark:bg-[#22262d]">
              <div className="flex items-center justify-between border-b border-[#c4c4c4] bg-[#f1f1f1] px-4 py-2 dark:border-[#343b44] dark:bg-[#2b3038]">
                <h2 className="text-sm font-bold">Your Rooms</h2>
                <span className="text-xs text-[#777] dark:text-[#aaa]">{rooms.length} total</span>
              </div>
              <div className="p-3">
                {isLoading ? (
                  <div className="flex items-center justify-center gap-2 py-12 text-sm text-[#777]"><Loader2 className="h-5 w-5 animate-spin" /> Loading rooms...</div>
                ) : isError ? (
                  <div className="border border-red-200 bg-red-50 p-4 text-sm text-red-700">Could not load your rooms. Please try again.</div>
                ) : rooms.length === 0 ? (
                  <div className="border border-dashed border-[#bbb] bg-[#fafafa] px-4 py-10 text-center dark:border-[#555] dark:bg-[#1c2026]">
                    <MessageSquare className="mx-auto mb-3 h-8 w-8 text-[#888]" />
                    <h3 className="font-bold">No rooms yet</h3>
                    <p className="mt-1 text-sm text-[#777] dark:text-[#aaa]">Create a room or join one with an invite code to get started.</p>
                    <div className="mt-4 flex justify-center gap-2">
                      <Button onClick={() => setShowCreateModal(true)} className="rounded-sm bg-[#337ab7] font-bold text-white hover:bg-[#286090]"><Plus className="mr-2 h-4 w-4" /> Create Room</Button>
                      <Button variant="outline" onClick={() => setShowJoinModal(true)} className="rounded-sm">Join via Invite</Button>
                    </div>
                  </div>
                ) : (
                  <div className="divide-y divide-[#e5e5e5] dark:divide-[#3a3f47]">
                    {rooms.map((room) => (
                      <Link key={room.id} href={`/room/${room.id}`}>
                        <div className="group flex cursor-pointer items-center gap-3 px-2 py-3 hover:bg-[#f2f7fb] dark:hover:bg-[#2b3540]">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center border border-[#b9c9d6] bg-[#e5f0f8] text-[#286090] dark:border-[#43566a] dark:bg-[#293b4c] dark:text-[#b9d8f2]"><MessageSquare className="h-5 w-5" /></div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <h3 className="truncate text-sm font-bold text-[#245780] group-hover:underline dark:text-[#b9d8f2]">{room.name}</h3>
                              {room.unreadCount > 0 && <span className="border border-[#c65a50] bg-[#d9534f] px-1.5 py-0.5 text-[10px] font-bold text-white">{room.unreadCount} NEW</span>}
                            </div>
                            <p className="mt-0.5 text-xs text-[#777] dark:text-[#aaa]">{room.memberCount} members · {room.lastMessage ? `${room.lastMessage.username}: ${room.lastMessage.content}` : "No messages yet"}</p>
                          </div>
                          <span className="hidden shrink-0 text-[11px] text-[#999] sm:block">{room.lastMessage ? formatTime(new Date(room.lastMessage.createdAt)) : ""}</span>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </section>

            <section className="border border-[#c4c4c4] bg-white dark:border-[#343b44] dark:bg-[#22262d]">
              <div className="flex items-center justify-between border-b border-[#c4c4c4] bg-[#f1f1f1] px-4 py-2 dark:border-[#343b44] dark:bg-[#2b3038]">
                <h2 className="text-sm font-bold">Recent Messages</h2>
                <button onClick={() => setShowStartDmModal(true)} className="text-xs font-bold text-[#286090] hover:underline dark:text-[#b9d8f2]">+ New message</button>
              </div>
              <div className="p-2">
                {isLoadingConversations ? <div className="py-5 text-center text-xs text-[#888]">Loading conversations...</div> : conversations.length === 0 ? (
                  <div className="px-3 py-6 text-center text-xs text-[#777] dark:text-[#aaa]">No direct messages yet. Start a conversation with someone.</div>
                ) : <div className="divide-y divide-[#e5e5e5] dark:divide-[#3a3f47]">
                  {conversations.slice(0, 8).map((conversation) => (
                    <Link key={conversation.userId} href={"/dm/" + conversation.userId}>
                      <div className="flex cursor-pointer items-center gap-2 px-2 py-2 hover:bg-[#f2f7fb] dark:hover:bg-[#2b3540]">
                        <UserAvatar username={conversation.username} size="small" />
                        <div className="min-w-0 flex-1"><p className="truncate text-xs font-bold text-[#245780] dark:text-[#b9d8f2]">{conversation.displayName}</p><p className="truncate text-[11px] text-[#777] dark:text-[#aaa]">{conversation.lastMessage ? (conversation.lastMessage.senderId === user?.id ? "You: " : "") + conversation.lastMessage.content : "No messages yet"}</p></div>
                        {conversation.unreadCount > 0 && <span className="bg-[#d9534f] px-1.5 py-0.5 text-[10px] font-bold text-white">{conversation.unreadCount}</span>}
                      </div>
                    </Link>
                  ))}
                </div>}
              </div>
            </section>

            <aside className="space-y-4">
              <section className="border border-[#c4c4c4] bg-white dark:border-[#343b44] dark:bg-[#22262d]">
                <h2 className="border-b border-[#c4c4c4] bg-[#f1f1f1] px-4 py-2 text-sm font-bold dark:border-[#343b44] dark:bg-[#2b3038]">Quick Links</h2>
                <div className="divide-y divide-[#e5e5e5] text-sm dark:divide-[#3a3f47]">
                  <Link href="/friends" className="block px-4 py-3 font-semibold text-[#286090] hover:bg-[#f2f7fb] hover:underline dark:text-[#b9d8f2] dark:hover:bg-[#2b3540]">Find and manage friends →</Link>
                  <Link href="/profile" className="block px-4 py-3 font-semibold text-[#286090] hover:bg-[#f2f7fb] hover:underline dark:text-[#b9d8f2] dark:hover:bg-[#2b3540]">Edit your profile →</Link>
                  <button onClick={() => setShowStartDmModal(true)} className="block w-full px-4 py-3 text-left font-semibold text-[#286090] hover:bg-[#f2f7fb] hover:underline dark:text-[#b9d8f2] dark:hover:bg-[#2b3540]">Start a conversation →</button>
                </div>
              </section>
              <section className="border border-[#c4c4c4] bg-white dark:border-[#343b44] dark:bg-[#22262d]">
                <h2 className="border-b border-[#c4c4c4] bg-[#f1f1f1] px-4 py-2 text-sm font-bold dark:border-[#343b44] dark:bg-[#2b3038]">Site Notice</h2>
                <div className="p-4 text-xs leading-5 text-[#666] dark:text-[#aaa]">
                  <p className="font-bold text-[#444] dark:text-[#ddd]">Keep it simple.</p>
                  <p className="mt-1">ChatConnect is your place to keep up with rooms and conversations. Be respectful, and keep private information private.</p>
                </div>
              </section>
              <div className="px-1 text-[11px] text-[#888]">CHATCONNECT // COMMUNITY</div>
            </aside>
          </div>
        </div>
      </main>

      {showCreateModal && <CreateRoomModal onClose={() => setShowCreateModal(false)} onSuccess={handleCreateRoomSuccess} />}
      {showJoinModal && <JoinRoomModal onClose={() => setShowJoinModal(false)} onSuccess={handleJoinRoomSuccess} />}
      {showStartDmModal && <StartDmModal onClose={() => setShowStartDmModal(false)} onSuccess={(userId) => { setShowStartDmModal(false); navigate(`/dm/${userId}`); }} />}
    </div>
  );
}
