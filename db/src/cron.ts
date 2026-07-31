import { refreshKlineViews } from "./refreshViews";

async function refreshViews() {
  await refreshKlineViews();
  console.log("Materialized views refreshed");
}

refreshViews().catch(console.error);

setInterval(() => {
  refreshViews().catch(console.error);
}, 1000 * 10);
