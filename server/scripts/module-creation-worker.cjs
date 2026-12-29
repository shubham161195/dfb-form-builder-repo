const { spawn, spawnSync } = require('node:child_process');
const { access, readdir, readFile, unlink, writeFile } = require('node:fs/promises');
const path = require('node:path');

const projectRoot = path.resolve(__dirname, '..');
const jobDirectory = path.join(projectRoot, 'logs', 'module-creation-jobs');
const reservationDirectory = path.join(projectRoot, 'logs', 'module-creation-reservations');
const isWindows = process.platform === 'win32';
const excludedForeignKeyFields = new Set(['parent_id', 'created_by', 'updated_by']);

function delay(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function toSnakeCase(value) {
  return value
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/[^A-Za-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .toLowerCase();
}

function toKebabCase(value) {
  return toSnakeCase(value).replace(/_/g, '-');
}

// ***** Start Form Builder Testing *****
function formatHygenFields(fields) {
  const reservedFieldNames = new Set(['id', 'status', 'created_at', 'updated_at', 'created_by', 'updated_by']);
  return fields
    .filter(({ name }) => !reservedFieldNames.has(String(name).trim().toLowerCase()))
    .map(({ name, type, required }) => `${name}:${type}${required === false ? '?' : ''}`)
    .join(',');
}
// **** End Form Builder Testing ****

// ***** Start Form Builder Testing *****
async function getGeneratedArtifactState(root, moduleName) {
  const kebabName = toKebabCase(moduleName);
  if (!kebabName) return { present: [], missing: [], complete: false };

  const paths = [
    path.join('src', 'application', 'controllers', `${kebabName}.controller.ts`),
    path.join('src', 'application', 'services', `${kebabName}.service.ts`),
    path.join('src', 'application', 'repositories', `${kebabName}.repository.ts`),
    path.join('src', 'application', 'routes', `${kebabName}.routes.ts`),
  ];
  const present = [];
  const missing = [];
  for (const relativePath of paths) {
    try {
      await access(path.join(root, relativePath));
      present.push(relativePath);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      missing.push(relativePath);
    }
  }
  return { present, missing, complete: missing.length === 0 };
}
// **** End Form Builder Testing ****

async function injectForeignKeyReverseRelations(root, moduleName, fields) {
  const pascalName = moduleName.charAt(0).toUpperCase() + moduleName.slice(1);
  const relationPrefix = toSnakeCase(moduleName);
  const relationFieldName = `${moduleName}s`;
  const moduleEntity = toKebabCase(moduleName).replace(/-master$/, '');
  const foreignKeys = fields
    .filter((field) => {
      const fieldName = String(field.name || '').trim();
      if (!fieldName.endsWith('_id') || excludedForeignKeyFields.has(fieldName)) return false;
      const raw = String(field.type || '').trim().toLowerCase().replace(/\?$/, '');
      if (raw !== 'number' && raw !== 'numner') return false;
      return toKebabCase(fieldName.slice(0, -3)) !== moduleEntity;
    })
    .map((field) => String(field.name).trim());

  for (const foreignKey of foreignKeys) {
    const relatedEntity = foreignKey.slice(0, -3);
    const modelPath = path.join(
      root,
      'src',
      'application',
      'databases',
      'prisma',
      'models',
      `${toKebabCase(relatedEntity)}-master.prisma`
    );
    const model = await readFile(modelPath, 'utf8');
    const relationName = `${relationPrefix}_${relatedEntity}`;
    if (model.includes(`@relation("${relationName}")`)) continue;

    const marker = '  // HYGEN_RELATIONS';
    if (!model.includes(marker)) {
      throw new Error(`Cannot add reverse relation for ${foreignKey}: ${modelPath} has no HYGEN_RELATIONS marker.`);
    }

    const relation = `\n\n  ${relationFieldName} ${pascalName}[] @relation("${relationName}")`;
    await writeFile(modelPath, model.replace(marker, `${marker}${relation}`));
  }
}

function run(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    // ***** Start Form Builder Testing *****
    // Resolve on exit and always capture both streams. Waiting for stdio to close deadlocks after the generator process ends.
    const child = spawn(command, args, {
      cwd: options.cwd,
      env: options.env,
      shell: Boolean(options.shell),
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    // **** End Form Builder Testing ****
    let stdout = '';
    let stderr = '';
    child.stdout?.on('data', (data) => { stdout += data.toString(); });
    child.stderr?.on('data', (data) => { stderr += data.toString(); });
    let settled = false;
    child.once('error', (error) => {
      if (settled) return;
      settled = true;
      reject(error);
    });
    child.once('exit', (code) => {
      setImmediate(() => {
        if (settled) return;
        settled = true;
        if (code !== 0) {
          const details = [stderr.trim(), stdout.trim()].filter(Boolean).join('\n');
          reject(new Error(details || `Process exited with code ${code}: ${command} ${args.join(' ')}`));
          return;
        }
        resolve(stdout);
      });
    });
  });
}

// ***** Start Form Builder Testing *****
async function refreshComposeStack(execute = run) {
  const dockerCommand = isWindows ? 'docker.exe' : 'docker';
  try {
    await execute(dockerCommand, ['compose', 'build'], {
      cwd: projectRoot,
      shell: isWindows,
      stdio: 'inherit',
      env: process.env,
    });
    await execute(dockerCommand, ['compose', 'up', '-d'], {
      cwd: projectRoot,
      shell: isWindows,
      stdio: 'inherit',
      env: process.env,
    });
  } catch (error) {
    if (process.env.DOCKER_CONTAINER === 'true') {
      const npmCommand = isWindows ? 'npm.cmd' : 'npm';
      await execute(npmCommand, ['run', 'prisma:generate'], {
        cwd: projectRoot,
        shell: isWindows,
        env: process.env,
      });
      return;
    }
    throw error;
  }
}
// **** End Form Builder Testing ****

const CANCELLED_JOB_ERROR = 'This module creation was stopped so a newer module could start.';

function cancelledJobError() {
  const error = new Error(CANCELLED_JOB_ERROR);
  error.code = 'JOB_CANCELLED';
  return error;
}

async function updateJob(jobPath, patch) {
  const job = JSON.parse(await readFile(jobPath, 'utf8'));
  if (job.status === 'failed' && job.error === CANCELLED_JOB_ERROR) {
    throw cancelledJobError();
  }
  await writeFile(
    jobPath,
    JSON.stringify({ ...job, ...patch, updated_at: new Date().toISOString() }, null, 2)
  );
}

async function assertJobStillActive(jobPath) {
  const job = JSON.parse(await readFile(jobPath, 'utf8'));
  if (job.status === 'failed' && job.error === CANCELLED_JOB_ERROR) {
    throw cancelledJobError();
  }
}

async function getBackendStartTime() {
  const healthUrl =
    process.env.MODULE_GENERATOR_HEALTH_URL ??
    `http://localhost:${process.env.PORT ?? 3000}/health`;
  try {
    const response = await fetch(healthUrl, { signal: AbortSignal.timeout(3000) });
    if (!response.ok) {
      throw new Error(`Backend health endpoint returned HTTP ${response.status}`);
    }
    const payload = await response.json();
    const startedAt = Date.parse(payload?.data?.serverStartTime);
    if (!Number.isFinite(startedAt)) {
      throw new Error('Backend health response did not include a valid serverStartTime.');
    }
    return startedAt;
  } catch (directError) {
    // ***** Start Form Builder Testing *****
    const dockerCommand = isWindows ? 'docker.exe' : 'docker';
    const inspect = spawnSync(
      dockerCommand,
      ['inspect', '--format', '{{.State.Health.Status}} {{if .State.Health.Log}}{{(index .State.Health.Log 0).Start}}{{end}} {{.State.StartedAt}}', 'node-mvc-app-development'],
      { encoding: 'utf8', shell: false, timeout: 8000 }
    );
    const [status, _healthStart, startedAtRaw] = (inspect.stdout || '').trim().split(/\s+/);
    const startedAt = Date.parse(startedAtRaw);
    if (inspect.status === 0 && status === 'healthy' && Number.isFinite(startedAt)) {
      return startedAt;
    }
    throw directError instanceof Error ? directError : new Error(String(directError));
    // **** End Form Builder Testing ****
  }
}

// ***** Start Form Builder Testing *****
function loadDevelopmentEnv() {
  const envPath = path.join(projectRoot, '.env.development');
  let contents;
  try {
    contents = require('node:fs').readFileSync(envPath, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') return;
    throw error;
  }
  for (const line of contents.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const separator = trimmed.indexOf('=');
    if (separator <= 0) continue;
    const key = trimmed.slice(0, separator).trim();
    let value = trimmed.slice(separator + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

async function stopHostBackendBeforePrismaGenerate() {
  if (process.env.DOCKER_CONTAINER === 'true') return false;

  try {
  const healthUrl =
    process.env.MODULE_GENERATOR_HEALTH_URL ??
    `http://localhost:${process.env.PORT ?? 3000}/health`;
  const response = await fetch(healthUrl, { signal: AbortSignal.timeout(3000) });
  if (!response.ok) return false;
  const payload = await response.json();
  const pid = Number(payload?.data?.process?.pid);
  if (!Number.isSafeInteger(pid) || pid <= 0 || pid === process.pid) return false;

  if (isWindows) {
    const exists = spawnSync(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-Command', `if (Get-Process -Id ${pid} -ErrorAction SilentlyContinue) { 'host' }`],
      { encoding: 'utf8' }
    );
    if (!(exists.stdout || '').includes('host')) return false;

    const stopScript = [
      `$targetPid = ${pid}`,
      '$current = Get-CimInstance Win32_Process -Filter "ProcessId = $targetPid"',
      '$supervisorPid = $null',
      'for ($index = 0; $index -lt 10 -and $current; $index++) {',
      '  if ($current.CommandLine -match "(?i)nodemon\\.js") { $supervisorPid = [int]$current.ProcessId; break }',
      '  if (-not $current.ParentProcessId) { break }',
      '  $current = Get-CimInstance Win32_Process -Filter "ProcessId = $($current.ParentProcessId)"',
      '}',
      'if ($supervisorPid) { Stop-Process -Id $supervisorPid -Force -ErrorAction SilentlyContinue }',
      'Stop-Process -Id $targetPid -Force -ErrorAction SilentlyContinue',
    ].join('; ');
    await run('powershell.exe', [
      '-NoProfile',
      '-NonInteractive',
      '-Command',
      stopScript,
    ], { env: process.env });
  } else {
    process.kill(pid, 'SIGTERM');
  }
  await delay(250);
  return true;
  } catch {
    return false;
  }
}

async function startHostBackend() {
  const npmCommand = isWindows ? 'npm.cmd' : 'npm';
  await new Promise((resolve, reject) => {
    const child = spawn(npmCommand, ['run', 'dev:development'], {
      cwd: projectRoot,
      shell: true,
      detached: true,
      stdio: 'ignore',
      windowsHide: true,
      env: process.env,
    });
    child.once('error', reject);
    child.once('spawn', () => {
      child.unref();
      resolve();
    });
  });
}
// **** End Form Builder Testing ****

async function waitForBackendStartAfter(minimumStartTime) {
  const timeout = Number(process.env.MODULE_GENERATOR_HEALTH_TIMEOUT_MS ?? 360000);
  if (!Number.isFinite(timeout) || timeout <= 0) {
    throw new Error('Module generator health-check timeout configuration is invalid.');
  }

  const deadline = Date.now() + timeout;
  let lastFailure = 'backend has not restarted since module generation';
  while (Date.now() < deadline) {
    try {
      const startedAt = await getBackendStartTime();
      if (startedAt > minimumStartTime) return;
    } catch (error) {
      lastFailure = error instanceof Error ? error.message : String(error);
    }
    await delay(1000);
  }
  throw new Error(`Backend did not become healthy after module generation: ${lastFailure}`);
}

async function releaseReservation(moduleName) {
  const reservationPath = path.join(reservationDirectory, `${moduleName}.json`);
  try {
    await unlink(reservationPath);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}

// ***** Start Form Builder Testing *****
async function buildModuleInline(job) {
  const fields = formatHygenFields(job.fields_list);
  if (!fields) {
    throw new Error('At least one non-reserved field is required to generate a backend module.');
  }
  const artifactState = await getGeneratedArtifactState(projectRoot, job.module_name);
  if (artifactState.present.length > 0 && !artifactState.complete) {
    throw new Error(
      `Backend generation left an incomplete module (${artifactState.missing.join(', ')}). Clean up those generated files before retrying.`
    );
  }
  let hygenOutput = '';
  if (!artifactState.complete) {
    const npxCommand = isWindows ? 'npx.cmd' : 'npx';
    hygenOutput = await run(
      npxCommand,
      ['hygen', 'crud', 'new', '--name', job.module_name, '--fields', fields],
      {
        cwd: projectRoot,
        shell: isWindows,
        env: { ...process.env, HYGEN_TMPLS: path.join(projectRoot, '_templates'), FORCE_COLOR: '0' },
      }
    );
    await injectForeignKeyReverseRelations(projectRoot, job.module_name, job.fields_list);
  } else {
    hygenOutput = 'Backend source files already exist from the failed job; continuing with Prisma generation and rebuild.';
  }

  const addedFiles = [];
  const injectedFiles = [];
  for (const line of hygenOutput.split(/\r?\n/)) {
    const addedMatch = line.match(/^\s*added:\s*(.+)$/i);
    const injectMatch = line.match(/^\s*inject:\s*(.+)$/i);
    if (addedMatch) addedFiles.push(addedMatch[1].trim());
    if (injectMatch) injectedFiles.push(injectMatch[1].trim());
  }

  const npmCommand = isWindows ? 'npm.cmd' : 'npm';
  await run(npmCommand, ['run', 'prisma:generate'], {
    cwd: projectRoot,
    shell: isWindows,
    env: process.env,
  });
  await run(npmCommand, ['run', 'build:skip-tests'], {
    cwd: projectRoot,
    shell: isWindows,
    env: process.env,
  });
  await run(npmCommand, ['run', 'prisma:migrate'], {
    cwd: projectRoot,
    shell: isWindows,
    env: { ...process.env, MODULE_GENERATOR_MODULE_NAME: job.module_name },
  });

  return {
    command: `npx hygen crud new --name ${job.module_name} --fields "${fields}"`,
    fields,
    added_files: [...new Set(addedFiles)],
    injected_files: [...new Set(injectedFiles)],
    output: hygenOutput.trim(),
    prisma_regenerated: true,
  };
}
// **** End Form Builder Testing ****

// ***** Start Form Builder Testing *****
if (require.main === module && process.argv[2] === '--inline') {
  let raw = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (chunk) => {
    raw += chunk;
  });
  process.stdin.on('end', () => {
    buildModuleInline(JSON.parse(raw))
      .then((result) => {
        const line = `MODULE_CREATION_RESULT ${JSON.stringify(result)}\n`;
        if (process.stdout.write(line)) process.exit(0);
        else process.stdout.once('drain', () => process.exit(0));
      })
      .catch((error) => {
        console.error(error instanceof Error ? error.message : error);
        process.exit(1);
      });
  });
} else if (require.main === module) {
  console.error('Module creation runs inside the API request. This background worker is not used.');
  process.exit(0);
}
// **** End Form Builder Testing ****

module.exports = {
  // ***** Start Form Builder Testing *****
  formatHygenFields,
  // **** End Form Builder Testing ****
  getGeneratedArtifactState,
  injectForeignKeyReverseRelations,
  refreshComposeStack,
  stopHostBackendBeforePrismaGenerate,
};
