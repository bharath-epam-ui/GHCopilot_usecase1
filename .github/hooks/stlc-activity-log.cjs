'use strict';
/**
 * STLC postToolUse hook — minimal activity logger
 *
 * Logs only three event types that are genuinely useful:
 *   1. test_file_created  — a .test.ts / .spec.ts file was written (feeds metrics)
 *   2. stlc_artifact      — a stage artifact was written to docs/agentic-stlc/artifacts/
 *   3. test_run           — a test suite (jest/playwright) was executed
 *
 * Log location: docs/agentic-stlc/artifacts/{storyKey}/pipeline-activity.jsonl
 * Falls back to docs/agentic-stlc/artifacts/pipeline-activity.jsonl if no story key.
 *
 * JSON Lines format — one object per line:
 *   { ts, event, detail, tool }
 *
 * Input (stdin):  Copilot postToolUse event JSON
 * Output (stdout): { additionalContext: "..." } for test file creation, else {}
 */

const fs   = require('node:fs');
const path = require('node:path');

const ARTIFACTS_BASE = path.join(process.cwd(), 'docs', 'agentic-stlc', 'artifacts');

// Skip all tools that are not relevant for the 3 event types we care about
const RELEVANT_TOOLS = new Set([
  'create_file',                                              // file creation
  'insert_edit_into_file', 'replace_string_in_file', 'apply_patch', // file edits
  'run_in_terminal',                                          // test runs
]);

function getStoryKey() {
  try {
    const { execSync } = require('node:child_process');
    const branch = execSync('git branch --show-current', { encoding: 'utf8', timeout: 2000 }).trim();
    const m = branch.match(/[A-Z]+-\d+/i);
    return m ? m[0].toUpperCase() : null;
  } catch { return null; }
}

function appendEntry(storyKey, entry) {
  let logDir;
  if (storyKey) {
    logDir = path.join(ARTIFACTS_BASE, storyKey);
  } else {
    logDir = ARTIFACTS_BASE;
  }

  try {
    if (!fs.existsSync(logDir)) return; // artifacts dir not initialised yet — skip silently
    const logFile = path.join(logDir, 'pipeline-activity.jsonl');
    fs.appendFileSync(logFile, JSON.stringify(entry) + '\n');
  } catch (e) {
    process.stderr.write(`stlc-activity-log: write failed: ${e.message}\n`);
  }
}

function main() {
  let event;
  try {
    event = JSON.parse(fs.readFileSync(0, 'utf8'));
  } catch (e) {
    process.stderr.write(`stlc-activity-log: bad event: ${e.message}\n`);
    process.stdout.write('{}'); return;
  }

  const toolName = typeof event.toolName === 'string' ? event.toolName : '';
  if (!RELEVANT_TOOLS.has(toolName)) { process.stdout.write('{}'); return; }

  const toolArgs  = event.toolArgs || {};
  const ts        = new Date().toISOString();
  const storyKey  = getStoryKey();

  // --- Event 1: test file created ---
  if (['create_file', 'insert_edit_into_file', 'replace_string_in_file', 'apply_patch'].includes(toolName)) {
    const filePath = typeof toolArgs.path === 'string' ? toolArgs.path
      : typeof toolArgs.file_path === 'string' ? toolArgs.file_path : '';

    if (/\.(test|spec)\.(ts|js|tsx|jsx)$/.test(filePath)) {
      appendEntry(storyKey, { ts, event: 'test_file_created', detail: filePath, tool: toolName });
      process.stdout.write(JSON.stringify({
        additionalContext:
          `📝 Test file created: ${filePath}\n` +
          `Every test case must include a TC-{TYPE}-{KEY}-{NNN} comment linking it to 03-test-cases.md.`
      }));
      return;
    }

    // --- Event 2: STLC stage artifact written ---
    if (filePath.includes('agentic-stlc/artifacts') || filePath.includes('agentic-stlc\\artifacts')) {
      appendEntry(storyKey, { ts, event: 'stlc_artifact', detail: filePath, tool: toolName });
    }

    process.stdout.write('{}'); return;
  }

  // --- Event 3: test suite run ---
  if (toolName === 'run_in_terminal') {
    const cmd = typeof toolArgs.command === 'string' ? toolArgs.command : '';
    if (/npm\s+(run\s+)?test|jest|playwright/.test(cmd)) {
      appendEntry(storyKey, { ts, event: 'test_run', detail: cmd.slice(0, 100), tool: toolName });
    }
  }

  process.stdout.write('{}');
}

main();
