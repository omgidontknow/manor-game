// Find an element on the page by id. Imports nothing, so any screen module can use it while loading.
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

export { $ };
