# API Architecture

The API should evolve into a modular service boundary around CRM, package, itinerary, quotation, booking, invoicing, taxation, and support workflows.

## Production Requirements

- stateless application containers
- database migrations managed through CI/CD
- structured logging and correlation IDs
- health, readiness, and startup probes
- centralized secret management
- idempotent background job handling
- request validation and authorization at the edge
- OpenAPI publication for consumer teams

## Delivery Guardrails

- require pull requests for `dev`, `stage`, and `prod`
- keep automated review and CI checks green before promotion
