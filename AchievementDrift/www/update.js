"use strict";

// Aviso de versión nueva: compara la versión instalada con el último release estable de GitHub.
// El release trae una sección "### Changes · Cambios" (la genera publish.yml) con una línea "- " por cambio
const RELEASES_API = "https://api.github.com/repos/owenunda/ASF-AchievementDrift/releases/latest";
const UPDATE_DISMISSED_KEY = "achievementdrift.updateDismissed";

let updateData = null;

function compareVersions(first, second) {
	const a = first.split(".").map(Number);
	const b = second.split(".").map(Number);

	for (let i = 0; i < Math.max(a.length, b.length); i++) {
		const difference = (a[i] || 0) - (b[i] || 0);

		if (difference !== 0) {
			return difference;
		}
	}

	return 0;
}

function releaseChanges(body) {
	const changes = [];
	let inside = false;

	for (const line of (body || "").split(/\r?\n/)) {
		if (line.startsWith("#")) {
			inside = /^#+\s*Changes\b/i.test(line);
		} else if (inside && line.startsWith("- ")) {
			changes.push(line.slice(2).trim());
		}
	}

	return changes;
}

function renderUpdateDialog() {
	if (!updateData) {
		return;
	}

	const { info, latest, changes, release } = updateData;
	const file = `AchievementDrift-V${info.AsfMajorVersion}.zip`;

	document.getElementById("upd-title").textContent = t("updTitle", { version: latest });
	document.getElementById("upd-current").textContent = t("updCurrent", { version: info.Version });
	document.getElementById("upd-changes").innerHTML = changes.map((change) => `<li>${escapeHtml(change)}</li>`).join("");
	document.getElementById("upd-changes-wrap").hidden = changes.length === 0;
	document.getElementById("upd-auto-on").hidden = !info.AutoUpdates;
	document.getElementById("upd-auto-off").hidden = info.AutoUpdates;
	document.getElementById("upd-notes").href = release.html_url;

	// Enlace directo al zip de tu versión de ASF; si el release no lo tiene, a la página del release
	const asset = (release.assets || []).find((candidate) => candidate.name === file);
	const download = document.getElementById("upd-download");
	download.href = asset ? asset.browser_download_url : release.html_url;
	download.textContent = t("updDownload", { file });
}

async function checkForUpdate() {
	let info;
	let release;

	try {
		info = await api("Info");

		const response = await fetch(RELEASES_API, { headers: { Accept: "application/vnd.github+json" } });

		if (!response.ok) {
			return;
		}

		release = await response.json();
	} catch {
		// Sin acceso a GitHub o límite de peticiones: simplemente no se avisa
		return;
	}

	const latest = String(release.tag_name || "").replace(/^v/i, "");

	if (!/^\d+(\.\d+)*$/.test(latest) || compareVersions(latest, info.Version) <= 0) {
		return;
	}

	try {
		if (localStorage.getItem(UPDATE_DISMISSED_KEY) === latest) {
			return;
		}
	} catch {
		// Sin almacenamiento: se avisa en cada visita
	}

	updateData = { info, latest, changes: releaseChanges(release.body), release };
	renderUpdateDialog();
	document.getElementById("update-dialog").showModal();
}

function initUpdateDialog() {
	const dialog = document.getElementById("update-dialog");

	document.getElementById("upd-close").addEventListener("click", () => dialog.close());

	dialog.addEventListener("click", (event) => {
		if (event.target === dialog) {
			dialog.close();
		}
	});

	// Al cerrar de cualquier forma (botón, Esc, fondo) se recuerda la elección para esta versión
	dialog.addEventListener("close", () => {
		if (updateData && document.getElementById("upd-dismiss").checked) {
			try {
				localStorage.setItem(UPDATE_DISMISSED_KEY, updateData.latest);
			} catch {
				// Ignorado
			}
		}
	});

	document.getElementById("upd-copy").addEventListener("click", async (event) => {
		const button = event.currentTarget;

		try {
			await navigator.clipboard.writeText(document.getElementById("upd-snippet").textContent);
			button.textContent = t("updCopied");
			setTimeout(() => {
				button.textContent = t("updCopy");
			}, 2000);
		} catch {
			// Sin portapapeles (HTTP sin TLS): el texto sigue visible para copiarlo a mano
		}
	});
}
