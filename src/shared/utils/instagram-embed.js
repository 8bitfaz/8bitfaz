// Shared Instagram reels data + embed loader, used by the Videos app
// and the About 8bitfaz window (which shows the same reels).

export const REELS_8BITFAZ = [
    { title: "Important Talk!", date: "17 Oct 2026", id: "Del2vrxK8dD" },
    { title: "Trying Italy\u2019s delicacy (bottarga) the right way!", date: "22 Aug 2026", id: "DcVpILCqiHb" },
    { title: "Trying Greece\u2019s Ypovrichio (Submarine Sweet) the right way!", date: "8 Aug 2026", id: "Dbxa0clKq7o" },
];

export const REELS_FICR = [
    { title: "Skyscanner 2027 Travel Trends", date: "26 Nov 2026", id: "DgNDf3UB5D0" },
    { title: "I tried Fried Milk!", date: "19 Nov 2026", id: "Df7B84NhUjf" },
    { title: "What is Ackee?", date: "12 Nov 2026", id: "DfpAZhahNPs" },
];

export function reelBlock(reel) {
    const url = `https://www.instagram.com/reel/${reel.id}/`;
    return `
    <div style="margin: 14px 0;">
      <p style="margin: 0 0 6px; font-size: 14px;"><strong>&#9654; ${reel.title}</strong> &mdash; ${reel.date}</p>
      <blockquote class="instagram-media" data-instgrm-permalink="${url}" data-instgrm-version="14" style="margin: 0 auto !important; max-width: 540px;">
        <a href="${url}" target="_blank" rel="noopener">Watch &ldquo;${reel.title}&rdquo; on Instagram</a>
      </blockquote>
    </div>`;
}

// Load Instagram's embed script once, then render any embeds on the page.
export function loadInstagramEmbeds() {
    const processEmbeds = () => {
        if (window.instgrm && window.instgrm.Embeds) {
            window.instgrm.Embeds.process();
        }
    };
    if (!document.querySelector('script[src="https://www.instagram.com/embed.js"]')) {
        const script = document.createElement('script');
        script.async = true;
        script.src = 'https://www.instagram.com/embed.js';
        script.onload = () => {
            processEmbeds();
            setTimeout(processEmbeds, 1200);
        };
        document.head.appendChild(script);
    } else {
        processEmbeds();
        setTimeout(processEmbeds, 1200);
    }
}
