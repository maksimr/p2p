import { globSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { DtsCreator } from 'typed-css-modules/lib/dts-creator.js'

// Writes a .d.ts file for every CSS module. With --listDifferent, only reports the ones that are out of date.
const { values } = parseArgs({ options: { listDifferent: { type: 'boolean' } } })
const creator = new DtsCreator({ EOL: '\n' })

function format(source: string) {
  return `${source.trimEnd().replaceAll('"', "'")}\n`
}

async function generate(file: string) {
  const content = await creator.create(file)
  if (!values.listDifferent) {
    await content.writeFile(format)
  } else if (!await content.checkFile(format)) {
    process.exitCode = 1
  }
}

await Promise.all(globSync('src/**/*.module.css').map(generate))
