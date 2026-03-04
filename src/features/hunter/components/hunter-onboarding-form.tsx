"use client";

import { useActionState } from "react";
import { FieldError } from "@/components/form/field-error";
import { Form } from "@/components/form/form";
import { SubmitButton } from "@/components/form/submit-button";
import { EMPTY_ACTION_STATE } from "@/components/form/utils/to-action-state";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createHunterProfile } from "@/features/hunter/actions/create-hunter-profile";

const HunterOnboardingForm = () => {
  const [actionState, action] = useActionState(
    createHunterProfile,
    EMPTY_ACTION_STATE
  );

  return (
    <Form action={action} actionState={actionState}>
      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="displayName">Display Name *</Label>
          <Input
            id="displayName"
            name="displayName"
            type="text"
            placeholder="Your public display name"
            defaultValue={
              (actionState.payload?.get("displayName") as string) ?? ""
            }
          />
          <FieldError actionState={actionState} name="displayName" />
        </div>

        <div className="space-y-2">
          <Label htmlFor="headline">Headline</Label>
          <Input
            id="headline"
            name="headline"
            type="text"
            placeholder="e.g., Full-Stack Developer | React Expert"
            defaultValue={
              (actionState.payload?.get("headline") as string) ?? ""
            }
          />
          <FieldError actionState={actionState} name="headline" />
        </div>

        <div className="space-y-2">
          <Label htmlFor="bio">Bio</Label>
          <Textarea
            id="bio"
            name="bio"
            placeholder="Tell organizations about yourself and your experience..."
            rows={4}
            defaultValue={(actionState.payload?.get("bio") as string) ?? ""}
          />
          <FieldError actionState={actionState} name="bio" />
        </div>

        <div className="space-y-2">
          <Label htmlFor="skills">Skills</Label>
          <Input
            id="skills"
            name="skills"
            type="text"
            placeholder="React, TypeScript, Node.js (comma-separated)"
            defaultValue={(actionState.payload?.get("skills") as string) ?? ""}
          />
          <p className="text-xs text-muted-foreground">
            Enter skills separated by commas
          </p>
          <FieldError actionState={actionState} name="skills" />
        </div>

        <div className="space-y-2">
          <Label htmlFor="portfolioUrl">Portfolio URL</Label>
          <Input
            id="portfolioUrl"
            name="portfolioUrl"
            type="url"
            placeholder="https://yourportfolio.com"
            defaultValue={
              (actionState.payload?.get("portfolioUrl") as string) ?? ""
            }
          />
          <FieldError actionState={actionState} name="portfolioUrl" />
        </div>

        <div className="space-y-2">
          <Label htmlFor="githubUrl">GitHub URL</Label>
          <Input
            id="githubUrl"
            name="githubUrl"
            type="url"
            placeholder="https://github.com/yourusername"
            defaultValue={
              (actionState.payload?.get("githubUrl") as string) ?? ""
            }
          />
          <FieldError actionState={actionState} name="githubUrl" />
        </div>
      </div>

      <SubmitButton label="Create Hunter Profile" />
    </Form>
  );
};

export { HunterOnboardingForm };
