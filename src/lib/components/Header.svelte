<script lang="ts">
    import { get } from "svelte/store";
    import { base, resolve } from "$app/paths";
    import { locale } from "svelte-i18n";
    import { onMount } from "svelte";
    // Images
    import YoutubeIcon from "$lib/assets/svg/youtube.svg";
    import GithubIcon from "$lib/assets/svg/github-142-svgrepo-com.svg";
    import EmailIcon from "$lib/assets/svg/at-svgrepo-com.svg";

    let userLocale = $state(getLocale());
    let theme: "light" | "dark" = $state("dark");
    let palette: "pink" | "amber" | "green" | "mono" = $state("pink");

    function applyTheme(key: "theme" | "palette", value: string) {
        const root = document.documentElement;
        root.classList.add("theme-switching");
        root.dataset[key] = value;
        localStorage.setItem(key, value);
        setTimeout(() => root.classList.remove("theme-switching"), 400);
    }

    function toggleTheme() {
        theme = theme === "dark" ? "light" : "dark";
        applyTheme("theme", theme);
    }

    onMount(() => {
        theme = document.documentElement.dataset.theme === "light" ? "light" : "dark";
        const savedPalette = document.documentElement.dataset.palette;
        palette = savedPalette === "amber" || savedPalette === "green" || savedPalette === "mono" ? savedPalette : "pink";
        const savedLocale = localStorage.getItem("locale");
        if (savedLocale) {
            locale.set(savedLocale);
            userLocale = savedLocale;
        }
    });

    function getLocale(): string {
        const userLocale = get(locale)?.substring(0, 2);
        if (!(userLocale || userLocale === "en" || userLocale === "fr" || userLocale === "hi")) {
            locale.set("en");
            return "en";
        }

        return userLocale;
    }

    function updateLocale() {
        const strippedLocale = userLocale.substring(0, 2);

        localStorage.setItem("locale", strippedLocale);
        locale.set(strippedLocale);
    }
</script>

<header>
    <a href={resolve("/")} class="titlebar">
        <svg class="titlebar-image" viewBox="0 0 16 16" aria-hidden="true"><path d="M1 1h14v1h-14zM1 2h1v1h-1zM14 2h1v1h-1zM1 3h1v1h-1zM3 3h5v1h-5zM14 3h1v1h-1zM1 4h1v1h-1zM3 4h1v1h-1zM8 4h1v1h-1zM14 4h1v1h-1zM1 5h1v1h-1zM3 5h1v1h-1zM9 5h1v1h-1zM14 5h1v1h-1zM1 6h1v1h-1zM3 6h1v1h-1zM9 6h1v1h-1zM14 6h1v1h-1zM1 7h1v1h-1zM3 7h1v1h-1zM9 7h1v1h-1zM14 7h1v1h-1zM1 8h1v1h-1zM3 8h1v1h-1zM8 8h1v1h-1zM14 8h1v1h-1zM1 9h1v1h-1zM3 9h5v1h-5zM11 9h2v1h-2zM14 9h1v1h-1zM1 10h1v1h-1zM14 10h1v1h-1zM1 11h14v1h-14zM6 12h4v1h-4zM4 13h8v1h-8z" /></svg>
        <h2 class="subtitle">Darsh</h2>
    </a>

    <div class="social">
        <!-- svelte-ignore a11y_invalid_attribute -->
        <a aria-label="email" href="mailto:darsh.codes@gmail.com">
            <img class="social-link social-link-img" src={EmailIcon} alt="" />
        </a>

        <a aria-label="github" href="https://github.com/Darshcmd" target="_blank" rel="noreferrer">
            <img class="social-link social-link-img" src={GithubIcon} alt="" />
        </a>

        <a aria-label="youtube" href="https://www.youtube.com/@dxrsh" target="_blank" rel="noreferrer">
            <img class="social-link social-link-img" src={YoutubeIcon} alt="" />
        </a>

        <a aria-label="linkedin" href="https://www.linkedin.com/in/darshsoni04/" target="_blank" rel="noreferrer">
            <img
                class="social-link social-link-img"
                src={`${base}/assets/icons/linkedin.svg`}
                alt=""
            />
        </a>

        <button
            class="theme-toggle"
            onclick={toggleTheme}
            aria-label={theme === "dark" ? "switch to light mode" : "switch to dark mode"}
            title={theme === "dark" ? "light mode" : "dark mode"}
        >
            {#if theme === "dark"}
                <svg viewBox="0 0 16 16" aria-hidden="true">
                    <path d="M7 0h2v3H7zM7 13h2v3H7zM0 7h3v2H0zM13 7h3v2h-3zM2 2h2v2H2zM12 2h2v2h-2zM2 12h2v2H2zM12 12h2v2h-2zM5 5h6v6H5z" />
                </svg>
            {:else}
                <svg viewBox="0 0 16 16" aria-hidden="true">
                    <path d="M6 1h4v1h2v1h1v2h-3V4H8v1H7v2H6v2h1v2h1v1h2v-1h3v2h-1v1h-2v1H6v-1H4v-1H3v-1H2V9H1V7h1V5h1V4h1V3h2z" />
                </svg>
            {/if}
        </button>

        <select
            name="palette"
            class="lang-selector"
            aria-label="colour theme"
            title="colour theme"
            bind:value={palette}
            onchange={() => applyTheme("palette", palette)}
        >
            <option value="pink">pink</option>
            <option value="amber">amber</option>
            <option value="green">green</option>
            <option value="mono">mono</option>
        </select>

        <select
            name="lang"
            class="lang-selector"
            bind:value={userLocale}
            onchange={() => updateLocale()}
        >
            <option value="en">en</option>
            <option value="fr">fr</option>
            <option value="hi">hi</option>
        </select>
    </div>
</header>
<div class="spacer"></div>

<style>
	:root {
		--spacing: clamp(1.5rem, 2vw, 5rem);
	}

    header {
        position: fixed;
        top: 0;
        left: 0;
        height: calc(var(--header-height) + var(--spacing));
        width: 100%;

        display: flex;
        justify-content: space-between;
        align-items: center;

        background-color: var(--color-bg);
        border-bottom: var(--border-width) solid var(--color-border);
        padding: var(--padding-m) var(--padding-main-x);
        padding-top: calc(var(--spacing) + 1rem);

        z-index: 1000;
    }

	.titlebar {
		background: linear-gradient(transparent, var(--color-accent)) center
            no-repeat;
        background-position: 0px 100px;
        border-bottom: var(--border-width) solid transparent;
        border-top: var(--border-width) solid transparent;
		text-decoration: none;
		transition: .2s cubic-bezier(0,1.8,1,-1.51);
	}
	.titlebar:hover {
		background-position: 0px 7px;
        border-bottom: var(--border-width) solid var(--color-accent);
	}

    .titlebar,
    .social {
        display: flex;
        align-items: center;
        gap: var(--padding-m);
    }
    .titlebar,
    .titlebar-image {
        height: 100%;
    }
    .titlebar-image {
        aspect-ratio: 1;
        fill: var(--color-border);
        shape-rendering: crispEdges;
    }
    .titlebar:hover .titlebar-image {
        fill: var(--color-accent);
    }

    .social-link {
        display: grid;
        place-content: center;
        height: 1.3em;
    }
    .social-link-img {
        filter: var(--icon-filter);
    }
    .social a:hover .social-link-img {
        filter: var(--icon-filter-hover);
    }

    .theme-toggle {
        display: grid;
        place-content: center;
        height: 1.3em;
        width: 1.3em;
    }
    .theme-toggle svg {
        width: 100%;
        height: 100%;
        fill: var(--color-border);
        shape-rendering: crispEdges;
    }
    .theme-toggle:hover svg {
        fill: var(--color-accent);
    }

    .lang-selector {
        color: var(--color-border);
        font-weight: bold;
    }

    .spacer {
        height: calc(var(--header-height) + var(--spacing));
    }
</style>
