"use client"

/**
 * Resolution Card for Internal Ticket Resolution
 *
 * Shows when an internal org member marks a ticket as DONE.
 * NOTE: Internal bounty approval has been removed - bounty payments
 * only flow through the hunter marketplace (approve-claim.ts).
 *
 * This card now just shows resolution info without payment approval.
 */

import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { TicketWithMetaData } from "@/features/ticket/types/types"

type BountyResolutionCardProps = {
    ticket: TicketWithMetaData
}

export const BountyResolutionCard = ({ ticket }: BountyResolutionCardProps) => {
    // Only show if ticket is marked as DONE and has a solver (internal resolution)
    if (ticket.status !== 'DONE' || !ticket.solvedBy) {
        return null
    }

    const solverName = ticket.solvedBy.firstName && ticket.solvedBy.lastName
        ? `${ticket.solvedBy.firstName} ${ticket.solvedBy.lastName}`
        : ticket.solvedBy.username

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center justify-between">
                    <span>Resolution</span>
                    <Badge variant="default" className="bg-green-600">
                        Resolved
                    </Badge>
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Resolved by:</span>
                        <span className="font-medium">{solverName}</span>
                    </div>
                    {ticket.solvedAt && (
                        <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Resolved at:</span>
                            <span className="font-medium">
                                {new Date(ticket.solvedAt).toLocaleDateString('en-US', {
                                    year: 'numeric',
                                    month: 'short',
                                    day: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit'
                                })}
                            </span>
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>
    )
}

