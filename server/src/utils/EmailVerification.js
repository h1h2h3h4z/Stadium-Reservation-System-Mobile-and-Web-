require("dotenv").config();
const nodemailer = require("nodemailer");
const generateWebToken = require("./jwtHandeler");

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

const sendVerificationEmail = async (userEmail) => {
  try {
    // generate token per request
    const token = generateWebToken({ email: userEmail }, "0.5m");

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: userEmail,
      subject: "Email Verification",
      text: `
Hi ${userEmail},

Please verify your email by clicking the link below:

http://${process.env.IPADRESS}:3000/auth/verify/${token}

This link will expire in 30 minutes.
      `,
    };

    const info = await transporter.sendMail(mailOptions);

    console.log("✅ Email sent:", info.response);
  } catch (error) {
    console.error("❌ Email error:", error);
    throw error;
  }
};

module.exports = sendVerificationEmail;
