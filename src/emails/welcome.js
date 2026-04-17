/**
 * Generates the welcome email HTML template
 * @param {Object} params
 * @param {string} params.name - Recipient's name
 * @param {string} params.tier - Subscription tier
 * @returns {string} HTML string
 */
export function buildWelcomeEmail({ name, tier }) {
  const appName = 'SubFlow';
  const appUrl = 'https://subflow.yourdomain.com';

  return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Welcome to ${appName}!</title>
    </head>
    <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, 'Open Sans', 'Helvetica Neue', sans-serif; background-color: #f8f9fc; color: #1a1d2e;">
      <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="max-width: 600px; margin: 40px auto; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">
        <!-- Header -->
        <tr>
          <td style="padding: 30px 30px 20px; text-align: center; border-bottom: 1px solid #e2e5ea;">
            <h1 style="margin: 0; font-size: 28px; font-weight: 700; color: #4f46e5;">${appName}</h1>
          </td>
        </tr>
        
        <!-- Body -->
        <tr>
          <td style="padding: 30px;">
            <h2 style="margin: 0 0 20px 0; font-size: 24px; font-weight: 600; color: #1a1d2e;">Welcome, ${name || 'there'}!</h2>
            <p style="margin: 0 0 20px 0; font-size: 16px; line-height: 1.6; color: #6c7280;">
              Thank you for signing up to <strong>${appName}</strong>. Your <strong>${tier}</strong> plan is now active and you can start using all the features right away.
            </p>
            <p style="margin: 0 0 20px 0; font-size: 16px; line-height: 1.6; color: #6c7280;">
              We're excited to have you on board and can't wait to see what you'll accomplish with ${appName}.
            </p>
            <div style="margin: 30px 0; text-align: center;">
              <a href="${appUrl}" style="display: inline-block; padding: 12px 24px; background-color: #4f46e5; color: white; text-decoration: none; border-radius: 6px; font-weight: 500; font-size: 16px;">Get Started</a>
            </div>
          </td>
        </tr>
        
        <!-- Footer -->
        <tr>
          <td style="padding: 20px 30px; text-align: center; background-color: #f8f9fc; border-top: 1px solid #e2e5ea; color: #6c7280; font-size: 14px;">
            <p style="margin: 0 0 10px 0;">&copy; ${new Date().getFullYear()} ${appName}. All rights reserved.</p>
            <p style="margin: 0;">
              If you have any questions, reply to this email or contact our support team.
            </p>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `;
}