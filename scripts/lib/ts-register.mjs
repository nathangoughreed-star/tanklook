// `node --import ./scripts/lib/ts-register.mjs script.mjs` lets script.mjs import src/**/*.ts directly (see ts-resolve-loader.mjs).
import { register } from 'node:module';
register('./ts-resolve-loader.mjs', import.meta.url);
