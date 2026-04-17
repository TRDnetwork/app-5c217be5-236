/**
 * Generates the password reset email HTML template
 * @param {Object} params
 * @param {string} params.resetLink - Password reset link
 * @returns {string} HTML string
 */
export function buildResetPasswordEmail({ resetLink }) {
  const appName = 'SubFlow';

  return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Password Reset</title>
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
            <h2 style="margin: 0 0 20px 0; font-size: 24px; font-weight: 600; color: #1a1d2e;">Reset Your Password</h2>
            <p style="margin: 0 0 20px 0; font-size: 16px; line-height: 1.6; color: #6c7280;">
              You requested to reset your password. Click the button below to create a new password.
            </p>
            <div style="margin: 30px 0; text-align: center;">
              <a href="${resetLink}" style="display: inline-block; padding: 12px 24px; background-color: #4f46e5; color: white; text-decoration: none; border-radius: 6px; font-weight: 500; font-size: 16px;">Reset Password</a>
            </div>
            <p style="margin: 20px 0 0 0; font-size: 14px; color: #6c7280; text-align: center;">
              This link will expire in 1 hour. If you didn't request a password reset, you can safely ignore this email.
            </p>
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