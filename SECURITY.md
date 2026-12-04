# Security

## Reporting

Do not open a public issue for a vulnerability or leaked credential. Contact the repository owner privately and include reproduction steps without real account data, API keys, or personal information.

## Deployment requirements

- Keep database passwords, JWT secrets, and model-provider API keys in environment variables.
- Disable demo accounts with `APP_DEMO_DATA_ENABLED=false` outside trusted local environments.
- Do not expose the online-judge endpoint until user code runs in an isolated container with CPU, memory, time, filesystem, and network limits.
- Store uploaded resumes and interview recordings outside Git, define a retention period, and provide a deletion path.
- Use HTTPS, a production CORS allowlist, request rate limits, and a non-root database account.

## If a credential is exposed

Revoke and rotate the credential before removing it from source. Removing text from the latest commit does not invalidate a leaked key.
