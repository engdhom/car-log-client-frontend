import { fileURLToPath } from 'node:url'
import { defineConfig, mergeConfig } from 'vitest/config'
import viteConfig from './vite.config.ts'

// The component package is linked from ../package and has its own node_modules. Tests must render it with the
// app's single React, so React and lucide-react are pinned here and the package (with lucide-react) goes through Vite.
const fromApp = (name: string) => fileURLToPath(new URL(`./node_modules/${name}`, import.meta.url))

// Unit tests sit next to their source as *.test.ts(x). Pure logic runs in node; a test that needs the DOM
// (hooks, components, pages) starts with the comment `// @vitest-environment jsdom`.
export default defineConfig((environment) =>
  mergeConfig(viteConfig(environment), {
    resolve: {
      alias: [
        { find: /^react$/, replacement: fromApp('react') },
        { find: /^react\/(.*)$/, replacement: `${fromApp('react')}/$1` },
        { find: /^react-dom$/, replacement: fromApp('react-dom') },
        { find: /^react-dom\/(.*)$/, replacement: `${fromApp('react-dom')}/$1` },
        { find: /^lucide-react$/, replacement: fromApp('lucide-react') },
      ],
    },
    test: {
      environment: 'node',
      include: ['src/**/*.test.{ts,tsx}'],
      server: { deps: { inline: ['@carlog/ui-package', 'lucide-react'] } },
    },
  }),
)
