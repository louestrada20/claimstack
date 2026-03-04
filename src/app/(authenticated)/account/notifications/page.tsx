import { AccountTabs } from "@/app/(authenticated)/account/_navigation/tabs";
import { CardCompact } from "@/components/card-compact";
import { Heading } from "@/components/heading";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { NotificationPreferencesForm } from "@/features/notifications/components/notification-preferences-form";
import { getNotificationPreferences } from "@/features/notifications/queries/get-notification-preferences";

const NotificationsPage = async () => {
  const { user } = await getAuthOrRedirect();
  const preferences = await getNotificationPreferences(user.id);

  return (
    <div className="flex-1 flex flex-col gap-y-8">
      <Heading
        title="Notifications"
        description="Manage how you receive notifications."
        tabs={<AccountTabs />}
      />

      <CardCompact
        className="w-full max-w-[480px] self-center"
        title="Notification Preferences"
        description="Choose which notifications you want to receive"
        content={<NotificationPreferencesForm preferences={preferences} />}
      />
    </div>
  );
};

export default NotificationsPage;
