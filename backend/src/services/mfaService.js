import nodemailer from 'nodemailer';
import { logger } from '../utils/logger.js';

// In a real app we would use Redis for OTP expiration.
// For hackathon simplicity we'll store valid OTPs in a Map with an expiry.
const otpStore = new Map();

let transporter;

if (process.env.SMTP_EMAIL && process.env.SMTP_PASSWORD) {
  // Use REAL email server (e.g. Gmail) if credentials are in .env
  transporter = nodemailer.createTransport({
    service: 'gmail', // Standard fallback, can be configured
    auth: {
      user: process.env.SMTP_EMAIL,
      pass: process.env.SMTP_PASSWORD
    }
  });
  logger.info('Nodemailer using REAL SMTP transport', { user: process.env.SMTP_EMAIL });
} else {
  // Generate a dummy SMTP server using ethereal if explicit credentials omit
  nodemailer.createTestAccount().then(account => {
    transporter = nodemailer.createTransport({
      host: account.smtp.host,
      port: account.smtp.port,
      secure: account.smtp.secure,
      auth: {
        user: account.user,
        pass: account.pass
      }
    });
    logger.info('Nodemailer test transporter ready (Check server logs for OTPs!!)', { user: account.user });
  }).catch(console.error);
}

export const generateAndSendOTP = async (userId, email) => {
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  
  otpStore.set(userId, {
    otp,
    expiresAt: Date.now() + 5 * 60 * 1000 // 5 mins
  });

  if (transporter) {
    const info = await transporter.sendMail({
      from: '"AI Org Admin" <admin@aiorg.com>',
      to: email,
      subject: "Your Login OTP",
      text: `Your OTP is ${otp}. It expires in 5 minutes.`,
    });
    logger.info('OTP Email sent', { 
      userId, 
      previewUrl: nodemailer.getTestMessageUrl(info),
      otp // Displayed in console so user can test without accessing ethereal email
    });
  } else {
    logger.info('[MFA-MOCK] Generated OTP', { userId, otp });
  }

  return true;
};

export const verifyOTP = (userId, otpAttempt) => {
  const record = otpStore.get(userId);
  if (!record) return false;
  
  if (Date.now() > record.expiresAt) {
    otpStore.delete(userId);
    return false;
  }
  
  if (record.otp === otpAttempt) {
    otpStore.delete(userId);
    return true;
  }
  
  return false;
};
