# ESLint Rules Reference

This document describes the ESLint setup for the **node-architecture** project: which rules are enforced, which are intentionally disabled, and how to run linting locally and in CI.

Configuration lives in [`.eslintrc.js`](./.eslintrc.js). Formatting is handled by [`.prettierrc`](./.prettierrc) and enforced through ESLint via `eslint-plugin-prettier`.

---

## Table of Contents

- [Overview](#overview)
- [Quick Start](#quick-start)
- [Scope](#scope)
- [Toolchain](#toolchain)
- [Extended Configurations](#extended-configurations)
- [Enforced Rules](#enforced-rules)
- [Intentionally Disabled Rules](#intentionally-disabled-rules)
- [Prettier Integration](#prettier-integration)
- [IDE Setup](#ide-setup)
- [Common Violations and Fixes](#common-violations-and-fixes)
- [Git Hooks](#git-hooks)
- [Troubleshooting](#troubleshooting)

---

## Overview

This project uses **type-aware ESLint** for TypeScript. The parser reads `tsconfig.json` so rules that depend on type information (for example, `no-floating-promises`) can run correctly.

The lint strategy balances safety with developer productivity:

| Priority | Approach |
|----------|----------|
| **Async safety** | Enforce handling of Promises (`no-floating-promises`, `await-thenable`) |
| **Code quality** | Prefer `const`, ban `var`, require strict equality and braces |
| **Consistency** | Prettier formatting is an ESLint error |
| **Pragmatism** | Many strict TypeScript and import rules are off to reduce noise in a layered MVC codebase |

---

## Quick Start

```bash
# Check all TypeScript files under src/
npm run lint

# Auto-fix fixable issues
npm run lint:fix

# Run lint + Prettier check (used before commits/PRs)
npm run validate

# Format all files with Prettier
npm run format
```

Lint a single file:

```bash
npx eslint src/application/services/user.service.ts
```

---

## Scope

### Linted

- All `*.ts` files under `src/`
- Type-aware analysis via `tsconfig.json`

### Ignored

Defined in [`.eslintrc.js`](./.eslintrc.js) `ignorePatterns` and [`.eslintignore`](./.eslintignore):

| Path / pattern | Reason |
|----------------|--------|
| `dist/` | Build output |
| `node_modules/` | Dependencies |
| `coverage/` | Test coverage reports |
| `*.js` (except `.eslintrc.js`) | Config files are plain JS; only the ESLint config itself is linted |
| `src/tests/e2e/**/*` | E2E tests excluded from type-aware linting |
| `logs/`, `*.log` | Runtime log files |

---

## Toolchain

| Package | Role |
|---------|------|
| `eslint` | Core linter |
| `@typescript-eslint/parser` | Parse TypeScript with type information |
| `@typescript-eslint/eslint-plugin` | TypeScript-specific rules |
| `eslint-plugin-import` | Import/export analysis (mostly disabled; see below) |
| `eslint-plugin-prettier` | Run Prettier as an ESLint rule |
| `eslint-config-prettier` | Disable ESLint rules that conflict with Prettier |

**Environment:** `node`, `jest`, `es2022`

**Parser options:**

- `project: './tsconfig.json'` — enables type-checked rules
- `sourceType: 'module'`
- `ecmaVersion: 2022`

---

## Extended Configurations

The config extends these presets (in order):

| Extend | Purpose |
|--------|---------|
| `eslint:recommended` | Core JavaScript best practices |
| `plugin:@typescript-eslint/recommended` | Recommended TypeScript rules |
| `plugin:@typescript-eslint/recommended-requiring-type-checking` | Rules that need the TypeScript program |
| `plugin:import/errors` | Import syntax errors |
| `plugin:import/warnings` | Import warnings |
| `plugin:import/typescript` | TypeScript-aware import resolution |
| `plugin:prettier/recommended` | Prettier as ESLint rule + disable conflicting rules |

Project-specific overrides are applied in the `rules` section of `.eslintrc.js`.

---

## Enforced Rules

These rules are set to `error` and will fail `npm run lint`.

### TypeScript — async and promises

| Rule | Severity | Description |
|------|----------|-------------|
| `@typescript-eslint/no-floating-promises` | error | Promises must be awaited, returned, or explicitly handled |
| `@typescript-eslint/await-thenable` | error | Only `await` values that are thenable |
| `@typescript-eslint/no-unused-vars` | error | Unused variables/args are errors; prefix with `_` to ignore |

**Example — floating promise (error):**

```typescript
// Bad
userService.createUser(data);

// Good
await userService.createUser(data);
// or
return userService.createUser(data);
// or
void userService.createUser(data); // only when fire-and-forget is intentional
```

**Example — unused variable:**

```typescript
// Bad
const unused = 42;

// Good — omit it, or prefix with underscore if required by signature
function handler(_req: Request, res: Response) { ... }
```

### General JavaScript

| Rule | Severity | Description |
|------|----------|-------------|
| `no-debugger` | error | `debugger` statements are not allowed |
| `no-unused-expressions` | error | Standalone expressions with no effect are forbidden |
| `prefer-const` | error | Use `const` when a variable is never reassigned |
| `no-var` | error | Use `let` or `const` instead of `var` |
| `eqeqeq` | error | Always use `===` and `!==` (never `==` / `!=`) |
| `curly` | error | Always use braces for `if`, `else`, `for`, `while`, etc. |

**Example — curly braces:**

```typescript
// Bad
if (condition) doSomething();

// Good
if (condition) {
  doSomething();
}
```

**Example — strict equality:**

```typescript
// Bad
if (value == null) { ... }

// Good
if (value === null || value === undefined) { ... }
```

### Formatting (Prettier)

| Rule | Severity | Description |
|------|----------|-------------|
| `prettier/prettier` | error | Code must match `.prettierrc` settings |

Prettier settings: single quotes, 100-character line width, 2-space indent, semicolons, trailing commas (ES5), LF line endings.

---

## Intentionally Disabled Rules

These rules are turned **off** in `.eslintrc.js`. They are documented here so contributors know the decision is deliberate.

### TypeScript — relaxed for productivity

| Rule | Status | Rationale |
|------|--------|-----------|
| `@typescript-eslint/explicit-function-return-type` | off | TypeScript inference is sufficient |
| `@typescript-eslint/explicit-module-boundary-types` | off | Export types are inferred |
| `@typescript-eslint/no-explicit-any` | off | `any` allowed where pragmatism is needed |
| `@typescript-eslint/no-misused-promises` | off | Can conflict with Express async handlers |
| `@typescript-eslint/require-await` | off | Async functions without `await` are allowed |
| `@typescript-eslint/no-unnecessary-type-assertion` | off | Reduces noise |
| `@typescript-eslint/prefer-nullish-coalescing` | off | Optional style preference |
| `@typescript-eslint/prefer-optional-chain` | off | Optional style preference |
| `@typescript-eslint/strict-boolean-expressions` | off | Too strict for typical Express code |
| `@typescript-eslint/no-unsafe-*` (member-access, assignment, call, return, argument) | off | Type-checking noise in dynamic areas |
| `@typescript-eslint/naming-convention` | off | File/layer naming is documented separately |
| `@typescript-eslint/restrict-template-expressions` | off | Flexible template literals |
| `@typescript-eslint/unbound-method` | off | Jest mocks and callbacks |
| `@typescript-eslint/no-var-requires` | off | `require()` allowed in config-style code |
| `@typescript-eslint/no-non-null-assertion` | off | `!` assertions allowed |
| `@typescript-eslint/no-namespace` | off | Namespaces allowed |
| `@typescript-eslint/restrict-plus-operands` | off | Lenient `+` usage |

### Import plugin — mostly disabled

| Rule | Status | Rationale |
|------|--------|-----------|
| `import/order` | off | No enforced import ordering |
| `import/no-unresolved` | off | Resolver compatibility with path aliases |
| `import/no-cycle` | off | Resolver compatibility |
| `import/no-duplicates` | off | Not enforced |
| `import/export` | off | Not enforced |
| `import/no-named-as-default` | off | Not enforced |
| `import/no-named-as-default-member` | off | Not enforced |

Path aliases (`@services/*`, `@controllers/*`, etc.) are resolved at compile time via `tsconfig.json`; import linting does not validate them.

### General

| Rule | Status | Rationale |
|------|--------|-----------|
| `no-console` | off | Logging via `console` is allowed (Pino is preferred in app code) |
| `no-duplicate-imports` | off | Duplicate import lines are allowed |

---

## Prettier Integration

ESLint and Prettier work together:

1. **Prettier** defines formatting (quotes, width, semicolons).
2. **`eslint-plugin-prettier`** reports formatting violations as ESLint errors.
3. **`eslint-config-prettier`** disables ESLint stylistic rules that conflict with Prettier.

Recommended workflow:

```bash
npm run lint:fix    # Fix ESLint issues (including some formatting)
npm run format      # Apply Prettier to all src/**/*.ts
```

For a full check without writing files:

```bash
npm run validate    # lint + prettier --check
```

---

## IDE Setup

### VS Code / Cursor

Install extensions:

- [ESLint](https://marketplace.visualstudio.com/items?itemName=dbaeumer.vscode-eslint)
- [Prettier](https://marketplace.visualstudio.com/items?itemName=esbenp.prettier-vscode)

Suggested `settings.json` entries:

```json
{
  "editor.formatOnSave": true,
  "editor.defaultFormatter": "esbenp.prettier-vscode",
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": "explicit"
  },
  "eslint.validate": ["typescript"]
}
```

ESLint uses the workspace `.eslintrc.js` automatically when `root: true` is set.

---

## Common Violations and Fixes

### 1. Floating promise in route handlers

```typescript
// Bad — Express does not await async handlers automatically for lint purposes
router.get('/', async (req, res) => {
  userService.getAll(); // error: no-floating-promises
});

// Good
router.get('/', async (req, res) => {
  await userService.getAll();
});
```

### 2. Fire-and-forget async call

```typescript
// Bad
eventEmitter.emit('user.created', payload);

// If you intentionally do not await:
void publishEvent('user.created', payload);
```

### 3. Prettier / ESLint conflict

Run both fix commands:

```bash
npm run format && npm run lint:fix
```

### 4. Unused import after refactor

Remove the import or use `_` prefix for intentionally unused bindings:

```typescript
import { Request, Response } from 'express';

export function health(_req: Request, res: Response) {
  res.json({ status: 'ok' });
}
```

---

## Git Hooks

[Husky](https://typicode.github.io/husky/) is installed via `npm run prepare`. Hook scripts live in `.husky/`:

| Hook | Command | When |
|------|---------|------|
| `pre-commit` | `npm run validate` | Before each commit — runs lint + Prettier check |
| `pre-push` | `npm run test:ci` | Before push — runs tests with coverage |

To bypass hooks in exceptional cases (use sparingly):

```bash
git commit --no-verify
git push --no-verify
```

---

## Troubleshooting

### ESLint is slow

Type-aware rules require loading the full TypeScript program. Linting the whole `src/` tree is slower than linting a single file. During development, lint only changed files or rely on IDE integration.

### `parserOptions.project` errors

Ensure the file is included in `tsconfig.json` `include` and not in `exclude`. E2E tests under `src/tests/e2e/` are excluded from both TypeScript project linting and `tsconfig.json`.

### Import resolver warnings

`import/no-unresolved` and related rules are disabled. If you enable them later, configure `eslint-import-resolver-typescript` to align with `tsconfig.json` `paths`.

### Rule not applying in the editor

1. Reload the window after changing `.eslintrc.js`.
2. Confirm the ESLint extension is using the workspace version of ESLint.
3. Check that the file is not under an ignored path.

### Build fails on lint in CI

`npm run prebuild` runs `test:ci` only; lint is enforced via Husky `pre-commit` and the `validate` script. Run `npm run validate` locally before pushing.

---

## Related Documentation

- [README.md](./README.md) — project overview, scripts, and coding standards summary
- [`.eslintrc.js`](./.eslintrc.js) — authoritative rule configuration
- [`.prettierrc`](./.prettierrc) — formatting options
- [`.eslintignore`](./.eslintignore) — additional ignore patterns
- [`tsconfig.json`](./tsconfig.json) — TypeScript compiler options and path aliases

---

## Changing Rules

When adding or tightening rules:

1. Update `.eslintrc.js`.
2. Document the change in this file (enforced vs disabled, with rationale).
3. Run `npm run lint:fix` across the codebase or fix violations in the same PR.
4. Avoid enabling rules that duplicate TypeScript compiler checks unless they catch issues `tsc` does not.

When disabling a rule, add a short comment in `.eslintrc.js` and record the reason in the [Intentionally Disabled Rules](#intentionally-disabled-rules) section above.
