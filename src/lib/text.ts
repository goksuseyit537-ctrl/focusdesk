/** 1 Aufgabe, 2 Aufgaben. */
export const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`
