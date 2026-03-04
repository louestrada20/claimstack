"use client";

import { useActionState } from "react";
import { FieldError } from "@/components/form/field-error";
import { Form } from "@/components/form/form";
import { SubmitButton } from "@/components/form/submit-button";
import { EMPTY_ACTION_STATE } from "@/components/form/utils/to-action-state";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { claimBounty } from "@/features/bounty-claim/actions";

type ClaimBountyFormProps = {
  ticketId: string;
  onSuccess?: () => void;
};

export function ClaimBountyForm({ ticketId, onSuccess }: ClaimBountyFormProps) {
  const [actionState, action] = useActionState(claimBounty, EMPTY_ACTION_STATE);

  return (
    <Form action={action} actionState={actionState} onSuccess={onSuccess}>
      <input type="hidden" name="ticketId" value={ticketId} />

      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="proposalMessage">
            Proposal Message <span className="text-muted-foreground">(optional)</span>
          </Label>
          <Textarea
            id="proposalMessage"
            name="proposalMessage"
            placeholder="Describe your approach or ask any clarifying questions..."
            rows={4}
            defaultValue={actionState.payload?.get("proposalMessage") as string}
          />
          <FieldError actionState={actionState} name="proposalMessage" />
          <p className="text-xs text-muted-foreground">
            Let the organization know how you plan to solve this bounty.
          </p>
        </div>

        <SubmitButton label="Claim Bounty" />
      </div>
    </Form>
  );
}
