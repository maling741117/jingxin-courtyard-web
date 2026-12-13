/*
 * GitHub Pages can throttle a single very large download heavily on some
 * mobile networks. Load the two large Godot payloads as parallel HTTP byte
 * ranges, then present the assembled files to the normal Godot loader.
 */
(() => {
	const nativeFetch = window.fetch.bind(window);
	const payloads = {
		"index.wasm": {
			size: 39514754,
			type: "application/wasm",
		},
		"index.pck": {
			size: 237101888,
			type: "application/octet-stream",
		},
	};
	const chunkSize = 3 * 1024 * 1024;
	const requestsPerPayload = 6;
	const loading = new Map();
	const progress = {
		started: performance.now(),
		loaded: 0,
		total: Object.values(payloads).reduce((sum, payload) => sum + payload.size, 0),
	};

	const percentElement = document.getElementById("load-percent");
	const barElement = document.getElementById("load-bar");
	const detailElement = document.getElementById("load-detail");
	const speedElement = document.getElementById("load-speed");

	function reportProgress() {
		const percent = Math.min(99, Math.floor((progress.loaded / progress.total) * 100));
		const elapsed = Math.max(0.5, (performance.now() - progress.started) / 1000);
		const speed = progress.loaded / elapsed / 1024;
		if (percentElement) {
			percentElement.textContent = `${percent}%`;
		}
		if (barElement) {
			barElement.style.width = `${percent}%`;
		}
		if (detailElement) {
			detailElement.textContent = percent < 96
				? "正在穿过花木，请稍候"
				: "庭院将启，正在布置一草一木";
		}
		if (speedElement) {
			speedElement.textContent = speed >= 1
				? `已载入 ${(progress.loaded / 1024 / 1024).toFixed(1)} / ${(progress.total / 1024 / 1024).toFixed(0)} MB · ${speed.toFixed(0)} KB/s`
				: "正在建立连接";
		}
	}

	function addLoaded(bytes) {
		progress.loaded = Math.min(progress.total, progress.loaded + bytes);
		reportProgress();
	}

	async function readWithProgress(response, expectedSize, controller) {
		const reader = response.body?.getReader();
		if (!reader) {
			const buffer = await response.arrayBuffer();
			addLoaded(buffer.byteLength);
			return new Uint8Array(buffer);
		}
		const parts = [];
		let received = 0;
		let sessionBytes = 0;
		let reportedBytes = 0;
		let idleTimer = null;
		const armIdleTimer = () => {
			clearTimeout(idleTimer);
			idleTimer = setTimeout(() => controller.abort(), 25000);
		};
		try {
			while (true) {
				armIdleTimer();
				const { value, done } = await reader.read();
				armIdleTimer();
				if (done) {
					break;
				}
				parts.push(value);
				received += value.byteLength;
				sessionBytes += value.byteLength;
				if (sessionBytes >= 131072) {
					addLoaded(sessionBytes);
					reportedBytes += sessionBytes;
					sessionBytes = 0;
				}
			}
			if (sessionBytes > 0) {
				addLoaded(sessionBytes);
				reportedBytes += sessionBytes;
			}
		} catch (error) {
			addLoaded(-reportedBytes);
			throw error;
		} finally {
			clearTimeout(idleTimer);
		}
		if (received !== expectedSize) {
			addLoaded(-reportedBytes);
			throw new Error(`资源分段长度不正确：${received} / ${expectedSize}`);
		}
		const merged = new Uint8Array(received);
		let offset = 0;
		for (const part of parts) {
			merged.set(part, offset);
			offset += part.byteLength;
		}
		return merged;
	}

	async function runPool(items, concurrency, worker) {
		let nextIndex = 0;
		const workers = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
			while (nextIndex < items.length) {
				const itemIndex = nextIndex++;
				await worker(items[itemIndex], itemIndex);
			}
		});
		await Promise.all(workers);
	}

	async function fetchWithTimeout(url, options, controller) {
		const connectTimer = setTimeout(() => controller.abort(), 20000);
		try {
			return await nativeFetch(url, options);
		} finally {
			clearTimeout(connectTimer);
		}
	}

	async function loadChunks(url, name, payload) {
		const chunks = [];
		for (let start = 0; start < payload.size; start += chunkSize) {
			chunks.push({
				start,
				size: Math.min(chunkSize, payload.size - start),
			});
		}

		const parts = new Array(chunks.length);
		await runPool(chunks, requestsPerPayload, async (chunk, index) => {
			let lastError = null;
			for (let attempt = 1; attempt <= 3; attempt += 1) {
				const controller = new AbortController();
				try {
					const chunkUrl = new URL(`chunks/${name}.${String(index).padStart(3, "0")}`, url);
					chunkUrl.searchParams.set("bundle", "123");
					const response = await fetchWithTimeout(chunkUrl, {
						cache: "force-cache",
						signal: controller.signal,
					}, controller);
					if (!response.ok) {
						throw new Error(`HTTP ${response.status}`);
					}
					parts[index] = await readWithProgress(response, chunk.size, controller);
					return;
				} catch (error) {
					lastError = error;
					controller.abort();
					if (attempt < 3) {
						await new Promise((resolve) => setTimeout(resolve, attempt * 700));
					}
				}
			}
			throw lastError || new Error("资源下载失败");
		});
		return new Blob(parts, { type: payload.type });
	}

	async function loadPayload(name, url, payload) {
		const blob = await loadChunks(url, name, payload);
		return new Response(blob, {
			status: 200,
			headers: {
				"Content-Type": payload.type,
				"Content-Length": String(payload.size),
			},
		});
	}

	window.fetch = function jingxinFetch(input, init) {
		const requestUrl = new URL(
			typeof input === "string" ? input : input.url,
			location.href,
		);
		const name = requestUrl.pathname.split("/").pop();
		const payload = payloads[name];
		if (!payload || requestUrl.origin !== location.origin) {
			return nativeFetch(input, init);
		}
		if (!loading.has(name)) {
			const versionedUrl = new URL(requestUrl.href);
			versionedUrl.searchParams.set("bundle", "123");
			loading.set(name, loadPayload(name, versionedUrl.href, payload));
		}
		return loading.get(name);
	};

	reportProgress();
	window.JingxinLoader = {
		finish() {
			if (percentElement) {
				percentElement.textContent = "100%";
			}
			if (barElement) {
				barElement.style.width = "100%";
			}
			if (detailElement) {
				detailElement.textContent = "一念清静，庭院已开";
			}
			if (speedElement) {
				speedElement.textContent = "点击画面开始游览";
			}
		},
	};
})();
