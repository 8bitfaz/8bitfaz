import { Application } from '../../system/application.js';
import { ICONS } from '../../config/icons.js';
import profilePhoto from '../../assets/8bitfaz-profile.jpg';
import {
    REELS_8BITFAZ,
    REELS_FICR,
    reelBlock,
    loadInstagramEmbeds,
} from '../../shared/utils/instagram-embed.js';

const aboutContent = `
  <div class="faz-about" style="padding: 12px; overflow-y: auto; height: 100%; box-sizing: border-box;">
    <div style="display: flex; gap: 14px; align-items: flex-start; flex-wrap: wrap;">
      <div style="flex: 1 1 220px;">
        <p style="margin: 0 0 4px;"><strong>8bitfaz</strong></p>
        <p style="margin: 0 0 8px;">Digital producer &bull; illustrator &bull; comedian &bull; weird internet explorer</p>
        <p>I&rsquo;m Hossam Fazulla (Faz). I make playful, culture-driven work across video, illustration, and internet storytelling.</p>
        <p>This website is humble and simple for now, but I&rsquo;ll keep building it. At least it&rsquo;s my own space and not just a social media profile. Thanks for visiting, by the way.</p>
        <p>Available for collaborations and brand deals, if they&rsquo;re the good ones.</p>
      </div>
      <div style="flex: 0 0 auto;">
        <img src="${profilePhoto}" alt="Faz profile photo" style="width: 150px; height: 150px; object-fit: cover; border: 2px solid #808080; display: block;" />
      </div>
    </div>
    <div class="field-row" style="margin-top: 10px; display: flex; gap: 6px; flex-wrap: wrap;">
      <button type="button" data-link="https://instagram.com/8bitfaz">Instagram</button>
      <button type="button" data-link="https://www.tiktok.com/@8bitfaz">TikTok</button>
      <button type="button" data-link="mailto:hello@8bitfaz.com">Email me</button>
      <button type="button" data-app="videos">Videos</button>
    </div>
    <hr />
    <h4 style="margin: 10px 0 4px;">&#127836; Food I Can&rsquo;t Read</h4>
    <p style="margin: 0 0 6px;">Short-form food reviews of products with labels I can&rsquo;t read. Mostly comedy, sometimes genuinely good. 1.3 million followers across platforms.</p>
    <p style="margin: 0 0 12px;"><a href="https://www.instagram.com/food.i.cant.read/" target="_blank" rel="noopener">&gt; Watch on Instagram</a></p>
    <h4 style="margin: 10px 0 4px;">&#128269; Weird Things on the Internet</h4>
    <p style="margin: 0 0 6px;">A guided tour through the internet&rsquo;s attic. Strange websites, odd tools, and delightful nonsense.</p>
    <p style="margin: 0;"><a href="https://instagram.com/8bitfaz" target="_blank" rel="noopener">&gt; Episodes</a></p>
    <hr />
    <h4 style="margin: 10px 0 4px;">&#9654; Watch the reels</h4>
    <h5 style="margin: 8px 0 2px;">@8bitfaz</h5>
    ${REELS_8BITFAZ.map(reelBlock).join("")}
    <h5 style="margin: 12px 0 2px;">@food.i.cant.read</h5>
    ${REELS_FICR.map(reelBlock).join("")}
    <div style="display: flex; margin-top: 12px; border-top: 1px solid #808080; padding-top: 4px; font-size: 11px;">
      <span style="flex: 1; padding: 0 6px;">8bitfaz</span>
      <span style="flex: 1; padding: 0 6px;">est. 2026</span>
      <span style="flex: 1; padding: 0 6px;">&copy; 2026 8bitfaz</span>
    </div>
  </div>
`;

export class AboutFazApp extends Application {
    static config = {
        id: "about-faz",
        title: "About 8bitfaz",
        description: "All about Faz — digital producer, illustrator, comedian.",
        icon: ICONS.about, category: "",
        width: 640,
        height: 560,
        resizable: true,
        isSingleton: true,
        tips: [
            "Double-click the Food I Can't Read folder on the desktop to find Faz's food show.",
            "Open Videos from the desktop to watch Faz's latest reels.",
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

        win.$content.html(aboutContent);
        return win;
    }

    async _onLaunch() {
        const contentElement = this.win.$content[0];
        contentElement.querySelectorAll('[data-link]').forEach((btn) => {
            btn.addEventListener('click', () => {
                window.open(btn.getAttribute('data-link'), '_blank', 'noopener');
            });
        });
        contentElement.querySelectorAll('[data-app]').forEach((btn) => {
            btn.addEventListener('click', () => {
                window.System.launchApp(btn.getAttribute('data-app'));
            });
        });

        // Render the reels in this window too.
        loadInstagramEmbeds();
    }
}
