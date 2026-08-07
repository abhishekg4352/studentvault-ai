# Documentation Index

## Start here

| Doc | Read when |
|---|---|
| [../CLAUDE.md](../CLAUDE.md) | Always — the operating charter and working agreement |
| [../CONTRIBUTING.md](../CONTRIBUTING.md) | Setting up, or opening a PR |
| [PRODUCT_VISION.md](PRODUCT_VISION.md) | Before proposing a feature |
| [ROADMAP.md](ROADMAP.md) | Planning what comes next |

## Building

| Doc | Read when |
|---|---|
| [ARCHITECTURE.md](ARCHITECTURE.md) | Adding a module — the living rules |
| [SECURITY.md](SECURITY.md) | **Before touching data access — mandatory** |
| [API.md](API.md) | Adding or changing a route |
| [DATABASE.md](DATABASE.md) | Changing the schema |
| [ER_DIAGRAM.md](ER_DIAGRAM.md) | Understanding table relationships |
| [CODING_STANDARDS.md](CODING_STANDARDS.md) | Writing any code |
| [PRODUCT_LIMITS.md](PRODUCT_LIMITS.md) | Anything involving a cap or quota |
| [UI_GUIDELINES.md](UI_GUIDELINES.md) · [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) | Building UI |
| [TESTING.md](TESTING.md) | Before claiming something works |
| [adr/](adr/) | Making a significant architectural decision |

## Release v0.2.0

| Doc | Contents |
|---|---|
| [RELEASE_NOTES.md](RELEASE_NOTES.md) | What shipped, plus the tag recommendation |
| [DEPLOYMENT_READINESS.md](DEPLOYMENT_READINESS.md) | **Start here to deploy** — prerequisites, linking, migration execution, RLS setup, checklists |
| [MIGRATION_VALIDATION.md](MIGRATION_VALIDATION.md) | Per-migration validation; records that execution has not happened |
| [MIGRATION_NOTES.md](MIGRATION_NOTES.md) | Deployment steps and breaking changes |
| [ARCHITECTURE_SNAPSHOT.md](ARCHITECTURE_SNAPSHOT.md) | Point-in-time structure, folders, dependency graph |
| [ENGINEERING_METRICS.md](ENGINEERING_METRICS.md) | Measurements, with commands to reproduce them |
| [SECURITY_SUMMARY.md](SECURITY_SUMMARY.md) | Posture, controls, residual risks |
| [KNOWN_ISSUES.md](KNOWN_ISSUES.md) | Open issues and future work |
| [../CHANGELOG.md](../CHANGELOG.md) | Version history |

## Reviews and history

| Doc | Contents |
|---|---|
| [ENGINEERING_REVIEW.md](ENGINEERING_REVIEW.md) | Repository-wide audit with scores; includes a corrected finding |
| [SPRINT_BETA_REVIEW.md](SPRINT_BETA_REVIEW.md) | Sprint Beta outcome and Gamma recommendation |
| [FUTURE_INTEGRATION.md](FUTURE_INTEGRATION.md) | Unreachable code retained on purpose, and what reconnects it |

## Conventions these docs follow

- **Reproducible over asserted.** Metrics ship with the commands that produce
  them; claims are checked against the codebase rather than remembered.
- **Corrections stay visible.** Where a finding was wrong it is marked and
  explained rather than quietly edited, because the reasoning error is the
  useful part.
- **Product and engineering decisions are separated.** Limits and quotas are
  product decisions recorded in `PRODUCT_LIMITS.md`; everything else is
  engineering.
