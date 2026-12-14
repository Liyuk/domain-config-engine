#!/usr/bin/env node
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const compiled = path.resolve(here, '../dist/src/cli/main.js');
const source = path.resolve(here, '../src/cli/main.ts');
const target = existsSync(compiled) ? compiled : source;

const { runCli } = await import(target);
process.exitCode = runCli(process.argv.slice(2));
