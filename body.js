// The body: a figure described by a distance field, sampled into points of light, posed by a small
// skeleton and drawn with WebGL2. No library, no model file. os.js tells it which scene to play.
"use strict";
window.createBody = function (canvas, year = []) {
	const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance", preserveDrawingBuffer: false });
	if (!gl) return null;
	const { sin, cos, PI, min, max, sqrt, abs, exp, hypot, floor } = Math, D2R = PI / 180;
	const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t;
	const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
	let seed = 7; const rnd = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;

	// ---- The figure, in metres. y is up, z is forward, x is the figure's left. Arms rest at 45 degrees,
	// legs slightly apart, so no two parts melt into each other; the poses bring them back.
	const A = 45 * D2R, ax = sin(A), ay = -cos(A), SH = [.182, 1.425, -.012];
	const arm = (t, x = 0, z = 0) => [SH[0] + ax * t - ay * x, SH[1] + ay * t + ax * x, SH[2] + z];  // t down the arm, x outwards
	const HIP = [.092, .93, 0], lx = .10, ly = -.995;
	const leg = (t, x = 0, z = 0) => [HIP[0] + lx * t + x, HIP[1] + ly * t, HIP[2] + z];
	const E = (c, r, k) => ({ c, r, k }), C = (a, b, ra, rb, k) => ({ a, b, ra, rb, k });
	const TORSO = [
		E([0, 1.30, -.005], [.142, .195, .098], .03), E([0, 1.12, .004], [.132, .18, .086], .08), E([0, .965, -.004], [.140, .105, .096], .06),
		E([.07, 1.352, .070], [.080, .056, .036], .025), E([.108, 1.275, -.045], [.052, .125, .058], .06),
		E([.072, .915, -.062], [.076, .082, .066], .03), C([.02, 1.515, -.03], [.150, 1.448, -.022], .040, .038, .035),
		E([.034, 1.18, .078], [.034, .036, .014], .012), E([.034, 1.105, .080], [.034, .036, .013], .012), E([.034, 1.03, .074], [.034, .036, .013], .012),
		C([0, 1.46, -.018], [0, 1.60, .004], .054, .050, .03),
		E([0, 1.692, .004], [.074, .098, .092], .03), E([0, 1.622, .036], [.050, .052, .050], .035), E([0, 1.655, .096], [.011, .02, .012], .014), E([.075, 1.665, -.004], [.008, .026, .016], .008)
	];
	const ARM = [
		E(arm(.03, .004), [.064, .062, .064], .03), C(arm(.03), arm(.29), .045, .034, .03), C(arm(.10, -.002, .022), arm(.21, 0, .022), .030, .028, .02), C(arm(.09, 0, -.022), arm(.22, 0, -.018), .030, .024, .02),
		C(arm(.29), arm(.54), .036, .023, .02), C(arm(.33, .006, .006), arm(.40, .004, .006), .036, .031, .025),
		C(arm(.56), arm(.625), .027, .033, .02), C(arm(.635, .002, .016), arm(.735, .002, .022), .017, .012, .014), C(arm(.635, .002, -.012), arm(.735, .002, -.004), .017, .012, .014), C(arm(.575, 0, .026), arm(.650, 0, .052), .014, .011, .012)
	];
	const LEG = [
		C(leg(-.02), leg(.42), .083, .050, .03), E(leg(.19, .006, .026), [.066, .17, .056], .03), E(leg(.20, 0, -.030), [.056, .16, .046], .03), E(leg(.435, 0, .018), [.043, .046, .040], .02),
		C(leg(.43), leg(.84), .048, .030, .02), E(leg(.565, .004, -.026), [.049, .115, .044], .02),
		C(leg(.875, 0, -.030), leg(.895, .008, .06), .035, .031, .02), C(leg(.895, .008, .06), leg(.905, .012, .15), .031, .022, .02)
	];
	const prim = (p, x, y, z) => {
		if (p.r) { // ellipsoid
			const dx = x - p.c[0], dy = y - p.c[1], dz = z - p.c[2], [a, b, c] = p.r;
			const k0 = sqrt((dx / a) ** 2 + (dy / b) ** 2 + (dz / c) ** 2), k1 = sqrt((dx / a / a) ** 2 + (dy / b / b) ** 2 + (dz / c / c) ** 2);
			return k1 < 1e-9 ? -min(a, b, c) : k0 * (k0 - 1) / k1;
		}
		const bx = p.b[0] - p.a[0], by = p.b[1] - p.a[1], bz = p.b[2] - p.a[2], qx = x - p.a[0], qy = y - p.a[1], qz = z - p.a[2];
		const h = clamp((qx * bx + qy * by + qz * bz) / (bx * bx + by * by + bz * bz));
		return hypot(qx - bx * h, qy - by * h, qz - bz * h) - mix(p.ra, p.rb, h);
	};
	const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; };
	const group = (list, x, y, z) => { let d = 9; for (const p of list) { d = d > 8 ? prim(p, x, y, z) : smin(d, prim(p, x, y, z), p.k); } return d; };
	const field = (x, y, z) => { x = abs(x); // the figure is symmetric
		const t = y > .78 ? group(TORSO, x, y, z) : 9, a = y > .8 && x > .1 ? group(ARM, x, y, z) : 9, l = y < 1.06 ? group(LEG, x, y, z) : 9;
		return smin(smin(t, a, .035), l, .035); };

	// ---- Skeleton. Rest joints and parents; two bones per point, blended across the joint.
	const J = [[0, .98, 0], [0, 1.10, 0], [0, 1.52, -.01], SH, arm(.295), HIP, leg(.43), leg(.87, 0, -.02)];
	const flip = p => [-p[0], p[1], p[2]];
	const joints = [J[0], J[1], J[2], J[3], J[4], flip(J[3]), flip(J[4]), J[5], J[6], J[7], flip(J[5]), flip(J[6]), flip(J[7])], parent = [-1, 0, 1, 1, 3, 1, 5, 0, 7, 8, 0, 10, 11];
	function weigh(x, y, z) {
		const s = 0, X = x, dA = y > .8 && X > .1 ? group(ARM, X, y, z) : 9, dT = y > .78 ? group(TORSO, X, y, z) : 9, dL = y < 1.06 ? group(LEG, X, y, z) : 9;
		const ta = (X - SH[0]) * ax + (y - SH[1]) * ay, tl = (X - HIP[0]) * lx + (y - HIP[1]) * ly, UA = 3 + 2 * s, TH = 7 + 3 * s;
		if (dA < dT + .012 && dA < dL) { const e = smooth(.255, .335, ta); if (ta > .2) return [UA, UA + 1, e]; return [1, UA, smooth(-.055, .06, ta)]; }
		if (dL < dT && y < .98) { if (tl > .65) return [TH + 1, TH + 2, smooth(.84, .90, tl)]; if (tl > .25) return [TH, TH + 1, smooth(.37, .49, tl)]; return [0, TH, smooth(-.06, .11, tl)]; }
		if (y > 1.46) return [1, 2, smooth(1.49, 1.58, y)];
		return [0, 1, smooth(1.0, 1.2, y)];
	}

	// ---- Sampling. Points sit on thin slices, like a scan, with some loose ones to soften it.
	const N = 92000, HEART = 9000, FLOOR = 150, DAY = 64, YEAR = year.length * DAY, total = N + HEART + FLOOR * FLOOR + YEAR;
	const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), skin = new Float32Array(total * 3), rand = new Float32Array(total * 4), kind = new Float32Array(total * 2);
	{
		const e = .0015, n = [0, 0, 0], cell = .04, cells = [], S = .0112;
		const grad = (x, y, z) => { const a = field(x + e, y - e, z - e), b = field(x - e, y - e, z + e), c = field(x - e, y + e, z - e), d = field(x + e, y + e, z + e); n[0] = a - b - c + d; n[1] = -a - b + c + d; n[2] = -a + b - c + d; const l = hypot(...n) || 1; n[0] /= l; n[1] /= l; n[2] /= l; return (a + b + c + d) / 4; };
		// Only cells the surface crosses are worth sampling.
		for (let x = 0; x < .8; x += cell) for (let y = -.04; y < 1.86; y += cell) for (let z = -.2; z < .24; z += cell) if (abs(field(x + cell / 2, y + cell / 2, z + cell / 2)) < cell * .9) cells.push([x, y, z]);
		// The figure is symmetric: sample one half and mirror it.
		for (let i = 0; i < N;) {
			const q = cells[floor(rnd() * cells.length)]; let x = q[0] + rnd() * cell, y = q[1] + rnd() * cell, z = q[2] + rnd() * cell;
			if (abs(field(x, y, z)) > .012) continue;
			const limb = x > .2 && y > .85, along = () => (x - SH[0]) * ax + (y - SH[1]) * ay, ta = along(), ys = Math.round(y / S) * S, loose = rnd() < .12;
			for (let k = 0; k < 2; k++) {
				const d = grad(x, y, z); x -= n[0] * d; y -= n[1] * d; z -= n[2] * d;
				if (loose) continue;
				if (limb) { const f = Math.round(ta / S) * S - along(); x += ax * f; y += ay * f; } else y = ys;
			}
			if (x < 0 || abs(field(x, y, z)) > .003) continue;
			const w = weigh(x, y, z), part = y < .93 && x < .33 ? 1 : x > .2 ? 2 : y > 1.52 ? 3 : 0, other = v => v >= 3 && v <= 4 ? v + 2 : v >= 7 ? v + 3 : v;
			for (const m of [1, -1]) {
				pos.set([x * m, y, z], i * 3); nor.set([n[0] * m, n[1], n[2]], i * 3); skin.set(m > 0 ? w : [other(w[0]), other(w[1]), w[2]], i * 3);
				rand.set([rnd(), rnd(), rnd(), rnd()], i * 4); kind.set([0, part], i * 2); i++;
			}
		}
		// The heart: the classic implicit heart, squashed and tilted the way it sits, plus the great vessels.
		const hf = (x, y, z) => (x * x + 2.25 * z * z + y * y - 1) ** 3 - x * x * y * y * y - .1125 * z * z * y * y * y;
		for (let k = 0; k < HEART;) {
			let x = rnd() * 2.6 - 1.3, y = rnd() * 2.6 - 1.2, z = rnd() * 1.6 - .8; const f = hf(x, y, z);
			const h = .01, gx = (hf(x + h, y, z) - f) / h, gy = (hf(x, y + h, z) - f) / h, gz = (hf(x, y, z + h) - f) / h, g = hypot(gx, gy, gz) || 1;
			const inside = f < 0 && rnd() < .05; if (!inside && abs(f) / g > .02) continue;
			const s = .047, r = -.38, c = cos(r), si = sin(r); const X = x * s, Y = y * s * 1.12, j = N + k;
			pos.set([X * c - Y * si + .022, X * si + Y * c + 1.315, z * s + .02], j * 3); nor.set([gx / g * c - gy / g * si, gx / g * si + gy / g * c, gz / g], j * 3);
			skin.set([1, 1, 0], j * 3); rand.set([rnd(), rnd(), rnd(), rnd()], j * 4); kind.set([1, 0], j * 2); k++;
		}
		for (let k = 0; k < FLOOR * FLOOR; k++) { // the floor, in rings so a beat can travel through it
			const j = N + HEART + k, a = k * 2.399963, r = sqrt((k + .5) / (FLOOR * FLOOR)) * 3.4;
			pos.set([cos(a) * r, 0, sin(a) * r], j * 3); nor.set([0, 1, 0], j * 3); rand.set([rnd(), rnd(), rnd(), rnd()], j * 4); kind.set([2, 0], j * 2);
		}
		year.forEach((v, d) => { for (let k = 0; k < DAY; k++) { // one column of light per day of the year
			const j = N + HEART + FLOOR * FLOOR + d * DAY + k; pos.set([d / year.length, k / (DAY - 1), v], j * 3); nor.set([0, 1, 0], j * 3); rand.set([rnd(), rnd(), rnd(), rnd()], j * 4); kind.set([3, 0], j * 2); } });
	}

	// ---- Small matrix kit (column major).
	const I = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
	const mul = (a, b) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
	const T = (x, y, z) => { const m = I(); m[12] = x; m[13] = y; m[14] = z; return m; };
	const RX = a => { const m = I(), c = cos(a), s = sin(a); m[5] = c; m[6] = s; m[9] = -s; m[10] = c; return m; };
	const RY = a => { const m = I(), c = cos(a), s = sin(a); m[0] = c; m[2] = -s; m[8] = s; m[10] = c; return m; };
	const RZ = a => { const m = I(), c = cos(a), s = sin(a); m[0] = c; m[1] = s; m[4] = -s; m[5] = c; return m; };
	const at = (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14], m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]];

	// ---- Poses. Angles in degrees per joint: [flex (x), twist (y), side (z)], plus the root.
	// Limb flexion is negative x for "forward" in this frame.
	const zero = () => ({ root: [0, 0, 0, 0, 0, 0], a: Array.from({ length: 13 }, () => [0, 0, 0]) });
	const stand = t => { const p = zero(), s = sin(t * .5) * 1.2;
		p.a[3] = [2, 0, -33 + s * .4]; p.a[5] = [2, 0, 33 - s * .4]; p.a[4] = [-14, 0, -4]; p.a[6] = [-14, 0, 4];
		p.a[7] = [0, 6, -1]; p.a[10] = [0, -6, 1]; p.a[2] = [2 + s, s * 2, 0]; p.a[1] = [-1, 0, 0]; return p; };
	const run = t => { const p = zero(), f = t * 2 * PI * .92; // about 1.3x slower than real, so the stride can be read
		const side = (o, hip, knee, foot, sh, el, m) => { const q = f + o, h = 14 + 37 * cos(q), kn = 18 + 92 * max(0, sin(q + PI + .55)) ** 1.4 + 14 * max(0, cos(q)) ;
			p.a[hip] = [-h, 0, -3 * m]; p.a[knee] = [kn, 0, 0]; p.a[foot] = [h > 25 ? -8 : 14 * max(0, -cos(q)) + 6, 0, 0];
			const w = cos(q + PI); p.a[sh] = [6 - 36 * w, 0, -37 * m]; p.a[el] = [-88 - 14 * w, 0, -10 * m]; };
		side(0, 7, 8, 9, 3, 4, 1); side(PI, 10, 11, 12, 5, 6, -1);
		p.a[0] = [0, 7 * cos(f), 0]; p.a[1] = [9, -15 * cos(f), 0]; p.a[2] = [-7, 8 * cos(f), 0];
		p.root = [0, .015 + .032 * cos(2 * f + .5), 0, 5, 0, 0]; return p; };
	const lie = t => { const p = zero(); p.root = [0, -.52, 0, -90, 0, 0];
		p.a[3] = [0, 0, -30]; p.a[5] = [0, 0, 30]; p.a[4] = [-5, 0, 4]; p.a[6] = [-5, 0, -4]; p.a[7] = [-5, 10, 2]; p.a[10] = [-5, -10, -2]; p.a[8] = [9, 0, 0]; p.a[11] = [9, 0, 0]; p.a[9] = [28, 0, 0]; p.a[12] = [28, 0, 0]; p.a[2] = [-4, 0, 0];
		p.root[1] += sin(t * .55) * .012; return p; };
	const blend = (p, q, t) => ({ root: p.root.map((v, i) => mix(v, q.root[i], t)), a: p.a.map((v, i) => v.map((w, k) => mix(w, q.a[i][k], t))) });
	function bones(p) {
		const w = [], out = new Float32Array(16 * 13), r = p.root, piv = .98;
		const root = mul(T(r[0], r[1] + (piv - 0) * (1 - smooth(0, 90, abs(r[3])) * .0), r[2]), mul(RX(r[3] * D2R), mul(RY(r[4] * D2R), T(0, -piv, 0))));
		for (let i = 0; i < 13; i++) {
			const j = joints[i], [x, y, z] = p.a[i], m = i === 3 || i === 4 ? 1 : -1;
			// Shoulders drop first and swing after; elbows bend around the arm's own axis, which rests at 45 degrees.
			const turnBy = i === 3 || i === 5 ? mul(RX(x * D2R), RZ(z * D2R)) : i === 4 || i === 6 ? mul(RZ(m * A), mul(RX(x * D2R), RZ(-m * A + z * D2R))) : mul(RZ(z * D2R), mul(RX(x * D2R), RY(y * D2R)));
			const loc = mul(T(...j), mul(turnBy, T(-j[0], -j[1], -j[2])));
			w[i] = mul(parent[i] < 0 ? root : w[parent[i]], loc); out.set(w[i], i * 16);
		}
		return { out, w };
	}

	// ---- Scenes: the pose, where the camera stands and how the figure is lit.
	const warm = { body: [.93, .84, .72], rim: [1, .55, .28] }, scene = o => ({ pose: stand, form: 1, alpha: 1, heart: 1, beat: 1, run: 0, lie: 0, fill: 0, year: 0, sway: 0, ...warm, ...o });
	const SCENES = {
		prompt: scene({ cam: [0, 4, 4.6, .92], form: 0, body: [.55, .62, .80], rim: [1, .72, .45], heart: 0 }),
		opening: scene({ pose: run, cam: [38, 3, 4.3, .80], body: [1, .80, .42], rim: [1, .46, .10], heart: 1.2, beat: 2.6, run: 1 }), // #record: the figure is already running behind the request
		hoje: scene({ cam: [-14, 3, 4.35, .915], sway: 1 }),
		treino: scene({ pose: run, cam: [66, 3, 4.75, .84], body: [1, .80, .42], rim: [1, .46, .10], heart: .8, beat: 2.6, run: 1 }),
		analise: scene({ pose: run, cam: [152, 7, 4.75, .84], body: [.45, .92, .86], rim: [.20, .78, 1], heart: .8, beat: 2.6, run: 1 }),
		coracao: scene({ cam: [14, 2, 1.75, 1.31], body: [.62, .22, .18], rim: [1, .34, .22], alpha: .42, heart: 2.2 }),
		sono: scene({ pose: lie, cam: [74, 11, 4.0, .27], body: [.50, .60, 1], rim: [.62, .50, 1], heart: .7, beat: .8, lie: 1 }),
		comida: scene({ cam: [-10, 3, 4.35, .915], body: [.72, .95, .45], rim: [.55, .95, .30], heart: .5, fill: 1, sway: 1 }),
		prova: scene({ pose: run, cam: [20, 5, 4.75, .84], body: [1, .66, .74], rim: [1, .30, .48], heart: .8, beat: 2.6, run: 1 }),
		ano: scene({ cam: [-22, 27, 7.6, .62], heart: .8, year: 1, sway: 2.4 }),
		fim: scene({ cam: [14, 3, 5.4, 1.22], sway: 1 })
	};

	// ---- Programs.
	const program = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, "#version 300 es\nprecision highp float;\n" + s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); }
		["pos", "nor", "skin", "rand", "kind"].forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
		const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n.replace("[0]", "")] = gl.getUniformLocation(p, n); } return { p, u }; };
	const points = program(`
		in vec3 pos, nor, skin; in vec4 rand; in vec2 kind;
		uniform mat4 bone[13], view, proj; uniform vec3 eye, cBody, cRim; uniform float time, form, stir, alpha, heart, beat, wave, breath, px, run, lie, legs, arms, fill, level, year;
		out vec4 col;
		vec3 flow(vec3 p, float t) { return vec3(sin(p.y * 3.1 + t) + sin(p.z * 5.3 - t * .7), sin(p.z * 2.7 + t * .8) + sin(p.x * 4.9 + t), sin(p.x * 3.3 - t * .9) + sin(p.y * 4.7 + t * .6)); }
		void main() {
			vec3 p = pos, n = nor, c; float a = 1., size = 1.;
			if (kind.x < 1.5) {
				float chest = smoothstep(.30, .0, distance(pos, vec3(0., 1.27, .03)));
				if (kind.x < .5) p += n * chest * breath * .014 + vec3(0., 0., 1.) * chest * breath * .006;
				else p = vec3(.022, 1.315, .02) + (p - vec3(.022, 1.315, .02)) * (1. + beat * .16);
				mat4 m = bone[int(skin.x)] * (1. - skin.z) + bone[int(skin.y)] * skin.z;
				p = (m * vec4(p, 1.)).xyz; n = normalize(mat3(m) * n);
			}
			if (kind.x < .5) {
				// Loose points: a slow cloud around the figure while it has not formed, a shiver between scenes.
				float ang = rand.x * 6.2832 + time * (.10 + rand.y * .16), rad = .55 + 1.75 * sqrt(rand.z);
				vec3 cloud = vec3(cos(ang) * rad * 1.35, .92 + (rand.y - .5) * 2.1 * (1.2 - .35 * rad), sin(ang) * rad);
				cloud += flow(cloud * .8, time * .5) * .10;
				float f = smoothstep(rand.w * .55, rand.w * .55 + .45, form);
				vec3 w = normalize(cross(p - vec3(0., .9, 0.), vec3(0., 1., 0.)) + 1e-4);
				p = mix(cloud, p, f) + w * sin(f * 3.1416) * .38;
				p += flow(p * 2.2 + rand.xyz, time * 1.3) * (.0009 + .13 * stir * rand.w);
				if (run > .01 && rand.w > .80) { float t = fract(rand.x + time * (.55 + rand.y * .5)); p.z -= run * t * t * 1.5; p.y += run * t * (rand.y - .45) * .16; a *= mix(1., (1. - t) * .75, run); }
				vec3 v = normalize(eye - p); float d = dot(n, v), rim = pow(1. - clamp(d, 0., 1.), 2.6), key = max(0., dot(n, normalize(vec3(.35, .75, .55)))), front = smoothstep(-.12, .22, d);
				vec3 lit = cBody * (.07 + .50 * key * key) + cRim * rim * .75;
				float used = kind.y == 1. ? legs : kind.y == 2. ? arms : 0.; lit = mix(lit, lit * 1.25 + cRim * .42, used);
				float under = smoothstep(level + .012, level - .012, p.y + sin(p.x * 14. + time * 1.6) * .006), top = exp(-pow((p.y - level) / .012, 2.)); lit = mix(lit, mix(lit * .22, lit * 1.25 + cRim * .10, under) + cRim * top * .8, fill);
				c = mix(mix(cBody, cRim, rand.y * rand.y) * .60, lit, f); a *= mix(.55, front, f) * mix(1., alpha, f); size = mix(1.25, .92 + .3 * rand.y, f);
			} else if (kind.x < 1.5) {
				vec3 v = normalize(eye - p); float rim = pow(1. - abs(dot(n, v)), 1.6);
				c = mix(vec3(1., .16, .10), vec3(1., .55, .35), rim) * (.20 + .42 * beat) * heart; a = smoothstep(.75, 1., form) * (.35 + .65 * rim); size = 1.05;
			} else if (kind.x > 2.5) {
				float g = smoothstep(pos.x * .72, pos.x * .72 + .28, year), an = pos.x * 6.2832 - 1.5708, h = .012 + pos.z * .62 * g; p = vec3(cos(an) * 1.62, pos.y * h, sin(an) * 1.62);
				c = mix(cRim, cBody, pos.y) * (.30 + .75 * pos.z * pos.y); a = year * g * (pos.z > 0. ? 1. : pos.y < .03 ? .8 : 0.); size = 1.05;
			} else {
				float r = length(p.xz), d = r - wave * 2.6, ring = exp(-d * d * 60.) * exp(-wave * 1.6);
				float swell = lie * (sin(p.x * 2.6 + time * .8) * .035 + sin(p.z * 3.4 - time * .6) * .03) ;
				p.y += ring * .05 + swell; if (run > .01) p.z = mod(p.z - time * 1.9 * run + 3.4, 6.8) - 3.4;
				float edge = smoothstep(3.3, .4, length(p.xz)); c = mix(cBody, cRim, .5) * (.34 + ring * 1.7 + lie * .16); a = edge * form * (1. - .75 * smoothstep(1.2, 2.2, heart)); size = 1. + ring * .6;
			}
			vec4 q = view * vec4(p, 1.); gl_Position = proj * q; float z = -q.z;
			float s = px * .0030 * size / z; a *= min(1., s * s / 2.) * smoothstep(.12, .35, z); gl_PointSize = clamp(max(s, 1.42), 1., 12.);
			col = vec4(c, a);
		}`, `in vec4 col; out vec4 o; void main() { vec2 q = gl_PointCoord * 2. - 1.; float d = dot(q, q); if (d > 1.) discard; o = vec4(col.rgb * col.a * (1. - d * .75), 1.); }`);
	const quad = "out vec2 uv; void main() { uv = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; gl_Position = vec4(uv * 2. - 1., 0., 1.); }";
	const blur = program(quad, `in vec2 uv; uniform sampler2D tex; uniform vec2 dir; out vec4 o; void main() { vec3 s = texture(tex, uv).rgb * .1964; float w[4] = float[4](.1747, .1210, .0655, .0277); for (int i = 0; i < 4; i++) { vec2 d = dir * (float(i) + 1.) * 1.35; s += (texture(tex, uv + d).rgb + texture(tex, uv - d).rgb) * w[i]; } o = vec4(s, 1.); }`);
	const final = program(quad, `in vec2 uv; uniform sampler2D tex, b1, b2; uniform vec3 cBody, cRim; uniform float time, glow, asp; out vec4 o;
		void main() { vec2 q = (uv - vec2(.5, .46)) * vec2(asp, 1.); float r = length(q);
			vec3 c = vec3(.012, .013, .020) + mix(cRim, cBody, .45) * .075 * exp(-r * r * 3.2);
			c += texture(tex, uv).rgb + texture(b1, uv).rgb * .34 * glow + texture(b2, uv).rgb * .42 * glow;
			c = 1. - exp(-c * 1.35); c = pow(c, vec3(.86));
			c += (fract(sin(dot(gl_FragCoord.xy + fract(time) * 61., vec2(12.9898, 78.233))) * 43758.5453) - .5) / 160.; o = vec4(c, 1.); }`);
	const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
	[[pos, 3], [nor, 3], [skin, 3], [rand, 4], [kind, 2]].forEach(([d, s], i) => { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, s, gl.FLOAT, false, 0, 0); });
	const empty = gl.createVertexArray(), half = gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float");
	const target = (w, h) => { const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, half ? gl.RGBA16F : gl.RGBA8, w, h, 0, gl.RGBA, half ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
		for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
		gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; };
	let W = 0, H = 0, rt = [];
	function resize() { const d = min(devicePixelRatio || 1, 2), w = floor(canvas.clientWidth * d), h = floor(canvas.clientHeight * d); if (w === W && h === H) return; W = canvas.width = w; H = canvas.height = h;
		rt.forEach(r => { gl.deleteTexture(r.t); gl.deleteFramebuffer(r.f); }); rt = [target(w, h), target(w >> 2, h >> 2), target(w >> 2, h >> 2), target(w >> 4, h >> 4), target(w >> 4, h >> 4)]; }

	// ---- State. Everything eases towards the scene in play.
	const V = { bpm: 55, resp: 14, legs: 0, arms: 0, fill: 0 };
	let from = null, to = "prompt", t0 = -9, cur = null, turn = 0, turnTo = 0, phase = 0, breathe = 0, last = 0, lastBeat = 0, clock = 0, state = null;
	const ease = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
	function play(name) { if (name === to && from) return; from = cur && { ...cur, pose: cur.poseNow }; to = name; t0 = clock; }
	function frame(now) {
		const dt = last ? min(.05, now - last) : 0; last = now; clock += dt; resize();
		const s = SCENES[to], k = from ? clamp((clock - t0) / (from.form < .5 ? 2.1 : s.year ? 1.9 : 1.3)) : 1, e = ease(k), live = s.pose(clock);
		const f = from || { cam: s.cam, body: s.body, rim: s.rim, alpha: s.alpha, heart: s.heart, beat: s.beat, form: s.form, run: s.run, lie: s.lie, fill: s.fill, year: s.year, sway: s.sway, pose: live };
		const lerp = n => Array.isArray(s[n]) ? s[n].map((v, i) => mix(f[n][i], v, e)) : mix(f[n], s[n], e);
		cur = { cam: lerp("cam"), body: lerp("body"), rim: lerp("rim"), alpha: lerp("alpha"), heart: lerp("heart"), beat: lerp("beat"), form: mix(f.form, s.form, f.form < s.form ? k : e), run: lerp("run"), lie: lerp("lie"), fill: lerp("fill"), year: mix(f.year, s.year, s.year ? k : e), sway: lerp("sway"), poseNow: blend(f.pose, live, e) };
		turn += (turnTo - turn) * min(1, dt * 4);
		phase += dt * V.bpm * cur.beat / 60; const ph = phase % 1, beat = exp(-ph * 9) + .55 * exp(-(((ph + .78) % 1)) * 11); if (floor(phase) !== lastBeat) lastBeat = floor(phase);
		breathe += dt * V.resp * (1 + cur.run * 1.4) / 60; const breath = .5 - .5 * cos(breathe * 2 * PI);
		const B = bones(cur.poseNow), [yaw, pitch, dist, ty] = cur.cam, asp = W / H, wide = max(1, 1.45 / asp), D = dist * wide;
		const y = (yaw + turn + sin(clock * .35) * 9 * cur.sway) * D2R, x = pitch * D2R, eye = [sin(y) * cos(x) * D, ty + sin(x) * D, cos(y) * cos(x) * D];
		const view = mul(T(0, 0, -D), mul(RX(x), mul(RY(-y), T(0, -ty, 0)))), fl = 1 / Math.tan(15 * D2R), proj = [fl / asp, 0, 0, 0, 0, fl, 0, 0, 0, 0, -1.002, -1, 0, 0, -.1, 0];
		state = { vp: mul(proj, view), w: B.w };
		gl.bindFramebuffer(gl.FRAMEBUFFER, rt[0].f); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
		const u = points.u; gl.useProgram(points.p); gl.bindVertexArray(vao); gl.uniformMatrix4fv(u.bone, false, B.out); gl.uniformMatrix4fv(u.view, false, view); gl.uniformMatrix4fv(u.proj, false, proj);
		gl.uniform3fv(u.eye, eye); gl.uniform3fv(u.cBody, cur.body); gl.uniform3fv(u.cRim, cur.rim);
		for (const [n, v] of Object.entries({ time: clock, form: cur.form, stir: from && f.form > .5 ? sin(k * PI) : 0, alpha: cur.alpha, heart: cur.heart, beat, wave: ph * 60 / (V.bpm * cur.beat), breath, px: H * fl, run: cur.run, lie: cur.lie, legs: V.legs * cur.run, arms: V.arms * cur.run, fill: cur.fill, level: V.fill * 1.8, year: cur.year })) gl.uniform1f(u[n], v);
		gl.drawArrays(gl.POINTS, 0, total); gl.disable(gl.BLEND);
		gl.bindVertexArray(empty); gl.useProgram(blur.p);
		const pass = (src, dst, dx, dy) => { gl.bindFramebuffer(gl.FRAMEBUFFER, dst.f); gl.viewport(0, 0, dst.w, dst.h); gl.bindTexture(gl.TEXTURE_2D, src.t); gl.uniform2f(blur.u.dir, dx / dst.w, dy / dst.h); gl.drawArrays(gl.TRIANGLES, 0, 3); };
		gl.activeTexture(gl.TEXTURE0); pass(rt[0], rt[1], 1, 0); pass(rt[1], rt[2], 0, 1); pass(rt[2], rt[3], 1, 0); pass(rt[3], rt[4], 0, 1);
		gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.useProgram(final.p);
		[rt[0], rt[2], rt[4]].forEach((r, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, r.t); gl.uniform1i(final.u[["tex", "b1", "b2"][i]], i); });
		gl.activeTexture(gl.TEXTURE0); gl.uniform3fv(final.u.cBody, cur.body); gl.uniform3fv(final.u.cRim, cur.rim); gl.uniform1f(final.u.time, clock); gl.uniform1f(final.u.glow, 1); gl.uniform1f(final.u.asp, asp); gl.drawArrays(gl.TRIANGLES, 0, 3);
		return { beat, breath, form: cur.form, settled: k };
	}
	// Where a spot of the body is on screen right now, from 0 to 1. Used by the labels.
	const SPOTS = { head: [2, [.05, 1.72, .05]], heart: [1, [.03, 1.32, .08]], lungs: [1, [.105, 1.235, .07]], legs: [7, [.16, .66, .05]] };
	const spot = n => { const [b, p] = SPOTS[n], q = at(state.vp, at(state.w[b], p)); return [q[0] / q[3] * .5 + .5, .5 - q[1] / q[3] * .5]; };
	const month = m => { const an = (m + .5) / 12 * 2 * PI - PI / 2, q = at(state.vp, [cos(an) * 1.98, 0, sin(an) * 1.98]); return [q[0] / q[3] * .5 + .5, .5 - q[1] / q[3] * .5]; };
	return { play, frame, spot, month, vitals: v => Object.assign(V, v), turn: v => { turnTo = v; }, reset: (name = "prompt") => { from = null; cur = null; to = name; } };
};
