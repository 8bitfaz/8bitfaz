import { launchApp } from '../system/app-manager.js';
import { ShowRunDialog } from '../shell/run-dialog.js';
import { ICONS } from './icons.js';
import { START_MENU_PATH, FAVORITES_PATH } from '../shell/start-menu/start-menu-utils.js';

const startMenuConfig = [
  {
    label: "Programs",
    icon: ICONS.programs[32],
    isDynamic: true,
    path: START_MENU_PATH,
    submenu: [
      {
        id: "startup-folder",
        label: "StartUp",
        icon: ICONS.programs[16],
        submenu: [],
      },
    ],
  },
  {
    label: "Favorites",
    icon: ICONS.favorites[32],
    isDynamic: true,
    path: FAVORITES_PATH,
    submenu: [
      {
        label: "8bitfaz on Instagram",
        icon: ICONS.htmlFile[16],
        url: "https://instagram.com/8bitfaz",
        action: () => window.open("https://instagram.com/8bitfaz", "_blank", "noopener"),
      },
      {
        label: "8bitfaz on TikTok",
        icon: ICONS.htmlFile[16],
        url: "https://www.tiktok.com/@8bitfaz",
        action: () => window.open("https://www.tiktok.com/@8bitfaz", "_blank", "noopener"),
      },
      {
        label: "Food I Can't Read on Instagram",
        icon: ICONS.htmlFile[16],
        url: "https://www.instagram.com/food.i.cant.read/",
        action: () => window.open("https://www.instagram.com/food.i.cant.read/", "_blank", "noopener"),
      },
      {
        label: "Food I Can't Read on TikTok",
        icon: ICONS.htmlFile[16],
        url: "https://www.tiktok.com/@food.i.cant.read",
        action: () => window.open("https://www.tiktok.com/@food.i.cant.read", "_blank", "noopener"),
      },
      {
        label: "Email Faz",
        icon: ICONS.htmlFile[16],
        url: "mailto:hello@8bitfaz.com",
        action: () => window.open("mailto:hello@8bitfaz.com", "_blank", "noopener"),
      },
    ],
  },
  {
    label: "Documents",
    icon: ICONS.documents[32],
    submenu: [
      {
        label: "My Documents",
        icon: ICONS.folder[16],
        action: () =>
          launchApp("explorer", "/C:/My Documents"),
      },
    ],
  },
  {
    label: "Settings",
    icon: ICONS.settings[32],
    submenu: [
      {
        label: "Control Panel",
        icon: ICONS.controlPanel[16],
        action: () => launchApp("control-panel"),
      },
    ],
  },
  {
    label: "Find",
    icon: ICONS.find[32],
    submenu: [],
  },
  {
    label: "Help",
    icon: ICONS.help[32],
    action: () => launchApp("help"),
  },
  {
    label: "Run",
    icon: ICONS.run[32],
    action: () => ShowRunDialog(),
  },
];

export default startMenuConfig;
