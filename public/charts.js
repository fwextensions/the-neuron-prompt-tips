const escapeHtml = (value) => String(value)
	.replaceAll("&", "&amp;")
	.replaceAll("<", "&lt;")
	.replaceAll(">", "&gt;")
	.replaceAll('"', "&quot;")
	.replaceAll("'", "&#039;");

const TAG_COLORS = {
	output_quality: "#d96d2e",
	bias_truthfulness: "#b33a3a",
	context_acquisition: "#2a7a3a",
	workflow_reliability: "#4a6da8",
	agent_delegation: "#7a4a8f",
	cost_management: "#8f7a2a",
	risk_governance: "#a83a5a",
	domain_tool_use: "#2a8f8f",
	learning_tutoring: "#8f5a2a",
	research_synthesis: "#5a8f3a",
	creative_production: "#c46a8f",
	coding_software: "#3a5a8f",
	prompt_wording: "#d96d2e",
	prompt_structure: "#4a6da8",
	role_prompting: "#7a4a8f",
	interaction_loop: "#8f7a2a",
	eval_test_harness: "#a83a5a",
	tool_routing: "#2a8f8f",
	model_routing: "#5a8f3a",
	governance_layer: "#b33a3a",
	context_engineering: "#2a7a3a",
	multimodal_context: "#c46a8f",
	memory_knowledge_base: "#3a5a8f",
	human_review: "#8f5a2a",
};

const getColor = (tag) => TAG_COLORS[tag] ?? "#999";

const formatTagLabel = (tag) => tag.replace(/_/g, " ");

const renderStackedBarChart = (container, analyzedTips, tagField, title) => {
	const months = [...new Set(analyzedTips.map((tip) => tip.month))].sort();
	const allTags = [...new Set(analyzedTips.flatMap((tip) => tip[tagField] ?? []))].sort();

	if (months.length === 0 || allTags.length === 0) {
		container.innerHTML = '<p class="empty-state">No data yet.</p>';
		return;
	}

	const barHeight = 28;
	const barGap = 4;
	const labelWidth = 90;
	const chartWidth = Math.max(400, months.length * 50);
	const totalHeight = allTags.length * (barHeight + barGap) + 30;

	const monthCounts = months.map((month) => {
		const tipsInMonth = analyzedTips.filter((tip) => tip.month === month);
		return tipsInMonth.length;
	});

	const maxCount = Math.max(...monthCounts, 1);
	const barAreaWidth = chartWidth - labelWidth - 20;

	let svg = `<svg viewBox="0 0 ${chartWidth} ${totalHeight}" xmlns="http://www.w3.org/2000/svg">`;

	months.forEach((month, monthIndex) => {
		const x = labelWidth + (monthIndex / Math.max(months.length - 1, 1)) * barAreaWidth;
		svg += `<text x="${x}" y="14" text-anchor="middle" font-size="9" fill="#766d60">${month}</text>`;
	});

	allTags.forEach((tag, tagIndex) => {
		const y = 20 + tagIndex * (barHeight + barGap);
		svg += `<text x="${labelWidth - 6}" y="${y + barHeight / 2 + 3}" text-anchor="end" font-size="9" fill="#766d60">${formatTagLabel(tag)}</text>`;

		months.forEach((month, monthIndex) => {
			const tipsInMonth = analyzedTips.filter((tip) => tip.month === month);
			const count = tipsInMonth.filter((tip) => (tip[tagField] ?? []).includes(tag)).length;
			if (count === 0) {
				return;
			}
			const barW = (count / maxCount) * (barAreaWidth / months.length) * 0.8;
			const x = labelWidth + (monthIndex / Math.max(months.length - 1, 1)) * barAreaWidth - barW / 2;
			svg += `<rect x="${x}" y="${y}" width="${barW}" height="${barHeight - 2}" rx="3" fill="${getColor(tag)}" opacity="0.85"><title>${formatTagLabel(tag)} — ${month}: ${count}</title></rect>`;
		});
	});

	svg += "</svg>";

	const legend = allTags.map((tag) =>
		`<span class="tag-legend-item"><span class="tag-legend-swatch" style="background:${getColor(tag)}"></span>${formatTagLabel(tag)}</span>`,
	).join("");

	container.innerHTML = svg + `<div class="tag-legend">${legend}</div>`;
};

const renderScoreTrendChart = (container, analyzedTips) => {
	const months = [...new Set(analyzedTips.map((tip) => tip.month))].sort();

	if (months.length === 0) {
		container.innerHTML = '<p class="empty-state">No data yet.</p>';
		return;
	}

	const width = Math.max(400, months.length * 50);
	const height = 200;
	const padding = { top: 20, right: 20, bottom: 30, left: 40 };
	const plotW = width - padding.left - padding.right;
	const plotH = height - padding.top - padding.bottom;

	const agencyData = months.map((month) => {
		const tips = analyzedTips.filter((tip) => tip.month === month && typeof tip.agency_level === "number");
		return tips.length > 0 ? tips.reduce((sum, t) => sum + t.agency_level, 0) / tips.length : null;
	});
	const verificationData = months.map((month) => {
		const tips = analyzedTips.filter((tip) => tip.month === month && typeof tip.verification_level === "number");
		return tips.length > 0 ? tips.reduce((sum, t) => sum + t.verification_level, 0) / tips.length : null;
	});

	const xScale = (i) => padding.left + (i / Math.max(months.length - 1, 1)) * plotW;
	const yScale = (val) => padding.top + plotH - (val / 4) * plotH;

	const buildPath = (data) => {
		const points = data.map((val, i) => (val === null ? null : `${xScale(i)},${yScale(val)}`)).filter(Boolean);
		return points.length > 0 ? `M ${points.join(" L ")}` : "";
	};

	let svg = `<svg viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">`;

	for (let level = 0; level <= 4; level++) {
		const y = yScale(level);
		svg += `<line x1="${padding.left}" y1="${y}" x2="${width - padding.right}" y2="${y}" stroke="#eadfce" stroke-width="1"/>`;
		svg += `<text x="${padding.left - 6}" y="${y + 3}" text-anchor="end" font-size="9" fill="#766d60">${level}</text>`;
	}

	months.forEach((month, i) => {
		svg += `<text x="${xScale(i)}" y="${height - 8}" text-anchor="middle" font-size="9" fill="#766d60">${month}</text>`;
	});

	svg += `<path d="${buildPath(agencyData)}" fill="none" stroke="#d96d2e" stroke-width="2"/><circle/>`;
	agencyData.forEach((val, i) => {
		if (val !== null) {
			svg += `<circle cx="${xScale(i)}" cy="${yScale(val)}" r="3" fill="#d96d2e"><title>Agency ${months[i]}: ${val.toFixed(1)}</title></circle>`;
		}
	});

	svg += `<path d="${buildPath(verificationData)}" fill="none" stroke="#4a6da8" stroke-width="2"/>`;
	verificationData.forEach((val, i) => {
		if (val !== null) {
			svg += `<circle cx="${xScale(i)}" cy="${yScale(val)}" r="3" fill="#4a6da8"><title>Verification ${months[i]}: ${val.toFixed(1)}</title></circle>`;
		}
	});

	svg += "</svg>";

	const legend = '<div class="tag-legend">'
		+ '<span class="tag-legend-item"><span class="tag-legend-swatch" style="background:#d96d2e"></span>Agency level</span>'
		+ '<span class="tag-legend-item"><span class="tag-legend-swatch" style="background:#4a6da8"></span>Verification level</span>'
		+ '</div>';

	container.innerHTML = svg + legend;
};

const renderDistributionChart = (container, analyzedTips) => {
	const problemTags = analyzedTips.flatMap((tip) => tip.problem_tags ?? []);
	const techniqueTags = analyzedTips.flatMap((tip) => tip.technique_tags ?? []);

	const problemCounts = problemTags.reduce((counts, tag) => {
		counts.set(tag, (counts.get(tag) ?? 0) + 1);
		return counts;
	}, new Map());
	const techniqueCounts = techniqueTags.reduce((counts, tag) => {
		counts.set(tag, (counts.get(tag) ?? 0) + 1);
		return counts;
	}, new Map());

	const renderBarList = (counts, label) => {
		const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]);
		const max = Math.max(...sorted.map(([, c]) => c), 1);
		const bars = sorted.map(([tag, count]) =>
			`<div style="display:flex;align-items:center;gap:8px;margin-bottom:4px">`
			+ `<span style="flex:0 0 110px;font-size:0.75rem;color:#766d60;text-align:right;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${formatTagLabel(tag)}</span>`
			+ `<div style="flex:1;height:14px;background:#f0ebe2;border-radius:7px;overflow:hidden">`
			+ `<div style="width:${(count / max) * 100}%;height:100%;background:${getColor(tag)};border-radius:7px"></div>`
			+ `</div>`
			+ `<span style="flex:0 0 24px;font-size:0.75rem;font-weight:700;color:#766d60">${count}</span>`
			+ `</div>`,
		).join("");

		return `<div style="margin-bottom:16px"><p style="margin:0 0 8px;font-size:0.82rem;font-weight:800;color:#766d60;text-transform:uppercase;letter-spacing:0.06em">${label}</p>${bars}</div>`;
	};

	container.innerHTML = renderBarList(problemCounts, "Problems") + renderBarList(techniqueCounts, "Techniques");
};

const renderOverview = (data) => {
	const analyzedTips = data.tips.filter((tip) => tip.problem_tags);
	const overview = document.querySelector("#overview");

	if (analyzedTips.length === 0) {
		overview.hidden = true;
		return;
	}

	overview.hidden = false;

	const analyzedCount = analyzedTips.length;
	const statsLine = document.querySelector("#stats");
	statsLine.textContent = `${data.totalTips} tips across ${data.months.length} months · ${analyzedCount} analyzed`;

	renderStackedBarChart(document.querySelector("#problemChart"), analyzedTips, "problem_tags", "Problem tags");
	renderStackedBarChart(document.querySelector("#techniqueChart"), analyzedTips, "technique_tags", "Technique tags");
	renderScoreTrendChart(document.querySelector("#scoreChart"), analyzedTips);
	renderDistributionChart(document.querySelector("#distributionChart"), analyzedTips);
};

const renderTipTags = (tip) => {
	if (!tip.problem_tags && !tip.technique_tags) {
		return "";
	}

	const badges = [];

	if (tip.problem_tags) {
		badges.push(...tip.problem_tags.map((tag) =>
			`<span class="tag-badge problem">${formatTagLabel(tag)}</span>`,
		));
	}
	if (tip.technique_tags) {
		badges.push(...tip.technique_tags.map((tag) =>
			`<span class="tag-badge technique">${formatTagLabel(tag)}</span>`,
		));
	}
	if (tip.artifact_type) {
		badges.push(`<span class="tag-badge artifact">${formatTagLabel(tip.artifact_type)}</span>`);
	}
	if (typeof tip.agency_level === "number") {
		badges.push(`<span class="tag-badge score">Agency ${tip.agency_level}</span>`);
	}
	if (typeof tip.verification_level === "number") {
		badges.push(`<span class="tag-badge score">Verification ${tip.verification_level}</span>`);
	}
	if (tip.risk_governance) {
		badges.push(`<span class="tag-badge risk">Risk/Governance</span>`);
	}

	const summary = tip.summary ? `<p class="tip-analysis-summary">${escapeHtml(tip.summary)}</p>` : "";

	return `<div class="tip-tags">${badges.join("")}</div>${summary}`;
};

if (typeof window !== "undefined") {
	window.__charts = { renderOverview, renderTipTags };
}
