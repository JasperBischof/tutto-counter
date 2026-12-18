import { onBeforeUnmount, watch, type Ref } from "vue";

// Keeps the screen on while `active` is true. Browsers drop the lock when the
// page is hidden, so it is requested again when the page becomes visible.
export function useWakeLock(active: Ref<boolean>) {
	let lock: WakeLockSentinel | null = null;

	async function request() {
		if (!active.value || lock || document.visibilityState !== "visible") return;
		try {
			lock = await navigator.wakeLock?.request("screen");
			lock?.addEventListener("release", () => (lock = null));
		} catch {
			// Not supported or not allowed; the app works without it.
		}
	}

	function release() {
		lock?.release().catch(() => {});
		lock = null;
	}

	watch(active, (on) => (on ? request() : release()), { immediate: true });
	document.addEventListener("visibilitychange", request);
	onBeforeUnmount(() => {
		document.removeEventListener("visibilitychange", request);
		release();
	});
}

