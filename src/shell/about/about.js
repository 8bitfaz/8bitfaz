const version = import.meta.env.APP_VERSION;
import splashImg from "../../assets/icons/windows_update_large-4.png";
import ballAnimation from "../../assets/img/BALL_ANI.GIF";

export const aboutContent = `
  <div class="about-content" style="display: flex; gap: 16px; padding: 16px; align-items: top;">
    <div style="flex-shrink: 0;">
      <img src="${ballAnimation}" alt="Windows 98 Splash">
    </div>
    <div>
      <h1>8bitfaz version ${version}</h1>
      <p>Faz's own corner of the internet, running on Windows 98.</p>
      <p>Digital producer &bull; illustrator &bull; comedian &bull; weird internet explorer.</p>
      <p>Copyright (C) 2026 8bitfaz. All rights reserved.</p>
    </div>
  </div>
  <div class="about-buttons">
    <button id="about-readme">README</button>
  </div>
`;
