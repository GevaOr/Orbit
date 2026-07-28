# Security Policy

## Reporting a Vulnerability

**Please do not report security vulnerabilities through public GitHub issues.**

Instead, please report them by emailing:

📧 **security@orbit.app**

Or use GitHub's [Security Advisory](https://github.com/yourusername/orbit/security/advisories) feature.

### Security Text

To maintain the security of Orbit and its users:

- **Do not** create public issues for security vulnerabilities
- **Do provide** detailed steps to reproduce the vulnerability
- **Do include** your contact information for follow-up
- **Do expect** a response within 48 hours

## Supported Versions

Only the latest stable release receives security updates.

| Version | Supported |
|---------|-----------|
| 0.9.x (beta) | ✅ Yes |
| < 0.9.0 | ❌ No |

## Security Practices

Orbit follows these security best practices:

- **Input Validation**: All user inputs are validated and sanitized
- **SSRF Protection**: External API calls use allowlisted hosts only
- **CSP Headers**: Content Security Policy prevents XSS attacks
- **No Tracking**: Zero analytics or user tracking
- **Client-Side Only**: No server-side data storage
- **HTTPS Everywhere**: All API calls use encrypted connections

## Disclosure Policy

When we receive a security bug report, we will:

1. Acknowledge receipt within 48 hours
2. Work with you to understand and validate the issue
3. Develop and test a fix
4. Release the fix in the next version
5. Publicly disclose the vulnerability (if appropriate)

## Credits

Security researchers who responsibly disclose vulnerabilities will be credited in our release notes (unless you prefer to remain anonymous).

Thank you for helping keep Orbit secure! 🔒