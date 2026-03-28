# Environments

## Local

- developer-owned runtime
- mocked or shared lower-tier services allowed
- `.env.example` is the only committed env artifact

## Dev

- shared integration environment
- relaxed data retention policy
- enabled debug diagnostics where safe

## Stage

- release candidate validation
- production-like integrations and smoke checks
- no development-only feature flags by default

## Prod

- strict secret management
- production observability and alerting
- controlled rollout and rollback procedures
