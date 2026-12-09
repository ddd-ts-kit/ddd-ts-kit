/** The moves read in the files of the project itself, its manifest and what git ignores: each on a project that waits and on one that moved. */
export const PROJECT_FILE_CASES = {
  'verify-affected-script': {
    waiting: {
      files: {
        'package.json': '{\n  "scripts": {\n    "verify": "npm run typecheck && npm run test"\n  }\n}\n',
      },
    },
    places: ['package.json'],
    done: {
      files: {
        'package.json':
          '{\n  "scripts": {\n    "verify": "npm run typecheck && npm run test",\n    "verify:affected": "npm run typecheck"\n  }\n}\n',
      },
    },
  },
  'ignored-ide-folder': {
    waiting: {
      files: {
        '.gitignore': "node_modules\ndist\n# .idea/ is each developer's\n!.idea/\n.idea-notes/\n",
      },
    },
    places: ['.gitignore'],
    done: {
      files: {
        '.gitignore': 'node_modules\ndist\n.idea/\n',
      },
    },
  },
  'alias-scripts': {
    waiting: {
      files: {
        'package.json':
          '{\n  "scripts": {\n    "lint": "ddd-ts-kit lint",\n    "ci:lint": "ddd-ts-kit lint",\n    "ci:arch": "npm run ci:arch:check && npm run ci:arch:graph",\n    "ci:test:unit": "vitest run"\n  }\n}\n',
        '.github/workflows/ci.yml': 'steps:\n  - run: npm run ci:typecheck\n  - run: npm run ci:test:unit\n',
        '.gitlab-ci.yml': 'lint:\n  script:\n    - npm run ci:format\n    - npm run --silent ci:deadcode\n',
        'lefthook.yml': 'pre-push:\n  jobs:\n    - run: pnpm run ci:typecheck\n',
      },
    },
    places: [
      'package.json:4',
      'package.json:5',
      '.gitlab-ci.yml:3',
      '.gitlab-ci.yml:4',
      'lefthook.yml:3',
      '.github/workflows/ci.yml:2',
    ],
    done: {
      files: {
        'package.json':
          '{\n  "scripts": {\n    "lint": "ddd-ts-kit lint",\n    "ci:arch": "npm run check:arch && npm run depcruise",\n    "ci:lint:fix": "eslint . --fix",\n    "ci:formatting": "biome format ."\n  }\n}\n',
        '.github/workflows/ci.yml': 'steps:\n  - run: npm run typecheck\n  - run: npm run mci:lint\n',
      },
    },
  },
  'two-update-robots': {
    waiting: {
      files: {
        'renovate.json': '{}\n',
        '.github/dependabot.yml': 'version: 2\n',
      },
    },
    places: ['renovate.json'],
    done: {
      files: {
        '.github/dependabot.yml': 'version: 2\n',
      },
    },
  },
};
