const { OAuth2Client } = require("google-auth-library");
const MailComposer = require("nodemailer/lib/mail-composer");

let client;

const emailSender = async (toEmail, subject, body) => {
  const from = process.env.GMAIL_USER?.trim();
  const clientId = process.env.GMAIL_CLIENT_ID?.trim();
  const clientSecret = process.env.GMAIL_CLIENT_SECRET?.trim();
  const refreshToken = process.env.GMAIL_REFRESH_TOKEN?.trim();
  if (!from || !clientId || !clientSecret || !refreshToken) {
    console.error("Missing Gmail sender or OAuth configuration");
    throw new Error("Email service is not configured");
  }

  // Each transactional message is intended for a single mailbox.
  if (typeof toEmail !== "string" || !/^[^\s@,;<>]+@[^\s@,;<>]+$/.test(toEmail)) {
    throw new Error("Invalid email recipient");
  }

  if (!client) {
    client = new OAuth2Client({
      clientId,
      clientSecret,
      transporterOptions: { timeout: 15000 },
    });
    client.setCredentials({ refresh_token: refreshToken });
  }

  // MailComposer builds MIME bytes locally. Only the Gmail API sends the message.
  const message = await new MailComposer({
    from: { name: "GS Academia", address: from },
    to: toEmail,
    subject,
    html: body,
    disableFileAccess: true,
    disableUrlAccess: true,
  }).compile().build();

  try {
    const { data } = await client.request({
      method: "POST",
      url: "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
      data: { raw: message.toString("base64url") },
      retry: false,
    });
    if (!data?.id) throw new Error("Missing Gmail message ID");
    return data;
  } catch (err) {
    // Google request errors can include credentials and the entire email.
    const reason = err.response?.data?.error;
    console.error("Gmail delivery failed", err.response?.status, reason?.status || err.code);
    throw new Error("Failed to send email");
  }
};

module.exports = emailSender;
