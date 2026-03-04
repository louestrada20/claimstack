"use client";

import {
  AlertCircle,
  Building2,
  Calendar,
  Clock,
  DollarSign,
  ExternalLink,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useActionState } from "react";
import { Form } from "@/components/form/form";
import { SubmitButton } from "@/components/form/submit-button";
import { EMPTY_ACTION_STATE } from "@/components/form/utils/to-action-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { cancelClaim } from "@/features/bounty-claim/actions";
import { HunterClaim } from "@/features/bounty-claim/queries";
import { BountyClaimStatus } from "@/generated/prisma/enums";
import { hunterBountyPath } from "@/paths";
import { fromCent } from "@/utils/currency";

type ActiveClaimCardProps = {
  claim: HunterClaim;
};

const statusConfig: Record<
  BountyClaimStatus,
  { label: string; variant: "default" | "secondary" | "destructive" | "outline" }
> = {
  PENDING: { label: "Pending Approval", variant: "secondary" },
  ACTIVE: { label: "In Progress", variant: "default" },
  SUBMITTED: { label: "Submitted", variant: "outline" },
  APPROVED: { label: "Approved", variant: "default" },
  REJECTED: { label: "Rejected", variant: "destructive" },
  CANCELLED: { label: "Cancelled", variant: "secondary" },
  EXPIRED: { label: "Expired", variant: "destructive" },
};

export function ActiveClaimCard({ claim }: ActiveClaimCardProps) {
  const deadlineDate = claim.claimDeadline
    ? new Date(claim.claimDeadline)
    : null;
  const isOverdue = deadlineDate && deadlineDate < new Date();
  const daysLeft = deadlineDate
    ? Math.ceil(
        (deadlineDate.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
      )
    : null;

  const canCancel = (
    [
      BountyClaimStatus.PENDING,
      BountyClaimStatus.ACTIVE,
      BountyClaimStatus.SUBMITTED,
    ] as BountyClaimStatus[]
  ).includes(claim.status as BountyClaimStatus);

  const canSubmit = claim.status === BountyClaimStatus.ACTIVE;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <CardTitle className="text-lg">{claim.ticket.title}</CardTitle>
            <CardDescription className="flex items-center gap-1 mt-1">
              <Building2 className="h-3 w-3" />
              {claim.ticket.organization.name}
            </CardDescription>
          </div>
          <Badge variant={statusConfig[claim.status as BountyClaimStatus].variant}>
            {statusConfig[claim.status as BountyClaimStatus].label}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
          <div className="flex items-center gap-2">
            <DollarSign className="h-4 w-4 text-green-600" />
            <span className="font-semibold text-green-600">
              {fromCent(claim.ticket.bounty)}
            </span>
          </div>

          {deadlineDate && (
            <div className="flex items-center gap-2">
              <Clock
                className={`h-4 w-4 ${isOverdue ? "text-red-500" : "text-muted-foreground"}`}
              />
              <span className={isOverdue ? "text-red-500" : ""}>
                {isOverdue
                  ? "Overdue"
                  : daysLeft === 0
                    ? "Due today"
                    : `${daysLeft} day${daysLeft !== 1 ? "s" : ""} left`}
              </span>
            </div>
          )}

          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <span>Claimed {new Date(claim.createdAt).toLocaleDateString()}</span>
          </div>
        </div>

        {claim.status === BountyClaimStatus.SUBMITTED && claim.submittedAt && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground bg-muted/50 p-3 rounded-lg">
            <AlertCircle className="h-4 w-4" />
            <span>
              Solution submitted on{" "}
              {new Date(claim.submittedAt).toLocaleDateString()} - awaiting
              review
            </span>
          </div>
        )}

        {claim.solutionUrl && (
          <div className="flex items-center gap-2 text-sm">
            <ExternalLink className="h-4 w-4 text-muted-foreground" />
            <a
              href={claim.solutionUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline truncate"
            >
              {claim.solutionUrl}
            </a>
          </div>
        )}
      </CardContent>

      <CardFooter className="flex gap-2">
        <Button asChild variant="outline" className="flex-1">
          <Link href={hunterBountyPath(claim.ticketId)}>View Details</Link>
        </Button>

        {canSubmit && (
          <Button asChild className="flex-1">
            <Link href={`/hunter/active/${claim.id}/submit`}>Submit Solution</Link>
          </Button>
        )}

        {canCancel && <CancelClaimButton claimId={claim.id} />}
      </CardFooter>
    </Card>
  );
}

function CancelClaimButton({ claimId }: { claimId: string }) {
  const [actionState, action] = useActionState(cancelClaim, EMPTY_ACTION_STATE);

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon">
          <XCircle className="h-4 w-4 text-muted-foreground" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Cancel Claim</DialogTitle>
          <DialogDescription>
            Are you sure you want to cancel this claim? This action cannot be
            undone.
          </DialogDescription>
        </DialogHeader>
        <Form action={action} actionState={actionState}>
          <input type="hidden" name="claimId" value={claimId} />
          <div className="flex gap-2 justify-end">
            <SubmitButton label="Cancel Claim" variant="destructive" />
          </div>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
