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

type EmailNewClaimProps = {
  adminName: string;
  hunterName: string;
  ticketTitle: string;
  bountyAmount: string;
  proposalMessage?: string;
  ticketUrl: string;
};

const EmailNewClaim = ({
  adminName,
  hunterName,
  ticketTitle,
  bountyAmount,
  proposalMessage,
  ticketUrl,
}: EmailNewClaimProps) => {
  return (
    <Html>
      <Head />
      <Tailwind>
        <Body className="font-sans m-8">
          <Container>
            <Section>
              <Text className="text-xl font-bold text-blue-600">
                New Bounty Claim
              </Text>
              <Text>
                Hi {adminName}, a hunter has claimed one of your bounties!
              </Text>
              <Text>
                <strong>{hunterName}</strong> has started working on the bounty
                &quot;{ticketTitle}&quot; ({bountyAmount}).
              </Text>
              {proposalMessage && (
                <Text className="bg-gray-100 p-4 rounded border-l-4 border-blue-400">
                  Hunter&apos;s message: &quot;{proposalMessage}&quot;
                </Text>
              )}
              <Text>
                You can track the progress and review their solution once
                submitted.
              </Text>
            </Section>
            <Section>
              <Button
                href={ticketUrl}
                className="bg-blue-600 rounded text-white px-4 py-2"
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

EmailNewClaim.PreviewProps = {
  adminName: "Admin User",
  hunterName: "John Hunter",
  ticketTitle: "Fix login authentication bug",
  bountyAmount: "$250.00",
  proposalMessage:
    "I have experience with authentication systems and can have this done within 3 days.",
  ticketUrl: "http://localhost:3000/tickets/abc123",
};

export default EmailNewClaim;
