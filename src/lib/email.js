import { Resend } from 'https://esm.sh/resend@2.2.1';

const resend = new Resend(Deno.env.get('RESEND_API_KEY'));

/**
 * Sends an email using Resend
 * @param {Object} options - Email options
 * @param {string} options.to - Recipient email
 * @param {string} options.subject - Email subject
 * @param {string} options.html - HTML body
 * @param {string} options.from - Sender email (optional)
 * @returns {Promise<Object>} Response from Resend
 */
export async function sendEmail({ to, subject, html, from = 'SubFlow <onboarding@resend.dev>' }) {
  try {
    const emailResponse = await resend.emails.send({
      from,
      to: Array.isArray(to) ? to : [to],
      subject,
      html,
    });

    return { success: true, data: emailResponse };
  } catch (error) {
    console.error('Email sending failed:', error);
    return { success: false, error: error.message };
  }
}