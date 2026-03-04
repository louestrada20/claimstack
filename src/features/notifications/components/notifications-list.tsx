"use client";

import { CheckCheck, ExternalLink } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { EMPTY_ACTION_STATE } from "@/components/form/utils/to-action-state";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Notification, NotificationType } from "@/generated/prisma/client";
import { cn } from "@/lib/utils";
import { hunterBountyPath, ticketPath } from "@/paths";
import { markAllAsRead, markAsRead } from "../actions/mark-notification-read";

type NotificationsListProps = {
  initialNotifications: Notification[];
  total: number;
  userId: string;
};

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

const isHunterNotification = (type: NotificationType) => {
  return [
    "CLAIM_APPROVED",
    "CLAIM_REJECTED",
    "PAYOUT_COMPLETED",
    "PAYOUT_FAILED",
    "PAYOUT_PROCESSING",
  ].includes(type);
};

export const NotificationsList = ({
  initialNotifications,
  total,
  userId: _userId,
}: NotificationsListProps) => {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [notifications, setNotifications] = useState(initialNotifications);

  const unreadCount = notifications.filter((n) => !n.readAt).length;

  const handleMarkAllRead = () => {
    startTransition(async () => {
      const result = await markAllAsRead(EMPTY_ACTION_STATE);
      if (result.status === "SUCCESS") {
        setNotifications((prev) =>
          prev.map((n) => ({ ...n, readAt: new Date() }))
        );
      }
    });
  };

  const handleNotificationClick = (notification: Notification) => {
    // Mark as read
    if (!notification.readAt) {
      startTransition(async () => {
        await markAsRead(notification.id, EMPTY_ACTION_STATE);
        setNotifications((prev) =>
          prev.map((n) =>
            n.id === notification.id ? { ...n, readAt: new Date() } : n
          )
        );
      });
    }

    // Navigate to related content
    if (notification.ticketId) {
      if (isHunterNotification(notification.type)) {
        router.push(hunterBountyPath(notification.ticketId));
      } else {
        router.push(ticketPath(notification.ticketId));
      }
    }
  };

  if (notifications.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center text-muted-foreground">
          No notifications yet
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {unreadCount > 0 && (
        <div className="flex justify-end">
          <Button
            variant="outline"
            size="sm"
            disabled={isPending}
            onClick={handleMarkAllRead}
          >
            <CheckCheck className="mr-2 h-4 w-4" />
            Mark all as read ({unreadCount})
          </Button>
        </div>
      )}

      <Card>
        <CardContent className="p-0 divide-y">
          {notifications.map((notification) => (
            <div
              key={notification.id}
              className={cn(
                "flex items-start gap-4 p-4 cursor-pointer hover:bg-muted/50 transition-colors",
                !notification.readAt && "bg-muted/30"
              )}
              onClick={() => handleNotificationClick(notification)}
            >
              {/* Unread indicator */}
              <div className="pt-1.5">
                {!notification.readAt ? (
                  <span className="block h-2 w-2 rounded-full bg-blue-500" />
                ) : (
                  <span className="block h-2 w-2" />
                )}
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={cn(
                      "font-medium",
                      getNotificationColor(notification.type)
                    )}
                  >
                    {notification.title}
                  </span>
                  <span className="text-xs text-muted-foreground whitespace-nowrap">
                    {getTimeAgo(notification.createdAt)}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground mt-1">
                  {notification.message}
                </p>
              </div>

              {/* Link indicator */}
              {notification.ticketId && (
                <ExternalLink className="h-4 w-4 text-muted-foreground flex-shrink-0 mt-1" />
              )}
            </div>
          ))}
        </CardContent>
      </Card>

      {total > notifications.length && (
        <p className="text-center text-sm text-muted-foreground">
          Showing {notifications.length} of {total} notifications
        </p>
      )}
    </div>
  );
};
