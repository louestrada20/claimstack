import { ReviewReceivedEmail } from "@/emails/bounty/review-received";
import { resend } from "@/lib/resend";

/**
 * Send email notification when a hunter receives a review
 */
export async function sendEmailReviewReceived(
  recipientEmail: string,
  recipientName: string,
  reviewerName: string,
  rating: number,
  ticketTitle: string,
  reviewComment: string | undefined,
  reviewUrl: string
) {
  return resend.emails.send({
    from: "Bounty Platform <notifications@resend.dev>",
    to: recipientEmail,
    subject: `New ${rating}-star review from ${reviewerName}`,
    react: ReviewReceivedEmail({
      recipientName,
      reviewerName,
      rating,
      ticketTitle,
      reviewComment,
      reviewUrl,
    }),
  });
}
