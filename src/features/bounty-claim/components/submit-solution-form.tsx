"use client";

import { useActionState } from "react";
import { FieldError } from "@/components/form/field-error";
import { Form } from "@/components/form/form";
import { SubmitButton } from "@/components/form/submit-button";
import { EMPTY_ACTION_STATE } from "@/components/form/utils/to-action-state";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { submitSolution } from "@/features/bounty-claim/actions";

type SubmitSolutionFormProps = {
  claimId: string;
  onSuccess?: () => void;
};

export function SubmitSolutionForm({ claimId, onSuccess }: SubmitSolutionFormProps) {
  const [actionState, action] = useActionState(submitSolution, EMPTY_ACTION_STATE);

  return (
    <Form action={action} actionState={actionState} onSuccess={onSuccess}>
      <input type="hidden" name="claimId" value={claimId} />

      <div className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="solutionMessage">Solution Description *</Label>
          <Textarea
            id="solutionMessage"
            name="solutionMessage"
            placeholder="Describe your solution in detail. Include what you did, how it solves the problem, and any relevant information..."
            rows={8}
            required
            defaultValue={actionState.payload?.get("solutionMessage") as string}
          />
          <FieldError actionState={actionState} name="solutionMessage" />
          <p className="text-xs text-muted-foreground">
            Provide a clear description of your solution. This helps the organization understand your work.
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="solutionUrl">
            Solution URL <span className="text-muted-foreground">(optional)</span>
          </Label>
          <Input
            id="solutionUrl"
            name="solutionUrl"
            type="url"
            placeholder="https://github.com/... or link to your solution"
            defaultValue={actionState.payload?.get("solutionUrl") as string}
          />
          <FieldError actionState={actionState} name="solutionUrl" />
          <p className="text-xs text-muted-foreground">
            Link to a pull request, commit, deployed app, or other resource demonstrating your solution.
          </p>
        </div>

        <SubmitButton label="Submit Solution" />
      </div>
    </Form>
  );
}
