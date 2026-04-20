const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

function getCommits() {
    // Get commits with date and subject
    const output = execSync('git log --pretty=format:"%as|%s"', { encoding: 'utf-8' });
    return output.split('\n').filter(Boolean).map(line => {
        const [date, subject] = line.split('|');
        return { date, subject };
    });
}

function groupCommitsByDate(commits) {
    return commits.reduce((acc, { date, subject }) => {
        if (!acc[date]) acc[date] = [];
        acc[date].push(subject);
        return acc;
    }, {});
}

function formatChangelog(grouped) {
    let markdown = '# Changelog\n\n';
    const dates = Object.keys(grouped).sort((a, b) => b.localeCompare(a));
    
    dates.forEach(date => {
        markdown += `## ${date}\n`;
        grouped[date].forEach(subject => {
            markdown += `- ${subject}\n`;
        });
        markdown += '\n';
    });
    return markdown;
}

const commits = getCommits();
const grouped = groupCommitsByDate(commits);
const markdown = formatChangelog(grouped);

const changelogPath = path.join(process.cwd(), 'CHANGELOG.md');
fs.writeFileSync(changelogPath, markdown);
console.log(`Successfully updated CHANGELOG.md at ${changelogPath}`);
