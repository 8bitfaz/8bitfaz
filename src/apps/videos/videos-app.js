import { Application } from '../../system/application.js';
import { ICONS } from '../../config/icons.js';

const REELS_8BITFAZ = [
    { title: "Important Talk!", date: "17 Oct 2026", id: "Del2vrxK8dD" },
    { title: "Trying Italy\u2019s delicacy (bottarga) the right way!", date: "22 Aug 2026", id: "DcVpILCqiHb" },
    { title: "Trying Greece\u2019s Ypovrichio (Submarine Sweet) the right way!", date: "8 Aug 2026", id: "Dbxa0clKq7o" },
];

const REELS_FICR = [
    { title: "Skyscanner 2027 Travel Trends", date: "26 Nov 2026", id: "DgNDf3UB5D0" },
    { title: "I tried Fried Milk!", date: "19 Nov 2026", id: "Df7B84NhUjf" },
    { title: "What is Ackee?", date: "12 Nov 2026", id: "DfpAZhahNPs" },
];

function reelBlock(reel) {
    const url = `https://www.instagram.com/reel/${reel.id}/`;
    return `
    <div style="margin: 12px 0;">
      <p style="margin: 0 0 4px;"><strong>&#9654; ${reel.title}</strong> &mdash; ${reel.date}</p>
      <blockquote class="instagram-media" data-instgrm-permalink="${url}" data-instgrm-version="14">
        <a href="${url}" target="_blank" rel="noopener">Watch &ldquo;${reel.title}&rdquo; on Instagram</a>
      </blockquote>
    </div>`;
}

const videosContent = `
  <div class="faz-videos" style="padding: 12px; overflow-y: auto; height: 100%; box-sizing: border-box;">
    <p style="margin-top: 0;">Latest reels from both accounts. More on Instagram and TikTok.</p>
    <h4 style="margin: 12px 0 4px;">@8bitfaz</h4>
    ${REELS_8BITFAZ.map(reelBlock).join("")}
    <h4 style="margin: 12px 0 4px;">@food.i.cant.read</h4>
    ${REELS_FICR.map(reelBlock).join("")}
    <div style="display: flex; gap: 6px; flex-wrap: wrap; margin-top: 10px;">
      <button type="button" data-link="https://instagram.com/8bitfaz">More on Instagram</button>
      <button type="button" data-link="https://www.tiktok.com/@8bitfaz">More on TikTok</button>
    </div>
  </div>
`;

export class VideosApp extends Application {
    static config = {
        id: "videos",
        title: "Videos",
        description: "Faz's latest reels from @8bitfaz and @food.i.cant.read.",
        icon: ICONS.mediaPlayer, category: "",
        width: 600,
        height: 540,
        resizable: true,
        isSingleton: true,
        tips: [
            "Open Videos from the desktop to watch Faz's latest reels from both accounts.",
        ],
    };

    constructor(config) {
        super(config);
    }

    _createWindow() {
        const win = new $Window({
            id: this.id,
            title: this.title,
            outerWidth: this.width,
            outerHeight: this.height,
            resizable: this.resizable,
            icons: this.icon,
        });

        win.$content.html(videosContent);
        return win;
    }

    async _onLaunch() {
        const contentElement = this.win.$content[0];
        contentElement.querySelectorAll('[data-link]').forEach((btn) => {
            btn.addEventListener('click', () => {
                window.open(btn.getAttribute('data-link'), '_blank', 'noopener');
            });
        });

        // Load Instagram's embed script once, then render the embeds.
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
}
