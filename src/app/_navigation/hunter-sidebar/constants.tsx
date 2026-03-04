import {
  LucideBookmark,
  LucideCircleUser,
  LucideDollarSign,
  LucideHome,
  LucideSearch,
  LucideStar,
  LucideTimer,
} from "lucide-react";
import { NavItem } from "@/app/_navigation/sidebar/types";
import {
  hunterActivePath,
  hunterBookmarksPath,
  hunterDashboardPath,
  hunterEarningsPath,
  hunterMarketplacePath,
  hunterProfilePath,
  hunterReviewsPath,
} from "@/paths";

export const hunterNavItems: NavItem[] = [
  {
    title: "Dashboard",
    icon: <LucideHome className="h-5 w-5" />,
    href: hunterDashboardPath(),
  },
  {
    title: "Marketplace",
    icon: <LucideSearch className="h-5 w-5" />,
    href: hunterMarketplacePath(),
  },
  {
    title: "Active Bounties",
    icon: <LucideTimer className="h-5 w-5" />,
    href: hunterActivePath(),
  },
  {
    title: "Saved Bounties",
    icon: <LucideBookmark className="h-5 w-5" />,
    href: hunterBookmarksPath(),
  },
  {
    separator: true,
    title: "Earnings",
    icon: <LucideDollarSign className="h-5 w-5" />,
    href: hunterEarningsPath(),
  },
  {
    title: "Reviews",
    icon: <LucideStar className="h-5 w-5" />,
    href: hunterReviewsPath(),
  },
  {
    title: "Profile",
    icon: <LucideCircleUser className="h-5 w-5" />,
    href: hunterProfilePath(),
  },
];
