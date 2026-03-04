import {getAuth} from "@/features/auth/actions/get-auth";
import { getPermissions } from "@/features/auth/permissions";
import {isOwner} from "@/features/auth/utils/is-owner";
import {prisma} from "@/lib/prisma"
import {includeUsernameWithSolver} from "@/lib/prisma-helper";

export const getTicket = async(id: string) => {

    const { user } = await getAuth();


const ticket = await prisma.ticket.findUnique({
    where: {
        id,
    },
    include: includeUsernameWithSolver,
});
if (!ticket) {
    return null;
}

// Use unified permission system
const permissions = user ? await getPermissions({
    userId: user.id,
    organizationId: ticket.organizationId,
    resource: {
        type: "ticket",
        id: ticket.id,
        userId: ticket.userId,
    },
}) : null;

return {...ticket, isOwner: isOwner(user, ticket), permissions: {
    canDeleteTicket: permissions?.canDeleteTicket ?? false,
    canUpdateTicket: permissions?.canUpdateTicket ?? false,
    }};
}