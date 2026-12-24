"use client";

import {
  Suspense,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

import {
  useQuery,
  useQueryClient,
  useInfiniteQuery,
} from "@tanstack/react-query";

import {
  Search,
  MessageCircle,
  MessagesSquare,
  ArrowLeft,
  Store,
  Loader2,
  Paperclip,
  RefreshCw,
  AlertCircle,
  WifiOff,
} from "lucide-react";

import toast from "react-hot-toast";
import axiosInstance from "@/utils/axiosInstance";
import ChatInput from "@/shared/components/chats/chatinput";
import { useWebSocket } from "@/context/websocket-context";
import { useUser } from "@/hooks/useUser";

interface ChatItem {
  conversationId: string;
  sellerId?: string;
  name?: string;
  isOnline?: boolean;

  avatar?: {
    url?: string;
  } | null;

  seller?: {
    name?: string;
    online?: boolean;
    avatar?: {
      url?: string;
    } | null;
  };

  lastMessage?: {
    id?: string;
    content?: string | null;
    attachments?: string[];
    createdAt?: string;
  } | null;

  lastMessageAt?: string | null;
  unreadCount?: number;
}

interface MessageItem {
  id: string;
  conversationId: string;
  senderId: string;
  senderType: string;
  content?: string | null;
  text?: string | null;
  attachments?: string[];
  status?: string;
  createdAt?: string;
}

interface MessagesResponse {
  messages: MessageItem[];
  sellerId?: string;
  name?: string;
  avatar?: {
    url?: string;
  } | null;
  isOnline?: boolean;
  hasMore?: boolean;
}

interface InboxProps {
  embedded?: boolean;
  initialConversationId?: string;
}

const formatTime = (value?: string | null) => {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
};

const Avatar = ({
  name,
  url,
  online,
}: {
  name?: string;
  url?: string;
  online?: boolean;
}) => {
  return (
    <div className="relative shrink-0">
      <div className="flex size-11 items-center justify-center overflow-hidden rounded-full border border-border bg-primary/10 text-sm font-semibold text-primary">
        {url ? (
          <img
            src={url}
            alt={name || "Seller"}
            className="size-full object-cover"
          />
        ) : (
          (name || "S").charAt(0).toUpperCase()
        )}
      </div>

      {online && (
        <span className="absolute bottom-0 right-0 size-3 rounded-full border-2 border-background bg-emerald-500" />
      )}
    </div>
  );
};

const InboxContent = ({
  embedded: embeddedProp = false,
  initialConversationId,
}: InboxProps) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  const { user, isLoading: isUserLoading } = useUser();
  const { ws } = useWebSocket();

  const embedded =
    embeddedProp ||
    searchParams.get("embedded") === "true";

  const shopId = searchParams.get("shopId");

  const urlConversationId =
    searchParams.get("conversationId");

  const [selectedId, setSelectedId] =
    useState<string | null>(
      urlConversationId ||
      initialConversationId ||
      null
    );

  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");
  const [attachments, setAttachments] =
    useState<string[]>([]);

  const [showMobileChat, setShowMobileChat] =
    useState(Boolean(urlConversationId));

  const [connected, setConnected] = useState(false);
  const [creatingConversation, setCreatingConversation] =
    useState(false);

  const [conversationError, setConversationError] =
    useState("");

  const [createAttempt, setCreateAttempt] = useState(0);

  const creatingShopRef = useRef<string | null>(null);
  const messageContainerRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const authenticated = Boolean(user?.id);

  const conversationsKey = [
    "user-conversations",
    user?.id,
  ];

  const conversationsQuery = useQuery<ChatItem[]>({
    queryKey: conversationsKey,
    enabled: authenticated,

    queryFn: async () => {
      const response = await axiosInstance.get(
        "/chatting/get-user-conversations"
      );

      return response.data.conversations ?? [];
    },

    // Keep sidebar previews current even if a socket event is missed.
    refetchInterval: 5000,
  });

  const conversations = conversationsQuery.data ?? [];

  const activeConversationId =
    urlConversationId ||
    selectedId ||
    initialConversationId ||
    conversations[0]?.conversationId ||
    null;

  const messagesKey = [
    "messages",
    user?.id,
    activeConversationId,
  ];

  const messagesQuery = useInfiniteQuery({
    queryKey: messagesKey,

    enabled:
      authenticated &&
      Boolean(activeConversationId) &&
      !shopId,

    initialPageParam: 1,

    queryFn: async ({ pageParam }) => {
      const response = await axiosInstance.get(
        `/chatting/get-message/${encodeURIComponent(
          activeConversationId!
        )}?page=${pageParam}`
      );

      const result: MessagesResponse = {
        ...response.data,
        messages:
          response.data.messages ??
          response.data.message ??
          [],
      };

      return result;
    },

    getNextPageParam: (lastPage, pages) =>
      lastPage.hasMore
        ? pages.length + 1
        : undefined,

    // Polling fallback until the server confirms delivery via WebSocket.
    refetchInterval: 2000,
  });

  const latestPage = messagesQuery.data?.pages[0];

  const selectedChat =
    conversations.find(
      (chat) =>
        chat.conversationId === activeConversationId
    ) ??
    (activeConversationId && latestPage
      ? {
          conversationId: activeConversationId,
          sellerId: latestPage.sellerId,
          name: latestPage.name,
          avatar: latestPage.avatar,
          isOnline: latestPage.isOnline,
        }
      : null);

  const messages = Array.from(
    new Map(
      (messagesQuery.data?.pages ?? [])
        .flatMap((page) => page.messages)
        .map((item) => [item.id, item])
    ).values()
  ).sort(
    (first, second) =>
      new Date(first.createdAt || 0).getTime() -
      new Date(second.createdAt || 0).getTime()
  );

  const filteredConversations = conversations
    .filter((chat) =>
      (chat.name || chat.seller?.name || "")
        .toLowerCase()
        .includes(search.trim().toLowerCase())
    )
    .sort(
      (first, second) =>
        new Date(
          second.lastMessageAt ||
          second.lastMessage?.createdAt ||
          0
        ).getTime() -
        new Date(
          first.lastMessageAt ||
          first.lastMessage?.createdAt ||
          0
        ).getTime()
    );

  useEffect(() => {
    if (urlConversationId) {
      setSelectedId(urlConversationId);
      setShowMobileChat(true);
    }
  }, [urlConversationId]);

  useEffect(() => {
    setMessage("");
    setAttachments([]);
  }, [activeConversationId]);

  useEffect(() => {
    if (!ws) {
      setConnected(false);
      return;
    }

    const updateConnection = () => {
      setConnected(ws.readyState === WebSocket.OPEN);
    };

    updateConnection();

    ws.addEventListener("open", updateConnection);
    ws.addEventListener("close", updateConnection);
    ws.addEventListener("error", updateConnection);

    return () => {
      ws.removeEventListener("open", updateConnection);
      ws.removeEventListener("close", updateConnection);
      ws.removeEventListener("error", updateConnection);
    };
  }, [ws]);

  useEffect(() => {
    if (!authenticated || !shopId) return;

    if (creatingShopRef.current === shopId) return;

    creatingShopRef.current = shopId;

    const createConversation = async () => {
      setCreatingConversation(true);
      setConversationError("");

      try {
        const response = await axiosInstance.post(
          "/chatting/create-user-conversation-group",
          { shopId }
        );

        const conversationId =
          response.data?.conversation?.id ||
          response.data?.conversationId;

        if (!conversationId) {
          throw new Error("Conversation unavailable.");
        }

        setSelectedId(conversationId);
        setShowMobileChat(true);

        await queryClient.invalidateQueries({
          queryKey: ["user-conversations"],
        });

        const params = new URLSearchParams();

        params.set("conversationId", conversationId);

        if (embedded) {
          params.set("embedded", "true");
        }

        router.replace(`/inbox?${params.toString()}`, {
          scroll: false,
        });
      } catch {
        creatingShopRef.current = null;

        setConversationError(
          "Unable to open this conversation."
        );
      } finally {
        setCreatingConversation(false);
      }
    };

    void createConversation();
  }, [
    authenticated,
    shopId,
    embedded,
    router,
    queryClient,
    createAttempt,
  ]);

  useEffect(() => {
    if (!ws || !authenticated) return;

    const handleSocketMessage = (event: MessageEvent) => {
      try {
        const data = JSON.parse(event.data);
        const type = String(data?.type ?? "").toLowerCase();

        if (type !== "new_message") return;

        const conversationId =
          data.payload?.message?.conversationId ??
          data.payload?.conversationId ??
          data.message?.conversationId ??
          data.conversationId;

        // If the event has no conversation ID, refresh only this user's messages.
        void queryClient.invalidateQueries({
          queryKey: conversationId
            ? ["messages", user?.id, conversationId]
            : ["messages", user?.id],
        });

        void queryClient.invalidateQueries({
          queryKey: ["user-conversations", user?.id],
        });
      } catch (error) {
        console.error("Unable to process WebSocket message:", error);
      }
    };

    const handleSocketOpen = () => {
      // Refresh after reconnecting in case any messages arrived while offline.
      void queryClient.invalidateQueries({
        queryKey: ["messages", user?.id],
      });
      void queryClient.invalidateQueries({
        queryKey: ["user-conversations", user?.id],
      });
    };

    ws.addEventListener("message", handleSocketMessage);
    ws.addEventListener("open", handleSocketOpen);

    return () => {
      ws.removeEventListener("message", handleSocketMessage);
      ws.removeEventListener("open", handleSocketOpen);
    };
  }, [ws, authenticated, user?.id, queryClient]);

  const latestMessageId =
    messages[messages.length - 1]?.id;

  useEffect(() => {
    if (!activeConversationId || !latestMessageId) return;

    bottomRef.current?.scrollIntoView({
      behavior: "auto",
      block: "end",
    });
  }, [activeConversationId, latestMessageId]);

  useEffect(() => {
    if (
      !ws ||
      !connected ||
      !activeConversationId ||
      !messagesQuery.isSuccess
    ) {
      return;
    }

    if (
      typeof window !== "undefined" &&
      window.innerWidth < 768 &&
      !showMobileChat
    ) {
      return;
    }

    ws.send(
      JSON.stringify({
        type: "MARK_AS_SEEN",
        conversationId: activeConversationId,
      })
    );

    queryClient.setQueryData<ChatItem[]>(
      ["user-conversations", user?.id],
      (previous) =>
        previous?.map((chat) =>
          chat.conversationId === activeConversationId
            ? { ...chat, unreadCount: 0 }
            : chat
        ) ?? []
    );
  }, [
    ws,
    connected,
    activeConversationId,
    latestMessageId,
    messagesQuery.isSuccess,
    showMobileChat,
    queryClient,
    user?.id,
  ]);

  const selectConversation = (conversationId: string) => {
    setSelectedId(conversationId);
    setShowMobileChat(true);

    const params = new URLSearchParams(
      searchParams.toString()
    );

    params.delete("shopId");
    params.set("conversationId", conversationId);

    const pathname = window.location.pathname;

    router.replace(
      `${pathname}?${params.toString()}`,
      { scroll: false }
    );
  };

  const loadOlderMessages = async () => {
    const container = messageContainerRef.current;

    const previousHeight =
      container?.scrollHeight ?? 0;

    const previousTop =
      container?.scrollTop ?? 0;

    await messagesQuery.fetchNextPage();

    requestAnimationFrame(() => {
      if (container) {
        container.scrollTop =
          container.scrollHeight -
          previousHeight +
          previousTop;
      }
    });
  };

  const handleSendMessage = (event?: FormEvent) => {
    event?.preventDefault();

    const content = message.trim();

    if (!content && attachments.length === 0) {
      return;
    }

    if (!user?.id || !selectedChat?.sellerId) {
      toast.error("Conversation details are unavailable.");
      return;
    }

    if (!ws || ws.readyState !== WebSocket.OPEN) {
      toast.error(
        "Connection unavailable. Please try again."
      );
      return;
    }

    try {
      ws.send(
        JSON.stringify({
          fromUserId: user.id,
          toUserId: selectedChat.sellerId,
          conversationId:
            selectedChat.conversationId,
          messageBody: content,
          attachments: [...attachments],
          senderType: "user",
        })
      );

      setMessage("");
      setAttachments([]);

      void queryClient.invalidateQueries({
        queryKey: messagesKey,
      });
    } catch {
      toast.error("Unable to send your message.");
    }
  };

  if (isUserLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2
          size={32}
          className="animate-spin text-primary"
        />
      </div>
    );
  }

  if (!authenticated) {
    return (
      <section className="page-container flex min-h-[60vh] items-center justify-center py-10">
        <div className="w-full max-w-md rounded-xl border border-border bg-background p-8 text-center">
          <div className="mx-auto flex size-20 items-center justify-center rounded-full bg-primary/10 text-primary">
            <MessagesSquare size={36} />
          </div>

          <h1 className="mt-5 text-xl font-semibold text-primary-text">
            Sign In to Your Inbox
          </h1>

          <p className="mt-3 text-sm leading-6 text-secondary-text">
            Sign in to communicate with marketplace sellers.
          </p>

          <Link
            href="/login"
            className="mt-6 inline-flex rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-white"
          >
            Sign In
          </Link>
        </div>
      </section>
    );
  }

  const sellerName =
    selectedChat?.name ||
    selectedChat?.seller?.name ||
    "Seller";

  const sellerAvatar =
    selectedChat?.avatar?.url ||
    selectedChat?.seller?.avatar?.url;

  const sellerOnline =
    selectedChat?.isOnline ??
    selectedChat?.seller?.online ??
    false;

  return (
    <section
      className={
        embedded
          ? "min-w-0"
          : "page-container min-h-[70vh] space-y-6 py-8 sm:py-12"
      }
    >
      {!embedded && (
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-primary-text sm:text-3xl">
            My Inbox
          </h1>

          <p className="mt-2 text-sm text-secondary-text">
            Connect with sellers and manage your conversations.
          </p>
        </div>
      )}

      <div className="grid h-[680px] min-w-0 overflow-hidden rounded-xl border border-border bg-background md:grid-cols-[280px_minmax(0,1fr)] lg:grid-cols-[320px_minmax(0,1fr)]">
        <aside
          className={`min-h-0 flex-col border-r border-border ${
            showMobileChat
              ? "hidden md:flex"
              : "flex"
          }`}
        >
          <div className="space-y-4 border-b border-border p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MessagesSquare
                  size={21}
                  className="text-primary"
                />

                <h2 className="font-semibold text-primary-text">
                  Messages
                </h2>
              </div>

              <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
                {conversations.length}
              </span>
            </div>

            <div className="flex items-center gap-2 rounded-lg border border-border bg-surface px-3">
              <Search
                size={17}
                className="shrink-0 text-muted-text"
              />

              <input
                type="search"
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
                placeholder="Search conversations..."
                className="h-10 min-w-0 flex-1 bg-transparent text-sm text-primary-text outline-none"
              />
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto">
            {conversationsQuery.isLoading ? (
              <div className="space-y-4 p-4">
                {Array.from({ length: 5 }).map(
                  (_, index) => (
                    <div
                      key={index}
                      className="flex animate-pulse items-center gap-3"
                    >
                      <div className="size-11 rounded-full bg-surface" />

                      <div className="flex-1 space-y-2">
                        <div className="h-3 w-1/2 rounded bg-surface" />
                        <div className="h-3 w-full rounded bg-surface" />
                      </div>
                    </div>
                  )
                )}
              </div>
            ) : conversationsQuery.isError ? (
              <div className="p-6 text-center">
                <p className="text-sm text-secondary-text">
                  Unable to load conversations.
                </p>

                <button
                  type="button"
                  onClick={() =>
                    conversationsQuery.refetch()
                  }
                  className="mt-4 text-sm font-medium text-primary"
                >
                  Try Again
                </button>
              </div>
            ) : filteredConversations.length === 0 ? (
              <div className="p-8 text-center">
                <MessageCircle
                  size={35}
                  className="mx-auto text-muted-text"
                />

                <p className="mt-4 text-sm font-medium text-primary-text">
                  {search
                    ? "No matching conversations"
                    : "No conversations yet"}
                </p>

                <p className="mt-2 text-xs leading-5 text-secondary-text">
                  Contact a seller to start a conversation.
                </p>
              </div>
            ) : (
              filteredConversations.map((chat) => {
                const name =
                  chat.name ||
                  chat.seller?.name ||
                  "Seller";

                const active =
                  chat.conversationId ===
                  activeConversationId;

                const preview =
                  chat.lastMessage?.content ||
                  (chat.lastMessage?.attachments?.length
                    ? "Attachment"
                    : "No messages yet");

                return (
                  <button
                    key={chat.conversationId}
                    type="button"
                    onClick={() =>
                      selectConversation(
                        chat.conversationId
                      )
                    }
                    className={`flex w-full items-center gap-3 border-b border-border px-4 py-4 text-left transition ${
                      active
                        ? "border-l-2 border-l-primary bg-primary/5"
                        : "hover:bg-surface"
                    }`}
                  >
                    <Avatar
                      name={name}
                      url={
                        chat.avatar?.url ||
                        chat.seller?.avatar?.url
                      }
                      online={
                        chat.isOnline ??
                        chat.seller?.online
                      }
                    />

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="truncate text-sm font-semibold text-primary-text">
                          {name}
                        </h3>

                        <span className="shrink-0 text-[10px] text-muted-text">
                          {formatTime(
                            chat.lastMessageAt ||
                            chat.lastMessage?.createdAt
                          )}
                        </span>
                      </div>

                      <div className="mt-1.5 flex items-center justify-between gap-2">
                        <p className="truncate text-xs text-secondary-text">
                          {preview}
                        </p>

                        {(chat.unreadCount ?? 0) > 0 && (
                          <span className="flex min-w-5 shrink-0 items-center justify-center rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-semibold text-white">
                            {chat.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        <main
          className={`min-h-0 min-w-0 flex-col ${
            showMobileChat
              ? "flex"
              : "hidden md:flex"
          }`}
        >
          {creatingConversation ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3">
              <Loader2
                size={32}
                className="animate-spin text-primary"
              />

              <p className="text-sm text-secondary-text">
                Opening conversation...
              </p>
            </div>
          ) : conversationError ? (
            <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
              <AlertCircle
                size={36}
                className="text-primary"
              />

              <p className="mt-4 text-sm text-secondary-text">
                {conversationError}
              </p>

              <button
                type="button"
                onClick={() =>
                  setCreateAttempt(
                    (previous) => previous + 1
                  )
                }
                className="mt-5 flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-white"
              >
                <RefreshCw size={16} />
                Try Again
              </button>
            </div>
          ) : !activeConversationId ? (
            <div className="flex flex-1 flex-col items-center justify-center bg-surface/50 p-8 text-center">
              <div className="flex size-24 items-center justify-center rounded-full bg-primary/10 text-primary">
                <MessagesSquare
                  size={44}
                  strokeWidth={1.5}
                />
              </div>

              <h2 className="mt-6 text-xl font-semibold text-primary-text">
                Your Conversations
              </h2>

              <p className="mt-3 max-w-xs text-sm leading-6 text-secondary-text">
                Select a conversation or explore our
                marketplace to connect with a seller.
              </p>

              <Link
                href="/shops"
                className="mt-6 inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-white"
              >
                <Store size={18} />
                Explore Shops
              </Link>
            </div>
          ) : (
            <>
              <header className="flex shrink-0 items-center gap-3 border-b border-border bg-background p-4">
                <button
                  type="button"
                  aria-label="Back to conversations"
                  onClick={() =>
                    setShowMobileChat(false)
                  }
                  className="flex size-9 items-center justify-center rounded-lg border border-border text-primary-text md:hidden"
                >
                  <ArrowLeft size={18} />
                </button>

                <Avatar
                  name={sellerName}
                  url={sellerAvatar}
                  online={sellerOnline}
                />

                <div className="min-w-0 flex-1">
                  <h2 className="truncate text-sm font-semibold text-primary-text">
                    {sellerName}
                  </h2>

                  <p
                    className={`mt-1 text-xs ${
                      sellerOnline
                        ? "text-emerald-600"
                        : "text-secondary-text"
                    }`}
                  >
                    {sellerOnline ? "Online" : "Seller"}
                  </p>
                </div>
              </header>

              {!connected && (
                <div className="flex items-center justify-center gap-2 border-b border-border bg-surface px-4 py-2 text-xs text-secondary-text">
                  <WifiOff size={15} />
                  Connecting to messaging service...
                </div>
              )}

              <div
                ref={messageContainerRef}
                className="min-h-0 flex-1 space-y-5 overflow-y-auto bg-surface/60 p-4 sm:p-6"
              >
                {messagesQuery.isLoading ? (
                  <div className="flex h-full items-center justify-center">
                    <Loader2 className="animate-spin text-primary" />
                  </div>
                ) : messagesQuery.isError &&
                  messages.length === 0 ? (
                  <div className="py-10 text-center">
                    <p className="text-sm text-secondary-text">
                      Unable to load messages.
                    </p>

                    <button
                      type="button"
                      onClick={() =>
                        messagesQuery.refetch()
                      }
                      className="mt-4 text-sm font-medium text-primary"
                    >
                      Try Again
                    </button>
                  </div>
                ) : (
                  <>
                    {messagesQuery.hasNextPage && (
                      <div className="flex justify-center">
                        <button
                          type="button"
                          disabled={
                            messagesQuery.isFetchingNextPage
                          }
                          onClick={() =>
                            void loadOlderMessages()
                          }
                          className="flex items-center gap-2 rounded-full border border-border bg-background px-4 py-2 text-xs font-medium text-primary"
                        >
                          {messagesQuery.isFetchingNextPage && (
                            <Loader2
                              size={14}
                              className="animate-spin"
                            />
                          )}

                          Load Older Messages
                        </button>
                      </div>
                    )}

                    {messages.length === 0 && (
                      <div className="py-12 text-center">
                        <MessageCircle
                          size={38}
                          className="mx-auto text-primary"
                        />

                        <h3 className="mt-4 text-sm font-semibold text-primary-text">
                          Start a Conversation
                        </h3>

                        <p className="mt-2 text-xs text-secondary-text">
                          Send your first message to this seller.
                        </p>
                      </div>
                    )}

                    {messages.map((item) => {
                      const isOwn =
                        item.senderId === user?.id &&
                        item.senderType === "user";

                      const content =
                        item.content || item.text;

                      return (
                        <div
                          key={item.id}
                          className={`flex items-end gap-2 ${
                            isOwn
                              ? "justify-end"
                              : "justify-start"
                          }`}
                        >
                          {!isOwn && (
                            <Avatar
                              name={sellerName}
                              url={sellerAvatar}
                            />
                          )}

                          <div
                            className={`max-w-[82%] space-y-2 rounded-2xl px-4 py-3 sm:max-w-[70%] ${
                              isOwn
                                ? "rounded-br-sm bg-primary text-white"
                                : "rounded-bl-sm border border-border bg-background text-primary-text"
                            }`}
                          >
                            {content && (
                              <p className="whitespace-pre-wrap break-words text-sm leading-6">
                                {content}
                              </p>
                            )}

                            {item.attachments
                              ?.filter((url) =>
                                /^https?:\/\//i.test(url)
                              )
                              .map((url, index) => (
                                <a
                                  key={`${item.id}-${index}`}
                                  href={url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium ${
                                    isOwn
                                      ? "bg-white/15 text-white"
                                      : "bg-surface text-primary"
                                  }`}
                                >
                                  <Paperclip size={15} />
                                  Attachment {index + 1}
                                </a>
                              ))}

                            <p
                              className={`text-right text-[10px] ${
                                isOwn
                                  ? "text-white/75"
                                  : "text-muted-text"
                              }`}
                            >
                              {formatTime(item.createdAt)}
                            </p>
                          </div>
                        </div>
                      );
                    })}

                    <div ref={bottomRef} />
                  </>
                )}
              </div>

              <div className="shrink-0 border-t border-border bg-background p-3 sm:p-4">
                <ChatInput
                  message={message}
                  setMessage={setMessage}
                  attachments={attachments}
                  setAttachments={setAttachments}
                  onSendMessage={handleSendMessage}
                />
              </div>
            </>
          )}
        </main>
      </div>
    </section>
  );
};

export default function InboxPage(
  props: InboxProps
) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center">
          <Loader2
            size={32}
            className="animate-spin text-primary"
          />
        </div>
      }
    >
      <InboxContent {...props} />
    </Suspense>
  );
}
