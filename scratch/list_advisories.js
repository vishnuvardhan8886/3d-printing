const { execSync } = require('child_process');
try {
  execSync('npm audit --json');
  console.log('No vulnerabilities found.');
} catch (e) {
  const audit = JSON.parse(e.stdout.toString());
  const nextInfo = audit.vulnerabilities.next;
  if (!nextInfo) {
    console.log('No next vulnerabilities.');
    process.exit(0);
  }
  const nextAdvisories = nextInfo.via.filter(v => typeof v === 'object');
  console.log('Total next advisories in registry:', nextAdvisories.length);
  for (const adv of nextAdvisories) {
    console.log(adv.url + ' | Severity: ' + adv.severity + ' | Title: ' + adv.title);
  }
}
