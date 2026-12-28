// Turns data.js (what the AI copied from telo, in telo's own field names) into what the screens draw.
// The arithmetic lives here, not in the AI: units, naps, kilometre splits, wrist temperature against your own normal.
(function (root) {
	"use strict";
	const num = v => typeof v === "number" && isFinite(v) ? v : null, r1 = v => Math.round(v * 10) / 10, pad = n => String(n).padStart(2, "0");
	const shift = (day, n) => new Date(Date.parse(day + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10), gap = (a, b) => Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 864e5);

	// The watch marks kilometres and miles as segments, mixed. The kilometre chain starts at 0, each segment
	// beginning where the last one ended, at about the run's own pace. Time stopped inside one is taken out.
	function kilometres(run) {
		const metres = num(run.distance_m), secs = num(run.duration_s), out = [];
		if (!metres || !secs) return out;
		const pace = secs / metres * 1000, paused = (a, b) => (run.pauses || []).reduce((t, [at, d]) => t + Math.max(0, Math.min(b, at + d) - Math.max(a, at)), 0);
		for (let at = 0; out.length < Math.floor(metres / 1000 + .02);) {
			let best = null;
			for (const [start, d] of run.segments || []) {
				const active = d - paused(start, start + d);
				if (Math.abs(start - at) < 2 && active > pace * .62 && active < pace * 1.45 && (!best || Math.abs(active - pace) < Math.abs(best.active - pace))) best = { start, end: start + d, active };
			}
			if (!best) break;
			out.push(best); at = best.end;
		}
		return out.length >= 3 ? out : [];
	}
	function heartIn(hr, a, b) {
		const step = num(hr && hr.interval_s); if (!step) return null;
		const v = (hr.values || []).slice(Math.floor(a / step), Math.max(Math.floor(a / step) + 1, Math.round(b / step))).filter(x => num(x) != null);
		return v.length ? Math.round(v.reduce((x, y) => x + y, 0) / v.length) : null;
	}

	function readFitness(D) {
		const today = D.today || (D.generated_at || "").slice(0, 10), workout = w => ({ date: w.date, activity: w.activity, title: w.title || null, duration_min: (num(w.duration_s) || 0) / 60, distance_km: num(w.distance_m) ? w.distance_m / 1000 : null, avg_hr: num(w.avg_hr) });
		const recent = (D.workouts || []).map(workout), first = recent.length ? recent.reduce((a, w) => w.date < a ? w.date : a, recent[0].date) : today;
		// The rows of the year are the ones older than the detailed list, so a date in both counts once.
		let workouts = (D.year || []).filter(y => y[0] < first).map(([date, activity, duration_s, distance_m]) => workout({ date, activity, duration_s, distance_m })).concat(recent)
			.filter(w => w.date <= today && w.duration_min >= 1 && w.duration_min < 24 * 60).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
		// Walks fill the list of anyone who wears a watch. They only count as training for someone who trains by walking.
		const walks = workouts.filter(w => w.activity === "walking").length; if (workouts.length - walks >= Math.max(1, workouts.length * .1)) workouts = workouts.filter(w => w.activity !== "walking");

		const by = {}; for (const d of D.daily || []) by[d.date] = d;
		const from = (D.daily || []).reduce((a, d) => d.date < a ? d.date : a, today), count = Math.min(30, gap(from, today) + 1), days = Array.from({ length: count }, (_, i) => { const date = shift(today, i - count + 1), d = by[date] || {}; return { date, steps: num(d.steps), rhr: num(d.resting_heart_rate), hrv: num(d.hrv_sdnn), vo2max: num(d.vo2_max), weight_kg: num(d.body_mass), kcal: num(d.dietary_energy), protein_g: num(d.protein), carbs_g: num(d.carbohydrates), fat_g: num(d.fat_total), water_ml: num(d.water), resp_rate: num(d.respiratory_rate) }; });

		// One night per date: the longest row, so a nap never stands in for the night.
		const night = {}; for (const n of D.nights || []) { const s = n.stages || {}, min = v => Math.round((num(v) || 0) / 60), core = min(s.core) + min(s.asleep), total = min(s.deep) + core + min(s.rem);
			if (total && (!night[n.date] || total > night[n.date].total)) night[n.date] = { date: n.date, start: n.start_at, end: n.end_at, deep_min: min(s.deep), core_min: core, rem_min: min(s.rem), awake_min: min(s.awake), staged: !!(s.deep || s.rem), total, resp_avg: num(n.respiratory_rate), spo2_avg: num(n.oxygen_saturation), temp: num(n.wrist_temperature_c) }; }
		const nights = Object.values(night).sort((a, b) => a.date < b.date ? -1 : 1);
		nights.forEach((n, i) => { const before = nights.slice(Math.max(0, i - 28), i).map(x => x.temp).filter(t => t != null); if (n.temp != null && before.length >= 7) n.wrist_temp_delta = r1(n.temp - before.reduce((a, b) => a + b, 0) / before.length); });

		const H = D.heart_hours && D.heart_hours.rows && D.heart_hours.rows.length ? D.heart_hours : null, base = (D.baselines || {}), b = k => base[k] && num(base[k].mean) != null ? base[k] : undefined;
		const R = D.last_run && num(D.last_run.distance_m) && num(D.last_run.duration_s) ? D.last_run : null, km = R ? kilometres(R) : [], hrs = km.map(k => heartIn(R.hr, k.start, k.end)), zones = R && (R.zones_s || []).slice(1, 6).map(s => Math.round((num(s) || 0) / 60));
		return {
			today, name: D.name || null, verdict: D.headline ? { headline: D.headline } : null, plan_limit: D.plan_limit || null, targets: D.targets || {}, profile: D.profile, baselines: { hrv: b("hrv_sdnn"), rhr: b("resting_heart_rate") },
			history_from: D.history_from || (workouts[0] && workouts[0].date) || today, days, nights, workouts, load: (D.load || []).map(([date, atl, ctl, tsb, ratio]) => ({ date, atl, ctl, tsb, ratio })).filter(l => num(l.atl) != null && num(l.ctl) != null),
			heart_date: H && H.date, heart_hours: H ? Array.from({ length: 24 }, (_, hour) => { const r = H.rows.find(x => x[0] === hour); return r ? { hour, avg: r[1], min: r[2], max: r[3] } : { hour, avg: null, min: null, max: null }; }) : [],
			vo2_months: (D.vo2_months || []).map(m => r1(m[1])), last_run: R && { date: R.date, title: R.title || null, distance_km: R.distance_m / 1000, duration_min: R.duration_s / 60, avg_hr: num(R.avg_hr), splits: km.map(k => Math.round(k.active)), split_hr: hrs.length && hrs.every(v => v != null) ? hrs : [], zones_min: zones && zones.some(Boolean) ? zones : [], recovery_bpm: num(R.recovery_bpm) },
			meals: (D.meals || []).map(([t, name, kcal]) => [String(t).replace(/^0?(\d+):(\d\d).*$/, "$1h$2"), name, num(kcal) == null ? null : Math.round(kcal)]).filter(m => m[2] != null), race: D.race && D.race.date >= today ? D.race : null, upcoming: D.upcoming || [], records: D.records || [],
		};
	}
	root.readFitness = readFitness;
	if (root.MY_DATA) root.FITNESS = readFitness(root.MY_DATA);
})(typeof window === "undefined" ? globalThis : window);
