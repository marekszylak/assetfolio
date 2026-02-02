# @repo/eslint-config

Shared ESLint configurations for the Assetfolio monorepo.

## Exports

- `base` – Base config with Prettier
- `next` – Next.js config
- `react-internal` – React internal config

## Usage

```js
// eslint.config.mjs
import base from "@repo/eslint-config/base";
export default [...base];
```
