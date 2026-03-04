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

type EmailClaimApprovedProps = {
  hunterName: string;
  ticketTitle: string;
  bountyAmount: string;
  organizationName: string;
  ticketUrl: string;
};

const EmailClaimApproved = ({
  hunterName,
  ticketTitle,
  bountyAmount,
  organizationName,
  ticketUrl,
}: EmailClaimApprovedProps) => {
  return (
    <Html>
      <Head />
      <Tailwind>
        <Body className="font-sans m-8">
          <Container>
            <Section>
              <Text className="text-xl font-bold text-green-600">
                Your Bounty Was Approved!
              </Text>
              <Text>
                Congratulations {hunterName}! Your solution for the bounty
                &quot;{ticketTitle}&quot; has been approved by {organizationName}.
              </Text>
              <Text className="font-semibold">
                Bounty amount: {bountyAmount}
              </Text>
              <Text>
                Your payout will be processed shortly. You can check your payout
                status in your hunter dashboard.
              </Text>
            </Section>
            <Section>
              <Button
                href={ticketUrl}
                className="bg-green-600 rounded text-white px-4 py-2"
              >
                View Bounty
              </Button>
            </Section>
          </Container>
        </Body>
      </Tailwind>
    </Html>
  );
};

EmailClaimApproved.PreviewProps = {
  hunterName: "John Hunter",
  ticketTitle: "Fix login authentication bug",
  bountyAmount: "$250.00",
  organizationName: "Acme Corp",
  ticketUrl: "http://localhost:3000/hunter/bounties/abc123",
};

export default EmailClaimApproved;
