"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";
import { hunterNavItems } from "@/app/_navigation/hunter-sidebar/constants";
import { SideBarItem } from "@/app/_navigation/sidebar/components/sidebar-item";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { cn } from "@/lib/utils";
import { hunterProfileSetupPath, signInPath, signUpPath } from "@/paths";
import { getActivePath } from "@/utils/get-active-path";

const HunterSideBar = () => {
  const pathName = usePathname();
  const { activeIndex } = getActivePath(
    pathName,
    hunterNavItems.map((item) => item.href),
    [signInPath(), signUpPath(), hunterProfileSetupPath()]
  );

  const { user, isFetched } = useAuth();

  const [isTransition, setTransition] = useState(false);
  const [isOpen, setOpen] = useState(false);

  const handleToggle = (open: boolean) => {
    setTransition(true);
    setOpen(open);
    setTimeout(() => setTransition(false), 200);
  };

  if (!user || !isFetched) {
    return (
      <div className="hidden sm:block w-[78px] bg-secondary/20 h-screen border-r pt-24"></div>
    );
  }

  return (
    <nav
      className={cn(
        "animate-sidebar-from-left",
        "h-screen border-r pt-24",
        "hidden sm:block",
        isTransition && "duration-200",
        isOpen ? "md:w-60 w-[78px]" : "w-[78px]"
      )}
      onMouseEnter={() => handleToggle(true)}
      onMouseLeave={() => handleToggle(false)}
    >
      <div className="px-3 py-2">
        <nav className="space-y-2">
          {hunterNavItems.map((navItem, index) => (
            <SideBarItem
              key={navItem.title}
              isOpen={isOpen}
              isActive={activeIndex === index}
              navItem={navItem}
            />
          ))}
        </nav>
      </div>
    </nav>
  );
};

export { HunterSideBar };
