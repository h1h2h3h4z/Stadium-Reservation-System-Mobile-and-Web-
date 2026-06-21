const nodemailer = require("nodemailer");
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});



const sendEmailBooking = async (userEmail,startTime,EndTime,date,name) => {
  try {

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: userEmail,
      subject: "Booking Available",
      text: `
Hi ${name},

This is a reminder that your game starts in approximately 2 hours.

📅 Date: ${date}
⏰ Time: ${startTime} - ${EndTime}

Please arrive at the stadium at least 15 minutes before the start time.

Good luck and enjoy your game!

Best regards,
Stadium Booking Team
      `,
    };

    const info = await transporter.sendMail(mailOptions);

    console.log("✅ Email sent:", info.response);
  } catch (error) {
    console.error("❌ Email error:", error);
    throw error;
  }
};

module.exports = sendEmailBooking;
