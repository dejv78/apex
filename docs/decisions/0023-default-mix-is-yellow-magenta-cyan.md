# 0023: The default mix is yellow, magenta and cyan

Status: Accepted (2026-12-09). Supersedes the pre-selected pair in ADR 0009 (lemon yellow, phthalo
blue reddish).

## Context

A fresh page opened with one transition, yellow to blue. A painter's first question is how far a
palette reaches, and three primaries answer it better than one pair.

## Decision

- A fresh page selects **PY151 Aureolin hue** (`aureolin-hue`), **PR122 Quinacridone magenta**
  (`quinacridone-magenta`) and **PB15 Manganese blue nova** (`manganese-blue-nova`): an
  approximation of the classic CMY gamut, with three transitions.
- It is `DEFAULT_SNAPSHOT.selection` in `explorer-url.ts`. Addresses only carry a selection that
  differs from it (ADR 0021), so old links with explicit pigments still open as before, while a
  plain address now shows this mix.

## Consequences

- Tests that need a particular start set the selection themselves instead of relying on the default.
