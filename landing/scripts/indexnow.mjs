const SITE = "https://trackora-tracker.vercel.app";
const KEY = "trackora7c9e4b2a8f1d6035";

async function submitIndexNow() {
  const sitemapRes = await fetch(`${SITE}/sitemap.xml`);
  if (!sitemapRes.ok) {
    throw new Error(`Failed to fetch sitemap.xml: HTTP ${sitemapRes.status}`);
  }
  const xml = await sitemapRes.text();
  const urlList = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1].trim());

  if (urlList.length === 0) {
    console.log("No URLs found in sitemap.xml");
    return;
  }

  console.log(`Submitting ${urlList.length} URLs to IndexNow...`, urlList);

  const response = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({
      host: new URL(SITE).host,
      key: KEY,
      keyLocation: `${SITE}/${KEY}.txt`,
      urlList,
    }),
  });

  const body = await response.text().catch(() => "");
  console.log(`IndexNow response: HTTP ${response.status} ${body}`);
  if (!response.ok && response.status !== 202) {
    process.exitCode = 1;
  }
}

submitIndexNow().catch((err) => {
  console.error("IndexNow submission failed:", err);
  process.exitCode = 1;
});
