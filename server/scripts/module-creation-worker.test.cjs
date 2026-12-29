const assert = require('node:assert/strict');
const { mkdtemp, mkdir, readFile, rm, writeFile } = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const {
  // ***** Start Form Builder Testing *****
  formatHygenFields,
  // **** End Form Builder Testing ****
  getGeneratedArtifactState,
  injectForeignKeyReverseRelations,
  refreshComposeStack,
} = require('./module-creation-worker.cjs');

// ***** Start Form Builder Testing *****
test('marks optional fields for Hygen and excludes reserved fields', () => {
  assert.equal(formatHygenFields([
    { name: 'test_name', type: 'string', required: true },
    { name: 'internal_code', type: 'string', required: false },
    { name: 'created_by', type: 'number', required: false },
  ]), 'test_name:string,internal_code:string?');
});
// **** End Form Builder Testing ****

// ***** Start Form Builder Testing *****
test('reports generated module artifacts before retrying a failed build', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'module-artifact-test-'));
  try {
    const incomplete = await getGeneratedArtifactState(root, 'testModule');
    assert.equal(incomplete.complete, false);
    assert.equal(incomplete.present.length, 0);

    for (const artifact of [
      'controllers/test-module.controller.ts',
      'services/test-module.service.ts',
      'repositories/test-module.repository.ts',
      'routes/test-module.routes.ts',
    ]) {
      const artifactPath = path.join(root, 'src', 'application', artifact);
      await mkdir(path.dirname(artifactPath), { recursive: true });
      await writeFile(artifactPath, 'export {};');
    }

    const complete = await getGeneratedArtifactState(root, 'testModule');
    assert.equal(complete.complete, true);
    assert.equal(complete.present.length, 4);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
// **** End Form Builder Testing ****

test('builds and starts the Compose stack without stopping it first', async () => {
  const calls = [];
  const dockerCommand = process.platform === 'win32' ? 'docker.exe' : 'docker';

  await refreshComposeStack(async (command, args) => {
    calls.push([command, args]);
  });

  assert.deepEqual(calls, [
    [dockerCommand, ['compose', 'build']],
    [dockerCommand, ['compose', 'up', '-d']],
  ]);
});

test('injects reverse relations for each foreign key field', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'module-relation-test-'));
  const modelsPath = path.join(root, 'src', 'application', 'databases', 'prisma', 'models');
  await mkdir(modelsPath, { recursive: true });

  try {
    await Promise.all(['state-master', 'district-master', 'city-master'].map((name) =>
      writeFile(path.join(modelsPath, `${name}.prisma`), 'model RelationTarget {\n  // HYGEN_RELATIONS\n}\n')
    ));

    await injectForeignKeyReverseRelations(root, 'testModule', [
      { name: 'state_id' },
      { name: 'district_id' },
      { name: 'city_id' },
      { name: 'created_by' },
      { name: 'parent_id' },
    ]);

    for (const entity of ['state', 'district', 'city']) {
      const model = await readFile(path.join(modelsPath, `${entity}-master.prisma`), 'utf8');
      assert.match(model, new RegExp(`testModules TestModule\\[\\] @relation\\("test_module_${entity}"\\)`));
    }
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('does not duplicate an existing reverse relation', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'module-relation-test-'));
  const modelsPath = path.join(root, 'src', 'application', 'databases', 'prisma', 'models');
  await mkdir(modelsPath, { recursive: true });
  const modelPath = path.join(modelsPath, 'state-master.prisma');
  await writeFile(
    modelPath,
    'model StateMaster {\n  // HYGEN_RELATIONS\n  testModules TestModule[] @relation("test_module_state")\n}\n'
  );

  try {
    await injectForeignKeyReverseRelations(root, 'testModule', [{ name: 'state_id' }]);
    const model = await readFile(modelPath, 'utf8');
    assert.equal(model.match(/@relation\("test_module_state"\)/g)?.length, 1);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
