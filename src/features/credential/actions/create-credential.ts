"use server";

import {revalidatePath} from "next/cache";
import {z} from "zod";
import {ActionState, fromErrorToActionState, toActionState} from "@/components/form/utils/to-action-state";
import { getPermissions } from "@/features/auth/permissions";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import {generateCredential} from "@/features/credential/utils/generate-credential";
import {credentialsPath} from "@/paths";


const createCredentialSchema = z.object({
    name: z.string().min(1, {message: "Is required"}).max(191),
});



export const createCredential = async (
    organizationId: string,
    _actionState: ActionState,
    formData: FormData
) => {
    const { user } = await getAuthOrRedirect();

    const permissions = await getPermissions({
        userId: user.id,
        organizationId,
    });

    if (!permissions.canManageMembers) {
        return toActionState("ERROR", "Not authorized to manage credentials");
    }

    let secret;

    try {
        const {name} = createCredentialSchema.parse({
            name: formData.get("name"),
        });

        secret = await generateCredential(organizationId, name);
    } catch (error) {
        fromErrorToActionState(error);
    }

    revalidatePath(credentialsPath(organizationId));


    return toActionState("SUCCESS", `Copy the secret, we will not show it again: ${secret}`, undefined, {       
        secret,
    });
}

