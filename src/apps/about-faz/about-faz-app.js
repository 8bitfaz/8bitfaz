import { Application } from '../../system/application.js';
import { ICONS } from '../../config/icons.js';
import profilePhoto from '../../assets/8bitfaz-profile.jpg';
import {
    REELS_8BITFAZ,
    REELS_FICR,
    REELS_PARTNERSHIPS,
    thumbnailReelRow,
    bindThumbnailReels,
} from '../../shared/utils/instagram-embed.js';
import { phoneTitlebarOptions, addCloseHitArea } from '../../shared/utils/phone-close-only.js';

// Faz's words, verbatim. Videos are small clickable thumbnails that
// expand into the full Instagram embed (see instagram-embed.js).
const myWorldContent = `
  <div class="faz-about" style="padding: 10px; overflow-y: auto; height: 100%; box-sizing: border-box; max-width: 100%; overflow-wrap: break-word;">
    <div style="display: flex; gap: 8px; align-items: flex-start; flex-wrap: wrap;">
      <div style="flex: 1 1 220px; min-width: 0;">
        <p style="margin: 0 0 2px; line-height: 1.15;">Welcome to 8bitfaz.com. This is my space outside of social media and algorithms. A space that I own and where you can find everything I create.</p>
        <p style="margin: 0 0 2px; line-height: 1.15;">Feel free to hang about, play some games, draw on Paint, watch some videos and get to know me a little better.</p>
        <p style="margin: 0; line-height: 1.15;">I create colourful, light-hearted content centred around fun, curiosity and togetherness. My background is in media, filmmaking and illustration. Making videos is my art form and my way of expressing myself and exploring the world around me.</p>
      </div>
      <div style="flex: 0 0 auto;">
        <img src="${profilePhoto}" alt="Faz profile photo" style="width: 80px; height: 80px; object-fit: cover; border: 2px solid #808080; display: block;" />
      </div>
    </div>
    <hr style="margin: 4px 0;" />
    <h3 style="margin: 2px 0 1px; font-size: 16px;">Food I Can&rsquo;t Read</h3>
    <p style="margin: 0 0 2px; line-height: 1.15;">I&rsquo;m mostly known for my show, Food I Can&rsquo;t Read. It&rsquo;s the show where I eat food I can&rsquo;t read.</p>
    <p style="margin: 0 0 2px; line-height: 1.15;">While comedy is at its heart, the show is really a love letter to the many wonderful cultures that make up our world.</p>
    <p style="margin: 0 0 2px; line-height: 1.15;">The show now has over 1.3 million followers across platforms and over 10 million monthly views. What I&rsquo;m most proud of, though, is the incredible community that has formed around it.</p>
    ${thumbnailReelRow(REELS_FICR)}
    <hr style="margin: 4px 0;" />
    <h3 style="margin: 2px 0 1px; font-size: 16px;">8bitfaz</h3>
    <p style="margin: 0 0 2px; line-height: 1.15;">On my personal page, 8bitfaz, I experiment with all my other ideas and I show more of my world and the things I love.</p>
    ${thumbnailReelRow(REELS_8BITFAZ)}
    <hr style="margin: 4px 0;" />
    <h3 style="margin: 2px 0 1px; font-size: 16px;">Work with me</h3>
    <p style="margin: 0 0 2px; line-height: 1.15;">Alongside my own content, I make a living through presenting, filmmaking, editing, creative ideation, social media consultancy and brand partnerships.</p>
    <p style="margin: 0 0 2px; line-height: 1.15;">To find out more and see examples of my work, click on the Freelance Productions &amp; Consultations icon.</p>
    <p style="margin: 0 0 2px; line-height: 1.15;">Get in touch: <a href="mailto:hello@8bitfaz.com">hello@8bitfaz.com</a></p>
    ${thumbnailReelRow(REELS_PARTNERSHIPS)}
  </div>
`;

export class AboutFazApp extends Application {
    static config = {
        id: "about-faz",
        title: "My World",
        description: "All about Faz — his world, his videos, his work.",
        // v16: the window/taskbar icon matches the desktop icon
        // (ICONS.computer, as the DesktopExtension entry uses) — the
        // old ICONS.about was the template app's info bubble.
        icon: ICONS.computer, category: "",
        width: 640,
        height: 560,
        resizable: true,
        isSingleton: true,
        tips: [
            "Click the Food I Can't Read folder on the desktop to open Faz's food show on Instagram.",
            "Open Partnerships from the desktop to see Faz's brand work.",
        ],
    };

    constructor(config) {
        super(config);
        // Round 4: the taskbar is 34px now (was 28px), and windows open
        // centred in the full viewport — so a tall window's bottom would
        // slide under the taller bar. Keep My World slightly smaller by
        // default so it fits above the bar with "Work with me" visible.
        // Same content, same position — just a shorter default height
        // (6px of clearance above the taskbar on phone and desktop).
        if (typeof window !== "undefined") {
            this.height = Math.min(this.height, window.innerHeight - 80);
        }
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

        win.$content.html(myWorldContent);
        return win;
    }

    async _onLaunch() {
        const contentElement = this.win.$content[0];

        // Thumbnails expand into the full Instagram embed on click.
        bindThumbnailReels(contentElement);
    }
}
