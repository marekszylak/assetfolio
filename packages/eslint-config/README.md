# @repo/eslint-config

Shared ESLint flat configs for packages in this monorepo.

| Export | Purpose |
| --- | --- |
| `base` | TypeScript + Prettier baseline |
| `next` | Next.js / React rules on top of `base` |
| `react-internal` | React libraries without Next.js |

```js
// eslint.config.mjs
import { config } from "@repo/eslint-config/base";
export default config;
```

> Status: the two apps currently use their framework-native configs (`eslint-config-next` in `apps/client`, the NestJS preset in `apps/api`). These presets are the target for any new shared package (e.g. a UI library) and for a later consolidation.
