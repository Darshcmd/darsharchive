<script lang="ts">
	// Images
	import { base } from "$app/paths";
	import EmailIcon from "$lib/assets/svg/at-svgrepo-com.svg";
	import StarImg from "$lib/assets/images/star.gif";
	import GithubIcon from "$lib/assets/svg/github-142-svgrepo-com.svg";
	import YoutubeIcon from "$lib/assets/svg/youtube.svg";

	type SocialApp = "GitHub" | "LinkedIn" | "YouTube" | "Mail" | "DEV" | "X";
	type Props = {
		socialApp: SocialApp;
		name: string;
		linkText: string;
		link: string;
	}

	const { socialApp, name, linkText, link }: Props = $props();
</script>

<a href={link} class="container" target="_blank">
	<div class="container__img">
		{#if socialApp === "GitHub"}
			<img class="svg-icon" src={GithubIcon} alt="GitHub icon" />
		{:else if socialApp === "LinkedIn"}
			<img class="svg-icon" src={`${base}/assets/icons/linkedin.svg`} alt="LinkedIn icon" />
		{:else if socialApp === "YouTube"}
			<img class="svg-icon" src={YoutubeIcon} alt="YouTube icon" />
		{:else if socialApp === "Mail"}
			<img class="svg-icon" src={EmailIcon} alt="Email icon" />
		{:else if socialApp === "DEV"}
			<svg class="svg-icon" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="currentColor">
				<path d="M7.42 10.05c-.18-.16-.46-.23-.84-.23H6l.02 2.44.04 2.45.56-.02c.41 0 .63-.07.83-.26.24-.24.26-.36.26-2.2 0-1.91-.02-1.96-.29-2.18zM0 4.94v14.12h24V4.94H0zM8.56 15.3c-.44.58-1.06.77-2.53.77H4.71V8.53h1.4c1.67 0 2.16.18 2.6.9.27.43.29.6.32 2.57.05 2.23-.02 2.73-.47 3.3zm5.09-5.47h-2.47v1.77h1.52v1.28l-.72.04-.75.03v1.77l1.22.03 1.2.04v1.28h-1.6c-1.53 0-1.6-.01-1.87-.3l-.3-.28v-3.16c0-3.02.01-3.18.25-3.48.23-.31.25-.31 1.88-.31h1.64v1.3zm4.68 5.45c-.17.43-.64.79-1 .79-.18 0-.45-.15-.67-.39-.32-.32-.45-.63-.82-2.08l-.9-3.39-.45-1.67h.76c.4 0 .75.02.75.05 0 .06 1.16 4.54 1.26 4.83.04.15.32-.7.73-2.3l.66-2.52.74-.04c.4-.02.73 0 .73.04 0 .14-1.67 6.38-1.8 6.68z"/>
			</svg>
		{:else if socialApp === "X"}
			<svg class="svg-icon" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="currentColor">
				<path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24h-6.627l-5.1-6.658-5.856 6.658H2.306l7.73-8.835L1.684 2.25h6.81l4.612 6.053L17.77 2.25h.474zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
			</svg>
		{/if}
	</div>

	<div class="container__text">
		<h2>{name}</h2>
		<h3>{linkText}</h3>
	</div>

	<img class="container__star" src={StarImg} alt="Mario Bros Star" />
</a>

<style>
	.container {
		position: relative;
	
		display: flex;
		flex-direction: row;
		flex-wrap: wrap;
		align-items: center;
		align-self: stretch;
		gap: var(--padding-m);

		background: linear-gradient(var(--color-bg), var(--color-border)) center no-repeat;
		background-position: 0px 300px;
		border: var(--border-width) solid var(--color-fg);
		padding: var(--padding-m);
		text-decoration: none;
	}
	.container:hover {
		background-position: 0px 0px;
		box-shadow: 0 0 10px 1px var(--color-border);
		padding: var(--padding-m);
	}

	.container__img {
		width: 3rem;
	}
	.container__img img {
		height: auto;
		width: 100%;
	}
	.container__img .svg-icon {
		filter: var(--icon-mono-filter);
		height: 100%;
		width: 100%;
	}

	/* .container:hover .container__text * {
		color: var(--color-bg);
	} */

	.container__star {
		height: 3rem;
		width: auto;
		position: absolute;
		right: -1.5rem;
		top: -1.5rem;

		display: none;
	}
	.container:hover .container__star {
		display: block;
	}

	/* RESPONSIVE */
	@media screen and (max-width: 728px) {
		.container {
			width: 100%;
		}
	}
</style>
