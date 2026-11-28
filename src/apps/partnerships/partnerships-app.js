import { Application } from '../../system/application.js';
import { ICONS } from '../../config/icons.js';
import {
    REELS_PARTNERSHIPS,
    thumbnailReelRow,
    bindThumbnailReels,
} from '../../shared/utils/instagram-embed.js';

// Faz's brand partnerships. Same thumbnail treatment as My World: small
// clickable posters that expand into the full Instagram embed.
const partnershipsContent = `
  <div class="faz-partnerships" style="padding: 12px; overflow-y: auto; height: 100%; box-sizing: border-box;">
    <p style="margin: 0 0 4px;">Some of the brands Faz has worked with. Click a video to watch it.</p>
    <p style="margin: 0 0 8px; font-size: 11px; color: #404040;">See videos below</p>
    ${thumbnailReelRow(REELS_PARTNERSHIPS)}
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
