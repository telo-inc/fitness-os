// Números de exemplo, gerados a partir da data de hoje. Não são de ninguém.
// Os seus ficam em data.js, que a sua IA escreve.
// The page speaks Portuguese to a browser in Portuguese and English to the rest; #gravar and #record fix it for filming.
window.LANG = /gravar/.test(location.hash) ? "pt" : /record/.test(location.hash) ? "en" : /^pt/i.test(navigator.language) ? "pt" : "en";
window.EXEMPLO = (() => {
	const EN = window.LANG === "en", tr = (pt, en) => EN ? en : pt;
	let seed = 20270101;
	const rnd = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296, around = (m, s) => m + (rnd() - .5) * 2 * s, pad = n => String(n).padStart(2, "0");
	const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, now = new Date(), ago = n => new Date(now.getFullYear(), now.getMonth(), now.getDate() - n);
	const TITLE = { running: [tr("Rodagem leve", "Easy run"), tr("Tiros de 800 m", "800 m repeats"), tr("Longão", "Long run")], strength: [tr("Força", "Strength")], swimming: [tr("Natação", "Swim")], cycling: [tr("Pedal", "Ride")] };
	// A week: Sunday long run, Monday off, Tuesday easy, Wednesday strength, Thursday intervals, Friday swim, Saturday ride.
	const plan = [["running", 96, 2, 5.45], null, ["running", 48, 0, 5.6], ["strength", 52, 0], ["running", 56, 1, 5.05], ["swimming", 42, 0], ["cycling", 88, 0]];
	const workouts = [], load = []; let ctl = 26, atl = 26;
	for (let i = 364; i >= 0; i--) {
		const d = ago(i), date = iso(d), p = plan[d.getDay()], season = .62 + .38 * Math.min(1, (364 - i) / 300) + .08 * Math.sin(i / 23), off = i > 200 && i < 214; let day = 0;
		if (p && i > 0 && !off && (i < 15 || rnd() < .86)) {
			const min = Math.round(around(p[1], 6) * season), hr = Math.round(around(p[0] === "running" ? 146 + p[2] * 5 : p[0] === "cycling" ? 134 : p[0] === "swimming" ? 138 : 112, 4));
			day = min * (p[0] === "strength" ? .7 : 1);
			workouts.push({ date, activity: p[0], title: TITLE[p[0]][p[2]], duration_min: min, distance_km: p[0] === "running" ? +(min / p[3]).toFixed(1) : p[0] === "cycling" ? +(min * .47).toFixed(1) : p[0] === "swimming" ? +(min * .037).toFixed(2) : null, avg_hr: hr });
		}
		ctl += (day - ctl) / 42; atl += (day - atl) / 7; load.push({ date, ctl: +ctl.toFixed(1), atl: +atl.toFixed(1), tsb: +(ctl - atl).toFixed(1), ratio: +(atl / ctl).toFixed(2) });
	}
	const days = [], nights = [];
	for (let i = 29; i >= 0; i--) {
		const d = ago(i), last = !i, date = iso(d), t = x => `${iso(x)}T${pad(x.getHours())}:${pad(x.getMinutes())}:00`, long = d.getDay() === 1;
		days.push({ date, rhr: last ? 51 : Math.round(around(long ? 54 : 52.3, 1.4)), hrv: last ? 66 : Math.round(around(long ? 54 : 62, 5)), vo2max: 47.1, weight_kg: +(71.9 - (29 - i) * .017 + around(0, .25)).toFixed(1), steps: last ? 3120 : Math.round(around(11200, 2900)), kcal: last ? 1640 : Math.round(around(2380, 210)), protein_g: last ? 96 : Math.round(around(132, 16)), carbs_g: last ? 208 : Math.round(around(290, 34)), fat_g: last ? 47 : Math.round(around(74, 10)), water_ml: last ? 1400 : 2400 });
		const total = last ? 462 : Math.round(around(446, 36)), deep = last ? 74 : Math.round(around(66, 12)), rem = last ? 108 : Math.round(around(101, 15)), awake = Math.round(around(12, 5)), bed = new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1, 22, last ? 48 : Math.round(around(52, 34)));
		nights.push({ date, start: t(bed), end: t(new Date(bed.getTime() + (total + awake) * 6e4)), deep_min: deep, rem_min: rem, core_min: total - deep - rem, awake_min: awake, resp_avg: last ? 14.2 : 14.5, spo2_avg: .97, wrist_temp_delta: last ? .1 : .2 });
	}
	const curve = [51, 50, 49, 48, 49, 54, 118, 131, 82, 71, 68, 70, 74, 76, 71, 69, 72, 75, 79, 74, 70, 66, 61, 55];
	const run = workouts.filter(w => w.activity === "running" && w.title === TITLE.running[2]).at(-1), km = Math.floor(run.distance_km), pace = run.duration_min * 60 / run.distance_km;
	const splits = Array.from({ length: km }, (_, i) => Math.round(pace + 9 - i * 1.1 + around(0, 7))), split_hr = splits.map((_, i) => Math.round(138 + 17 * (1 - Math.exp(-i / 4)) + i * .35 + around(0, 1.6)));
	const upcoming = []; for (let i = 0; i < 35; i++) { const d = ago(-i), p = i ? plan[d.getDay()] : ["running", 50, 1]; if (p) upcoming.push({ date: iso(d), activity: p[0], title: TITLE[p[0]][p[2]], duration_min: p[1] }); }
	const race = new Date(2027, 3, 4) > now ? "2027-04-04" : iso(ago(-97));
	return {
		today: iso(now), name: null, verdict: { headline: tr("Hoje é dia de forçar.", "Push today.") }, targets: { sleep_h: 7.5, kcal: 2400, protein_g: 135, carbs_g: 300, fat_g: 75, water_ml: 2500, steps: 10000 },
		baselines: { hrv: { mean: 61, sd: 6 }, rhr: { mean: 52.5, sd: 1.6 } }, days, nights, workouts, load, heart_hours: curve.map((v, h) => ({ hour: h, avg: v, min: v - 6, max: v + (v > 100 ? 24 : 13) })),
		vo2_months: [43.6, 43.9, 44.1, 44.6, 44.8, 45.3, 45.1, 45.6, 46.0, 46.3, 46.8, 47.1], profile: { age: 34, sex: "male" },
		last_run: { ...run, splits, split_hr, zones_min: [8, .52, .3, .06, .02].map((z, i) => Math.round(run.duration_min * (i ? z : .1))), recovery_bpm: 31 },
		meals: EN ? [["7:10", "Toast, eggs and coffee", 520], ["10:05", "Banana and yogurt", 260], ["12:40", "Rice, chicken and salad", 860]] : [["7h10", "Pão, ovos e café", 520], ["10h05", "Banana e iogurte", 260], ["12h40", "Arroz, feijão, frango e salada", 860]],
		race: { name: tr("Maratona de São Paulo", "Spring marathon"), date: race, target: "3:45:00", pace: "5:20", phases: [["Base", 28], [tr("Construção", "Build"), 35], [tr("Pico", "Peak"), 20], [tr("Polimento", "Taper"), 14]] }, upcoming,
		records: [["5 km", "23:41"], ["10 km", "49:20"], ["21 km", "1:49:05"]]
	};
})();
