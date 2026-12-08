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
};
