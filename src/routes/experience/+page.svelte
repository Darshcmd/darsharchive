<script lang="ts">
    import Separator from "$lib/components/Separator.svelte";
    import Window from "$lib/components/Window.svelte";
    import { base } from "$app/paths";

    const experiences = [
        {
            title: "Summer AI Intern",
            organization: "Centre for Cyber Physical Systems (VIT Chennai)",
            duration: "May - Aug 2026",
            type: "Internship",
            link: "#",
            image: "/assets/experience/vitc.jpg",
            description:
                "Worked as a Summer AI Intern at the Centre for Cyber Physical Systems (CCPS), VIT Chennai."
        },
        {
            title: "Space Tech Intern",
            organization: "Bharat Space Education Research Centre (BSERC)",
            duration: "Jan - Apr 2026",
            type: "Internship",
            link: "#",
            image: "/assets/experience/bserc.png",
            description:
                "Completed a winter internship at BSERC, collaborating with India Space Labs and IIT Madras."
        },
        {
            title: "Open Source Contributor",
            organization: "Girl Script Summer of Code (GSSOC)",
            duration: "Jul - Oct 2025",
            type: "Open Source",
            link: "#",
            image: "/assets/experience/girlscript.png",
            description:
                "Contributed to open-source projects and community-driven repositories during GirlScript Summer of Code (GSSOC'25)."
        },
        {
            title: "Team Lead",
            organization: "French Club (VIT Chennai)",
            duration: "Jul 2025 - Apr 2026",
            type: "Leadership",
            link: "#",
            image: "/assets/experience/fc.png",
            description:
                "Worked as Team Lead for the French Club, VIT Chennai, coordinating activities and leading the design, marketing, and event departments."
        },
        {
            title: "Design Team Member",
            organization: "Animation Club (VIT Chennai)",
            duration: "Aug 2025 - Apr 2026",
            type: "Design",
            link: "#",
            image: "/assets/experience/ac.png",
            description:
                "Worked as a Design Team Member for Animation Club, VIT Chennai, contributing to creative and visual work."
        },
        {
            title: "Student Ambassador",
            organization: "Google Gemini, Communique",
            duration: "Aug 2025 - Jan 2026",
            type: "Ambassador Program",
            link: "https://www.linkedin.com/in/darshsoni04/details/experience/",
            image: "/assets/experience/gsa.png",
            description:
                "Represented Google Gemini initiatives and helped students explore AI tools and learning opportunities."
        },
        {
            title: "Community Member",
            organization: "GDG Jaipur",
            duration: "2025 - present",
            type: "Community",
            link: "#",
            image: "/assets/experience/gdg.png",
            description:
                "Part of the GDG Jaipur community, connected with developer ecosystem, events, and community learning."
        },
        {
            title: "University",
            organization: "Vellore Institute of Technology, Chennai",
            duration: "Jul 2024 - Jul 2028 (ongoing)",
            type: "Education",
            link: "#",
            image: "/assets/experience/vitc.jpg",
            description:
                "Pursuing Computer Science Engineering with specialisation in AI & Robotics."
        },
        {
            title: "Highschool",
            organization: "Maheshwari Public School, Jaipur",
            duration: "2011 - 2024",
            type: "Education",
            link: "#",
            image: "/assets/experience/mps.png",
            description:
                "Completed my high school education at Maheshwari Public School, Jaipur."
        }
    ];

    type Mentor = {
        name: string;
        role: string;
        organization: string;
        image?: string; // local file under static/assets/mentors; initials tile if missing
        link: string;
        action?: string;
    };

    const mentors: Mentor[] = [
        {
            name: "Dr. Manas Ranjan Prusty",
            role: "Director, Centre for Cyber Physical Systems",
            organization: "Vellore Institute of Technology, Chennai",
            link: "/LOR_Manas_Sir.pdf",
            action: "View LOR"
        },
        {
            name: "Dr. Ashis Tripathy",
            role: "Associate Professor, Computer Science",
            organization: "Vellore Institute of Technology, Chennai",
            image: "/assets/mentors/ashis.jpg",
            link: "/LOR_Ashis_Sir.pdf",
            action: "View LOR"
        },
        {
            name: "Dr. Natarajan B",
            role: "Associate Professor, Computer Science",
            organization: "Vellore Institute of Technology, Chennai",
            image: "/assets/mentors/natarajan.jpg",
            link: "#"
        },
        {
            name: "Dr. Rishikeshan CA",
            role: "Associate Professor, Computer Science",
            organization: "Vellore Institute of Technology, Chennai",
            link: "#"
        },
        {
            name: "Dr. Suseela S",
            role: "Associate Professor, Computer Science",
            organization: "Vellore Institute of Technology, Chennai",
            image: "/assets/mentors/suseela.jpg",
            link: "#"
        },
        {
            name: "Prashanth S.",
            role: "Senior Solution Engineer, GDG Jaipur",
            organization: "Google",
            link: "#"
        },
        {
            name: "Paresh Mayani",
            role: "CEO, GDG Jaipur",
            organization: "SolGuruz®",
            link: "#"
        },
        {
            name: "Ashok Saraswat",
            role: "Computer Science teacher at Highschool",
            organization: "Maheshwari Public School, Jaipur",
            image: "/assets/mentors/ashok.jpg",
            link: "#"
        }
    ];

    // images that failed to load fall back to the initials tile
    let failed: Record<string, boolean> = $state({});
    const initials = (name: string) =>
        name.replace(/^Dr\.\s*/, "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
</script>

<svelte:head>
    <title>Experience</title>
</svelte:head>

<h1 class="title">Experience</h1>

<Separator />

<Window title="~/experience">
    <div class="experience-list">
        {#each experiences as experience}
            <a class="experience-card" href={experience.link}>
                <img
                    class="experience-card__img"
                    src={experience.image.startsWith('/') ? base + experience.image : experience.image}
                    alt={experience.organization}
                />

                <div class="experience-card__info">
                    <div class="experience-card__top">
                        <h3>{experience.title}</h3>
                        <span>{experience.duration}</span>
                    </div>

                    <p class="experience-card__org">{experience.organization}</p>
                    <p class="experience-card__type">{experience.type}</p>
                    <p class="experience-card__desc">{experience.description}</p>
                </div>
            </a>
        {/each}
    </div>
</Window>

<Separator />

<Window title="~/mentors-and-referees">
    <div class="mentor-list">
        {#each mentors as mentor}
            <a class="mentor-card" href={mentor.link}>
                {#if mentor.image && !failed[mentor.name]}
                    <img
                        class="mentor-card__img"
                        src={base + mentor.image}
                        alt={mentor.name}
                        onerror={() => (failed[mentor.name] = true)}
                    />
                {:else}
                    <div class="mentor-card__img mentor-card__initials" aria-hidden="true">
                        {initials(mentor.name)}
                    </div>
                {/if}

                <div class="mentor-card__info">
                    <div class="mentor-card__top">
                        <h3>{mentor.name}</h3>

                        {#if mentor.action}
                            <span>{mentor.action}</span>
                        {/if}
                    </div>

                    <p>{mentor.role}</p>
                    <p>{mentor.organization}</p>
                </div>
            </a>
        {/each}
    </div>
</Window>

<style>
    .experience-list,
    .mentor-list {
        display: flex;
        flex-direction: column;
        gap: var(--padding-m);
    }

    .experience-card,
    .mentor-card {
        position: relative;
        display: grid;
        grid-template-columns: 5rem 1fr;
        gap: var(--padding-s);
        background-color: var(--color-dark);
        overflow: hidden;
        padding: var(--padding-s);
        text-decoration: none;
        color: inherit;
    }

    .experience-card:hover::before,
    .mentor-card:hover::before {
        content: "";
        position: absolute;
        top: 0%;
        left: -70%;
        height: 100%;
        width: 5rem;
        animation: shine 2s;
        background-color: var(--color-fg);
        opacity: 0.1;
        transform: skewX(-25deg);
        pointer-events: none;
    }

    .experience-card__img,
    .mentor-card__img {
        width: 100%;
        aspect-ratio: 1 / 1;
        object-fit: cover;
        background-color: var(--color-bg);
    }

    .mentor-card__initials {
        display: grid;
        place-content: center;
        border: var(--border-width) solid var(--color-border);
        color: var(--color-border);
        font-family: "Chicago 12", "departure-mono", monospace;
        font-size: clamp(1.2rem, 3vw, 2rem);
        letter-spacing: 0.05em;
    }

    .experience-card__info,
    .mentor-card__info {
        display: flex;
        flex-direction: column;
        justify-content: center;
        gap: 0.25rem;
    }

    .experience-card__top,
    .mentor-card__top {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: var(--padding-s);
    }

    .experience-card__top h3,
    .mentor-card__top h3 {
        margin: 0;
    }

    .experience-card__top span,
    .mentor-card__top span {
        white-space: nowrap;
        opacity: 0.7;
        font-size: 0.85rem;
    }

    .experience-card__org,
    .experience-card__type,
    .experience-card__desc,
    .mentor-card__info p {
        margin: 0;
    }

    .experience-card__org {
        opacity: 0.85;
    }

    .experience-card__type {
        opacity: 0.65;
    }

    .experience-card__desc {
        margin-top: 0.25rem;
        opacity: 0.75;
        line-height: 1.45;
    }

    .mentor-card__info p {
        opacity: 0.75;
    }

    @keyframes shine {
        0% {
            left: -20%;
            filter: blur(10px);
        }

        50% {
            filter: blur(0px);
        }

        100% {
            left: 110%;
            filter: blur(10px);
        }
    }

    @media screen and (max-width: 600px) {
        .experience-card,
        .mentor-card {
            grid-template-columns: 4rem 1fr;
        }

        .experience-card__top,
        .mentor-card__top {
            flex-direction: column;
            gap: 0.25rem;
        }

        .experience-card__top span,
        .mentor-card__top span {
            white-space: normal;
        }
    }
</style>
