const fs = require("fs");
const path = require("path");
const { collectAvailableLiveReport } = require("./weekly-analytics-sources");

async function main() {
  const target = path.resolve(__dirname, "../reports/search-growth-report.json");
  fs.mkdirSync(path.dirname(target), { recursive: true });
  const publicAudit = process.env.GITHUB_ACTIONS === "true";
  if (publicAudit && !process.env.GOOGLE_SERVICE_ACCOUNT_JSON_BASE64) {
    // Public audit artifacts must never include private query, landing or diagnosis data.
    const status = { state: "not_collected_here", collector: "weekly-analytics-scheduled",
      verification: "Check GA4, Search Console and the saved SEO period in the authenticated admin dashboard." };
    fs.writeFileSync(target, JSON.stringify(status, null, 2) + "\n");
    console.log("::notice::SEO collection runs privately on Netlify. This public audit does not verify its success.");
    return;
  }
  const report = await collectAvailableLiveReport({ weekCount: 3 });
  fs.writeFileSync(target, JSON.stringify(publicAudit ? { generated_at: report.generated_at,
    ga4: report.source_audit.sources.ga4?.state, search_console: report.source_audit.sources.search_console?.state,
    state: report.growth_opportunities.state } : report, null, 2) + "\n");
  console.log(JSON.stringify({ generated_at: report.generated_at, state: report.growth_opportunities.state }));
  if (["ga4", "search_console"].some(key => report.source_audit.sources[key]?.state !== "real"))
    console.error("Search growth data is incomplete. Missing values are not zero.");
}
if (require.main === module)
  main().catch(() => {
    console.error("Search growth report failed. Provider details suppressed.");
    process.exitCode = 1;
  });
module.exports = { main };
