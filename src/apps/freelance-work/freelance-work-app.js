import { Application } from '../../system/application.js';
import { ICONS } from '../../config/icons.js';
import {
    REELS_FREELANCE,
    thumbnailReelBlock,
    bindThumbnailReels,
} from '../../shared/utils/instagram-embed.js';
import { phoneTitlebarOptions, addCloseHitArea } from '../../shared/utils/phone-close-only.js';

// Faz's words, verbatim. Round 5: back to SMALL thumbnails like
// My World — one small 48px poster under each section, expanding into
// the full Instagram embed when clicked and collapsing again, so the
// text and the next section stay visible. Round 4's large two-across
// grid was too big to read anything around it, so the sections stack
// vertically again, each with its video small underneath.
const freelanceContent = `
  <div class="faz-freelance" style="padding: 12px; overflow-y: auto; height: 100%; box-sizing: border-box; max-width: 100%; overflow-wrap: break-word;">
    <h2 style="margin: 0 0 8px; font-size: 20px; line-height: 1.3;">Freelance &amp; Creative Work</h2>
    <p style="margin: 0 0 8px;">Alongside my own content, I work as a freelance digital producer, creative consultant and presenter, collaborating with artists, individuals, brands and cultural organisations.</p>
    <p style="margin: 0 0 8px;">Here are some examples of my work.</p>
    <hr />
    <div style="margin: 10px 0;">
      <h3 style="margin: 0 0 4px; font-size: 16px; line-height: 1.3;">Moomin</h3>
      <p style="margin: 0 0 8px;">I wrote, directed, filmed and edited this video with the lovely Beatrix. It was an honour to share her story with hundreds of thousands of people.</p>
      ${thumbnailReelBlock(REELS_FREELANCE[0])}
    </div>
    <div style="margin: 10px 0;">
      <h3 style="margin: 0 0 4px; font-size: 16px; line-height: 1.3;">A View from a Bridge</h3>
      <p style="margin: 0 0 8px;">I&rsquo;ve collaborated on and produced several videos for A View from a Bridge. It&rsquo;s a long-running creative collaboration with my friend Joe Bloom and one that I&rsquo;m very proud of.</p>
      ${thumbnailReelBlock(REELS_FREELANCE[1])}
    </div>
    <div style="margin: 10px 0;">
      <h3 style="margin: 0 0 4px; font-size: 16px; line-height: 1.3;">Mona Chalabi</h3>
      <p style="margin: 0 0 8px;">I worked with Mona Chalabi on her book campaign, collaborating on the ideation, production, filming and editing of the main campaign video and a series of creative short-form videos.</p>
      ${thumbnailReelBlock(REELS_FREELANCE[2])}
    </div>
    <div style="margin: 10px 0;">
      <h3 style="margin: 0 0 4px; font-size: 16px; line-height: 1.3;">Refugee Week</h3>
      <p style="margin: 0 0 8px;">I was the lead artist for Refugee Week 2025, creating the main campaign artwork as well as leading on the digital campaign and social media.</p>
      <p style="margin: 0 0 8px;">Here&rsquo;s a little video about my artwork and how I made it.</p>
      ${thumbnailReelBlock(REELS_FREELANCE[3])}
    </div>
    <div style="margin: 10px 0;">
      <h3 style="margin: 0 0 4px; font-size: 16px; line-height: 1.3;">Events &amp; Digital Storytelling</h3>
      <p style="margin: 0 0 8px;">I work with artists and organisations to turn their projects and live events into engaging digital stories. I particularly enjoy finding creative ways to extend the life of a project beyond the event itself, making it accessible to new and much wider audiences online.</p>
      ${thumbnailReelBlock(REELS_FREELANCE[4])}
    </div>
    <hr />
    <h3 style="margin: 10px 0 4px; font-size: 16px; line-height: 1.3;">Presenting &amp; Hosting</h3>
    <p style="margin: 0 0 8px;">I also work as a presenter and host across cultural events, festivals and panel discussions.</p>
    <hr />
    <h3 style="margin: 10px 0 4px; font-size: 16px; line-height: 1.3;">Social Media &amp; Creative Consultancy</h3>
    <p style="margin: 0 0 8px;">I&rsquo;ve worked with dozens of individuals and organisations to develop social media strategies, creative concepts and original digital formats.</p>
    <p style="margin: 0 0 8px;">I work across the entire creative process, from consultation, strategy and ideation to production, publishing and social media management.</p>
    <p style="margin: 0;">If you like my work and would like to collaborate, feel free to email me at <a href="mailto:hello@8bitfaz.com">hello@8bitfaz.com</a>.</p>
  </div>
`;

export class FreelanceWorkApp extends Application {
    static config = {
        id: "freelance-work",
        title: "Freelance Productions and Consultations",
        description: "Faz's freelance production and consultancy work.",
        icon: ICONS.briefcase, category: "",
        width: 640,
        height: 560,
        resizable: true,
        isSingleton: true,
        tips: [
            "Read about Faz's freelance work — Moomin, A View from a Bridge, Mona Chalabi and more.",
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

        win.$content.html(freelanceContent);
        return win;
    }

    async _onLaunch() {
        bindThumbnailReels(this.win.$content[0]);
    }
}
