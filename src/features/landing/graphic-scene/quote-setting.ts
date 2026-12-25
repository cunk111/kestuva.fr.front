// A number read from the address of the page, to try values without changing the code.
export function setting(name: string, standard: number) {
	const value = new URLSearchParams(window.location.search).get(name)
	return value === null ? standard : Number(value)
}
