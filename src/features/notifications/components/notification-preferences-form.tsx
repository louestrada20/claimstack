"use client";

import { useActionState } from "react";
import { Form } from "@/components/form/form";
import { SubmitButton } from "@/components/form/submit-button";
import { EMPTY_ACTION_STATE } from "@/components/form/utils/to-action-state";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { updateNotificationPreferences } from "../actions/update-notification-preferences";

type NotificationPreferencesFormProps = {
  preferences: {
    id: string;
    emailEnabled: boolean;
    emailOnClaimApproved: boolean;
    emailOnClaimRejected: boolean;
    emailOnPayoutStatus: boolean;
    emailOnNewClaim: boolean;
    emailOnSolutionSubmitted: boolean;
    inAppEnabled: boolean;
    emailDigestEnabled: boolean;
    emailDigestFrequency: string;
  };
};

const getSwitchValue = (
  payload: FormData | undefined,
  fieldName: string,
  defaultValue: boolean
): boolean => {
  if (payload?.has(fieldName)) {
    return payload.get(fieldName) === "on";
  }
  return defaultValue;
};

const getSelectValue = (
  payload: FormData | undefined,
  fieldName: string,
  defaultValue: string
): string => {
  if (payload?.has(fieldName)) {
    return payload.get(fieldName) as string;
  }
  return defaultValue;
};

export const NotificationPreferencesForm = ({
  preferences,
}: NotificationPreferencesFormProps) => {
  const [actionState, action] = useActionState(
    updateNotificationPreferences,
    EMPTY_ACTION_STATE
  );

  const payload = actionState.payload;

  return (
    <Form action={action} actionState={actionState}>
      <div className="space-y-6">
        {/* Global Settings */}
        <div className="space-y-4">
          <h3 className="text-sm font-medium">Global Settings</h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="emailEnabled">Email Notifications</Label>
                <p className="text-xs text-muted-foreground">
                  Receive notifications via email
                </p>
              </div>
              <Switch
                id="emailEnabled"
                name="emailEnabled"
                defaultChecked={getSwitchValue(
                  payload,
                  "emailEnabled",
                  preferences.emailEnabled
                )}
              />
            </div>
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="inAppEnabled">In-App Notifications</Label>
                <p className="text-xs text-muted-foreground">
                  Show notifications in the app
                </p>
              </div>
              <Switch
                id="inAppEnabled"
                name="inAppEnabled"
                defaultChecked={getSwitchValue(
                  payload,
                  "inAppEnabled",
                  preferences.inAppEnabled
                )}
              />
            </div>
          </div>
        </div>

        {/* Hunter Notifications */}
        <div className="space-y-4">
          <h3 className="text-sm font-medium">Hunter Notifications</h3>
          <p className="text-xs text-muted-foreground">
            Notifications about your bounty claims and payouts
          </p>
          <div className="space-y-3 pl-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="emailOnClaimApproved" className="font-normal">
                Claim approved
              </Label>
              <Switch
                id="emailOnClaimApproved"
                name="emailOnClaimApproved"
                defaultChecked={getSwitchValue(
                  payload,
                  "emailOnClaimApproved",
                  preferences.emailOnClaimApproved
                )}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="emailOnClaimRejected" className="font-normal">
                Claim rejected
              </Label>
              <Switch
                id="emailOnClaimRejected"
                name="emailOnClaimRejected"
                defaultChecked={getSwitchValue(
                  payload,
                  "emailOnClaimRejected",
                  preferences.emailOnClaimRejected
                )}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="emailOnPayoutStatus" className="font-normal">
                Payout status updates
              </Label>
              <Switch
                id="emailOnPayoutStatus"
                name="emailOnPayoutStatus"
                defaultChecked={getSwitchValue(
                  payload,
                  "emailOnPayoutStatus",
                  preferences.emailOnPayoutStatus
                )}
              />
            </div>
          </div>
        </div>

        {/* Organization Notifications */}
        <div className="space-y-4">
          <h3 className="text-sm font-medium">Organization Notifications</h3>
          <p className="text-xs text-muted-foreground">
            Notifications about claims on your organization&apos;s bounties
          </p>
          <div className="space-y-3 pl-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="emailOnNewClaim" className="font-normal">
                New bounty claims
              </Label>
              <Switch
                id="emailOnNewClaim"
                name="emailOnNewClaim"
                defaultChecked={getSwitchValue(
                  payload,
                  "emailOnNewClaim",
                  preferences.emailOnNewClaim
                )}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="emailOnSolutionSubmitted" className="font-normal">
                Solutions submitted for review
              </Label>
              <Switch
                id="emailOnSolutionSubmitted"
                name="emailOnSolutionSubmitted"
                defaultChecked={getSwitchValue(
                  payload,
                  "emailOnSolutionSubmitted",
                  preferences.emailOnSolutionSubmitted
                )}
              />
            </div>
          </div>
        </div>

        {/* Email Digest */}
        <div className="space-y-4">
          <h3 className="text-sm font-medium">Email Digest</h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="emailDigestEnabled">Digest emails</Label>
                <p className="text-xs text-muted-foreground">
                  Receive a summary of activity instead of individual emails
                </p>
              </div>
              <Switch
                id="emailDigestEnabled"
                name="emailDigestEnabled"
                defaultChecked={getSwitchValue(
                  payload,
                  "emailDigestEnabled",
                  preferences.emailDigestEnabled
                )}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="emailDigestFrequency" className="font-normal">
                Digest frequency
              </Label>
              <Select
                name="emailDigestFrequency"
                defaultValue={getSelectValue(
                  payload,
                  "emailDigestFrequency",
                  preferences.emailDigestFrequency
                )}
              >
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="daily">Daily</SelectItem>
                  <SelectItem value="weekly">Weekly</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </div>

      <div className="pt-4">
        <SubmitButton label="Save Preferences" />
      </div>
    </Form>
  );
};
