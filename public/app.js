import "./charts.js";

const state = {
	data: undefined,
	selectedMonth: undefined,
	query: "",
};

const elements = {
	stats: document.querySelector("#stats"),
	monthList: document.querySelector("#monthList"),
	latestMonthButton: document.querySelector("#latestMonthButton"),
	selectedMonthMeta: document.querySelector("#selectedMonthMeta"),
	selectedMonthTitle: document.querySelector("#selectedMonthTitle"),
	searchInput: document.querySelector("#searchInput"),
	tipsList: document.querySelector("#tipsList"),
};

const escapeHtml = (value) => value
	.replaceAll("&", "&amp;")
	.replaceAll("<", "&lt;")
	.replaceAll(">", "&gt;")
	.replaceAll('"', "&quot;")
	.replaceAll("'", "&#039;");

const renderInlineMarkdown = (value) => escapeHtml(value)
	.replace(/!\[([^\]]*)]\(([^)]+)\)/g, '<img src="$2" alt="$1" loading="lazy">')
	.replace(/\[([^\]]+)]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noreferrer">$1</a>')
	.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
	.replace(/\*([^*]+)\*/g, "<em>$1</em>")
	.replace(/`([^`]+)`/g, "<code>$1</code>");

const renderMarkdown = (markdown) => {
	const lines = markdown.replace(/\r\n/g, "\n").split("\n");
	const html = [];
	let paragraph = [];
	let listItems = [];
	let orderedListItems = [];
	let codeLines = [];
	let isInCodeBlock = false;

	const flushParagraph = () => {
		if (paragraph.length === 0) {
			return;
		}

		html.push(`<p>${renderInlineMarkdown(paragraph.join(" "))}</p>`);
		paragraph = [];
	};

	const flushList = () => {
		if (listItems.length === 0) {
			return;
		}

		html.push(`<ul>${listItems.map((item) => `<li>${renderInlineMarkdown(item)}</li>`).join("")}</ul>`);
		listItems = [];
	};

	const flushOrderedList = () => {
		if (orderedListItems.length === 0) {
			return;
		}

		html.push(`<ol>${orderedListItems.map((item) => `<li>${renderInlineMarkdown(item)}</li>`).join("")}</ol>`);
		orderedListItems = [];
	};

	const flushCode = () => {
		html.push(`<pre><code>${escapeHtml(codeLines.join("\n"))}</code></pre>`);
		codeLines = [];
	};

	for (const line of lines) {
		if (line.trim().startsWith("```")) {
			flushParagraph();
			flushList();
			flushOrderedList();

			if (isInCodeBlock) {
				flushCode();
				isInCodeBlock = false;
			} else {
				isInCodeBlock = true;
			}

			continue;
		}

		if (isInCodeBlock) {
			codeLines.push(line);
			continue;
		}

		if (!line.trim()) {
			flushParagraph();
			flushList();
			flushOrderedList();
			continue;
		}

		const headingMatch = /^(#{1,3})\s+(.+)$/.exec(line);

		if (headingMatch) {
			flushParagraph();
			flushList();
			flushOrderedList();
			const level = headingMatch[1].length;
			html.push(`<h${level}>${renderInlineMarkdown(headingMatch[2])}</h${level}>`);
			continue;
		}

		const bulletMatch = /^[-*]\s+(.+)$/.exec(line.trim());

		if (bulletMatch) {
			flushParagraph();
			flushOrderedList();
			listItems.push(bulletMatch[1]);
			continue;
		}

		const orderedMatch = /^\d+\.\s+(.+)$/.exec(line.trim());

		if (orderedMatch) {
			flushParagraph();
			flushList();
			orderedListItems.push(orderedMatch[1]);
			continue;
		}

		paragraph.push(line.trim());
	}

	flushParagraph();
	flushList();
	flushOrderedList();

	if (isInCodeBlock) {
		flushCode();
	}

	return html.join("\n");
};

const formatDisplayDate = (dateValue) => {
	const [year, month, day] = dateValue.split("-").map(Number);
	const date = new Date(year, month - 1, day);

	return new Intl.DateTimeFormat("en-US", {
		month: "short",
		day: "numeric",
		year: "numeric",
	}).format(date);
};

const getSelectedMonth = () => state.data.months.find((month) => month.month === state.selectedMonth) ?? state.data.months[0];

const getVisibleTips = () => {
	const query = state.query.trim().toLowerCase();

	return state.data.tips
		.filter((tip) => tip.month === state.selectedMonth)
		.filter((tip) => {
			if (!query) {
				return true;
			}

			return `${tip.date} ${tip.title} ${tip.markdown}`.toLowerCase().includes(query);
		});
};

const setSelectedMonth = (month) => {
	state.selectedMonth = month;
	window.history.replaceState(undefined, "", `#${month}`);
	render();
};

const renderMonths = () => {
	elements.monthList.innerHTML = state.data.months.map((month) => `
		<button class="month-button${month.month === state.selectedMonth ? " is-active" : ""}" type="button" data-month="${month.month}">
			<span class="month-name">${month.label}</span>
			<span class="month-count">${month.count}</span>
		</button>
	`).join("");
};

const renderTips = () => {
	const month = getSelectedMonth();
	const tips = getVisibleTips();
	elements.selectedMonthMeta.textContent = state.query.trim()
		? `${tips.length} of ${month.count} tips`
		: `${month.count} tip${month.count === 1 ? "" : "s"}`;
	elements.selectedMonthTitle.textContent = month.label;

	if (tips.length === 0) {
		elements.tipsList.innerHTML = `<div class="empty-state">No tips match your search for ${month.label}.</div>`;
		return;
	}

	elements.tipsList.innerHTML = tips.map((tip) => `
		<article class="tip-card" id="${tip.id}">
			<div class="tip-card-header">
				<div>
					<div class="tip-date">${formatDisplayDate(tip.date)}</div>
					<h3 class="tip-title">${escapeHtml(tip.title)}</h3>
				</div>
				<a class="source-link" href="${escapeHtml(tip.source)}" target="_blank" rel="noreferrer">Source</a>
			</div>
			${window.__charts.renderTipTags(tip)}
			<div class="tip-content">${renderMarkdown(tip.markdown)}</div>
		</article>
	`).join("");
};

const render = () => {
	renderMonths();
	renderTips();
};

const init = async () => {
	const response = await fetch("./data/tips.json");

	if (!response.ok) {
		throw new Error(`Failed to load tips data: ${response.status}`);
	}

	state.data = await response.json();
	const hashMonth = window.location.hash.replace(/^#/, "");
	state.selectedMonth = state.data.months.some((month) => month.month === hashMonth)
		? hashMonth
		: state.data.months[0]?.month;
	window.__charts.renderOverview(state.data);
	render();
};

elements.monthList.addEventListener("click", (event) => {
	const button = event.target.closest("[data-month]");

	if (!button) {
		return;
	}

	setSelectedMonth(button.dataset.month);
});

elements.latestMonthButton.addEventListener("click", () => {
	setSelectedMonth(state.data.months[0].month);
});

elements.searchInput.addEventListener("input", (event) => {
	state.query = event.target.value;
	renderTips();
});


window.addEventListener("hashchange", () => {
	if (!state.data) {
		return;
	}

	const hashMonth = window.location.hash.replace(/^#/, "");

	if (state.data.months.some((month) => month.month === hashMonth)) {
		state.selectedMonth = hashMonth;
		render();
	}
});

init().catch((error) => {
	console.error(error);
	elements.stats.textContent = "Could not load tips";
	elements.tipsList.innerHTML = `<div class="empty-state">Could not load tips. Run <code>npm run build:data</code> first.</div>`;
});
