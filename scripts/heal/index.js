require('dotenv').config({ quiet: true });

const { runDetect, runAutofix } = require('./detect');
const { triageIssues, groupIssuesByFile } = require('./triage');
const { executeAgenticFix } = require('./fix');
const { validateFixes } = require('./validate');
const observability = require('./observability');

const MAX_ITERATIONS = 3;

async function runHealingLoop() {
  console.log("=== Initializing AI Self-Healing Pipeline ===");
  
  let issuesResolved = false;

  for (let iter = 1; iter <= MAX_ITERATIONS; iter++) {
    console.log(`\n--- Starting Iteration ${iter}/${MAX_ITERATIONS} ---`);
    observability.startIteration(iter);

    // 1. Detect
    const issues = runDetect();
    observability.logDetect(issues.length, 'before');
    
    if (issues.length === 0) {
      console.log("No issues detected! Exiting loop.");
      issuesResolved = true;
      observability.endIteration(0);
      break;
    }

    // 2. Triage
    const targetIssues = triageIssues(issues);
    if (targetIssues.length === 0) {
       console.log("Remaining issues are either ignored or in protected files.");
       // Try a general autofix just in case
       runAutofix();
       break;
    }

    // Attempt rule-based autofix FIRST
    if (iter === 1) {
        runAutofix();
        observability.logToolUsage('eslint/prettier-autofix');
    }

    // 3. Fix (Agentic Escalation)
    const groupedIssues = groupIssuesByFile(targetIssues);
    const modifiedFiles = [];
    
    for (const [file, fileIssues] of Object.entries(groupedIssues)) {
      const wasModified = await executeAgenticFix(file, fileIssues, observability);
      if (wasModified) modifiedFiles.push(file);
    }

    // 4. Validate & Score
    let confidenceScore = 0;
    if (modifiedFiles.length > 0) {
      // We map the initial count of targeted issues per file 
      const issuesBeforeMap = {};
      Object.keys(groupedIssues).forEach(f => { issuesBeforeMap[f] = groupedIssues[f].length; });
      confidenceScore = validateFixes(modifiedFiles, issuesBeforeMap);
    }
    
    // Final check for this iter
    const closingIssues = runDetect();
    observability.logDetect(closingIssues.length, 'after');
    observability.endIteration(confidenceScore);
    
    if (closingIssues.length === 0) {
      issuesResolved = true;
      break;
    }
  }

  // Export final logs for PR generation
  observability.exportFinalLogs();
  
  if (issuesResolved) {
    console.log("\n=== Success! All critical issues resolved. ===");
  } else {
    console.log("\n=== Loop Finished. Some complex issues may require human intervention. ===");
  }
}

// Run the engine
runHealingLoop().catch(console.error);
