#!/usr/bin/env node
import { jalankanCli } from '../dist-cli/cli/main.js';

const exitCode = jalankanCli(process.argv);
if (exitCode !== 0) {
  process.exitCode = exitCode;
}
