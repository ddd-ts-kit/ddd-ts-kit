{
  "$schema": "https://biomejs.dev/schemas/2.6.11/schema.json",
  "vcs": {
    "enabled": true,
    "clientKind": "git",
    "useIgnoreFile": true
  },
  "files": {
    "includes": [
      "**/*.ts",
      "**/*.mts",
      "**/*.cts",
      "**/*.js",
      "**/*.mjs",
      "**/*.cjs",
      "**/*.json",
      "**/*.jsonc",
      "!**/dist",
      "!**/coverage",
      "!**/reports",
      "!.worktrees",
      "!**/.claude",
      "!.mcp.json",
      "!**/.ddd-ts-kit",
      "!**/generated",
      "!**/package-lock.json",
      "!**/.dependency-cruiser.cjs",
      "!**/openapi/*.json",
      "!**/openapi/forms",
      "!**/asyncapi.json",
      "!**/migrations/meta"
    ]
  },
  "formatter": {
    "enabled": true,
    "indentStyle": "space",
    "indentWidth": 2,
    "lineWidth": 120,
    "lineEnding": "lf"
  },
  "javascript": {
    "formatter": {
      "quoteStyle": "single",
      "trailingCommas": "all",
      "semicolons": "always",
      "arrowParentheses": "always"
    },
    "parser": {
      "unsafeParameterDecoratorsEnabled": true
    }
  },
  "linter": {
    "enabled": false
  },
  "assist": {
    "enabled": false
  }
}
