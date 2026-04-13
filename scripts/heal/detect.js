const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const IGNORE_PATH = path.join(process.cwd(), '.healignore');
const IGNORE_FLAG = fs.existsSync(IGNORE_PATH) ? `--ignore-path ${IGNORE_PATH}` : '';
const RUNNER = process.env.HEALER_USE_LOCAL_BINS === '1' ? '' : 'npx ';

function runDetect() {
  const issues = [];
  
  // ESLint
  try {
    // --no-error-on-unmatched-pattern prevents crash if no files found
    const eslintOut = execSync(`${RUNNER}eslint . --ext .js --format json ${IGNORE_FLAG} --no-error-on-unmatched-pattern`, { encoding: 'utf-8' });
    parseEslint(eslintOut, issues);
  } catch (err) {
    if (err.stdout) parseEslint(err.stdout, issues);
  }

  // HTMLHint
  try {
    // Note: htmlhint doesn't natively support full ignore path the same way, usually config-driven, but we'll try standard args 
    // Format JSON wrapper for htmlhint
    execSync(`${RUNNER}htmlhint "**/*.html" --format json`, { encoding: 'utf-8' });
  } catch (err) {
    if (err.stdout) {
      try {
        const parsed = JSON.parse(err.stdout);
        parsed.forEach(file => {
          file.messages.forEach(msg => {
            issues.push({
              tool: 'htmlhint',
              file: file.file,
              line: msg.line,
              column: msg.col,
              message: msg.message,
              severity: msg.type === 'error' ? 'critical' : 'medium'
            });
          });
        });
      } catch(e) {}
    }
  }

  return issues;
}

function parseEslint(out, issuesList) {
  try {
    const data = JSON.parse(out);
    data.forEach(file => {
      if (file.errorCount === 0 && file.warningCount === 0) return;
      file.messages.forEach(msg => {
        let severity = 'low';
        if (msg.severity === 2) severity = msg.fatal ? 'critical' : 'medium';
        
        issuesList.push({
          tool: 'eslint',
          file: file.filePath,
          line: msg.line,
          column: msg.column,
          message: msg.message,
          ruleId: msg.ruleId,
          severity: severity
        });
      });
    });
  } catch(e) {
    console.error("Detect JS parse error", e);
  }
}

function runAutofix() {
  try {
    console.log("Running Prettier & ESLint --fix fallback...");
    execSync(`${RUNNER}prettier --write . ${IGNORE_FLAG}`, { stdio: 'ignore' });
    execSync(`${RUNNER}eslint . --ext .js --fix ${IGNORE_FLAG} --no-error-on-unmatched-pattern`, { stdio: 'ignore' });
  } catch (e) {
    // Ignore autofix tool errors
  }
}

module.exports = { runDetect, runAutofix };
