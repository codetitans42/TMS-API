# TMS API

Backend repository for the Travel Management System domain services and integration layer.

## Repository Intent

This repository is prepared as a production-grade API baseline before application code lands. It includes:

- environment separation for local, dev, stage, and prod
- pull-request based promotion through `dev`, `stage`, and `prod`
- baseline CI validation and CodeRabbit review config
- documentation for architecture, release flow, and environment expectations

## Recommended Service Baseline

- Node.js 20 LTS
- TypeScript
- NestJS or Fastify-based modular service architecture
- PostgreSQL for transactional data
- Redis for caching, queues, and rate limiting
- OpenAPI for contract publication
- containerized deployment with externalized secrets

## Branching Model

1. Feature branches merge into `dev`
2. `dev` is promoted into `stage`
3. `stage` is promoted into `prod`

Do not merge feature work directly into `stage` or `prod`.

## Initial Structure

- `src/` application code
- `tests/` automated tests
- `infra/` deployment and infrastructure assets
- `docs/` architecture and operational standards
- `.github/` CI and pull request governance

## Next Build Step

Scaffold the selected API framework, add domain modules, wire configuration and observability, and enforce required status checks in GitHub.

## Review Validation

Use feature branches targeting `dev` to validate CI and CodeRabbit before promoting changes to `stage` or `prod`.
