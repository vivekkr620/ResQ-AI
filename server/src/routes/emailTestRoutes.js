import express from "express";
import {
  getEmailDebugConfig,
  sendEmail,
  verifyEmailTransport,
} from "../services/emailService.js";

const router = express.Router();

router.get("/test-email", async (req, res) => {
  try {
    const debugConfig = getEmailDebugConfig();
    const recipient =
      req.query.to ||
      process.env.ADMIN_EMAIL ||
      process.env.ALERT_EMAIL_TO ||
      process.env.MAILTRAP_SMTP_USER ||
      process.env.MAILTRAP_SMTP_LOGIN ||
      process.env.SMTP_USER;

    if (!recipient) {
      return res.status(400).json({
        success: false,
        message:
          "No test recipient configured. Set ADMIN_EMAIL or pass ?to=email@example.com",
        mail: debugConfig,
      });
    }

    await verifyEmailTransport();

    const result = await sendEmail({
      to: recipient,
      subject: "ResQ AI Email Test",
      text:
        "This is a test email from ResQ AI using your Mailtrap SMTP configuration.",
      html: `
        <div style="font-family: Arial, sans-serif; padding: 20px;">
          <h2 style="color: #16a34a;">Email Test Successful</h2>
          <p>This is a test email from ResQ AI.</p>
          <p>If you received this, your Mailtrap SMTP configuration is working correctly.</p>
          <hr>
          <p style="color: #666; font-size: 12px;">Sent at: ${new Date().toLocaleString()}</p>
        </div>
      `,
    });

    return res.json({
      success: true,
      message: "Test email sent successfully",
      recipient,
      messageId: result?.messageId,
      mail: debugConfig,
    });
  } catch (error) {
    const isAuthFailure = error?.code === "EAUTH" || error?.responseCode === 535;
    if (isAuthFailure) {
      return res.status(200).json({
        success: false,
        message:
          "SMTP credentials were rejected by the mail provider. Update MAILTRAP_SMTP_USER/MAILTRAP_SMTP_PASS (or matching SMTP vars) and retry.",
        error: error.message,
        mail: getEmailDebugConfig(),
      });
    }

    return res.status(500).json({
      success: false,
      message: "Email test failed",
      error: error.message,
      mail: getEmailDebugConfig(),
    });
  }
});

export default router;
