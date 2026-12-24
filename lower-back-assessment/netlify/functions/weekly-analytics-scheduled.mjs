import { generateCompletedWeekSnapshot } from "../lib/weekly-analytics-store.mjs";

export default async function handler() {
  try {
    const result = await generateCompletedWeekSnapshot({ scheduledSeo: true });
    console.log("Weekly analytics snapshot stored.", {
      week_start: result.snapshot.week_start,
      week_end: result.snapshot.week_end,
      data_state: result.snapshot.data_state,
      ga4: result.snapshot.source_status.ga4,
      search_console: result.snapshot.source_status.search_console,
      seo: result.snapshot.source_periods.search_growth,
      schema_version: result.snapshot.schema_version
    });
    return new Response(null, { status: 204 });
  } catch {
    throw new Error("Weekly analytics failed. Check Google access, data sources and snapshot storage.");
  }
}

export const config = {
  schedule: "0 0 * * 1"
};
