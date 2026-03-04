import { AttachmentEntity } from '@/generated/prisma/client';
import { prisma } from "@/lib/prisma"

export const getAttachments = async (entityId: string, entity: AttachmentEntity) => {
    

    // return await prisma.attachment.findMany({
    //     where: {
    //         entityId,
    //         entity,
    //     },
    // });

    switch (entity) {
        case "TICKET":
            return await prisma.attachment.findMany({
                where: {
                    ticketId: entityId,
                },
            });
        case "COMMENT":
            return await prisma.attachment.findMany({
                where: {
                    commentId: entityId,
                },
            });
        default:
            return [];
    }
};
