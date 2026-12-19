
async function draw() {
	const root = document.documentElement;

	const toggleThemeStore = sessionStorage.getItem('toggleTheme') === 'true';
	// console.log(toggleThemeStore);
	document.getElementById('toggleTheme').checked = toggleThemeStore;
	root.style.colorScheme = toggleThemeStore ? 'light' : 'dark';

	lastUnfinish_shown = sessionStorage.getItem('lastUnfinish_shown');

	const debugMode = false;
	await getMainJson(debugMode);

	await Promise.all([getPlayerJson(debugMode), getBreedsJson(debugMode), getJsonRepo(true, debugMode)]);

	updateStats();

	const portrait = window.matchMedia("(orientation: portrait)").matches;
	document.getElementById('output').innerHTML = mainTable(portrait);
	toggleHidden_unfinished(lastUnfinish_shown);
}

function toggleTheme() {
	sessionStorage.setItem('toggleTheme', document.getElementById('toggleTheme').checked);

	const root = document.documentElement;

	if (document.getElementById('toggleTheme').checked) {
		root.style.colorScheme = 'light';
		return;
	}

	root.style.colorScheme = 'dark';
}

const unfinished = [];
const finished = [];

let unfinishedOutput = '';
let lastUnfinish_shown = 'none';

function mainTable(portrait = false) {
	unfinishedOutput = '';
	const tdClass = portrait ? 'portraitTd' : 'lanscapeTd';

	unfinished.length = 0;
	finished.length = 0;

	// ========== MAIN TABLE ==========
	let output = `<table ${portrait ? 'style="width:100%"' : ''}>`;
	output += `<tr><th style="padding:5px;">Egg</th>
		<th style="padding:5px;">Dragons</th></tr>`;
	output += drawDragons(portrait);
	output += '</table>';

	// ========== UNFINISHED ==========
	if (unfinished.length > 0) {
		output += `<br><table>`
		output += `<tr><th style="padding:5px;">Unfinished</th></tr>`;

		output += `<tr><td class="${tdClass} galleryFlex" style="border-bottom-right-radius: 5px;">`;

		for (const id of unfinished) {
			output += `<span class="groupFlex">`
			const multiDesc = Array.isArray(breeds[id].description);

			for (const egg in breeds[id].name) {
				output += `<a onclick="toggleHidden_unfinished('${id}')">`;
				output += customImgElement(breeds[id].img[egg],
					breeds[id].name[egg],
					`${breeds[id].name[egg]}\n${multiDesc ? breeds[id].description[egg] : breeds[id].description}`);
				output += `</a>`;
			}
			output += `</span>`;
		}
		output += `</td></tr>`;
		output += `</table>`;
	}
	output += `<span id="unfinishedTable"></span>`;
	output += unfinishedOutput;

	// ========== FINISHED ==========
	output += drawHidden_finished(tdClass, portrait);

	// ========== EXTRA ==========
	output += `<small><br>Last Reloaded: ${lastReloadedStr}`;
	output += `<br>JSON Last Updated: ${jsonLastCommitDate}`;
	output += `<br>${jsonCommitMsg}`;
	output += `<br>${nextUpdatePredicted()}`;
	output += `</small>`;

	output += `<br><br><small id="rateLimit">Rate Limit Remaining: ${rateLimit.rate.remaining} of ${rateLimit.rate.limit}`;
	output += `<br>Rate Limit Reset On: ${new Date(rateLimitReset)}`;
	output += `</small>`;

	return output;
}

const mainTableLimit = 75;
const unfinishedEl = {};
function drawDragons(portrait = false) {
	// ========== TRACK LAST DRAGON TO DISPLAY ==========

	let output = '';
	let imagesDisplayed = 0;

	let lastDragon = 'none';
	let growingDragons = false;
	for (let i = 0; i < dragons.length; ++i) {
		const breed = dragons[i];
		// console.log(breed);

		if (breed.view.length !== breed.adults) growingDragons = true;

		if (breed.view.length === breed.adults &&
			breed.done) continue;
		if (breed.view.length === breed.adults && growingDragons) continue;
		if (imagesDisplayed >= mainTableLimit &&
			breed.view.length === breed.adults) continue;

		lastDragon = dragons[i].id;
		imagesDisplayed += breed.view.length;
		imagesDisplayed += breeds[breed.id].name.length;
	}
	// console.log('Last dragon', lastDragon);
	imagesDisplayed = 0;

	// ========== MAIN DISPLAY ==========

	for (const breed of dragons) {
		if (breed.view.length === breed.adults && breed.done) {
			finished.push(breed.id);
			continue;
		}
		if (breed.view.length === breed.adults && growingDragons) {
			unfinished.push(breed.id);
			const unElement = drawUnfinished(portrait, breed);
			unfinishedEl[breed.id] = unElement;
			continue;
		}
		if (imagesDisplayed >= mainTableLimit && breed.view.length === breed.adults) {
			unfinished.push(breed.id);
			const unElement = drawUnfinished(portrait, breed);
			unfinishedEl[breed.id] = unElement;
			continue;
		}

		const multiDesc = Array.isArray(breeds[breed.id].description);

		if (portrait) {
			// ==== EGGS ====
			for (const egg in breeds[breed.id].name) {
				output += `<tr>`;
				output += `<td class="portraitTd"><a href="${breeds[breed.id].encyclopedia}" target="_blank">`;
				output += customImgElement(breeds[breed.id].img[egg],
					breeds[breed.id].name[egg],
					`${breeds[breed.id].name[egg]}\n${multiDesc ? breeds[breed.id].description[egg] : breeds[breed.id].description}`);
				output += `</a></td>`;

				// ==== DRAGONS ====
				if (egg === '0') {
					if (breed.id === lastDragon) {
						output += `<td rowspan="${breeds[breed.id].name.length}" class="portraitTd" style="border-bottom-right-radius: 5px;">`;
					} else {
						output += `<td rowspan="${breeds[breed.id].name.length}" class="portraitTd">`;
					}

					output += showIndivDragons(breed);
					output += `</td>`;
				}
				output += `</tr>`
			}
		} else {
			// ==== EGGS ====
			output += `<tr>`;
			output += `<td class="landscapeTd"><span class="galleryFlex>">`;
			for (const egg in breeds[breed.id].name) {
				output += `<a href="${breeds[breed.id].encyclopedia}" target="_blank">`;
				output += customImgElement(breeds[breed.id].img[egg], breeds[breed.id].name[egg],
					`${breeds[breed.id].name[egg]}\n${multiDesc ? breeds[id].description[egg] : breeds[id].description
					}`);
				output += `</a>`;

				if (parseInt(egg) + 1 >= breeds[breed.id].name.length) continue;
			}
			output += `</span></td>`;

			// ==== DRAGONS ====	
			if (breed.id === lastDragon) {
				output += `<td class="landscapeTd" style="border-bottom-right-radius: 5px;">`;
			} else {
				output += `<td class="landscapeTd">`;
			}
			output += showIndivDragons(breed);
			output += `</td></tr>`;
		}

		imagesDisplayed += breed.view.length;
		imagesDisplayed += breeds[breed.id].name.length;
	}

	return output;
}

function drawUnfinished(portrait = false, breed) {
	let output = '';

	currentJsonReading = `${breed.id}`;
	currentJsonReading = `breeds[${breed.id}].description`;

	const multiDesc = Array.isArray(breeds[breed.id].description);
	// let descOut = multiDesc ? breeds[breed.id].description[0] : breeds[breed.id].description;
	let descOut = '';
	if (multiDesc) {
		for (let i = 0; i < breeds[breed.id].description.length; ++i) {
			descOut += breeds[breed.id].description[i];

			if (i + 1 <= breeds[breed.id].description.length) descOut += `<br>`;
		}
	} else {
		descOut = breeds[breed.id].description;
	}

	if (portrait) {
		output += `<table id="${breed.id}_hide" hidden>`;
		output += `<tr><th style="padding:5px;" colspan="2">${descOut}</th></tr>`;

		// ==== EGGS ====
		currentJsonReading = `breeds[${breed.id}].name`;
		for (const egg in breeds[breed.id].name) {

			output += '<tr>';
			output += `<td class="portraitTd" style="border-bottom-right-radius:0;">`;

			currentJsonReading = `breeds[${breed.id}].encyclopedia`;
			output += `<a href="${breeds[breed.id].encyclopedia}" target="_blank">`;

			currentJsonReading = `breeds[${breed.id}].img[${egg}], breeds[${breed.id}].name[${egg}]`
			output += customImgElement(breeds[breed.id].img[egg], breeds[breed.id].name[egg], breeds[breed.id].name[egg]);

			output += `</a></td>`;

			// ==== DRAGONS ====
			if (egg === '0') {
				currentJsonReading = `breeds[${breed.id}].name`;
				output += `<td rowspan="${breeds[breed.id].name.length}" class="portraitTd" style="border-bottom-right-radius:5px;">`;
				output += showIndivDragons(breed);
				output += `</td>`;
			}
			output += `</tr>`;
		}
		output += `</table>`;
	} else {
		currentJsonReading = `${breed.id}`;
		output += `<table id="${breed.id}_hide" hidden>`;
		output += `<tr><th style="padding:5px;" colspan="2">${descOut}</th></tr>`;

		// ==== EGGS ====
		output += `<tr><td class="landscapeTd">`;
		output += `<span class="galleryFlex>"`;

		currentJsonReading = `breeds[${breed.id}].name`;
		for (const egg in breeds[breed.id].name) {
			currentJsonReading = `breeds[${breed.id}].encyclopedia`;
			output += `<a href="${breeds[breed.id].encyclopedia}" target="_blank">`;

			currentJsonReading = `breeds[${breed.id}].img[${egg}], breeds[${breed.id}].name[${egg}]`;
			output += customImgElement(breeds[breed.id].img[egg], breeds[breed.id].name[egg],
				`${breeds[breed.id].name[egg]}\n${descOut}`);

			output += `</a>`;

			if (parseInt(egg) + 1 >= breeds[breed.id].name.length) continue;
		}
		output += `</span></td>`;

		// ==== DRAGONS ====	
		// View https://dragcave.net/image/r5HjG.gif
		output += `<td class="landscapeTd" style="border-bottom-right-radius: 5px;">`;
		output += showIndivDragons(breed);
		output += `</td></tr></table>`;
	}

	return output;
}
function toggleHidden_unfinished(id) {
	lastUnfinish_shown = id;
	sessionStorage.setItem('lastUnfinish_shown', lastUnfinish_shown);
	if (unfinished.length <= 0) return;
	if (!(id in unfinishedEl)) return;

	for (const tag of unfinished) {
		const elementId = `${tag}_hide`;
		const noExist = !document.getElementById(elementId);

		if (id === tag) {
			if (noExist) document.getElementById('unfinishedTable').insertAdjacentHTML(
				'beforeend',
				unfinishedEl[tag]
			);

			document.getElementById(elementId).hidden = false;
		} else {
			if (noExist) continue;
			document.getElementById(elementId).hidden = true;
		}
	}
}

function showIndivDragons(breed) {
	let output = `<span class="galleryFlex">`;

	for (const dragon of breed.view) {
		output += `<a href="https://dragcave.net/view/${dragon}" target="_blank">`;
		output += customImgElement(`https://dragcave.net/image/${dragon}.gif`, dragon, dragon);
		output += `</a>`;
	}
	output += '</span>';
	return output;
}

let finished_pageShown = 0;
let hiddenPagesArr = [];
function drawHidden_finished(style, fullWidth = false) {
	if (finished.length <= 0) return '';

	const finished_maxDisplay = 50;
	const maxPages = Math.ceil(finished.length / finished_maxDisplay);

	let output = '<br><span id="finishedBreeds">';

	for (let page = 0; page < maxPages; ++page) {
		let pageOut = '';
		const maxIndex = Math.min(finished.length, (page + 1) * finished_maxDisplay);

		pageOut += `<table id="hidden_page_${page}" ${page === finished_pageShown ? '' : 'hidden'} ${fullWidth ? `style="width:100%"` : ''}>`;
		pageOut += `<tr><th colspan="3" style="padding:5px;">Finished</th></tr>`;
		pageOut += `<tr><td colspan="3" class="${style}"><span class="galleryFlex">`;
		for (let i = page * finished_maxDisplay; i < maxIndex; ++i) {
			const id = finished[i];
			pageOut += `<span class="groupFlex">`

			currentJsonReading = `breeds[${id}].name`;
			for (const egg in breeds[id].name) {
				currentJsonReading = `breeds[${id}].encyclopedia`;
				pageOut += `<a href="${breeds[id].encyclopedia}" target="_blank">`;

				currentJsonReading = `breeds[${id}].img[${egg}], breeds[${id}].name[${egg}]`;
				pageOut += customImgElement(breeds[id].img[egg], breeds[id].name[egg],
					`${breeds[id].name[egg]}\n${breeds[id].description}`);
				pageOut += `</a>`;
			}
			pageOut += `</span>`;
		}
		pageOut += `</span></td></tr>`;

		// ==== Page Navigation ====
		const previousPage = Math.max(0, page - 1);
		const nextPage = Math.min(maxPages - 1, page + 1);

		pageOut += '<tr>';

		if (previousPage === page) {
			pageOut += `<td style="padding:5px;">`
			pageOut += `<a href="javascript:void(0);" class="isDisabled" onclick="hidden_switchPage(${previousPage}, ${maxPages})" style="padding:5px;">Back</a>`
			pageOut += `</td>`;
		} else {
			pageOut += `<td style="padding:5px;">`
			pageOut += `<a href="javascript:void(0);" onclick="hidden_switchPage(${previousPage}, ${maxPages})" style="padding:5px;">Back</a>`
			pageOut += `</td>`;
		}

		pageOut += `<td style="padding:5px;">${page * finished_maxDisplay + 1} to ${maxIndex} of ${finished.length}</td>`;

		if (nextPage === page) {
			pageOut += `<td style="padding:5px;border-bottom-right-radius: 5px;">`
			pageOut += `<a href="javascript:void(0);" class="isDisabled" onclick="hidden_switchPage(${nextPage}, ${maxPages})" style="padding:5px;">Next</a>`
			pageOut += `</td>`;
		} else {
			pageOut += `<td style="padding:5px;border-bottom-right-radius: 5px;">`
			pageOut += `<a href="javascript:void(0);" onclick="hidden_switchPage(${nextPage}, ${maxPages})" style="padding:5px;">Next</a>`
			pageOut += `</td>`;
		}

		pageOut += '</tr></table>';

		hiddenPagesArr.push(pageOut);
		if (page === finished_pageShown) output += pageOut;
	}
	// console.log(hiddenPagesArr);
	return output + '</span>';
}

function hidden_switchPage(page, maxPages) {
	finished_pageShown = page;

	for (let i = 0; i < maxPages; ++i) {
		const id = `hidden_page_${i}`;

		const noExist = !document.getElementById(id);
		if (i === page) {
			if (noExist) document.getElementById('finishedBreeds').insertAdjacentHTML(
				'beforeend',
				hiddenPagesArr[page]
			);
			document.getElementById(id).hidden = false;
		}

		if (!noExist) document.getElementById(id).hidden = i !== page;
	}
}

async function orientationChange() {
	const portrait = window.matchMedia("(orientation: portrait)").matches;
	document.getElementById('output').innerHTML = mainTable(portrait);
	toggleHidden_unfinished(lastUnfinish_shown);
	console.log(portrait);
}

function updateStats() {
	// 53 pre 2026 Adults not in JSON file + 1 Leetle Tree
	const extraAdults = 54;

	let eggs = 0, hatch = 0, adult = 0, total = 0;

	for (const breed of dragons) {
		// console.log(breed);
		const currentAdult = breed.adults;
		const currentHatch = breed.hatch;
		const currentEggs = breed.view.length - currentAdult - currentHatch;

		eggs += currentEggs;
		hatch += currentHatch;
		adult += currentAdult;
		total += breed.view.length;
	}

	adult += extraAdults;
	total += extraAdults;

	document.getElementById('stats_eggs').innerHTML = eggs;
	document.getElementById('stats_hatch').innerHTML = hatch;
	document.getElementById('stats_adult').innerHTML = adult;
	document.getElementById('stats_total').innerHTML = `<span 
		onclick="document.getElementById('stats_group').hidden = !(document.getElementById('stats_group')?.hidden)">
			${total}</span>`;

	// ========== GROUP COUNT ==========

	const eggLimit =
		adult >= 1000 ? 8 :
			adult >= 500 ? 7 :
				adult >= 200 ? 6 :
					adult >= 50 ? 5 : 4;
	const totalLimit = eggLimit * 3;

	const group1 = Math.ceil(total / eggLimit) * eggLimit;
	const group2 = group1 + eggLimit;
	const group3 = group2 + eggLimit;

	// console.log(group1, group2, group3);

	document.getElementById('stats_g1').innerHTML = group1;
	document.getElementById('stats_g2').innerHTML = group2;
	document.getElementById('stats_g3').innerHTML = group3;

	// ========== TROPHY ==========

	const trophyTitle =
		adult >= 1000 ? 'Platinum Trophy' :
			adult >= 500 ? 'Gold Trophy' :
				adult >= 200 ? 'Silver Trophy' :
					adult >= 50 ? 'Bronze Trophy' : '';

	const trophySRC =
		adult >= 1000 ? 'https://s.dcave.net/cache/images/1/1r9zjva.png' :
			adult >= 500 ? 'https://s.dcave.net/cache/images/1/11idxbi.png' :
				adult >= 200 ? 'https://s.dcave.net/cache/images/c/co58ik.png' :
					adult >= 50 ? 'https://s.dcave.net/cache/images/1/1xlf6rx.png' : '';
	if (adult >= 50) {
		document.getElementById('trophy').innerHTML = `
	    <span class="tooltip" data-title="${trophyTitle}">
		    <img src="${trophySRC}" alt="${trophyTitle}">
	    </span>`;
	}
}

async function quickLinks() {
	currentJsonReading = `https://raw.githubusercontent.com/kakol20/Dragon-Cave-JSON-Files/main/quickLinks.json`;
	const response = await fetch(
		`https://raw.githubusercontent.com/kakol20/Dragon-Cave-JSON-Files/main/quickLinks.json`);
	if (!response.ok) throw new Error(`Error fetching quickLinks.json: ${response.status}`);
	const links = await response.json();

	let output = '';
	// console.log(links);
	for (let i = 0; i < links.length; ++i) {
		const link = links[i];

		output += `<a href="${link.src}" target="_blank">${link.text}</a>`;

		if (i + 1 < links.length) output += ', ';
	}
	document.getElementById('quickLinks').innerHTML = output;
}
