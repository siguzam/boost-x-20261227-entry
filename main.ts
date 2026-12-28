import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const ROUND_SLUG = 'boost-x-daily-20261227-2000';

// The mapping ties each quote to the liked post it boosts and its scoring code.
const EXPECTED_ENTRIES = [
  { quoteId: '2137559230546907243', targetId: '2137528415880421533', playCode: 'makefun-bench-chisel-avocado' },
  { quoteId: '2137559432536146129', targetId: '2137528810056958072', playCode: 'makefun-ribbon-snowdrift-glider' },
  { quoteId: '2137559639738986558', targetId: '2137443756072661122', playCode: 'makefun-bobsled-fish-funnel' },
  { quoteId: '2137559842516811885', targetId: '2137444254704074957', playCode: 'makefun-manatee-pond-mosaic' },
];

function fail(message: string): never {
  console.error(`Validation failed: ${message}`);
  process.exitCode = 1;
  throw new Error(message);
}

function parsePosts(value: unknown): string[] {
  if (typeof value !== 'object' || value === null || !('posts' in value)) {
    fail('POSTS.json must contain a posts property.');
  }
  const posts = (value as { posts: unknown }).posts;
  if (!Array.isArray(posts) || posts.length !== EXPECTED_ENTRIES.length) {
    fail('posts must be an array with exactly four entries.');
  }
  if (!posts.every((post) => typeof post === 'string')) {
    fail('every post entry must be a string.');
  }
  return posts;
}

function extractQuoteId(url: string, position: number): string {
  const match = /^https:\/\/x\.com\/S1guzam\/status\/(\d+)$/.exec(url);
  if (!match) fail(`post ${position + 1} is not a valid quote URL.`);
  return match[1];
}

function validatePosts(posts: string[]): void {
  if (EXPECTED_ENTRIES.some((entry) => !/^\d+$/.test(entry.targetId) || !entry.playCode)) {
    fail('the embedded quote, target, and play-code table is incomplete.');
  }
  const ids = posts.map(extractQuoteId);
  const seen = new Set<string>();
  for (let index = 0; index < ids.length; index += 1) {
    const id = ids[index];
    // Duplicate quotes cannot satisfy four distinct scoring slots.
    if (seen.has(id)) fail(`post ${index + 1} repeats a quote id.`);
    seen.add(id);
    // Posting order is part of the entry sequence used during scoring.
    if (index > 0 && BigInt(ids[index - 1]) >= BigInt(id)) {
      fail(`post ${index + 1} is not in increasing numeric id order.`);
    }
    // Position must point to the assigned quote in the embedded scoring table.
    if (id !== EXPECTED_ENTRIES[index].quoteId) {
      fail(`post ${index + 1} does not match its expected quote id.`);
    }
  }
}

function getDirectories(): { sourceDir: string; outputDir: string } {
  return {
    sourceDir: process.env.MAKEFUN_BOT_DIR || '/bot',
    outputDir: process.env.MAKEFUN_OUTPUT_DIR || '/output',
  };
}

async function readSourcePosts(sourceDir: string): Promise<string[]> {
  const sourcePath = join(sourceDir, 'POSTS.json');
  let raw: string;
  try {
    raw = await readFile(sourcePath, 'utf8');
  } catch {
    fail(`could not read POSTS.json from ${sourceDir}.`);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    fail('POSTS.json is not valid JSON.');
  }
  return parsePosts(parsed);
}

async function writeVerifiedPosts(outputDir: string, posts: string[]): Promise<void> {
  await mkdir(outputDir, { recursive: true });
  const destination = join(outputDir, 'POSTS.json');
  await writeFile(destination, `${JSON.stringify({ posts }, null, 2)}\n`, 'utf8');
}

async function main(): Promise<void> {
  try {
    const { sourceDir, outputDir } = getDirectories();
    const posts = await readSourcePosts(sourceDir);
    validatePosts(posts);
    await writeVerifiedPosts(outputDir, posts);
    console.log(`${ROUND_SLUG}: verified ${posts.length} posts.`);
  } catch {
    process.exitCode = 1;
  }
}

void main();

