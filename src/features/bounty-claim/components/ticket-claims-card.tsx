"use client";

import {
  CheckCircle2,
  Clock,
  ExternalLink,
  Star,
  Trophy,
  User,
  XCircle,
} from "lucide-react";
import { useActionState } from "react";
import { FieldError } from "@/components/form/field-error";
import { Form } from "@/components/form/form";
import { SubmitButton } from "@/components/form/submit-button";
import { EMPTY_ACTION_STATE } from "@/components/form/utils/to-action-state";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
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
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { approveClaim, rejectClaim } from "@/features/bounty-claim/actions";
import { TicketClaim } from "@/features/bounty-claim/queries";
import { BountyClaimStatus } from "@/generated/prisma/enums";

type TicketClaimsCardProps = {
  claims: TicketClaim[];
  isOwner: boolean;
};

const statusConfig: Record<
  BountyClaimStatus,
  { label: string; variant: "default" | "secondary" | "destructive" | "outline" }
> = {
  PENDING: { label: "Pending", variant: "secondary" },
  ACTIVE: { label: "In Progress", variant: "default" },
  SUBMITTED: { label: "Awaiting Review", variant: "outline" },
  APPROVED: { label: "Approved", variant: "default" },
  REJECTED: { label: "Rejected", variant: "destructive" },
  CANCELLED: { label: "Cancelled", variant: "secondary" },
  EXPIRED: { label: "Expired", variant: "destructive" },
};

export function TicketClaimsCard({ claims, isOwner }: TicketClaimsCardProps) {
  if (claims.length === 0) {
    return null;
  }

  const submittedClaims = claims.filter(
    (c) => c.status === BountyClaimStatus.SUBMITTED
  );
  const activeClaims = claims.filter(
    (c) =>
      c.status === BountyClaimStatus.ACTIVE ||
      c.status === BountyClaimStatus.PENDING
  );
  const completedClaims = claims.filter(
    (c) =>
      c.status === BountyClaimStatus.APPROVED ||
      c.status === BountyClaimStatus.REJECTED ||
      c.status === BountyClaimStatus.CANCELLED ||
      c.status === BountyClaimStatus.EXPIRED
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Trophy className="h-5 w-5" />
          Bounty Claims
        </CardTitle>
        <CardDescription>
          {claims.length} hunter{claims.length !== 1 ? "s" : ""} interested in
          this bounty
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Submitted Claims - Need Review */}
        {submittedClaims.length > 0 && (
          <div className="space-y-3">
            <h4 className="text-sm font-medium flex items-center gap-2">
              <Clock className="h-4 w-4 text-yellow-500" />
              Awaiting Review ({submittedClaims.length})
            </h4>
            {submittedClaims.map((claim) => (
              <ClaimItem key={claim.id} claim={claim} isOwner={isOwner} showActions />
            ))}
          </div>
        )}

        {/* Active Claims */}
        {activeClaims.length > 0 && (
          <>
            {submittedClaims.length > 0 && <Separator />}
            <div className="space-y-3">
              <h4 className="text-sm font-medium">
                In Progress ({activeClaims.length})
              </h4>
              {activeClaims.map((claim) => (
                <ClaimItem key={claim.id} claim={claim} isOwner={isOwner} />
              ))}
            </div>
          </>
        )}

        {/* Completed Claims */}
        {completedClaims.length > 0 && (
          <>
            {(submittedClaims.length > 0 || activeClaims.length > 0) && (
              <Separator />
            )}
            <div className="space-y-3">
              <h4 className="text-sm font-medium text-muted-foreground">
                Completed ({completedClaims.length})
              </h4>
              {completedClaims.map((claim) => (
                <ClaimItem key={claim.id} claim={claim} isOwner={isOwner} />
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

type ClaimItemProps = {
  claim: TicketClaim;
  isOwner: boolean;
  showActions?: boolean;
};

function ClaimItem({ claim, isOwner, showActions }: ClaimItemProps) {
  return (
    <div className="flex items-start justify-between p-3 rounded-lg bg-muted/50 gap-3">
      <div className="flex items-start gap-3 min-w-0 flex-1">
        {/* Avatar */}
        <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
          {claim.hunterProfile.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={claim.hunterProfile.avatarUrl}
              alt={claim.hunterProfile.displayName}
              className="h-10 w-10 rounded-full object-cover"
            />
          ) : (
            <User className="h-5 w-5 text-muted-foreground" />
          )}
        </div>

        {/* Info */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="font-medium truncate">
              {claim.hunterProfile.displayName}
            </span>
            <Badge variant={statusConfig[claim.status as BountyClaimStatus].variant}>
              {statusConfig[claim.status as BountyClaimStatus].label}
            </Badge>
          </div>

          {/* Stats */}
          <div className="flex items-center gap-3 text-xs text-muted-foreground mt-1">
            <span className="flex items-center gap-1">
              <Trophy className="h-3 w-3" />
              {claim.hunterProfile.totalBounties} bounties
            </span>
            {claim.hunterProfile.avgRating && (
              <span className="flex items-center gap-1">
                <Star className="h-3 w-3" />
                {claim.hunterProfile.avgRating.toFixed(1)}
              </span>
            )}
          </div>

          {/* Solution message for submitted claims */}
          {claim.status === BountyClaimStatus.SUBMITTED && claim.solutionMessage && (
            <div className="mt-2 text-sm">
              <p className="text-muted-foreground line-clamp-3">
                {claim.solutionMessage}
              </p>
            </div>
          )}

          {/* Solution URL */}
          {claim.solutionUrl && (
            <a
              href={claim.solutionUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-xs text-primary hover:underline mt-1"
            >
              <ExternalLink className="h-3 w-3" />
              View Solution
            </a>
          )}

          {/* Review message for completed claims */}
          {claim.reviewMessage && claim.status !== BountyClaimStatus.SUBMITTED && (
            <p className="text-xs text-muted-foreground mt-1 italic">
              &ldquo;{claim.reviewMessage}&rdquo;
            </p>
          )}
        </div>
      </div>

      {/* Actions for owners viewing submitted claims */}
      {showActions && isOwner && claim.status === BountyClaimStatus.SUBMITTED && (
        <div className="flex gap-2 shrink-0">
          <ApproveClaimDialog claimId={claim.id} hunterName={claim.hunterProfile.displayName} />
          <RejectClaimDialog claimId={claim.id} hunterName={claim.hunterProfile.displayName} />
        </div>
      )}
    </div>
  );
}

function ApproveClaimDialog({ claimId, hunterName }: { claimId: string; hunterName: string }) {
  const [actionState, action] = useActionState(approveClaim, EMPTY_ACTION_STATE);

  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          className="p-2 rounded-md hover:bg-green-100 dark:hover:bg-green-900 text-green-600"
          title="Approve claim"
        >
          <CheckCircle2 className="h-5 w-5" />
        </button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Approve Claim</DialogTitle>
          <DialogDescription>
            Approve {hunterName}&apos;s solution? This will mark the bounty as completed
            and allow them to claim the reward.
          </DialogDescription>
        </DialogHeader>
        <Form action={action} actionState={actionState}>
          <input type="hidden" name="claimId" value={claimId} />
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="reviewMessage">Feedback (optional)</Label>
              <Textarea
                id="reviewMessage"
                name="reviewMessage"
                placeholder="Great work! Your solution was exactly what we needed..."
                rows={3}
              />
              <FieldError actionState={actionState} name="reviewMessage" />
            </div>
            <div className="flex gap-2 justify-end">
              <SubmitButton label="Approve Solution" />
            </div>
          </div>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

function RejectClaimDialog({ claimId, hunterName }: { claimId: string; hunterName: string }) {
  const [actionState, action] = useActionState(rejectClaim, EMPTY_ACTION_STATE);

  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          className="p-2 rounded-md hover:bg-red-100 dark:hover:bg-red-900 text-red-600"
          title="Reject claim"
        >
          <XCircle className="h-5 w-5" />
        </button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Reject Claim</DialogTitle>
          <DialogDescription>
            Reject {hunterName}&apos;s solution? Please provide feedback to help them
            understand why.
          </DialogDescription>
        </DialogHeader>
        <Form action={action} actionState={actionState}>
          <input type="hidden" name="claimId" value={claimId} />
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="reviewMessage">Reason for rejection *</Label>
              <Textarea
                id="reviewMessage"
                name="reviewMessage"
                placeholder="Please explain why this solution doesn't meet the requirements..."
                rows={3}
                required
              />
              <FieldError actionState={actionState} name="reviewMessage" />
            </div>
            <div className="flex gap-2 justify-end">
              <SubmitButton label="Reject Solution" variant="destructive" />
            </div>
          </div>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
