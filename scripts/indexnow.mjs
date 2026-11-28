// Submits every URL in the live sitemap to IndexNow, which forwards it to all
// participating search engines (Bing, Yandex, Seznam, Naver, ...). Run after a
// deployment so they pick up changes without waiting for the next crawl.
//
// The key must match the file `public/<key>.txt`, which the search engines
// fetch to verify that we own the host.

const SITE = "https://bespinian.io";
const KEY = "6a4e55c08d23b243dba13f15870c5d6a";
const KEY_LOCATION = `${SITE}/${KEY}.txt`;
const ENDPOINT = "https://api.indexnow.org/indexnow";

/** @type {(url: string) => Promise<string>} */
const fetchText = async (url) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`GET ${url} failed: ${res.status}`);
  return res.text();
};

/** @type {(xml: string) => string[]} */
const locs = (xml) =>
  [...xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map(([, loc]) => loc ?? "");

// Fail early with a clear message if the key file is not (yet) served,
// instead of getting a 403 from IndexNow.
const servedKey = (await fetchText(KEY_LOCATION)).trim();
if (servedKey !== KEY) {
  throw new Error(`${KEY_LOCATION} does not contain the expected key`);
}

const sitemaps = locs(await fetchText(`${SITE}/sitemap-index.xml`));
const urlList = (await Promise.all(sitemaps.map(fetchText))).flatMap(locs);

const res = await fetch(ENDPOINT, {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({
    host: new URL(SITE).host,
    key: KEY,
    keyLocation: KEY_LOCATION,
    urlList,
  }),
});

// 200 = submitted, 202 = accepted while the key is being validated
if (res.status !== 200 && res.status !== 202) {
  throw new Error(
    `IndexNow submission failed: ${res.status} ${await res.text()}`,
  );
}

console.log(`Submitted ${urlList.length} URLs to IndexNow (${res.status})`);
