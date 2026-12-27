# BeAura Security Requirements

- Keep LLM and database credentials server-side and in environment variables.
- Require a random JWT_SECRET of at least 32 characters. No built-in signing key is accepted.
- Protect private AI and profile endpoints with authentication where required.
- Verify that a user may access only their own profile and conversation data.
- Validate message length, profile fields, budget, and any identifiers.
- Rate-limit AI requests and define maximum input/output sizes.
- Treat user text as untrusted prompt input; do not allow it to override system rules or catalogue constraints.
- Avoid storing sensitive health information unless explicitly required and documented.
- AI must not diagnose, prescribe, or make guaranteed health claims.

## Implemented authentication controls

- HS256 bearer sessions last one hour. Profile reads and writes require the matching user ID and current session version. Both dashboards fetch the profile before displaying it.
- New and reset passwords require at least 12 characters and at most 72 UTF-8 bytes. Existing credentials still work. New bcrypt hashes use cost 12.
- Recovery uses a 15-minute single-use token. The email link carries it in the fragment. The API accepts it in a JSON body and stores only its digest. Reset increments the session version atomically. Never log request bodies or email links.
- Auth rate limits per source IP per process per minute are 5 registrations, 10 logins, 3 recovery requests and 5 resets. Verify proxy handling and add shared limits before scaling.
- Browser storage still exposes bearer tokens to scripts. Logout clears this browser only. Review third-party scripts and storage before production. Duplicate registration can reveal that an email exists.

## AI endpoint controls

- `POST /api/ai/chat` requires a valid current bearer session, explicit per-request consent, an exact audience choice, and 1–12 bounded messages. Messages ending the request must be from the user.
- Obvious emails, long phone-like numbers, provider-key patterns, MongoDB connection strings and bearer text are rejected. Users are asked not to send health-sensitive details.
- OpenAI is called only from the backend. `store:false` is set and BeAura does not write conversation text to MongoDB or logs. Provider-side retention is governed by current account settings and terms; `store:false` is not a promise of zero provider retention.
- The model receives only approved catalogue candidates, returns IDs using a JSON schema, and cannot supply product cards or prices. The backend verifies IDs and builds cards from database rows.
- The extracted chat profile accepts only supported types, cosmetic concern tags and a nonnegative safe integer budget in paise. It is returned to the authenticated caller and never written to account preferences.
- Requests time out after 10 seconds. A per-process minute limiter allows 10 requests per user and 60 total. Use a shared limiter and provider spend limits before scaling or public launch.
- The model classifies medical requests in its structured reply. When flagged, the server replaces the reply with a fixed referral and returns no recommendations, profile details or routines. Provider refusals also use fixed text. Classification still needs live evaluation.

See [setup](SETUP.md), [OWASP recovery guidance](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html) and [Resend delivery API](https://resend.com/docs/api-reference/emails/send-email).

## TASK-020 review

Reviewed session ownership and revocation, password recovery, request validation, checkout price authority, chat consent and catalogue constraints, and deployment configuration.

| Finding | Disposition |
| --- | --- |
| Dependency advisories in backend packages, React Router and frontend build tooling | Updated resolved dependencies and upgraded Vite to 7.3.8. Full npm audits reported zero known vulnerabilities for both directories after the update. Removed vendored backend dependencies from the Git index while preserving the local installation. |
| Checked-in frontend API origin could carry over to another hosted environment | Removed that setting and made hosted frontend builds require an explicit HTTPS API origin. |
| Missing basic response hardening and readiness signal | Added API MIME sniff protection and configured Vercel frontend frame and referrer controls. Added a minimal database connection readiness endpoint. |
| Auth and chat limits are per process, and auth limits depend on proxy behavior | Verify forwarding and configure shared limits on the host before exposing production traffic. |
| Browser storage and scripts | Bearer tokens remain in browser storage. Review the third-party runtime script, move styling to the build before introducing a strict CSP, and assess session storage before public rollout. |
| Recovery, AI and database credentials | Verify recovery delivery on the host, evaluate live AI safety and budget behavior, and rotate the previously exposed database credential before release. |

Verified 32 backend tests with disposable MongoDB, frontend lint and build, and all six responsive Chrome fixture runs after the upgrades. Hosted header delivery and proxy behavior are still pending.
