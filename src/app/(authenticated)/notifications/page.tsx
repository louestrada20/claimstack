import { Heading } from "@/components/heading";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { NotificationsList } from "@/features/notifications/components/notifications-list";
import { getNotifications } from "@/features/notifications/queries/get-notifications";

export default async function NotificationsPage() {
  const { user } = await getAuthOrRedirect({
    checkOrganization: false,
    checkActiveOrganization: false,
  });

  const { notifications, total } = await getNotifications(user.id, {
    limit: 50,
  });

  return (
    <div className="flex-1 flex flex-col gap-y-8">
      <Heading
        title="Notifications"
        description={`You have ${total} notification${total !== 1 ? "s" : ""}`}
      />

      <NotificationsList
        initialNotifications={notifications}
        total={total}
        userId={user.id}
      />
    </div>
  );
}
