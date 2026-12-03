import { Application } from '../../system/application.js';
import { ICONS } from '../../config/icons.js';
import {
    REELS_PARTNERSHIPS,
    thumbnailReelGrid2x2,
    bindThumbnailReels,
} from '../../shared/utils/instagram-embed.js';
import { phoneTitlebarOptions, addCloseHitArea } from '../../shared/utils/phone-close-only.js';

// Faz's brand partnerships. Round 6: 2x2 grid — two videos on top,
// two underneath, medium 2:3 posters that fill the tall portrait
// window. Bigger than round 5's small 48px row, smaller than round
// 4's huge full-width stack. Each still expands into the full
// Instagram embed when clicked and collapses again.
const partnershipsContent = `
  <div class="faz-partnerships" style="padding: 12px; overflow-y: auto; height: 100%; box-sizing: border-box; max-width: 100%; overflow-wrap: break-word;">
    <p style="margin: 0 0 12px;">Some of the brands I've worked with. Click a video to watch it.</p>
    ${thumbnailReelGrid2x2(REELS_PARTNERSHIPS)}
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
            // v15: phone/touch only — Close button only (see
            // phone-close-only.js). Desktop keeps all three buttons.
            ...phoneTitlebarOptions(),
        });
        addCloseHitArea(win);

        win.$content.html(partnershipsContent);
        return win;
    }

    async _onLaunch() {
        bindThumbnailReels(this.win.$content[0]);
    }
}
