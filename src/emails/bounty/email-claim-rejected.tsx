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

type EmailClaimRejectedProps = {
  hunterName: string;
  ticketTitle: string;
  organizationName: string;
  reviewMessage?: string;
  ticketUrl: string;
};

const EmailClaimRejected = ({
  hunterName,
  ticketTitle,
  organizationName,
  reviewMessage,
  ticketUrl,
}: EmailClaimRejectedProps) => {
  return (
    <Html>
      <Head />
      <Tailwind>
        <Body className="font-sans m-8">
          <Container>
            <Section>
              <Text className="text-xl font-bold text-red-600">
                Bounty Claim Not Approved
              </Text>
              <Text>
                Hi {hunterName}, unfortunately your solution for the bounty
                &quot;{ticketTitle}&quot; was not approved by {organizationName}.
              </Text>
              {reviewMessage && (
                <Text className="bg-gray-100 p-4 rounded border-l-4 border-gray-400 italic">
                  Feedback: &quot;{reviewMessage}&quot;
                </Text>
              )}
              <Text>
                Don&apos;t be discouraged! You can review the feedback and try
                again or explore other bounties in the marketplace.
              </Text>
            </Section>
            <Section>
              <Button
                href={ticketUrl}
                className="bg-black rounded text-white px-4 py-2"
              >
                View Details
              </Button>
            </Section>
          </Container>
        </Body>
      </Tailwind>
    </Html>
  );
};

EmailClaimRejected.PreviewProps = {
  hunterName: "John Hunter",
  ticketTitle: "Fix login authentication bug",
  organizationName: "Acme Corp",
  reviewMessage:
    "The solution doesn't fully address the edge case with expired tokens.",
  ticketUrl: "http://localhost:3000/hunter/bounties/abc123",
};

export default EmailClaimRejected;
