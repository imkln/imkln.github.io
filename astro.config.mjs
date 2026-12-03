import { spawnSync } from 'node:child_process';
import { defineConfig } from 'astro/config';

export default defineConfig({
  output: 'static',
  integrations: [
    {
      name: 'local-quality-gate',
      hooks: {
        'astro:build:start': () => {
          const result = spawnSync('bun', ['run', 'check'], {
            cwd: new URL('.', import.meta.url),
            stdio: 'inherit',
          });

          if (result.error) throw result.error;
          if (result.status !== 0)
            throw new Error('Local quality checks failed.');
        },
      },
    },
  ],
});
