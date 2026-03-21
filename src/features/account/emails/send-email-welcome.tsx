
import EmailWelcome from "@/emails/account/email-welcome";
import {resend} from "@/lib/resend";
export const sendEmailWelcome = async (username: string, email: string) => {

    return await resend.emails.send({
        from: "no-reply@tktdash.vercel.app",
        to: email,
        subject: "Welcome to TktDash",
        react: <EmailWelcome toName={username}  />,
    })
}