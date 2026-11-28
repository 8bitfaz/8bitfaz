import { Application } from '../../system/application.js';
import { ICONS } from '../../config/icons.js';
import {
    REELS_PARTNERSHIPS,
    largeThumbnailReelStack,
    bindThumbnailReels,
} from '../../shared/utils/instagram-embed.js';

// Faz's brand partnerships. Round 4: the four videos are shown LARGE,
// one full-width poster after another (not the small thumbnails), each
// expanding into the full Instagram embed when clicked.
const partnershipsContent = `
  <div class="faz-partnerships" style="padding: 12px; overflow-y: auto; height: 100%; box-sizing: border-box;">
    <p style="margin: 0 0 12px;">Some of the brands I've worked with. Click a video to watch it.</p>
    ${largeThumbnailReelStack(REELS_PARTNERSHIPS)}
    <p style="margin: 12px 0 0;">Want to work together? Email <a href="mailto:hello@8bitfaz.com">hello@8bitfaz.com</a>.</p>
  </div>
`;

export class PartnershipsApp extends Application {
    static config = {
        id: "partnerships",
        title: "Partnerships",
        description: "Faz's brand partnerships — Skyscanner, Subwaytakes, Nothing and Japan Eat.",
        icon: ICONS.handshake, category: "",
        width: 640,
        height: 560,
        resizable: true,
        isSingleton: true,
        tips: [
            "Click a video thumbnail to watch the partnership reel.",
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

        win.$content.html(partnershipsContent);
        return win;
    }

    async _onLaunch() {
        bindThumbnailReels(this.win.$content[0]);
    }
}
