#!/usr/bin/env node
import { runOnDemand } from './run-on-demand';

process.exitCode = await runOnDemand(process.argv.slice(2));
