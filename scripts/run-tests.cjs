const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const repoRoot = path.resolve(__dirname, '..');
const outDir = path.join(repoRoot, '.test-dist');
const tsconfigPath = path.join(outDir, 'tsconfig.tests.json');
const ambientDtsPath = path.join(outDir, 'ambient.d.ts');
const testsDir = path.join(repoRoot, '__tests__');

function run() {
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });

  fs.writeFileSync(
    ambientDtsPath,
    "declare const require: (id: string) => any;\ndeclare module 'react-native';\n"
  );
  fs.writeFileSync(
    tsconfigPath,
    JSON.stringify({
      compilerOptions: {
        target: 'ES2022',
        module: 'CommonJS',
        moduleResolution: 'node',
        esModuleInterop: true,
        strict: true,
        skipLibCheck: true,
        ignoreDeprecations: '6.0',
        outDir,
        rootDir: repoRoot,
        baseUrl: repoRoot,
        paths: { '@/*': ['src/*'] },
      },
      files: [
        ambientDtsPath,
        path.join(repoRoot, 'src', 'types', 'workout.ts'),
        path.join(repoRoot, 'src', 'utils', 'id.ts'),
        path.join(repoRoot, 'src', 'services', 'unitConverter.ts'),
        path.join(repoRoot, 'src', 'services', 'profileService.ts'),
        path.join(repoRoot, 'src', 'services', 'streakService.ts'),
        path.join(repoRoot, 'src', 'services', 'chartService.ts'),
        path.join(repoRoot, 'src', 'services', 'suggestionEngine.ts'),
        path.join(repoRoot, 'src', 'services', 'timerService.ts'),
        path.join(repoRoot, 'src', 'services', 'backupService.ts'),
        path.join(repoRoot, 'src', 'db', 'seed.ts'),
        path.join(repoRoot, 'src', 'db', 'client.ts'),
        path.join(repoRoot, 'src', 'db', 'programRepo.ts'),
        path.join(repoRoot, 'src', 'db', 'sessionRepo.ts'),
        path.join(repoRoot, 'src', 'constants', 'exerciseCollections.ts'),
      ],
    })
  );

  try {
    execFileSync(
      process.execPath,
      [
        path.join(repoRoot, 'node_modules', 'typescript', 'bin', 'tsc'),
        '-p',
        tsconfigPath,
      ],
      { stdio: 'inherit' }
    );

    const testFiles = fs
      .readdirSync(testsDir)
      .filter((name) => name.endsWith('.test.cjs'))
      .sort()
      .map((name) => path.join(testsDir, name));

    execFileSync(process.execPath, ['--test', ...testFiles], {
      cwd: repoRoot,
      stdio: 'inherit',
      env: { ...process.env, TEST_DIST_DIR: outDir },
    });
  } finally {
    fs.rmSync(outDir, { recursive: true, force: true });
  }
}

run();
