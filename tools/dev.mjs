import { existsSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const venvPython = fileURLToPath(new URL(process.platform === 'win32'
  ? '../.venv/Scripts/python.exe' : '../.venv/bin/python', import.meta.url))
const python = process.env.PYTHON || (existsSync(venvPython) ? venvPython : process.platform === 'win32' ? 'python' : 'python3')
const child = spawn(python, ['tools/dev.py'], { cwd: root, stdio: 'inherit' })
child.on('error', error => {
  console.error(`Could not start Python: ${error.message}`)
  process.exitCode = 1
})
child.on('exit', code => { process.exitCode = code ?? 1 })
