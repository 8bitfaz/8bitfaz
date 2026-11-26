import { ICONS } from './icons.js';
import { getESheepMenuItems } from '../apps/esheep/esheep.js';
import { getWebampMenuItems } from '../apps/webamp/webamp.js';

export const appRegistry = {
  "about": {
    config: {
    id: "about",
    title: "About",
    description: "Displays information about this application.",
    summary: "<b>8bitfaz</b><br>Copyright © 2026",
    icon: ICONS.windowsUpdate,
    width: 400,
    height: 280,
    resizable: false,
    minimizeButton: false,
    maximizeButton: false,
    isSingleton: true,
  },
    importApp: () => import("../shell/about/about-app.js")
  },
  "about-faz": {
    config: {
        id: "about-faz",
        title: "About 8bitfaz",
        description: "All about Faz — digital producer, illustrator, comedian.",
        icon: ICONS.about, category: "",
        width: 560,
        height: 470,
        resizable: true,
        isSingleton: true,
        tips: [
            "Double-click the Food I Can't Read folder on the desktop to find Faz's food show.",
            "Open Videos from the desktop to watch Faz's latest reels.",
        ],
    },
    importApp: () => import("../apps/about-faz/about-faz-app.js")
  },
  "calculator": {
    config: {
    id: "calculator",
    title: "Calculator",
    description: "Perform calculations.",
    icon: ICONS.calculator, category: "Accessories",
    width: 260,
    height: 280,
    resizable: false,
  },
    importApp: () => import("../apps/calculator/calculator-app.js")
  },
  "command-prompt": {
    config: {
    id: "command-prompt",
    title: "MS-DOS Prompt",
    description: "Starts a new MS-DOS prompt.",
    icon: ICONS.msdos, category: "",
    width: 640,
    height: 480,
    resizable: true,
    isSingleton: false,
  },
    importApp: () => import("../apps/command-prompt/command-prompt-app.js")
  },
  "defrag": {
    config: {
    id: "defrag",
    title: "Disk Defragmenter",
    description: "Defragments your disk for optimal performance.",
    icon: ICONS.defrag, category: "Accessories/System Tools",
    width: 400,
    height: 300,
    resizable: true,
    isSingleton: true,
  },
    importApp: () => import("../apps/defrag/defrag-app.js")
  },
  "desktop-themes": {
    config: {
    id: "desktop-themes",
    title: "Desktop Themes",
    description: "Customize your desktop's appearance.",
    icon: ICONS.desktopthemes,
    width: 550,
    height: 500,
    resizable: false,
    isSingleton: true,
  },
    importApp: () => import("../apps/desktop-themes/desktop-themes-app.js")
  },
  "display-properties": {
    config: {
    id: "display-properties",
    title: "Display",
    description: "Customize your display settings.",
    icon: ICONS.displayProperties,
    width: 404,
    height: 448,
    resizable: false,
    isSingleton: true,
  },
    importApp: () => import("../shell/display-properties/display-properties-app.js")
  },
  "esheep": {
    config: {
        id: "esheep",
        title: "eSheep",
        description: "A classic desktop pet.",
        icon: ICONS.esheep, category: "",
        hasTray: true,
        isSingleton: true,
        tray: {
            contextMenu: getESheepMenuItems,
        },
    },
    importApp: () => import("../apps/esheep/esheep-app.js")
  },
  "flash-player": {
    config: {
    id: "flash-player",
    title: "Flash Player",
    icon: ICONS.flashPlayer, category: "Accessories/Entertainment",
    width: 550,
    height: 400,
    resizable: true,
  },
    importApp: () => import("../apps/flash-player/flash-player-app.js")
  },
  "freecell": {
    config: {
    id: "freecell",
    title: "FreeCell",
    width: 632,
    height: 446,
    resizable: false,
    icon: ICONS.freecell, category: "Accessories/Games",
  },
    importApp: () => import("../apps/freecell/free-cell-app.js")
  },
  "help": {
    config: {
    id: "help",
    title: "Help Topics",
    description: "Provides help and support.",
    icon: ICONS.help,
    width: 600,
    height: 450,
    resizable: true,
    isSingleton: false,
  },
    importApp: () => import("../apps/help/help-app.js")
  },
  "image-viewer": {
    config: {
    id: "image-viewer",
    title: "Image Viewer",
    description: "View images.",
    icon: ICONS.imageViewer, category: "Accessories",
    width: 400,
    height: 300,
    resizable: true,
    isSingleton: false,
  },
    importApp: () => import("../apps/image-viewer/image-viewer-app.js")
  },
  "media-player": {
    config: {
    id: "media-player",
    title: "Media Player",
    description: "Play audio and video files.",
    icon: ICONS.mediaPlayer, category: "Accessories/Entertainment",
    width: 480,
    height: 360,
    resizable: true,
    isSingleton: false,
  },
    importApp: () => import("../apps/media-player/media-player-app.js")
  },
  "minesweeper": {
    config: {
    id: "minesweeper",
    title: "Minesweeper",
    description: "Play the classic game of Minesweeper.",
    icon: ICONS.minesweeper, category: "Accessories/Games",
    width: 200,
    height: 280,
    resizable: false,
    isSingleton: true,
  },
    importApp: () => import("../apps/minesweeper/minesweeper-app.js")
  },
  "notepad": {
    config: {
        id: "notepad",
        title: "Notepad",
        description: "A simple text editor.",
        icon: ICONS.notepad, category: "Accessories",
        width: 600,
        height: 400,
        resizable: true,
        isSingleton: false,
        tips: [
            "Notepad can be used for more than just text. It also supports syntax highlighting for various programming languages.",
            "In Notepad, you can format your code using the 'Format' option in the 'File' menu.",
            "You can preview Markdown files in Notepad by selecting 'Preview Markdown' from the 'View' menu.",
            "Notepad can copy text with syntax highlighting. Use 'Copy with Formatting' from the 'Edit' menu.",
        ],
    },
    importApp: () => import("../apps/notepad/notepad-app.js")
  },
  "paint": {
    config: {
        id: "paint",
        title: "Paint",
        description: "Create and edit images.",
        icon: ICONS.paint, category: "Accessories",
        width: 800,
        height: 600,
        resizable: true,
        isSingleton: true,
    },
    importApp: () => import("../apps/paint/paint-app.js")
  },
  "pinball": {
    config: {
    id: "pinball",
    title: "Space Cadet Pinball",
    description: "Play a classic game of pinball.",
    icon: ICONS.pinball, category: "Accessories/Games",
    width: 600,
    height: 400,
    resizable: false,
    isSingleton: true,
  },
    importApp: () => import("../apps/pinball/pinball-app.js")
  },
  "solitaire": {
    config: {
    id: "solitaire",
    title: "Solitaire",
    width: 700,
    height: 600,
    resizable: true,
    icon: ICONS.solitaire, category: "Accessories/Games",
  },
    importApp: () => import("../apps/solitaire/solitaire-app.js")
  },
  "sound-scheme-explorer": {
    config: {
    id: "sound-scheme-explorer",
    title: "Sound Scheme Explorer",
    description: "Explore and listen to sound schemes.",
    icon: ICONS.soundschemeexplorer,
    width: 400,
    height: 300,
    resizable: true,
    isSingleton: true,
  },
    importApp: () => import("../apps/sound-scheme-explorer/sound-scheme-explorer-app.js")
  },
  "spider-solitaire": {
    config: {
    id: "spider-solitaire",
    title: "Spider Solitaire",
    width: 880,
    height: 550,
    resizable: true,
    icon: ICONS.spidersolitaire, category: "Accessories/Games",
  },
    importApp: () => import("../apps/spider-solitaire/spider-solitaire-app.js")
  },
  "task-manager": {
    config: {
    id: "task-manager",
    title: "Task Manager",
    description: "Manage running applications.",
    icon: ICONS.windows,
    width: 300,
    height: 400,
    resizable: false,
    isSingleton: true,
  },
    importApp: () => import("../apps/task-manager/task-manager-app.js")
  },
  "tip-of-the-day": {
    config: {
        id: "tip-of-the-day",
        title: "Tip of the Day",
        description: "Provides useful tips about using the system.",
        icon: ICONS.tip, category: "",
        width: 400,
        height: 300,
        resizable: false,
        minimizeButton: false,
        maximizeButton: false,
        isSingleton: true,
        tips: [
            "To open a file or an application from desktop, double-click the icon.",
            "To close a window, click the X in the top-right corner.",
        ],
    },
    importApp: () => import("../apps/tip-of-the-day/tip-of-the-day-app.js")
  },
  "videos": {
    config: {
        id: "videos",
        title: "Videos",
        description: "Faz's latest reels from @8bitfaz and @food.i.cant.read.",
        icon: ICONS.mediaPlayer, category: "",
        width: 600,
        height: 540,
        resizable: true,
        isSingleton: true,
        tips: [
            "Open Videos from the desktop to watch Faz's latest reels from both accounts.",
        ],
    },
    importApp: () => import("../apps/videos/videos-app.js")
  },
  "webamp": {
    config: {
    id: "webamp",
    title: "Winamp",
    description: "A classic music player.",
    icon: ICONS.webamp,
    category: "",
    hasTaskbarButton: true,
    isSingleton: true,
    tray: {
      contextMenu: getWebampMenuItems,
    },
    tips: [
      "Webamp is a music player that looks and feels like the classic Winamp.",
      "You can minimize and restore Webamp using its button in the taskbar.",
    ],
  },
    importApp: () => import("../apps/webamp/webamp-app.js")
  },
  "wordpad": {
    config: {
    id: "wordpad",
    title: "WordPad",
    description: "A simple rich text editor.",
    icon: ICONS.wordpad, category: "Accessories",
    width: 600,
    height: 400,
    resizable: true,
    isSingleton: false,
  },
    importApp: () => import("../apps/wordpad/word-pad-app.js")
  },
};
