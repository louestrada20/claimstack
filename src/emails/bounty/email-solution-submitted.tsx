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

type EmailSolutionSubmittedProps = {
  adminName: string;
  hunterName: string;
  ticketTitle: string;
  bountyAmount: string;
  solutionMessage?: string;
  solutionUrl?: string;
  ticketUrl: string;
};

const EmailSolutionSubmitted = ({
  adminName,
  hunterName,
  ticketTitle,
  bountyAmount,
  solutionMessage,
  solutionUrl,
  ticketUrl,
}: EmailSolutionSubmittedProps) => {
  return (
    <Html>
      <Head />
      <Tailwind>
        <Body className="font-sans m-8">
          <Container>
            <Section>
              <Text className="text-xl font-bold text-purple-600">
                Solution Submitted - Review Needed
              </Text>
              <Text>
                Hi {adminName}, a hunter has submitted their solution for review!
              </Text>
              <Text>
                <strong>{hunterName}</strong> has submitted their solution for
                the bounty &quot;{ticketTitle}&quot; ({bountyAmount}).
              </Text>
              {solutionMessage && (
                <Text className="bg-gray-100 p-4 rounded border-l-4 border-purple-400">
                  Solution notes: &quot;{solutionMessage}&quot;
                </Text>
              )}
              {solutionUrl && (
                <Text>
                  Solution link:{" "}
                  <a href={solutionUrl} className="text-blue-600 underline">
                    {solutionUrl}
                  </a>
                </Text>
              )}
              <Text>
                Please review the solution and approve or reject the bounty
                claim.
              </Text>
            </Section>
            <Section>
              <Button
                href={ticketUrl}
                className="bg-purple-600 rounded text-white px-4 py-2"
              >
                Review Solution
              </Button>
            </Section>
          </Container>
        </Body>
      </Tailwind>
    </Html>
  );
};

EmailSolutionSubmitted.PreviewProps = {
  adminName: "Admin User",
  hunterName: "John Hunter",
  ticketTitle: "Fix login authentication bug",
  bountyAmount: "$250.00",
  solutionMessage:
    "Fixed the authentication issue by properly handling expired tokens. Added comprehensive tests.",
  solutionUrl: "https://github.com/example/repo/pull/123",
  ticketUrl: "http://localhost:3000/tickets/abc123",
};

export default EmailSolutionSubmitted;
