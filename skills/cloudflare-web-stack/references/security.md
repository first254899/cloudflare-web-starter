# Security

Use exact origins and narrow allowed methods and headers. Preserve CSP and validate emitted headers through browser tests. Reject overlarge bodies before parsing, keep keys server-generated, and enforce authorization in the Worker. Store secrets in environment-scoped Worker settings and avoid raw request logs. Review dependency advisories and generated starter config.
