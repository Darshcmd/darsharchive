<script lang="ts">
    import "$lib/i18n";
    import "../app.css";
    import { isLoading } from "svelte-i18n";
    import Header from "$lib/components/Header.svelte";
    import Sidebar from "$lib/components/Sidebar.svelte";
    import { onMount } from "svelte";
    import { goto } from "$app/navigation";
    import { page } from "$app/state";
    // Images
    import FrameImg from "$lib/assets/images/frame.webp";
    import GuraSpinImg from "$lib/assets/images/4x.webp";

    let { children } = $props();

    onMount(() => {
        // Handle redirect from 404 page
        const params = new URLSearchParams(window.location.search);
        const redirect = params.get("redirect");
        if (redirect) {
            // The path is already stripped of base path by 404.html, just navigate
            goto(redirect || "/");
        }
    });
</script>

<svelte:head>
    <link rel="canonical" href={`https://darsh-archive.vercel.app${page.url.pathname === "/" ? "/" : page.url.pathname.replace(/\/$/, "")}`} />
</svelte:head>

<div id="app">
    <img src={FrameImg} class="frame" alt="">
    <div class="polka"></div>
    <div class="crt"></div>

    {#if $isLoading}
        <center class="loading-container">
            <img class="loading-img" src={GuraSpinImg} alt="" loading="lazy" />
            <h1>...</h1>
        </center>
    {:else}
        <Header />
        <Sidebar />
        <main>
            {@render children()}
        </main>
    {/if}
</div>

<style>
    .frame {
        position: fixed;
        top: 0;
        left: 0;
        height: 100dvh;
        width: 100dvw;

        pointer-events: none;
		transition: 0s;
        z-index: 999999999;
    }

    .polka {
        position: fixed;
        top: 0;
        left: 0;
        height: 100%;
        width: 100%;

        pointer-events: none;
        opacity: var(--polka-opacity);
        background-image: var(--polka-image);
        mask-image: -moz-linear-gradient(
            180deg,
            transparent 60%,
            rgba(0, 0, 0, 1) 100%
        );
        mask-image: -webkit-linear-gradient(
            180deg,
            transparent 60%,
            rgba(0, 0, 0, 1) 100%
        );
        mask-image: linear-gradient(
            180deg,
            transparent 60%,
            rgba(0, 0, 0, 1) 100%
        );
        z-index: -1;
    }

      .crt {
            position: fixed;
            height: 100%;
            width: 100%;
            top:            0;
            left:           0;

            background:     repeating-linear-gradient(var(--scanline-color), var(--scanline-color) 3px, transparent 3px, transparent 10px);
            pointer-events: none;

            animation:      scanlines-scroll 15s infinite linear;
            z-index:        1001;
        }

        @keyframes scanlines-scroll {
            0% {
            background-position: 0 0;
            }
            100% {
            background-position: 0 100px;
            }
        }

    main {
        display: flex;
        flex-direction: column;
        justify-content: center;
    }

    .loading-container {
        margin-top: 30vh;
    }

    .loading-img {
        width: clamp(7rem, 10vw, 15%);
    }
</style>
