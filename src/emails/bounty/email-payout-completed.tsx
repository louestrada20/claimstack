import {
  Body,
  Button,
  Container,
  Head,
  Html,
  Section,
  Tailwind,
  Text,
} from "@react-email/components";

type EmailPayoutCompletedProps = {
  hunterName: string;
  ticketTitle: string;
  payoutAmount: string;
  dashboardUrl: string;
};

const EmailPayoutCompleted = ({
  hunterName,
  ticketTitle,
  payoutAmount,
  dashboardUrl,
}: EmailPayoutCompletedProps) => {
  return (
    <Html>
      <Head />
      <Tailwind>
        <Body className="font-sans m-8">
          <Container>
            <Section>
              <Text className="text-xl font-bold text-green-600">
                Payout Completed!
              </Text>
              <Text>
                Great news {hunterName}! Your payout has been processed
                successfully.
              </Text>
              <Text className="text-2xl font-bold text-center my-4">
                {payoutAmount}
              </Text>
              <Text>
                This payment is for the bounty &quot;{ticketTitle}&quot;. The
                funds have been sent to your connected Stripe account.
              </Text>
              <Text className="text-sm text-gray-600">
                Note: It may take 1-2 business days for the funds to appear in
                your bank account depending on your bank.
              </Text>
            </Section>
            <Section>
              <Button
                href={dashboardUrl}
                className="bg-green-600 rounded text-white px-4 py-2"
              >
                View Payout History
              </Button>
            </Section>
          </Container>
        </Body>
      </Tailwind>
    </Html>
  );
};

EmailPayoutCompleted.PreviewProps = {
  hunterName: "John Hunter",
  ticketTitle: "Fix login authentication bug",
  payoutAmount: "$250.00",
  dashboardUrl: "http://localhost:3000/hunter/payouts",
};

export default EmailPayoutCompleted;
