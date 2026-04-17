# 📧 Transactional Email Setup for SubFlow

This document guides you through setting up transactional emails for the SubFlow SaaS platform using Resend.

---

## 🪪 Environment Variables

Add these to your Supabase project's environment (Settings → Config → Environment Variables):

```env
# Resend API Key
RESEND_API_KEY=re_XXXXXXXXXXXXXXXXXXXXXXXXXXX

# From email address (can be customized after domain verification)
EMAIL_FROM=onboarding@resend.dev
```

> 💡 Get your Resend API key from [resend.com](https://resend.com/api-keys)

---

## 🌐 Verify Your Domain (Recommended)

For better deliverability and to use a custom sender address:

1. Go to [Resend Dashboard](https://resend.com/domains)
2. Click "Add Domain"
3. Enter your domain (e.g., `subflow.yourdomain.com`)
4. Add the DNS records (TXT and CNAME) to your domain provider
5. Wait for verification (usually a few minutes)

After verification, update `EMAIL_FROM` to something like:
```
EMAIL_FROM="SubFlow <hello@subflow.yourdomain.com>"
```

---

## ✅ Test Email Delivery

### 1. Test Welcome Email
- Sign up as a new user
- Check the email address for the welcome email
- Verify content and styling

### 2. Test Password Reset
- Use the "Forgot Password" flow
- Check email delivery and link functionality

---

## 🔐 Security Notes

- API keys are stored securely in environment variables
- Email service is isolated in dedicated utility
- All email operations are non-blocking (failures won't crash the app)
- Templates use inline CSS for maximum email client compatibility

---

## 🚨 Troubleshooting

| Issue | Solution |
|------|----------|
| Emails not sending | Check `RESEND_API_KEY` value and validity |
| Emails in spam | Verify your domain with Resend |
| Broken styles | Avoid external CSS; use inline styles only |
| Missing images | Host images on a public CDN and use absolute URLs |

For support, refer to [Resend Documentation](https://resend.com/docs).