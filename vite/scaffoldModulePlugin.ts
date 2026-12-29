import { spawn } from 'node:child_process'
import { access, readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Connect, Plugin } from 'vite'

type ScaffoldBody = {
  name?: string
  displayName?: string
  formId?: string
  moduleUrl?: string
  formPresentation?: string
  displayField?: string
  seoTitle?: string
  seoDescription?: string
  seoKeywords?: string
}

function toWords(value: string) {
  return value.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/[_-]+/g, ' ').trim().split(/\s+/).filter(Boolean)
}

function moduleRoute(name: string) {
  const pascal = toPascalCase(name)
  const plural = pluralize(pascal)
  const folder = plural.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()
  return `/admin/${folder}`
}

export function resolveModuleRoute(name: string, moduleUrl?: string) {
  return moduleUrl?.trim().replace(/\/+$/, '') || moduleRoute(name)
}

function moduleRoutePath(route: string) {
  return route.slice('/admin/'.length)
}

function isValidModuleUrl(moduleUrl: string) {
  return /^\/admin(?:\/[A-Za-z0-9_-]+)+\/?$/.test(moduleUrl)
}

function toPascalCase(value: string) {
  return toWords(value).map((word) => word[0].toUpperCase() + word.slice(1).toLowerCase()).join('')
}

function pluralize(value: string) {
  return /(s|x|z|ch|sh)$/i.test(value)
    ? `${value}es`
    : /[^aeiou]y$/i.test(value)
      ? `${value.slice(0, -1)}ies`
      : `${value}s`
}

async function pathExists(filePath: string) {
  try {
    await access(filePath)
    return true
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return false
    throw error
  }
}

async function readIfPresent(filePath: string) {
  try {
    return await readFile(filePath, 'utf8')
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return ''
    throw error
  }
}

export async function inspectFrontendModuleArtifacts(projectRoot: string, name: string, moduleUrl?: string) {
  const singular = toPascalCase(name)
  const plural = pluralize(singular)
  const pluralCamel = `${plural[0].toLowerCase()}${plural.slice(1)}`
  const folder = plural.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()
  const route = resolveModuleRoute(name, moduleUrl)
  const routePath = moduleRoutePath(route)
  const requiredFiles = [
    path.join('src', 'features', folder, 'pages', `${singular}ListPage.tsx`),
    path.join('src', 'features', folder, 'pages', `${singular}ViewPage.tsx`),
    path.join('src', 'features', folder, 'api', `${pluralCamel}Api.ts`),
    path.join('src', 'features', folder, 'index.ts'),
  ]
  const missing: string[] = []

  for (const file of requiredFiles) {
    if (!(await pathExists(path.join(projectRoot, file)))) missing.push(file)
  }

  const registrations: Array<{ file: string; marker: string }> = [
    { file: path.join('src', 'app', 'routes.tsx'), marker: `path: '${routePath}'` },
    {
      file: path.join('src', 'app', 'routes.tsx'),
      marker: `@/features/${folder}/pages/${singular}ListPage`,
    },
    { file: path.join('src', 'features', 'index.ts'), marker: `from './${folder}'` },
    {
      file: path.join('src', 'constants', 'routes.ts'),
      marker: `${pluralCamel}: '${route}'`,
    },
    {
      file: path.join('src', 'constants', 'apiEndpoints.ts'),
      marker: `${pluralCamel}: '/${folder}'`,
    },
  ]

  for (const { file, marker } of registrations) {
    const contents = await readIfPresent(path.join(projectRoot, file))
    if (!contents.includes(marker)) {
      missing.push(`${file} (${marker})`)
    }
  }

  return { exists: missing.length === 0, missing, route }
}

function readBody(request: Connect.IncomingMessage) {
  return new Promise<string>((resolve, reject) => {
    const chunks: Buffer[] = []
    request.on('data', (chunk: Buffer) => chunks.push(chunk))
    request.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    request.on('error', reject)
  })
}

function runHygen(args: string[]) {
  const hygen = fileURLToPath(new URL('../node_modules/hygen/dist/bin.js', import.meta.url))
  return new Promise<{ code: number; output: string }>((resolve, reject) => {
    const child = spawn(process.execPath, [hygen, ...args], { cwd: process.cwd() })
    let output = ''
    child.stdout.on('data', (chunk: Buffer) => { output += chunk.toString() })
    child.stderr.on('data', (chunk: Buffer) => { output += chunk.toString() })
    child.on('error', reject)
    child.on('close', (code) => resolve({ code: code ?? 1, output }))
  })
}

export function scaffoldModulePlugin(): Plugin {
  return {
    name: 'scaffold-module',
    configureServer(server) {
      const activeGenerations = new Set<string>()
      server.middlewares.use('/__dev/scaffold-module', async (request, response) => {
        const sendJson = (statusCode: number, payload: unknown) => {
          response.statusCode = statusCode
          response.setHeader('Content-Type', 'application/json')
          response.end(JSON.stringify(payload))
        }

        if (request.method === 'GET') {
          try {
            const url = new URL(request.url ?? '/', 'http://localhost')
            const name = url.searchParams.get('name')?.trim() ?? ''
            const moduleUrl = url.searchParams.get('moduleUrl')?.trim() ?? ''
            if (!/^[A-Za-z][A-Za-z0-9 _-]*$/.test(name)) {
              sendJson(400, { message: 'A valid module name is required' })
              return
            }
            if (moduleUrl && !isValidModuleUrl(moduleUrl)) {
              sendJson(400, { message: 'Module URL must be an admin page path, such as /admin/test-forms' })
              return
            }
            sendJson(200, await inspectFrontendModuleArtifacts(process.cwd(), name, moduleUrl))
          } catch (error) {
            sendJson(500, { message: error instanceof Error ? error.message : 'Unable to check frontend module' })
          }
          return
        }

        if (request.method !== 'POST') {
          sendJson(405, { message: 'Method not allowed' })
          return
        }

        let generationKey: string | undefined
        try {
          const body = JSON.parse(await readBody(request)) as ScaffoldBody
          const name = body.name?.trim() ?? ''
          const displayName = body.displayName?.trim() || name
          const formId = body.formId?.trim() ?? ''
          const moduleUrl = body.moduleUrl?.trim() ?? ''
          const formPresentation = body.formPresentation?.trim() || 'modal'
          const route = resolveModuleRoute(name, moduleUrl)
          const displayField = body.displayField?.trim() || 'name'
          if (!/^[A-Za-z][A-Za-z0-9 _-]*$/.test(name)) {
            sendJson(400, { message: 'Module name must start with a letter and use only letters, numbers, spaces, _ or -' })
            return
          }
          if (!formId || formId.startsWith('-')) {
            sendJson(400, { message: 'A form id is required before creating a module' })
            return
          }
          if (moduleUrl && !isValidModuleUrl(moduleUrl)) {
            sendJson(400, { message: 'Module URL must be an admin page path, such as /admin/test-forms' })
            return
          }
          if (!['modal', 'page'].includes(formPresentation)) {
            sendJson(400, { message: 'Create and Edit experience must be modal or page' })
            return
          }
          if (!/^[a-z][a-z0-9_]*$/.test(displayField)) {
            sendJson(400, { message: 'The form needs a field id using lowercase letters, numbers, or underscores' })
            return
          }

          const artifactStatus = await inspectFrontendModuleArtifacts(process.cwd(), name, route)
          if (artifactStatus.exists) {
            sendJson(200, {
              message: `Frontend module already exists for ${name}`,
              route: artifactStatus.route,
              alreadyExists: true,
            })
            return
          }

          generationKey = `${name}:${route}`
          if (activeGenerations.has(generationKey)) {
            sendJson(409, { message: `Frontend module generation is already running for ${name}` })
            return
          }
          activeGenerations.add(generationKey)

          const result = await runHygen([
            'module',
            'new',
            '--name',
            name,
            '--form-mode',
            'dynamic',
            '--add-edit',
            'true',
            '--approvals',
            'false',
            '--display-field',
            displayField,
            '--form-id',
            formId,
            '--module-url',
            route,
            '--form-presentation',
            formPresentation,
            '--seo-title',
            body.seoTitle?.trim() || displayName,
            '--seo-description',
            body.seoDescription?.trim() || `Manage ${displayName} records.`,
            '--seo-keywords',
            body.seoKeywords?.trim() || displayName,
          ])

          if (result.code !== 0) {
            sendJson(500, { message: result.output.trim() || 'Hygen failed to create the module' })
            return
          }

          const generatedStatus = await inspectFrontendModuleArtifacts(process.cwd(), name, route)
          if (!generatedStatus.exists) {
            sendJson(500, {
              message: `Frontend module generation was incomplete. Missing: ${generatedStatus.missing.join(', ')}`,
              missing: generatedStatus.missing,
            })
            return
          }

          sendJson(200, { message: `Module created for ${name}`, route: generatedStatus.route })
        } catch (error) {
          sendJson(500, { message: error instanceof Error ? error.message : 'Unable to create module' })
        } finally {
          if (generationKey) activeGenerations.delete(generationKey)
        }
      })
    },
  }
}
