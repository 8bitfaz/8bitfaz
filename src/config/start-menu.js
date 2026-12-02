// Round 3: the Start menu holds ONLY Faz's social links and email —
// nothing else (no Programs, Favorites, Documents, Settings, Find,
// Help, Run, Log Off or Shut Down).
// 9 items: the original 6 plus Food I Can't Read YouTube (verified
// 28 Nov 2026), Hossam Fazulla on LinkedIn and Hossam Fazulla on
// Facebook (both added 28 Nov 2026). All URLs verified — never guess one.
import { ICONS } from './icons.js';

const startMenuConfig = [
  {
    label: "Food I Can't Read Instagram",
    icon: ICONS.socialInstagram[32],
    action: () =>
      window.open(
        "https://www.instagram.com/food.i.cant.read/",
        "_blank",
        "noopener",
      ),
  },
  {
    label: "Food I Can't Read Tiktok",
    icon: ICONS.socialTiktok[32],
    action: () =>
      window.open(
        "https://www.tiktok.com/@food.i.cant.read",
        "_blank",
        "noopener",
      ),
  },
  {
    label: "Food I Can't Read Facebook",
    icon: ICONS.socialFacebook[32],
    action: () =>
      window.open(
        "https://www.facebook.com/people/Food-I-Cant-Read/61585289043346/",
        "_blank",
        "noopener",
      ),
  },
  {
    label: "Food I Can't Read Youtube",
    icon: ICONS.socialYoutube[32],
    action: () =>
      window.open(
        "https://www.youtube.com/@FoodICantRead",
        "_blank",
        "noopener",
      ),
  },
  {
    label: "8bitfaz Instagram",
    icon: ICONS.socialInstagram[32],
    action: () =>
      window.open("https://instagram.com/8bitfaz", "_blank", "noopener"),
  },
  {
    label: "8bitfaz Tiktok",
    icon: ICONS.socialTiktok[32],
    action: () =>
      window.open("https://www.tiktok.com/@8bitfaz", "_blank", "noopener"),
  },
  {
    label: "Hossam Fazulla LinkedIn",
    icon: ICONS.socialLinkedin[32],
    action: () =>
      window.open(
        "https://www.linkedin.com/in/hossam-fazulla-79b5656b",
        "_blank",
        "noopener",
      ),
  },
  {
    label: "Hossam Fazulla Facebook",
    icon: ICONS.socialFacebook[32],
    action: () =>
      window.open(
        "https://www.facebook.com/hossamfaz",
        "_blank",
        "noopener",
      ),
  },
  {
    label: "hello@8bitfaz.com",
    icon: ICONS.mailMenu[32],
    // mailto: must navigate this page (like taskbar.openExternalLink) —
    // window.open with "_blank" leaves a blank tab behind when the
    // visitor cancels their mail app (2 Dec 2026).
    action: () => {
      window.location.href = "mailto:hello@8bitfaz.com";
    },
  },
];

export default startMenuConfig;
