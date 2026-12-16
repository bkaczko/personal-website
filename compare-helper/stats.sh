#!/bin/bash
# Site usage summary from the events database. Usage: bash stats.sh [days, default 7]
# Leaves out test visits from this Mac (dev=1) and bots.
cd "${STATS_DIR:-$(dirname "$0")}" && D=${1:-7} MODE=--remote; [ -n "$STATS_LOCAL" ] && MODE=--local  # STATS_LOCAL=1 reads the wrangler dev copy
W="ts > (strftime('%s','now') - $D*86400) * 1000 AND bot = 0 AND dev = ${STATS_DEV:-0}"  # STATS_DEV=1 shows only test visits from this Mac
q() { echo "== $1"; npx --yes wrangler@4 d1 execute bkaczko-events $MODE --json --command "$2" 2>/dev/null | python3 -c 'import sys,json
r=json.load(sys.stdin)[0]["results"]
for x in r: print("  " + " | ".join(str(v) for v in x.values()))
print("  (none)") if not r else None'; }
q "Visitors and page views, last $D days" "SELECT COUNT(DISTINCT sid) visitors, SUM(type='view') views FROM events WHERE $W"
q "Pages" "SELECT page, COUNT(*) views, COUNT(DISTINCT sid) visitors FROM events WHERE $W AND type='view' GROUP BY page ORDER BY views DESC"
q "Where they came from" "SELECT COALESCE(NULLIF(json_extract(data,'$.ref'),''),'direct') source, COUNT(*) FROM events WHERE $W AND type='view' GROUP BY source ORDER BY 2 DESC LIMIT 10"
q "New vs returning visitors" "SELECT CASE WHEN n > 1 THEN 'returning' ELSE 'new' END kind, COUNT(*) visitors FROM (SELECT vid, COUNT(DISTINCT sid) n FROM events WHERE $W AND vid IS NOT NULL GROUP BY vid) GROUP BY kind"
q "Networks (company, school or ISP)" "SELECT org, COUNT(DISTINCT COALESCE(vid, sid)) visitors, COUNT(DISTINCT sid) visits FROM events WHERE $W AND org IS NOT NULL AND org != '' GROUP BY org ORDER BY visitors DESC LIMIT 20"
q "Cities" "SELECT city || ', ' || COALESCE(region, '') || ' ' || country place, COUNT(DISTINCT COALESCE(vid, sid)) visitors FROM events WHERE $W AND city IS NOT NULL AND city != '' GROUP BY place ORDER BY visitors DESC LIMIT 20"
q "Countries and devices" "SELECT country, device, COUNT(DISTINCT sid) visitors FROM events WHERE $W GROUP BY country, device ORDER BY visitors DESC LIMIT 10"
q "Time on page per visitor (reloads added together)" "SELECT page, ROUND(AVG(s)) avg_secs, MAX(s) max_secs, ROUND(AVG(d)) avg_scroll_pct FROM (SELECT sid, page, SUM(s) s, MAX(d) d FROM (SELECT sid, page, MAX(json_extract(data,'$.secs')) s, MAX(json_extract(data,'$.depth')) d FROM events WHERE $W AND type='leave' GROUP BY sid, page, json_extract(data,'$.pv')) GROUP BY sid, page) GROUP BY page"
q "Features used" "SELECT type, COUNT(*) times, COUNT(DISTINCT sid) visitors FROM events WHERE $W AND type NOT IN ('view','leave') GROUP BY type ORDER BY times DESC"
q "Who compared (username, site, matches, where from)" "SELECT datetime(ts/1000,'unixepoch') utc, json_extract(data,'$.site') site, json_extract(data,'$.user') user, COALESCE(json_extract(data,'$.common'), 'failed') common, COALESCE(org, '') || ' / ' || COALESCE(city, '') net_city FROM events WHERE $W AND type IN ('compare','compare_fail') ORDER BY ts DESC LIMIT 30"
q "Compares" "SELECT json_extract(data,'$.site') site, COUNT(*) runs, ROUND(AVG(json_extract(data,'$.common')),1) avg_in_common FROM events WHERE $W AND type='compare' GROUP BY site"
q "Sections opened" "SELECT json_extract(data,'$.section') section, COUNT(*) FROM events WHERE $W AND type='open' GROUP BY section ORDER BY 2 DESC"
q "Links clicked" "SELECT json_extract(data,'$.host') host, COUNT(*) FROM events WHERE $W AND type='link' GROUP BY host ORDER BY 2 DESC LIMIT 10"
q "Books opened" "SELECT json_extract(data,'$.title') title, COUNT(*) FROM events WHERE $W AND type='book' GROUP BY title ORDER BY 2 DESC LIMIT 10"
q "Seconds each section was on screen (per page load, average)" "SELECT e.page || ' ' || j.key section, ROUND(AVG(j.value)) avg_secs, COUNT(*) visits FROM events e, json_each(e.data,'$.sections') j WHERE $W AND e.type='leave' AND e.ts = (SELECT MAX(ts) FROM events x WHERE x.sid=e.sid AND x.page=e.page AND x.type='leave' AND json_extract(x.data,'$.pv') IS json_extract(e.data,'$.pv')) GROUP BY section ORDER BY avg_secs DESC"
