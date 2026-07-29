# ADR-0001: Use React Context for State Management

## Status
Accepted

## Context
StudentVault AI needs shared state across many components (workspace context, tutor context, auth). Options considered:

1. Redux Toolkit
2. Zustand
3. React Context API
4. Jotai/Recoil

## Decision
Use React Context API.

## Rationale
- App state needs are bounded and shallow
- No need for time-travel debugging or middleware
- Zero bundle cost
- Built into React, no learning curve
- Server Components are the default; client state is localized to interactive trees

## Consequences
- Performance: large contexts may cause unnecessary re-renders
- Mitigation: split contexts by concern (Workspace, Tutor, Auth)
- Future: if state grows complex, migrate to Zustand (drop-in replacement)
