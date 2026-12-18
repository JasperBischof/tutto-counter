// A short buzz on Android; other platforms ignore it.
export function vibrate(pattern: number | number[]) {
	try {
		navigator.vibrate?.(pattern);
	} catch {
		// Ignore: haptics are optional.
	}
}
