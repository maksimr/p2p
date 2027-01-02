import type { Rule } from 'eslint'

// Methods that return the function they are given. Others, such as `rows.map(fn)`, only call it.
const wrapperMethod = /^(memo|forwardRef|assign)$/

function nameOf(node: object | null | undefined) {
  return node && 'name' in node ? String(node.name) : ''
}

// Follows wrappers such as `memo(fn)`, `observer(fn)` and `fn as FC` up to the node that stores the function.
function findHolder(node: Rule.Node): Rule.Node {
  const parent = node.parent! // Only Program has none.
  const wrapped = parent.type === 'CallExpression'
    ? parent.arguments[0] === node && (parent.callee.type !== 'MemberExpression' || wrapperMethod.test(nameOf(parent.callee.property)))
    : /^(TS\w+|Conditional)Expression$/.test(parent.type)
  return wrapped ? findHolder(parent) : parent
}

function findName(node: Rule.Node) {
  const holder = findHolder(node)
  const ownName = 'id' in node ? nameOf(node.id) : ''
  switch (holder.type) {
    case 'VariableDeclarator': return nameOf(holder.id)
    case 'AssignmentExpression': return nameOf('property' in holder.left ? holder.left.property : holder.left)
    case 'Property': return nameOf(holder.key)
    case 'ExportDefaultDeclaration': return ownName || 'Default'
    default: return ownName
  }
}

// A capitalized name is enough for these. Elsewhere, as in `lazy(() => import('./Call.tsx'))`, the function must contain JSX.
const declared = 'FunctionDeclaration[id], VariableDeclarator > :function'
const reactWrapped = ':matches(CallExpression[callee.name=/^(memo|forwardRef)$/], CallExpression[callee.property.name=/^(memo|forwardRef)$/]) > :function'
const withJsx = ':function:has(JSXElement, JSXFragment)'

export const oneComponentOrHook: Rule.RuleModule = {
  create(context) {
    let count = 0
    function add(node: Rule.Node) {
      if (count++) context.report({ node, message: 'Move this to its own file. A file can have one component or one hook.' })
    }
    return {
      ':function'(node: Rule.Node) {
        if (/^use[A-Z]/.test(findName(node))) add(node)
      },
      [`${declared}, ${reactWrapped}, ${withJsx}`](node: Rule.Node) {
        if (/^[A-Z]/.test(findName(node))) add(node)
      },
      ':matches(ClassDeclaration, ClassExpression):matches([superClass.name=/Component$/], [superClass.property.name=/Component$/])': add,
    }
  },
}
