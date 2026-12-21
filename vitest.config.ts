import { defineConfig, mergeConfig } from 'vitest/config'
import viteConfig from './vite.config.ts'

// Unit tests sit next to their source as *.test.ts(x). Pure logic runs in node; a test that needs the DOM
// (hooks, components) starts with the comment `// @vitest-environment jsdom`.
export default defineConfig((environment) =>
  mergeConfig(viteConfig(environment), {
    test: {
      environment: 'node',
      include: ['src/**/*.test.{ts,tsx}'],
    },
  }),
)
