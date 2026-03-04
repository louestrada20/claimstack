import { redirect } from "next/navigation"
import { AdminBanner } from "@/components/admin-banner"
import { getPermissions } from "@/features/auth/permissions"
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect"
import { DeprovisioningWarningBanner } from "@/features/deprovisioning/components/deprovisioning-warning-banner"
import { ticketsPath } from "@/paths"

export default async function AdminLayout({
    children,
    params,
}: Readonly<{
    children: React.ReactNode;
    params: Promise<{organizationId: string}>;
}>){
    const {organizationId} = await params;
    const { user } = await getAuthOrRedirect();

    const permissions = await getPermissions({
        userId: user.id,
        organizationId,
    });

    // Redirect non-admins to tickets page
    if (!permissions.canManageMembers) {
        redirect(ticketsPath());
    }
    
    return (
        <div className="space-y-6">
            <AdminBanner />
            <DeprovisioningWarningBanner organizationId={organizationId} />
            {children}
        </div>
    )
}