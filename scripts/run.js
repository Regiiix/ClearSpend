const { spawn, exec, execSync } = require('child_process');
const http = require('http');
const path = require('path');
const fs = require('fs');

// Test if a port is available
function isPortAvailable(port) {
  return new Promise((resolve) => {
    const server = http.createServer();
    server.listen(port, '127.0.0.1', () => {
      server.close(() => resolve(true));
    });
    server.on('error', () => resolve(false));
  });
}

// Find first available port starting from 3000
async function getAvailablePort(startPort = 3000) {
  let port = startPort;
  while (!(await isPortAvailable(port))) {
    port++;
  }
  return port;
}

// Poll server until it responds with HTTP 200/300
function waitForServerReady(url, maxRetries = 60) {
  return new Promise((resolve) => {
    let retries = 0;
    const check = () => {
      http.get(url, (res) => {
        if (res.statusCode && res.statusCode >= 200 && res.statusCode < 500) {
          res.resume();
          resolve(true);
        } else {
          retry();
        }
      }).on('error', () => {
        retry();
      });
    };

    const retry = () => {
      retries++;
      if (retries >= maxRetries) {
        resolve(false);
      } else {
        setTimeout(check, 300);
      }
    };

    check();
  });
}

// Pre-warm all key client routes so navigation is instantaneous with 0 lag
async function prewarmRoutes(baseUrl) {
  const routes = ['/', '/transactions', '/budget', '/settings'];
  for (const r of routes) {
    await new Promise((resolve) => {
      const req = http.get(`${baseUrl}${r}`, (res) => {
        res.resume();
        resolve();
      });
      req.on('error', () => resolve());
      req.setTimeout(5000, () => {
        req.destroy();
        resolve();
      });
    });
  }
}

async function start() {
  console.log('\n========================================================');
  console.log('   ClearSpend: Budget & Financial Record System');
  console.log('========================================================');

  const rootDir = path.resolve(__dirname, '..');
  const nextBin = path.join(rootDir, 'node_modules', 'next', 'dist', 'bin', 'next');
  const isDev = process.argv.includes('--dev');
  const dotNextDir = path.join(rootDir, '.next');
  const buildIdPath = path.join(dotNextDir, 'BUILD_ID');
  const buildRootFile = path.join(dotNextDir, '.build-root');

  // Verify next binary exists
  if (!fs.existsSync(nextBin)) {
    console.error('\n[ERROR] Next.js is missing from node_modules.');
    console.error('Please run "npm install --legacy-peer-deps" to restore packages.\n');
    process.exit(1);
  }

  // 1. Portability & Relocation Detection
  // Next.js embeds absolute paths during build. If the project directory was moved
  // (e.g. transferred to a school computer lab or flash drive), stale bundles will fail.
  let needsRebuild = false;
  if (!isDev) {
    if (!fs.existsSync(buildIdPath)) {
      needsRebuild = true;
    } else if (fs.existsSync(buildRootFile)) {
      try {
        const recordedRoot = fs.readFileSync(buildRootFile, 'utf8').trim().toLowerCase();
        const currentRoot = rootDir.toLowerCase();
        if (recordedRoot !== currentRoot) {
          console.log(' * Environment notice: Folder location change detected.');
          console.log(`   Previous: ${recordedRoot}`);
          console.log(`   Current:  ${currentRoot}`);
          console.log(' * Self-healing: Rebuilding bundle for this computer...');
          needsRebuild = true;
        }
      } catch {
        needsRebuild = true;
      }
    } else {
      // Missing build-root stamp; rebuild to ensure clean relative execution
      needsRebuild = true;
    }

    if (needsRebuild) {
      console.log(' * Preparing:  Compiling optimized production build for this machine...');
      try {
        // Clean stale build cache
        if (fs.existsSync(dotNextDir)) {
          try {
            fs.rmSync(dotNextDir, { recursive: true, force: true });
          } catch {}
        }
        execSync(`"${process.execPath}" "${nextBin}" build`, {
          cwd: rootDir,
          stdio: 'inherit',
        });
        // Save build-root signature
        try {
          fs.writeFileSync(buildRootFile, rootDir, 'utf8');
        } catch {}
        console.log(' * Build:      Production bundle ready successfully.');
      } catch (err) {
        console.warn(' * Warning:    Production build failed. Falling back to dynamic dev mode.');
      }
    }
  }

  // 2. Select Port & Mode
  const port = await getAvailablePort(3000);
  const url = `http://localhost:${port}`;
  const hasValidBuild = !isDev && fs.existsSync(buildIdPath);
  const mode = hasValidBuild ? 'start' : 'dev';

  console.log(` * Local URL:  ${url}`);
  console.log(` * Host:       localhost (Loopback only - no firewall warnings)`);
  console.log(` * Mode:       ${mode === 'start' ? 'High-Performance Production' : 'Development Fallback'}`);
  console.log(' * Note:       Press Ctrl+C to stop the server\n');

  // Helper to spawn Next.js process
  function runServer(runMode, runPort) {
    const args = [nextBin, runMode, '-H', 'localhost', '-p', String(runPort)];
    return spawn(process.execPath, args, {
      stdio: 'inherit',
      cwd: rootDir,
      env: {
        ...process.env,
        NODE_ENV: runMode === 'start' ? 'production' : 'development',
        PORT: String(runPort),
      },
    });
  }

  let server = runServer(mode, port);
  let hasHandledExit = false;
  let serverReady = false;

  // 3. Health poll and pre-warm routes before launching browser
  (async () => {
    const ready = await waitForServerReady(url);
    if (ready) {
      serverReady = true;
      console.log(' * Warming:    Pre-caching routes for instant navigation...');
      await prewarmRoutes(url);
      console.log(` * Launching:  Opening dashboard at ${url}\n`);

      // Safe Windows command line launch with empty title parameter
      const openCmd = process.platform === 'win32'
        ? `start "" "${url}"`
        : process.platform === 'darwin'
        ? `open "${url}"`
        : `xdg-open "${url}"`;

      exec(openCmd, (err) => {
        if (err) {
          console.log(` * Note: Could not auto-launch browser. Please open ${url} in your browser.`);
        }
      });
    }
  })();

  // 4. Automatic Error Fallback: If production start fails early on an unfamiliar PC,
  // automatically recover by switching to dev mode without terminating.
  server.on('exit', (code) => {
    if (hasHandledExit) return;
    hasHandledExit = true;

    if (code !== 0 && mode === 'start' && !serverReady) {
      console.warn('\n * Warning: Production start exited unexpectedly.');
      console.log(' * Recovering: Launching resilient development server fallback...');
      server = runServer('dev', port);
      server.on('exit', (devCode) => {
        process.exit(devCode || 0);
      });
    } else {
      process.exit(code || 0);
    }
  });

  // Handle termination signals cleanly
  process.on('SIGINT', () => {
    server.kill('SIGINT');
    process.exit(0);
  });
  process.on('SIGTERM', () => {
    server.kill('SIGTERM');
    process.exit(0);
  });
}

start().catch((err) => {
  console.error('[ERROR] Failed to start server:', err);
  process.exit(1);
});
