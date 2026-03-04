"use client";

import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Loader2,
  RefreshCw,
  XCircle,
} from "lucide-react";
import { useActionState } from "react";
import { Form } from "@/components/form/form";
import { SubmitButton } from "@/components/form/submit-button";
import { EMPTY_ACTION_STATE } from "@/components/form/utils/to-action-state";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { retryPayoutAction } from "@/features/bounty-claim/actions/retry-payout";
import { PayoutHistoryItem } from "@/features/bounty-claim/queries";
import { PayoutStatus } from "@/generated/prisma/enums";
import { fromCent } from "@/utils/currency";

type PayoutHistoryProps = {
  payouts: PayoutHistoryItem[];
  canRetry?: boolean;
};

const statusConfig: Record<
  PayoutStatus,
  {
    label: string;
    variant: "default" | "secondary" | "destructive" | "outline";
    icon: typeof CheckCircle2;
    description?: string;
  }
> = {
  AWAITING_SETUP: {
    label: "Awaiting Setup",
    variant: "outline",
    icon: Clock,
    description: "Complete your payment setup to receive this payout",
  },
  PENDING: {
    label: "Pending",
    variant: "secondary",
    icon: Clock,
  },
  PROCESSING: {
    label: "Processing",
    variant: "outline",
    icon: Loader2,
  },
  COMPLETED: {
    label: "Completed",
    variant: "default",
    icon: CheckCircle2,
  },
  FAILED: {
    label: "Failed",
    variant: "destructive",
    icon: XCircle,
  },
  CANCELLED: {
    label: "Cancelled",
    variant: "secondary",
    icon: AlertCircle,
  },
};

function RetryPayoutButton({ payoutId }: { payoutId: string }) {
  const [actionState, action] = useActionState(
    retryPayoutAction,
    EMPTY_ACTION_STATE
  );

  return (
    <Form action={action} actionState={actionState}>
      <input type="hidden" name="payoutId" value={payoutId} />
      <SubmitButton
        variant="ghost"
        size="xs"
        icon={<RefreshCw className="h-3 w-3" />}
        label="Retry"
      />
    </Form>
  );
}

export function PayoutHistory({ payouts, canRetry = true }: PayoutHistoryProps) {
  if (payouts.length === 0) {
    return (
      <p className="text-muted-foreground text-sm py-4">No payouts yet.</p>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Date</TableHead>
          <TableHead>Bounty</TableHead>
          <TableHead>Organization</TableHead>
          <TableHead className="text-right">Amount</TableHead>
          <TableHead>Status</TableHead>
          {canRetry && <TableHead className="w-[80px]">Actions</TableHead>}
        </TableRow>
      </TableHeader>
      <TableBody>
        {payouts.map((payout) => {
          const config = statusConfig[payout.status as PayoutStatus];
          const StatusIcon = config.icon;
          const canRetryPayout =
            canRetry &&
            (payout.status === "FAILED" || payout.status === "AWAITING_SETUP");

          return (
            <TableRow key={payout.id}>
              <TableCell className="text-muted-foreground">
                {new Date(payout.createdAt).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}
              </TableCell>
              <TableCell>
                <span className="font-medium">{payout.claim.ticket.title}</span>
              </TableCell>
              <TableCell className="text-muted-foreground">
                {payout.claim.ticket.organization.name}
              </TableCell>
              <TableCell className="text-right font-medium">
                {fromCent(payout.amountCents)}
              </TableCell>
              <TableCell>
                <div className="flex flex-col gap-1">
                  <Badge
                    variant={config.variant}
                    className="flex items-center gap-1 w-fit"
                  >
                    <StatusIcon
                      className={`h-3 w-3 ${payout.status === "PROCESSING" ? "animate-spin" : ""}`}
                    />
                    {config.label}
                  </Badge>
                  {payout.status === "AWAITING_SETUP" && config.description && (
                    <p className="text-xs text-muted-foreground">
                      {config.description}
                    </p>
                  )}
                  {payout.status === "FAILED" && payout.failureReason && (
                    <p className="text-xs text-destructive">
                      {payout.failureReason}
                    </p>
                  )}
                </div>
              </TableCell>
              {canRetry && (
                <TableCell>
                  {canRetryPayout && <RetryPayoutButton payoutId={payout.id} />}
                </TableCell>
              )}
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}

type PayoutStatsProps = {
  stats: {
    totalPaid: number;
    totalPending: number;
    totalFailed: number;
    totalAwaiting: number;
    payoutCount: number;
  };
};

export function PayoutStats({ stats }: PayoutStatsProps) {
  return (
    <div className="grid gap-4 md:grid-cols-5">
      <div className="text-center">
        <p className="text-sm text-muted-foreground">Total Paid</p>
        <p className="text-xl font-bold text-green-600">
          {fromCent(stats.totalPaid)}
        </p>
      </div>
      <div className="text-center">
        <p className="text-sm text-muted-foreground">Processing</p>
        <p className="text-xl font-bold text-blue-600">
          {fromCent(stats.totalPending)}
        </p>
      </div>
      <div className="text-center">
        <p className="text-sm text-muted-foreground">Awaiting Setup</p>
        <p className="text-xl font-bold text-amber-600">
          {fromCent(stats.totalAwaiting)}
        </p>
      </div>
      <div className="text-center">
        <p className="text-sm text-muted-foreground">Failed</p>
        <p className="text-xl font-bold text-red-600">
          {fromCent(stats.totalFailed)}
        </p>
      </div>
      <div className="text-center">
        <p className="text-sm text-muted-foreground">Total Payouts</p>
        <p className="text-xl font-bold">{stats.payoutCount}</p>
      </div>
    </div>
  );
}
