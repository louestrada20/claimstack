"use client";

import { Bell, CheckCheck, ExternalLink, Loader2, Settings } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, useTransition } from "react";
import { EMPTY_ACTION_STATE } from "@/components/form/utils/to-action-state";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { NotificationType } from "@/generated/prisma/browser";
import { cn } from "@/lib/utils";
import {
  hunterBountyPath,
  notificationSettingsPath,
  notificationsPath,
  ticketPath,
} from "@/paths";
import {
  getNotificationsAction,
  NotificationData,
} from "../actions/get-notifications-action";
import { markAllAsRead, markAsRead } from "../actions/mark-notification-read";

type NotificationItem = NotificationData["notifications"][number];

const getTimeAgo = (date: Date) => {
  const now = new Date();
  const diff = now.getTime() - new Date(date).getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return new Date(date).toLocaleDateString();
};

const getNotificationColor = (type: NotificationType) => {
  switch (type) {
    case "CLAIM_APPROVED":
    case "PAYOUT_COMPLETED":
      return "text-green-600 dark:text-green-400";
    case "CLAIM_REJECTED":
    case "PAYOUT_FAILED":
      return "text-red-600 dark:text-red-400";
    case "NEW_CLAIM":
    case "SOLUTION_SUBMITTED":
      return "text-blue-600 dark:text-blue-400";
    default:
      return "text-muted-foreground";
  }
};

export const NotificationBell = () => {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [open, setOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [hasFetched, setHasFetched] = useState(false);

  const fetchNotifications = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await getNotificationsAction();
      if (data) {
        setNotifications(data.notifications);
        setUnreadCount(data.unreadCount);
      }
    } finally {
      setIsLoading(false);
      setHasFetched(true);
    }
  }, []);

  // Fetch on mount and when dropdown opens
  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  // Refetch when dropdown opens
  useEffect(() => {
    if (open && hasFetched) {
      fetchNotifications();
    }
  }, [open, hasFetched, fetchNotifications]);

  // Poll for new notifications every 30 seconds
  useEffect(() => {
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  const handleMarkAllRead = () => {
    startTransition(async () => {
      const result = await markAllAsRead(EMPTY_ACTION_STATE);
      if (result.status === "SUCCESS") {
        setNotifications((prev) =>
          prev.map((n) => ({ ...n, readAt: new Date() }))
        );
        setUnreadCount(0);
      }
    });
  };

  const handleNotificationClick = (notification: NotificationItem) => {
    // Mark as read
    if (!notification.readAt) {
      startTransition(async () => {
        await markAsRead(notification.id, EMPTY_ACTION_STATE);
        setNotifications((prev) =>
          prev.map((n) =>
            n.id === notification.id ? { ...n, readAt: new Date() } : n
          )
        );
        setUnreadCount((prev) => Math.max(0, prev - 1));
      });
    }

    // Navigate to related content
    setOpen(false);

    // Hunter notifications go to hunter bounty page, org notifications go to ticket
    const isHunterNotification = [
      "CLAIM_APPROVED",
      "CLAIM_REJECTED",
      "PAYOUT_COMPLETED",
      "PAYOUT_FAILED",
      "PAYOUT_PROCESSING",
    ].includes(notification.type);

    if (notification.ticketId) {
      if (isHunterNotification) {
        router.push(hunterBountyPath(notification.ticketId));
      } else {
        router.push(ticketPath(notification.ticketId));
      }
    }
  };

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-destructive text-[10px] font-medium text-destructive-foreground">
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
          <span className="sr-only">
            {unreadCount > 0
              ? `${unreadCount} unread notifications`
              : "Notifications"}
          </span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <div className="flex items-center justify-between px-2 py-1.5">
          <DropdownMenuLabel className="p-0">Notifications</DropdownMenuLabel>
          {unreadCount > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-auto p-1 text-xs"
              disabled={isPending}
              onClick={handleMarkAllRead}
            >
              <CheckCheck className="mr-1 h-3 w-3" />
              Mark all read
            </Button>
          )}
        </div>
        <DropdownMenuSeparator />
        <div className="max-h-[300px] overflow-y-auto">
          {isLoading && !hasFetched ? (
            <div className="flex items-center justify-center py-6">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : notifications.length === 0 ? (
            <div className="py-6 text-center text-sm text-muted-foreground">
              No notifications yet
            </div>
          ) : (
            notifications.map((notification) => (
              <DropdownMenuItem
                key={notification.id}
                className={cn(
                  "flex cursor-pointer flex-col items-start gap-1 p-3",
                  !notification.readAt && "bg-muted/50"
                )}
                onClick={() => handleNotificationClick(notification)}
              >
                <div className="flex w-full items-start justify-between gap-2">
                  <span
                    className={cn(
                      "font-medium text-sm",
                      getNotificationColor(notification.type)
                    )}
                  >
                    {notification.title}
                  </span>
                  {!notification.readAt && (
                    <span className="h-2 w-2 rounded-full bg-blue-500 flex-shrink-0 mt-1" />
                  )}
                </div>
                <span className="text-xs text-muted-foreground line-clamp-2">
                  {notification.message}
                </span>
                <span className="text-[10px] text-muted-foreground/70">
                  {getTimeAgo(notification.createdAt)}
                </span>
              </DropdownMenuItem>
            ))
          )}
        </div>
        <DropdownMenuSeparator />
        <div className="flex gap-1 p-1">
          <DropdownMenuItem asChild className="flex-1 justify-center">
            <Link href={notificationsPath()}>
              <ExternalLink className="mr-1 h-3 w-3" />
              View all
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild className="flex-1 justify-center">
            <Link href={notificationSettingsPath()}>
              <Settings className="mr-1 h-3 w-3" />
              Settings
            </Link>
          </DropdownMenuItem>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
