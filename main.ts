import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const ROUND_SLUG = 'boost-x-daily-20261227-2000';

const EXPECTED_POSTS = [
  // Keep target ids and play codes alongside quote ids as the round's scoring record.
  {
    quoteId: '2137559230546907243',
    targetId: '2137528415880421533',
    playCode: 'makefun-bench-chisel-avocado',
  },
  {
    quoteId: '2137559842516811885',
    targetId: '2137444254704074957',
    playCode: 'makefun-manatee-pond-mosaic',
  },
  {
    quoteId: '2137561348091548022',
    targetId: '2137528810056958072',
    playCode: 'makefun-flannel-polka-alpaca',
  },
  {
    quoteId: '2137561600018259996',
    targetId: '2137443756072661122',
    playCode: 'makefun-sprocket-ballad-vinyl',
  },
];

function fail(message) {
  process.stderr.write(`Validation failed: ${message}\n`);
  process.exitCode = 1;
}

function sourceDirectory() {
  return process.env.MAKEFUN_BOT_DIR || '/bot';
}

function outputDirectory() {
  return process.env.MAKEFUN_OUTPUT_DIR || '/output';
}

function isPostList(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    && Array.isArray(value.posts);
}

function postId(url) {
  const match = /^https:\/\/x\.com\/S1guzam\/status\/(\d+)$/.exec(url);
  return match ? match[1] : null;
}

function validateShape(data) {
  if (!isPostList(data)) return 'POSTS.json must contain a posts array';
  if (data.posts.length !== EXPECTED_POSTS.length) {
    return `expected ${EXPECTED_POSTS.length} post URLs`;
  }
  if (!data.posts.every((post) => typeof post === 'string')) {
    return 'every post entry must be a string';
  }
  return null;
}

function extractIds(posts) {
  const ids = posts.map(postId);
  const invalidIndex = ids.findIndex((id) => id === null);
  if (invalidIndex !== -1) {
    return { error: `post ${invalidIndex + 1} must be an exact S1guzam X status URL` };
  }
  return { ids };
}

function checkUnique(ids) {
  // Duplicate quote posts cannot earn separate credit for distinct entry slots.
  return new Set(ids).size === ids.length;
}

function checkPostingOrder(ids) {
  // The sequence records posting order, which scoring uses to identify the entry.
  for (let index = 1; index < ids.length; index += 1) {
    if (BigInt(ids[index - 1]) >= BigInt(ids[index])) return false;
  }
  return true;
}

function checkExpectedQuotes(ids) {
  // Each slot must point at its assigned public quote post for this round's score.
  return ids.every((id, index) => id === EXPECTED_POSTS[index].quoteId);
}

async function loadPosts(path) {
  const contents = await readFile(path, 'utf8');
  return JSON.parse(contents);
}

function reportProblem(problem) {
  fail(problem);
  return false;
}

function validatePosts(data) {
  const shapeProblem = validateShape(data);
  if (shapeProblem) return reportProblem(shapeProblem);

  const extracted = extractIds(data.posts);
  if (extracted.error) return reportProblem(extracted.error);

  const ids = extracted.ids;
  if (!checkUnique(ids)) {
    return reportProblem('post ids must be unique so every scoring slot has its own quote');
  }
  if (!checkPostingOrder(ids)) {
    return reportProblem('post ids must increase in posting order');
  }
  if (!checkExpectedQuotes(ids)) {
    return reportProblem('post ids do not match the expected quote posts by position');
  }
  return true;
}

async function saveVerifiedPosts(posts, directory) {
  await mkdir(directory, { recursive: true });
  const destination = join(directory, 'POSTS.json');
  const serialized = `${JSON.stringify({ posts }, null, 2)}\n`;
  await writeFile(destination, serialized, 'utf8');
}

function printSummary(count) {
  process.stdout.write(`Validated ${count} posts for ${ROUND_SLUG}.\n`);
}

async function main() {
  let data;
  try {
    data = await loadPosts(join(sourceDirectory(), 'POSTS.json'));
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    fail(`could not read or parse POSTS.json: ${detail}`);
    return;
  }

  if (!validatePosts(data)) return;

  try {
    await saveVerifiedPosts(data.posts, outputDirectory());
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    fail(`could not write verified POSTS.json: ${detail}`);
    return;
  }

  printSummary(data.posts.length);
}

await main();
