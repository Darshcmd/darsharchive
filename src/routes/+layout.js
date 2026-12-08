import "$lib/i18n";
import { waitLocale } from "svelte-i18n";

export const prerender = true;

// wait for translations so every page (home included) is prerendered with real content
export const load = async () => {
    await waitLocale();
};
