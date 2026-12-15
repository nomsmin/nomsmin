# <Site name> admin manual

For: <owner name>   Last updated: <date>   Admin panel: <https://site/admin>

## Signing in
- Go to <url>, sign in with your email, then enter the 6-digit code from your authenticator app.
- Lost your phone? Use a backup code, then set up 2FA again under Profile → Security.

## Your team
| Role | What they can do |
| --- | --- |
| Super admin | Everything, including managing admins |
| Admin | Everything except managing admins and super admins |
| Moderator | Only what's ticked on their permission list |

**Add a staff member:** Settings → Staff → Invite → choose the role → (moderators) tick their permissions.

## Your 10 most common tasks
1. **See today's orders:** Dashboard → "Orders today", or press Ctrl/⌘ + K and type "orders".
2. **Fulfil an order:** …
3. **Refund an order:** …
4. **Add a product:** …
5. **Restock:** …
6. **Create a coupon:** …
7. **Publish a page or post:** …
8. **Find a customer:** …
9. **Reply to a customer:** …
10. **Check sales:** …

## Keyboard shortcuts
| Shortcut | Does |
| --- | --- |
| Ctrl/⌘ + K | Search anything |

## Dashboard alerts and what to do
| Alert | Meaning | What to do |
| --- | --- | --- |
| Low stock | | |
| Failed payment | | |
| Webhook errors | | |

## Settings you might change
<timezone, currency, shipping zones, tax, email templates, branding, legal pages>

## Backups
- Automatic: <schedule, provider>. Restore: <who to ask / steps>. Last restore test: <date, duration>.

## Looking after the site
| How often | What | Time |
| --- | --- | --- |
| Weekly | Open Admin → Maintenance and the error alerts. Anything red, tell your developer or agent. | 5 min |
| Monthly | Merge the dependency update pull requests (Renovate or Dependabot opens them) after the tests pass. Check your goal in analytics. | 30 min |
| Every 3 months | Restore a backup into a scratch database and time it. Re-run the security check (the certificate lasts 90 days). Remove staff who left. Rotate API keys. | 1 to 2 hours |
| Yearly | Check the domain's auto-renew and payment card, and have the legal pages re-checked. | 1 hour |

If the site has to go down, switch on the maintenance banner in Settings so customers see "we'll be right back" instead of an error.

## Who to contact
| For | Contact |
| --- | --- |
| Hosting | |
| Payments | |
| Email delivery | |
| Developer | |
