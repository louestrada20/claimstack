"use client";

import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  Loader2,
} from "lucide-react";
import { useActionState } from "react";
import { Form } from "@/components/form/form";
import { SubmitButton } from "@/components/form/submit-button";
import { EMPTY_ACTION_STATE } from "@/components/form/utils/to-action-state";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  createConnectAccount,
  getConnectAccountLink,
  getConnectDashboardLink,
} from "@/features/hunter/actions";

type StripeConnectCardProps = {
  stripeAccountId: string | null;
  stripeOnboardingComplete: boolean;
  stripePayoutsEnabled: boolean;
  connectRefresh?: boolean;
  connectSuccess?: boolean;
  awaitingPayoutsCount?: number;
};

export function StripeConnectCard({
  stripeAccountId,
  stripeOnboardingComplete,
  stripePayoutsEnabled,
  connectRefresh,
  connectSuccess,
  awaitingPayoutsCount = 0,
}: StripeConnectCardProps) {
  const [createAccountState, createAccountAction] = useActionState(
    createConnectAccount,
    EMPTY_ACTION_STATE
  );
  const [accountLinkState, accountLinkAction] = useActionState(
    getConnectAccountLink,
    EMPTY_ACTION_STATE
  );
  const [dashboardState, dashboardAction] = useActionState(
    getConnectDashboardLink,
    EMPTY_ACTION_STATE
  );

  // Determine the current status
  const getStatus = () => {
    if (!stripeAccountId) {
      return "not_started";
    }
    if (!stripeOnboardingComplete) {
      return "incomplete";
    }
    if (!stripePayoutsEnabled) {
      return "pending_verification";
    }
    return "active";
  };

  const status = getStatus();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CreditCard className="h-5 w-5" />
          Payment Account
          {status === "active" && (
            <Badge variant="default" className="bg-green-600 ml-auto">
              <CheckCircle2 className="h-3 w-3 mr-1" />
              Active
            </Badge>
          )}
          {status === "pending_verification" && (
            <Badge variant="secondary" className="ml-auto">
              <Loader2 className="h-3 w-3 mr-1 animate-spin" />
              Pending Verification
            </Badge>
          )}
          {status === "incomplete" && (
            <Badge variant="outline" className="ml-auto text-amber-600 border-amber-600">
              <AlertCircle className="h-3 w-3 mr-1" />
              Setup Incomplete
            </Badge>
          )}
        </CardTitle>
        <CardDescription>
          Set up your Stripe account to receive bounty payments
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Success message after returning from Stripe */}
        {connectSuccess && (
          <Alert className="border-green-200 bg-green-50 dark:bg-green-950 dark:border-green-800">
            <CheckCircle2 className="h-4 w-4 text-green-600" />
            <AlertTitle className="text-green-800 dark:text-green-200">
              Account Updated
            </AlertTitle>
            <AlertDescription className="text-green-700 dark:text-green-300">
              Your Stripe account has been updated. It may take a few moments for
              changes to reflect.
            </AlertDescription>
          </Alert>
        )}

        {/* Refresh message - user was redirected back for re-authentication */}
        {connectRefresh && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Session Expired</AlertTitle>
            <AlertDescription>
              Your Stripe session expired. Please continue setting up your account.
            </AlertDescription>
          </Alert>
        )}

        {/* Not started - show setup button */}
        {status === "not_started" && (
          <>
            {awaitingPayoutsCount > 0 && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>
                  {awaitingPayoutsCount} Payout{awaitingPayoutsCount > 1 ? "s" : ""} Waiting
                </AlertTitle>
                <AlertDescription>
                  You have approved bounties waiting to be paid. Set up your payment
                  account now to receive your earnings.
                </AlertDescription>
              </Alert>
            )}
            <p className="text-sm text-muted-foreground">
              To receive bounty payments, you need to set up a Stripe account. This
              is a secure process handled by Stripe.
            </p>
            <ul className="text-sm text-muted-foreground list-disc list-inside space-y-1">
              <li>Provide your personal or business information</li>
              <li>Add your bank account for payouts</li>
              <li>Verify your identity</li>
            </ul>
            <Form action={createAccountAction} actionState={createAccountState}>
              <SubmitButton label="Set Up Payment Account" icon={<CreditCard className="h-4 w-4" />} />
            </Form>
            {createAccountState.status === "ERROR" && (
              <p className="text-sm text-red-600">{createAccountState.message}</p>
            )}
          </>
        )}

        {/* Incomplete - show continue button */}
        {status === "incomplete" && (
          <>
            {awaitingPayoutsCount > 0 && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>
                  {awaitingPayoutsCount} Payout{awaitingPayoutsCount > 1 ? "s" : ""} Waiting
                </AlertTitle>
                <AlertDescription>
                  You have approved bounties waiting to be paid. Complete your account
                  setup to receive your earnings.
                </AlertDescription>
              </Alert>
            )}
            <p className="text-sm text-muted-foreground">
              Your Stripe account setup is incomplete. Please continue the setup
              process to receive payments.
            </p>
            <Form action={accountLinkAction} actionState={accountLinkState}>
              <SubmitButton label="Continue Setup" icon={<ExternalLink className="h-4 w-4" />} />
            </Form>
            {accountLinkState.status === "ERROR" && (
              <p className="text-sm text-red-600">{accountLinkState.message}</p>
            )}
          </>
        )}

        {/* Pending verification */}
        {status === "pending_verification" && (
          <>
            <p className="text-sm text-muted-foreground">
              Your Stripe account is set up but pending verification. Stripe is
              reviewing your information. This usually takes 1-2 business days.
            </p>
            <div className="flex gap-2">
              <Form action={accountLinkAction} actionState={accountLinkState}>
                <SubmitButton label="Update Information" variant="outline" />
              </Form>
              <Form action={dashboardAction} actionState={dashboardState}>
                <SubmitButton label="View Dashboard" variant="secondary" icon={<ExternalLink className="h-4 w-4" />} />
              </Form>
            </div>
          </>
        )}

        {/* Active - show dashboard link */}
        {status === "active" && (
          <>
            <p className="text-sm text-muted-foreground">
              Your payment account is active and ready to receive bounty payments.
              Manage your payout settings and view your balance in the Stripe
              dashboard.
            </p>
            <div className="flex gap-2">
              <Form action={dashboardAction} actionState={dashboardState}>
                <SubmitButton
                  label="Open Stripe Dashboard"
                  icon={<ExternalLink className="h-4 w-4" />}
                />
              </Form>
              <Form action={accountLinkAction} actionState={accountLinkState}>
                <Button type="submit" variant="outline" size="default">
                  Update Account
                </Button>
              </Form>
            </div>
            {dashboardState.status === "ERROR" && (
              <p className="text-sm text-red-600">{dashboardState.message}</p>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
