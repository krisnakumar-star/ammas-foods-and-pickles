
interface SendPasswordResetEmailOptions {
  email: string;
  name: string;
  resetUrl: string;
}

export const sendPasswordResetEmail = async ({
  email,
  name,
  resetUrl,
}: SendPasswordResetEmailOptions): Promise<void> => {
  const apiKey = process.env.MAILJET_API_KEY;
  const secretKey = process.env.MAILJET_SECRET_KEY;
  const senderEmail = process.env.MAILJET_FROM_EMAIL;
  const senderName =
    process.env.MAILJET_FROM_NAME || "Amma's Foods and Pickles";

  if (!apiKey || !secretKey || !senderEmail) {
    throw new Error("Mailjet configuration is incomplete.");
  }

  const credentials = Buffer.from(
    `${apiKey}:${secretKey}`
  ).toString("base64");

  const response = await fetch(
    "https://api.mailjet.com/v3.1/send",
    {
      method: "POST",
      headers: {
        Authorization: `Basic ${credentials}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        Messages: [
          {
            From: {
              Email: senderEmail,
              Name: senderName,
            },
            To: [
              {
                Email: email,
                Name: name,
              },
            ],
            Subject:
              "Reset your password - Amma's Foods and Pickles",
            TextPart: `Hello ${name},

We received a request to reset your password.

Click the link below to create a new password:

${resetUrl}

This link expires in 20 minutes and can only be used once.

If you did not request this, please ignore this email.`,
            HTMLPart: `
              <div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;padding:24px;">
                <h2>Amma's Foods and Pickles</h2>
                <h3>Password Reset Request</h3>
                <p>Hello ${name},</p>
                <p>We received a request to reset your account password.</p>
                <p>
                  <a href="${resetUrl}"
                    style="display:inline-block;background:#315b42;color:white;padding:14px 24px;text-decoration:none;border-radius:6px;">
                    Reset Password
                  </a>
                </p>
                <p>This link expires in 20 minutes and can only be used once.</p>
                <p>If you did not request this, please ignore this email.</p>
              </div>
            `,
          },
        ],
      }),
    }
  );

  const result = await response.json();

  if (!response.ok) {
    console.error("Mailjet API error:", result);
    throw new Error("Mailjet could not send the password reset email.");
  }

  console.log("Password reset email accepted by Mailjet.");
};
