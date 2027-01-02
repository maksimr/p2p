const main = '^src/main[.]tsx$'
const session = '^src/services/session[.]ts$'
const pages = '^src/pages/'
const components = '^src/components/'
const hooks = '^src/hooks/'
const services = '^src/services/'
const utils = '^src/utils/'
const assets = '^src/assets/'
const e2e = '^e2e/'
const scripts = '^scripts/'
const mockups = '^scripts/mockups/'

// Match files directly in the folder, not in subfolders.
function filesIn(folder, ...extensions) {
  const suffix = extensions.join('|').replaceAll('.', '[.]')
  return `${folder}[^/]+[.](${suffix})$`
}

const viewFiles = ['tsx', 'test.ts', 'module.css', 'module.css.d.ts']
const allowedFiles = [
  main,
  filesIn(pages, ...viewFiles),
  filesIn(components, ...viewFiles, 'const.ts'),
  '^src/hooks/use[A-Z][^/]*[.]ts$', // Hook names start with use, as in useSpeaker.ts.
  filesIn(services, 'ts'),
  filesIn(utils, 'ts'),
  filesIn(assets, 'svg'),
  filesIn('^src/assets/icons/', 'svg'),
  filesIn('^src/assets/styles/', 'css', 'css.d.ts'),

  filesIn(e2e, 'test.ts', 'mock.ts', 'test.utils.ts'),
  filesIn(scripts, 'ts'),
  filesIn('^scripts/eslint/[^/]+/', 'ts'),
  filesIn(mockups, 'ts'),
  filesIn('^scripts/mockups/components/', 'tsx'),
  filesIn('^scripts/mockups/pages/', 'html'),
  filesIn('^scripts/mockups/assets/', 'png'),
]

// $1 keeps the same folder and base name, e.g. invite.test.ts imports invite.ts.
const unitTest = '^((?:src|scripts)/.+)[.]test[.]tsx?$'
const testedModule = '^$1[.]tsx?$'

function allowImports(from, to) {
  return { from: { path: from }, to: { path: to } }
}

export default {
  // Any import not listed here is an error.
  allowedSeverity: 'error',
  allowed: [
    allowImports(main, [pages, session, utils]),
    allowImports(pages, [assets, components, utils]),
    allowImports(components, [assets, components, hooks, utils]),
    allowImports(hooks, hooks),
    allowImports(services, services),
    allowImports(utils, utils),

    // A page can import its own stylesheet, but not another page or its styles.
    allowImports('^src/pages/([^/]+)[.]tsx$', '^src/pages/$1[.]module[.]css$'),

    // The UI and mockups can use session types without loading the service at runtime.
    {
      from: { path: [pages, components, hooks, mockups] },
      to: { path: session, preCompilationOnly: true },
    },

    allowImports(unitTest, testedModule),
    allowImports(e2e, e2e),
    allowImports(mockups, pages),
    // Each script group can import its own files, not another group's files.
    allowImports('^scripts/([^/]+)/', '^scripts/$1/'),

    // Only tests and scripts may use Node built-ins and dev dependencies.
    { from: {}, to: { dependencyTypes: ['npm'] } },
    { from: { path: [unitTest, e2e, scripts] }, to: { dependencyTypes: ['core', 'npm-dev'] } },
  ],
  forbidden: [
    // Check file placement even for orphans, which have no incoming or outgoing imports.
    ...[true, false].map(orphan => ({
      name: orphan ? 'misplaced-orphan' : 'misplaced-file',
      severity: 'error',
      from: { path: '^(src|e2e|scripts)/', pathNot: allowedFiles, orphan },
      to: {},
    })),
    { name: 'no-cycles', severity: 'error', from: {}, to: { circular: true } },
    { name: 'no-unresolved', severity: 'error', from: {}, to: { couldNotResolve: true } },
    { name: 'no-test-imports', severity: 'error', from: {}, to: { path: unitTest } },
  ],
  required: [
    {
      name: 'test-next-to-source',
      severity: 'error',
      module: { path: unitTest },
      to: { path: testedModule },
    },
  ],
  options: {
    doNotFollow: { path: '^node_modules/' },
    tsConfig: { fileName: 'tsconfig.json' },
    tsPreCompilationDeps: 'specify',
    enhancedResolveOptions: { exportsFields: ['exports'], conditionNames: ['import', 'default'] },
    extraExtensionsToScan: ['.css', '.svg', '.html', '.png'],
  },
}
