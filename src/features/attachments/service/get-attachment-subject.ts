import {AttachmentEntity} from '@/generated/prisma/client';
import { prisma } from "@/lib/prisma";
import * as attachmentSubjectDTO from "../dto/attachment-subject-dto";


export const getAttachmentSubject = async (entity: AttachmentEntity, entityId: string) => {

    switch (entity) {
        case "TICKET": {
            const ticket = await prisma.ticket.findUnique({
                where: {
                    id: entityId
                },
            });

            return attachmentSubjectDTO.fromTicket(ticket);
        }
            
   case "COMMENT": {
        const comment = await prisma.comment.findUnique({
            where: {id: entityId},
            include: {
                ticket: true,
            }
        });

            return attachmentSubjectDTO.fromComment(comment);   
    }
    default: 
        return null;

} 

}