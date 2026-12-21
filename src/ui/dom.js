// Find an element on the page by id. Imports nothing, so any screen module can use it while loading.
const $ = id => document.getElementById(id);

export { $ };
