import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  validateSitesData,
  type CategoriesFile,
  type SitesFile,
} from '../src/lib/validateSites.ts';

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const categoriesData = JSON.parse(
  readFileSync(resolve(rootDir, 'data/categories.json'), 'utf-8'),
) as CategoriesFile;
const sitesData = JSON.parse(
  readFileSync(resolve(rootDir, 'data/default-sites.json'), 'utf-8'),
) as SitesFile;

const errors = validateSitesData(sitesData, categoriesData);
if (errors.length > 0) {
  console.error(`Validation failed with ${errors.length} error(s):`);
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log(
  `Validated ${sitesData.sites.length} sites across ${categoriesData.categories.length} categories and ${categoriesData.collections?.length ?? 0} collections with 0 errors.`,
);
