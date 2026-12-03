'use strict';
/**
 * STLC preToolUse hook
 * Guards against destructive operations and protects critical STLC files.
 *
 * Performance design: fast-path exit at top for all read-only tools — these
 * return {} immediately without any pattern matching, adding <1ms overhead.
 * Only write/execute tools run the full guard logic.
 *
 * Input (stdin):  { toolName, toolArgs, ... }
 * Output (stdout):
 *   {}                                     — allow
 *   { permissionDecision: "ask",  ... }    — pause for user confirmation
 *   { permissionDecision: "deny", ... }    — block
 */

const fs = require('node:fs');

// Read-only tools — skip all checks immediately (fast path)
const READ_ONLY_TOOLS = new Set([
  'codebase', '#search/codebase', 'Grep', 'Glob', 'Read',
  '#read/readFile', '#search/fileSearch', '#search/textSearch',
  '#search/listDirectory', '#search/usages', '#search/changes',
  'fetch', '#web/fetch',
]);

const DANGEROUS_TERMINAL_PATTERNS = [
  { re: /rm\s+-rf/i,             reason: 'Recursive delete detected' },
  { re: /git\s+reset\s+--hard/,  reason: 'Hard git reset — will discard uncommitted changes' },
  { re: /git\s+clean\s+-f/i,     reason: 'git clean -f — will delete untracked files' },
  { re: /git\s+push\s+--force/,  reason: 'Force push — will overwrite remote history' },
  { re: /drop\s+table/i,         reason: 'SQL DROP TABLE detected' },
];

// Files agents must not overwrite without user confirmation
const PROTECTED_FILES = [
  { re: /lib[/\\]store\.ts$/,       reason: 'lib/store.ts contains seed tasks t1–t5 — changes require design review' },
  { re: /lib[/\\]types\.ts$/,       reason: 'lib/types.ts defines the core data model — changes require design review' },
  { re: /stlc-state\.json$/,        reason: 'stlc-state.json is the pipeline state file — only the orchestrator should write it' },
  { re: /metrics-history\.json$/,   reason: 'metrics-history.json is the append-only metrics ledger — written by git hooks, not agents' },
];

function allow()   { process.stdout.write('{}'); }
function ask(msg)  { process.stdout.write(JSON.stringify({ permissionDecision: 'ask',  permissionDecisionReason: msg })); }

function main() {
  let event;
  try {
    event = JSON.parse(fs.readFileSync(0, 'utf8'));
  } catch (e) {
    process.stderr.write(`stlc-safety-guard: bad event: ${e.message}\n`);
    allow(); return;
  }

  const toolName = typeof event.toolName === 'string' ? event.toolName : '';
  const toolArgs = event.toolArgs || {};

  // Fast path: read-only tools need no checks
  if (READ_ONLY_TOOLS.has(toolName)) { allow(); return; }

  // Guard: terminal commands
  const isTerminal = toolName === 'run_in_terminal' || toolName === '#execute/runInTerminal' || toolName === 'Bash';
  if (isTerminal) {
    // Read the command value only — never interpolate it into a shell command
    const cmd = typeof toolArgs.command === 'string' ? toolArgs.command : '';
    for (const { re, reason } of DANGEROUS_TERMINAL_PATTERNS) {
      if (re.test(cmd)) {
        ask(`${reason}.\n\nCommand (first 120 chars): "${cmd.slice(0, 120)}"\n\nPlease confirm this is intentional.`);
        return;
      }
    }
    allow(); return;
  }

  // Guard: file writes to protected paths
  const isWrite = ['create_file', '#edit/createFile', 'Write', 'Edit',
                   'insert_edit_into_file', '#edit/editFiles'].includes(toolName);
  if (isWrite) {
    const rawPath = typeof toolArgs.path === 'string' ? toolArgs.path
      : typeof toolArgs.file_path === 'string' ? toolArgs.file_path : '';
    const p = rawPath.replace(/\\/g, '/');
    for (const { re, reason } of PROTECTED_FILES) {
      if (re.test(p)) {
        ask(`Writing to protected file: ${rawPath}\n\n${reason}\n\nPlease confirm this change is intentional.`);
        return;
      }
    }
  }

  allow();
}

main();
