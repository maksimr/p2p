import { test } from 'node:test'
import { RuleTester } from 'eslint'
import tseslint from 'typescript-eslint'
import { oneComponentOrHook } from './oneComponentOrHook.ts'

const definitions = [
  // Functions
  'function A() { return <b /> }',
  'const A = () => <b />',
  'const A = function () { return <b /> }',
  'const A = (() => <b />) as FC',
  'const A = (() => <b />) satisfies FC',
  'let A; A = () => <b />',
  'export default () => <b />',
  'export default function () { return <b /> }',
  'export default function A() { return <b /> }',
  'Menu.Item = () => <b />',
  'const icons = { Camera: () => <b /> }',
  'const icons = { Camera() { return <b /> } }',
  'function withTheme(Page) { return function Themed() { return <Page /> } }',

  // Return values
  'const A = ({ on }) => on && <b />',
  'const A = ({ on }) => on ? <b /> : "off"',
  'const A = ({ children }) => children',
  'const A = ({ rows }) => rows.map(row => <b key={row} />)',
  'const A = () => "text"',
  'const A = () => null',
  'const A = () => h("b")',
  'function A() { const row = () => <b />; return row() }',

  // Wrappers
  'const A = memo(() => <b />)',
  'const A = memo(() => null)',
  'const A = memo(({ children }) => children)',
  'const A = memo(function A() { return <b /> })',
  'const A = memo(function inner() { return <b /> })',
  'const A = memo(() => <b />, (before, after) => before.id === after.id)',
  'const A = memo((() => <b />) as FC)',
  'const A = memo<Props>(() => <b />)',
  'const A = React.memo(() => <b />)',
  'const A = forwardRef((props, ref) => <b ref={ref} />)',
  'const A = memo(forwardRef((props, ref) => <b ref={ref} />))',
  'const A = observer(() => <b />)',
  'const A = connect(select)(() => <b />)',
  'const A = Object.assign(() => <b />, { title: "a" })',
  'export default memo(() => <b />)',
  'export default observer(() => <b />)',

  // Classes
  'class A extends Component { render() { return <b /> } }',
  'class A extends React.PureComponent { render() { return <b /> } }',
  'const A = class extends Component { render() { return <b /> } }',
  'const A = observer(class extends Component { render() { return <b /> } })',
  'export default class extends Component { render() { return <b /> } }',

  // Hooks
  'function useA() {}',
  'const useA = () => 1',
  'const useA = function () {}',
  'const useA = (id => id) as Hook',
  'const useA = create(() => 1)',
  'const useA = create<State>()(persist(() => 1, options))',
  'export default function useA() {}',
  'const hooks = { useA() {} }',
  'function useA(id: string): void; function useA(id: unknown) {}',

  // Callbacks inside a component
  'function A() { const rows = ids.map(id => <b key={id} />); return <ul>{rows}</ul> }',
  'function A() { const row = useMemo(() => <b />, []); return <ul>{row}</ul> }',
  'function A() { const row = useCallback(() => <b />, []); return <List render={row} /> }',
  'function A() { useEffect(() => () => null, []); return <b /> }',
  'const A = () => <List render={() => <b />} />',
  'const A = () => <List>{id => <b>{id}</b>}</List>',
]

const others = [
  'const A = lazy(() => import("./A.tsx"))',
  'const A = createContext(() => {})',
  'const A = memo(B)',
  'const A = memo(B, (before, after) => before.id === after.id)',
  'class RoomError extends Error {}',
  'const layouts = [{ icon: <b /> }]',
  'const ROWS = ids.map(id => <b key={id} />)',
  'const ROWS = Array.from(ids, id => <b key={id} />)',
  'const renderRow = id => <b>{id}</b>',
  'render(<A />, document.body)',
  'window.WebSocket = function () {}',
  'export default defineConfig(() => ({}))',
  'const useA = useB',
  'const useRelay = servers.some(server => server.relay)',
  'const used = () => 1',
]

const beside = (code: string) => `function useFirst() {}\n${code}`

test('a file has one component or one hook', () => {
  new RuleTester({
    languageOptions: { parser: tseslint.parser, parserOptions: { ecmaFeatures: { jsx: true } } },
  }).run('one-component-or-hook', oneComponentOrHook, {
    valid: [...definitions, ...others.map(beside)].map(code => ({ code, filename: 'file.tsx' })),
    invalid: definitions.map(code => ({ code: beside(code), filename: 'file.tsx', errors: 1 })),
  })
})
