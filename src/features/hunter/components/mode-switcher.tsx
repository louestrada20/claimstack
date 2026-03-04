"use client";

import { Building2, Target } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { EMPTY_ACTION_STATE } from "@/components/form/utils/to-action-state";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { switchUserMode } from "@/features/hunter/actions/switch-user-mode";
import { UserMode } from "@/generated/prisma/browser";
import { cn } from "@/lib/utils";
import { hunterProfileSetupPath } from "@/paths";

type ModeSwitcherProps = {
  currentMode: UserMode;
  hasHunterProfile: boolean;
};

const ModeSwitcher = ({ currentMode, hasHunterProfile }: ModeSwitcherProps) => {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const handleModeSwitch = (targetMode: UserMode) => {
    if (targetMode === currentMode) return;

    // If switching to Hunter mode without a profile, redirect to setup
    if (targetMode === "HUNTER" && !hasHunterProfile) {
      router.push(hunterProfileSetupPath());
      return;
    }

    startTransition(async () => {
      await switchUserMode(targetMode, EMPTY_ACTION_STATE);
    });
  };

  const isOrganizationMode = currentMode === "ORGANIZATION";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className={cn(
            "gap-x-2",
            isPending && "opacity-50 pointer-events-none"
          )}
        >
          {isOrganizationMode ? (
            <>
              <Building2 className="h-4 w-4" />
              <span className="hidden sm:inline">Organization</span>
            </>
          ) : (
            <>
              <Target className="h-4 w-4" />
              <span className="hidden sm:inline">Hunter</span>
            </>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>Switch Mode</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={() => handleModeSwitch("ORGANIZATION")}
          className={cn(isOrganizationMode && "bg-accent")}
        >
          <Building2 className="mr-2 h-4 w-4" />
          Organization
          {isOrganizationMode && (
            <span className="ml-auto text-xs text-muted-foreground">
              Active
            </span>
          )}
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => handleModeSwitch("HUNTER")}
          className={cn(!isOrganizationMode && "bg-accent")}
        >
          <Target className="mr-2 h-4 w-4" />
          Bounty Hunter
          {!isOrganizationMode && (
            <span className="ml-auto text-xs text-muted-foreground">
              Active
            </span>
          )}
          {!hasHunterProfile && (
            <span className="ml-auto text-xs text-blue-500">Setup</span>
          )}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export { ModeSwitcher };
