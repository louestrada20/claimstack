"use server";
import { revalidatePath } from "next/cache";
import { toActionState } from "@/components/form/utils/to-action-state";
import { getPermissions } from "@/features/auth/permissions";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import {prisma} from "@/lib/prisma";


export const revokeCredential = async (organizationId: string, credentialId: string) => {
    const { user } = await getAuthOrRedirect();

    const permissions = await getPermissions({
        userId: user.id,
        organizationId,
    });

    if (!permissions.canManageMembers) {
        return toActionState("ERROR", "Not authorized to manage credentials");
    }

    await prisma.credential.update({
        where: {
            id: credentialId,
        },
        data: { 
            revokedAt: new Date(),  
        },
    });

    revalidatePath(`/organization/${organizationId}/credentials`);
    
    return toActionState("SUCCESS", "Credential revoked");
}