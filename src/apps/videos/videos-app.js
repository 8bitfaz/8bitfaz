import { Application } from '../../system/application.js';
import { ICONS } from '../../config/icons.js';
import {
    REELS_8BITFAZ,
    REELS_FICR,
    reelBlock,
    loadInstagramEmbeds,
} from '../../shared/utils/instagram-embed.js';

// Videos first, right at the top — the intro line lives at the bottom now.
const videosContent = `
  <div class="faz-videos" style="padding: 12px; overflow-y: auto; height: 100%; box-sizing: border-box;">
    <h3 style="margin: 0 0 4px; font-size: 16px;">@8bitfaz</h3>
    ${REELS_8BITFAZ.map(reelBlock).join("")}
    <h3 style="margin: 16px 0 4px; font-size: 16px;">@food.i.cant.read</h3>
    ${REELS_FICR.map(reelBlock).join("")}
    <p style="margin-top: 12px;">Latest reels from both accounts. More on Instagram and TikTok.</p>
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
        width: 680,
        height: 620,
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
        loadInstagramEmbeds();
    }
}
