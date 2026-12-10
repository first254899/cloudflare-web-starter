# Deployment

Use Pages Git integration for preview branches and a manual approved release for production. Workers use a separate manual GitHub Actions workflow with branch checks, scoped credentials, and a CI gate. Disable accidental resource provisioning with `--no-x-provision`. Use dry runs to build artifacts without credentials. Never deploy, provision, or enable paid services without explicit authority.
