<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="packages/bui/src/assets/practic-logo-dark.svg">
    <img src="packages/bui/src/assets/practic-logo-light.svg" alt="Practic logo" width="96" height="96">
  </picture>

  <h1>React Practic Components</h1>

  <p>A set of focused, themeable React packages published under the <code>@practic</code> scope.</p>
</div>

## What is this

`@practic` is a family of small React libraries and tools that share one approach: accessible building blocks,
styling in plain CSS themes instead of at every usage, and state that persists without extra wiring. Each package
installs on its own, and they work together when combined.

## Packages

| Package                                                     | Description                                                                                                                      |
| ----------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| [`@practic/bui`](packages/bui)                              | Themeable Base UI for React: a stable class on every part, themes as plain CSS files, ready-made widgets, app chrome, and pluggable persistence. |
| [`@practic/bui-theme-editor`](packages/bui-theme-editor)    | Visual editor for `@practic/bui` themes: edit every rule beside live widgets and download the theme file.                         |
| [`@practic/persist`](packages/persist)                      | Persisted React state in one render prop, kept in localStorage or IndexedDB, over a dependency-free contract.                    |
| [`@practic/force-directed`](packages/force-directed)        | 3D force-directed graphs and a 2D node editor for React Three Fiber, with JSON import/export and IndexedDB storage.              |
| [`@practic/passkey`](packages/passkey)                      | Authentication with WebAuthn and passkeys.                                                                                       |
| [`@practic/tsconfig-builder`](packages/tsconfig-builder)    | Visual `tsconfig.json` editor built from the official schema and validated by TypeScript.                                        |

See each package's README for installation and usage.

## Development

This is a [Bun](https://bun.sh) workspace orchestrated with [Turborepo](https://turbo.build).

```bash
bun install
bun run dev     # watch mode across packages
bun run build   # build all packages
```

## License

[MIT](LICENSE)
