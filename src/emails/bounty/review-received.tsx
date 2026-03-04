import {
  Body,
  Container,
  Head,
  Heading,
  Html,
  Link,
  Preview,
  Section,
  Text,
} from "@react-email/components";

type ReviewReceivedEmailProps = {
  recipientName: string;
  reviewerName: string;
  rating: number;
  ticketTitle: string;
  reviewComment?: string;
  reviewUrl: string;
};

export function ReviewReceivedEmail({
  recipientName,
  reviewerName,
  rating,
  ticketTitle,
  reviewComment,
  reviewUrl,
}: ReviewReceivedEmailProps) {
  const stars = "★".repeat(rating) + "☆".repeat(5 - rating);

  return (
    <Html>
      <Head />
      <Preview>
        {`You received a ${rating}-star review from ${reviewerName}`}
      </Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={heading}>New Review Received! 🌟</Heading>

          <Text style={paragraph}>Hi {recipientName},</Text>

          <Text style={paragraph}>
            Great news! <strong>{reviewerName}</strong> left you a review for
            your work on &quot;{ticketTitle}&quot;.
          </Text>

          <Section style={ratingSection}>
            <Text style={ratingStars}>{stars}</Text>
            <Text style={ratingText}>{rating} out of 5 stars</Text>
          </Section>

          {reviewComment && (
            <Section style={commentSection}>
              <Text style={commentLabel}>Their feedback:</Text>
              <Text style={commentText}>&quot;{reviewComment}&quot;</Text>
            </Section>
          )}

          <Section style={buttonSection}>
            <Link href={reviewUrl} style={button}>
              View Your Reviews
            </Link>
          </Section>

          <Text style={footer}>
            Keep up the great work! Your reputation is growing.
          </Text>

          <Text style={signature}>
            — The Bounty Platform Team
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

const main = {
  backgroundColor: "#f6f9fc",
  fontFamily:
    '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Ubuntu, sans-serif',
};

const container = {
  backgroundColor: "#ffffff",
  margin: "0 auto",
  padding: "40px 20px",
  maxWidth: "560px",
  borderRadius: "8px",
};

const heading = {
  fontSize: "24px",
  fontWeight: "bold",
  textAlign: "center" as const,
  margin: "0 0 24px",
  color: "#1a1a1a",
};

const paragraph = {
  fontSize: "16px",
  lineHeight: "26px",
  color: "#4a4a4a",
  margin: "0 0 16px",
};

const ratingSection = {
  backgroundColor: "#fef9c3",
  borderRadius: "8px",
  padding: "20px",
  textAlign: "center" as const,
  margin: "24px 0",
};

const ratingStars = {
  fontSize: "32px",
  color: "#eab308",
  margin: "0 0 8px",
};

const ratingText = {
  fontSize: "16px",
  fontWeight: "600",
  color: "#854d0e",
  margin: "0",
};

const commentSection = {
  backgroundColor: "#f3f4f6",
  borderRadius: "8px",
  padding: "16px",
  margin: "24px 0",
};

const commentLabel = {
  fontSize: "14px",
  fontWeight: "600",
  color: "#6b7280",
  margin: "0 0 8px",
};

const commentText = {
  fontSize: "16px",
  fontStyle: "italic",
  color: "#374151",
  margin: "0",
  lineHeight: "24px",
};

const buttonSection = {
  textAlign: "center" as const,
  margin: "32px 0",
};

const button = {
  backgroundColor: "#2563eb",
  borderRadius: "6px",
  color: "#ffffff",
  fontSize: "16px",
  fontWeight: "600",
  textDecoration: "none",
  textAlign: "center" as const,
  display: "inline-block",
  padding: "12px 24px",
};

const footer = {
  fontSize: "14px",
  color: "#6b7280",
  margin: "24px 0 16px",
  textAlign: "center" as const,
};

const signature = {
  fontSize: "14px",
  color: "#9ca3af",
  margin: "0",
  textAlign: "center" as const,
};

export default ReviewReceivedEmail;
