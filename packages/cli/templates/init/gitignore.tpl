node_modules
dist
/coverage/
.env
.envrc
# .env.local, .env.production and the like hold secrets too; the example is the one to share.
.env.*
!.env.example
*.tsbuildinfo
.ddd-ts-kit/
.eslintcache/
.worktrees/
# The folder of an IDE is each developer's: untracked and not ignored, it would also make
# `verify:affected` run every spec.
.idea/
{{#if pm.pnpm}}
.pnpm-store/
{{/if}}
.stryker-tmp/
/reports/mutation/
{{#if orm.prisma}}
generated
{{/if}}
{{#if files.local}}
.data/
{{/if}}
