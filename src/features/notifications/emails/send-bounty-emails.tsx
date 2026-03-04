import EmailClaimApproved from "@/emails/bounty/email-claim-approved";
import EmailClaimRejected from "@/emails/bounty/email-claim-rejected";
import EmailNewClaim from "@/emails/bounty/email-new-claim";
import EmailPayoutCompleted from "@/emails/bounty/email-payout-completed";
import EmailSolutionSubmitted from "@/emails/bounty/email-solution-submitted";
import { resend } from "@/lib/resend";

const FROM_EMAIL = "no-reply@app.roadtonextpro.com";

/**
 * Send email when a hunter's claim is approved.
 */
export const sendEmailClaimApproved = async (
  email: string,
  hunterName: string,
  ticketTitle: string,
  bountyAmount: string,
  organizationName: string,
  ticketUrl: string
) => {
  return resend.emails.send({
    from: FROM_EMAIL,
    to: email,
    subject: `Your bounty claim was approved - ${bountyAmount}`,
    react: (
      <EmailClaimApproved
        hunterName={hunterName}
        ticketTitle={ticketTitle}
        bountyAmount={bountyAmount}
        organizationName={organizationName}
        ticketUrl={ticketUrl}
      />
    ),
  });
};

/**
 * Send email when a hunter's claim is rejected.
 */
export const sendEmailClaimRejected = async (
  email: string,
  hunterName: string,
  ticketTitle: string,
  organizationName: string,
  reviewMessage: string | undefined,
  ticketUrl: string
) => {
  return resend.emails.send({
    from: FROM_EMAIL,
    to: email,
    subject: `Bounty claim update - ${ticketTitle}`,
    react: (
      <EmailClaimRejected
        hunterName={hunterName}
        ticketTitle={ticketTitle}
        organizationName={organizationName}
        reviewMessage={reviewMessage}
        ticketUrl={ticketUrl}
      />
    ),
  });
};

/**
 * Send email when a new claim is made on an org's bounty.
 */
export const sendEmailNewClaim = async (
  email: string,
  adminName: string,
  hunterName: string,
  ticketTitle: string,
  bountyAmount: string,
  proposalMessage: string | undefined,
  ticketUrl: string
) => {
  return resend.emails.send({
    from: FROM_EMAIL,
    to: email,
    subject: `New bounty claim - ${ticketTitle}`,
    react: (
      <EmailNewClaim
        adminName={adminName}
        hunterName={hunterName}
        ticketTitle={ticketTitle}
        bountyAmount={bountyAmount}
        proposalMessage={proposalMessage}
        ticketUrl={ticketUrl}
      />
    ),
  });
};

/**
 * Send email when a solution is submitted for review.
 */
export const sendEmailSolutionSubmitted = async (
  email: string,
  adminName: string,
  hunterName: string,
  ticketTitle: string,
  bountyAmount: string,
  solutionMessage: string | undefined,
  solutionUrl: string | undefined,
  ticketUrl: string
) => {
  return resend.emails.send({
    from: FROM_EMAIL,
    to: email,
    subject: `Solution submitted for review - ${ticketTitle}`,
    react: (
      <EmailSolutionSubmitted
        adminName={adminName}
        hunterName={hunterName}
        ticketTitle={ticketTitle}
        bountyAmount={bountyAmount}
        solutionMessage={solutionMessage}
        solutionUrl={solutionUrl}
        ticketUrl={ticketUrl}
      />
    ),
  });
};

/**
 * Send email when a payout is completed.
 */
export const sendEmailPayoutCompleted = async (
  email: string,
  hunterName: string,
  ticketTitle: string,
  payoutAmount: string,
  dashboardUrl: string
) => {
  return resend.emails.send({
    from: FROM_EMAIL,
    to: email,
    subject: `Payout completed - ${payoutAmount}`,
    react: (
      <EmailPayoutCompleted
        hunterName={hunterName}
        ticketTitle={ticketTitle}
        payoutAmount={payoutAmount}
        dashboardUrl={dashboardUrl}
      />
    ),
  });
};
