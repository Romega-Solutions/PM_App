// PR #30 + profile-photo-ingest: LOCAL proof of the profile photo upload limit (20 per hour, 40 per day),
// counted once per upload. Runs against a local Supabase stack only (refuses any other URL).
// Needs: API_URL, ANON_KEY, SERVICE_ROLE_KEY (from `supabase status -o env`, local demo keys),
// DB_CONTAINER (for example supabase_db_pm46), FIXTURES_DIR with gps.jpg (make-fixtures.cjs).
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";

const require = createRequire(new URL("../../../package.json", import.meta.url));
const { createClient } = require("@supabase/supabase-js");

const URL_ = process.env.API_URL;
const ANON = process.env.ANON_KEY;
const SERVICE = process.env.SERVICE_ROLE_KEY;
const DB = process.env.DB_CONTAINER;
if (!URL_ || !ANON || !SERVICE || !DB) throw new Error("API_URL / ANON_KEY / SERVICE_ROLE_KEY / DB_CONTAINER missing");
if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(URL_)) throw new Error("Refusing: not a local stack");

const fixtures = process.env.FIXTURES_DIR || path.resolve("tmp-photo-fixtures");
const photo = fs.readFileSync(path.join(fixtures, "gps.jpg"));
const admin = createClient(URL_, SERVICE, { auth: { persistSession: false } });
const results = [];
const log = (step, ok, detail) => {
  results.push({ step, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${step}${detail ? `  -- ${detail}` : ""}`);
};

const sql = (query) =>
  execFileSync("docker", ["exec", "-i", DB, "psql", "-U", "postgres", "-d", "postgres", "-At", "-v", "ON_ERROR_STOP=1"], {
    input: query,
    encoding: "utf8",
  }).trim();

async function member(label) {
  const email = `pm46-rl-${label}-${Date.now()}@example.invalid`;
  const password = `Local-${label}-${Math.random().toString(36).slice(2)}!9A`;
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) throw error;
  const client = createClient(URL_, ANON, { auth: { persistSession: false } });
  const { error: signInError } = await client.auth.signInWithPassword({ email, password });
  if (signInError) throw signInError;
  const { data: session } = await client.auth.getSession();
  return { id: data.user.id, client, token: session.session.access_token };
}

async function ingest(m) {
  const res = await fetch(`${URL_}/functions/v1/profile-photo-ingest`, {
    method: "POST",
    headers: { Authorization: `Bearer ${m.token}`, apikey: ANON, "Content-Type": "image/jpeg" },
    body: photo,
  });
  return { status: res.status, retryAfter: res.headers.get("retry-after"), body: await res.json().catch(() => null) };
}

async function ingestMany(m, n) {
  const statuses = [];
  for (let i = 0; i < n; i += 1) statuses.push((await ingest(m)).status);
  return statuses;
}

const events = (id) =>
  Number(sql(`select count(*) from public.rate_limit_events where user_id = '${id}' and action = 'storage_upload:profile-photos';`));
const objects = (id) =>
  sql(`select count(*) || ' rows, owner_id null: ' || count(*) filter (where owner_id is null) from storage.objects where bucket_id = 'profile-photos' and name like '${id}/%';`);

// 0. Rules in place (PR #30).
const rules = sql(`select string_agg(window_seconds || 's/' || max_count, ', ' order by window_seconds) from public.rate_limit_rules where action = 'storage_upload:profile-photos' and enabled;`);
log("PR #30 rules for storage_upload:profile-photos", rules === "3600s/20, 86400s/40", rules);
const trigger = sql(`select count(*) from pg_trigger where tgname = 'rate_limit_storage_upload' and not tgisinternal;`);
log("PR #30 AFTER INSERT trigger rate_limit_storage_upload present", trigger === "1", trigger);

// 1. Hourly limit: 20 allowed, 21st blocked. One event per upload.
const hourly = await member("hour");
const first20 = await ingestMany(hourly, 20);
log("hourly: uploads 1-20 accepted", first20.every((s) => s === 200), first20.join(","));
const blocked21 = await ingest(hourly);
log(
  "hourly: upload 21 blocked (429, 1-hour rule)",
  blocked21.status === 429 && Number(blocked21.retryAfter) > 0,
  `${blocked21.status} Retry-After=${blocked21.retryAfter} ${JSON.stringify(blocked21.body)}`,
);
const claimHour = sql(`select public.claim_profile_photo_ingest('${hourly.id}')::text;`);
log("hourly: claim result names the 1-hour rule", /"limit": 20/.test(claimHour) && /"window_seconds": 3600/.test(claimHour), claimHour);
const hourlyEvents = events(hourly.id);
log("hourly: counted once per upload (20 events for 20 stored photos)", hourlyEvents === 20, `events=${hourlyEvents}; objects: ${objects(hourly.id)}`);

// 2. Deleting a photo does not free the quota.
const { data: listed } = await admin.storage.from("profile-photos").list(hourly.id);
const del = await hourly.client.storage.from("profile-photos").remove([`${hourly.id}/${listed[0].name}`]);
const afterDelete = await ingest(hourly);
log("hourly: after deleting a photo, upload is still blocked", !del.error && afterDelete.status === 429, `delete=${del.error?.message ?? "ok"} then ${afterDelete.status}`);

// 3. Daily limit: 30 uploads from 2 hours ago (outside the hour, inside the day) + 10 now = 40; the next one is
//    blocked by the 1-day rule while the 1-hour rule (10 of 20) still has room.
const daily = await member("day");
sql(`insert into public.rate_limit_events (user_id, action, created_at)
     select '${daily.id}', 'storage_upload:profile-photos', now() - interval '2 hours' + (g * interval '1 second')
     from generate_series(1, 30) g;`);
const next10 = await ingestMany(daily, 10);
log("daily: with 30 uploads earlier today, uploads 31-40 accepted", next10.every((s) => s === 200), next10.join(","));
const blocked41 = await ingest(daily);
log(
  "daily: upload 41 blocked (429, 1-day rule; only 10 in the last hour)",
  blocked41.status === 429 && Number(blocked41.retryAfter) > 3600,
  `${blocked41.status} Retry-After=${blocked41.retryAfter} ${JSON.stringify(blocked41.body)}`,
);
const claimDay = sql(`select public.claim_profile_photo_ingest('${daily.id}')::text;`);
log("daily: claim result names the 1-day rule", /"limit": 40/.test(claimDay) && /"window_seconds": 86400/.test(claimDay), claimDay);
const dailyEvents = events(daily.id);
log("daily: 40 events (30 earlier + 10 now), nothing double counted", dailyEvents === 40, `events=${dailyEvents}; objects: ${objects(daily.id)}`);

// 4. The function is still the only writer: direct member upload is refused.
const direct = await daily.client.storage
  .from("profile-photos")
  .upload(`${daily.id}/1781049600000-aaaaaaaa-2222-4222-8222-222222222222.jpg`, photo, { contentType: "image/jpeg" });
log("direct member upload to profile-photos still blocked", Boolean(direct.error), direct.error?.message);

// 5. Members cannot call the claim (service role only).
const memberClaim = await daily.client.rpc("claim_profile_photo_ingest", { p_user_id: daily.id });
log("member cannot call claim_profile_photo_ingest", Boolean(memberClaim.error), memberClaim.error?.message);

fs.writeFileSync(path.join(fixtures, "rate-limit-results.json"), JSON.stringify({ ranAt: new Date().toISOString(), results }, null, 2));
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);
