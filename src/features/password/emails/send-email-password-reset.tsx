import EmailPasswordReset from "@/emails/password/email-password-reset";
import {resend} from "@/lib/resend";
export const sendEmailPasswordReset = async (username: string, email: string, passwordResetLink: string) => {

    return await resend.emails.send({
        from: "no-reply@claimstack.vercel.app",
        to: email,
        subject: "Password Reset from ClaimStack",
        react: <EmailPasswordReset toName={username} url={passwordResetLink} />,
    })
}