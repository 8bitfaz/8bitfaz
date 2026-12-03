// Shared Instagram reels data + embed loader, used by the My World
// window and the Partnerships window.
//
// Round 3: reels are NOT embedded at full size inline. Each section
// shows small clickable thumbnails (the reel's poster image, bundled
// locally) that expand into the full Instagram embed when clicked and
// collapse again — 13 full embeds would be far too heavy for one page.

// Reel poster thumbnails, bundled locally (see src/assets/reel-thumbs/).
const thumbModules = import.meta.glob(
  "../../assets/reel-thumbs/*.jpg",
  { eager: true, query: "?url", import: "default" },
);
// v15: right-sized derivatives sit next to each original poster —
// `<id>-s.jpg` (144px wide) for the 48px rows and `<id>-m.jpg` (480px
// wide) for the grid/large posters. The full-size originals (190–376KB
// each) made windows look like they took ages to open on a phone
// connection; the derivatives are ~12KB / ~73KB and are displayed at
// 48–400px, so nothing looks different once loaded.
const thumbUrl = (id, variant) =>
  thumbModules[`../../assets/reel-thumbs/${id}${variant ? `-${variant}` : ""}.jpg`] || "";

// Warm the browser cache with every derivative poster so the three
// content windows paint complete on first open. Called at idle after
// boot from os-init; failures are silent (posters just load on open).
export function prefetchReelThumbs() {
  try {
    const all = [
      ...REELS_FICR,
      ...REELS_8BITFAZ,
      ...REELS_PARTNERSHIPS,
      ...REELS_FREELANCE,
    ];
    const seen = new Set();
    for (const reel of all) {
      if (seen.has(reel.id)) continue;
      seen.add(reel.id);
      for (const variant of ["s", "m"]) {
        const url = thumbUrl(reel.id, variant);
        if (url) {
          const img = new Image();
          img.src = url;
        }
      }
    }
  } catch {
    /* prefetch is best-effort only */
  }
}

// Food I Can't Read — the four reels Faz picked for My World.
export const REELS_FICR = [
    { title: "Trying umeboshi pickled plums", date: "4 Sep 2025", id: "DOLYir2jED6" },
    { title: "Je Dan Ji EuroCrem tub", date: "1 Jan 2026", id: "DS95_6CiDDx" },
    { title: "How harmful can a box called Sunny be?", date: "9 Apr 2026", id: "DW6JFIqO9T-" },
    { title: "Trying Kulikuli, Africa's craziest snack?", date: "30 Oct 2025", id: "DQbr_5pDFCH" },
];

// 8bitfaz — the four reels Faz picked for My World.
export const REELS_8BITFAZ = [
    { title: "Finishing Super Mario Bros. for my birthday", date: "18 Oct 2025", id: "DP8aHuMCkmx" },
    { title: "The Party Inspector", date: "2 Nov 2025", id: "DQjPhjSit06" },
    { title: "Weird Things on the Internet", date: "17 Feb 2026", id: "DU26HkfiuWz" },
    { title: "Night Time Questions: do animals dream?", date: "26 Oct 2025", id: "DQSG87jCPAH" },
];

// Brand partnerships — shown in My World ("Work with me") and in the
// Partnerships window.
export const REELS_PARTNERSHIPS = [
    { title: "Skyscanner", date: "26 Nov 2026", id: "DgNDf3UB5D0" },
    { title: "Subwaytakes", date: "31 Dec 2025", id: "DS7nZDhjkKu" },
    { title: "Nothing", date: "5 Oct 2025", id: "DPbe73oinaK" },
    { title: "Japan Eat", date: "16 Apr 2026", id: "DXMKlGaulaY" },
];

// Freelance work — shown in the Freelance Productions and
// Consultations window, two across. Titles are the section headings;
// dates are the reel post dates (verified 28 Nov 2026). Posters are
// the reels' own poster images, bundled locally.
export const REELS_FREELANCE = [
    { title: "Moomin", date: "10 Jun 2025", id: "DKtnDr2Icat" },
    { title: "A View from a Bridge", date: "29 Sep 2024", id: "DAgpB1Rop8G" },
    { title: "Mona Chalabi", date: "10 Sep 2026", id: "DdHXft0x33i" },
    { title: "Refugee Week", date: "28 Mar 2025", id: "DHvbC6joWdu" },
    { title: "Events & Digital Storytelling", date: "29 Jun 2026", id: "DaKtTkQFySJ" },
];

export function reelBlock(reel) {
    const url = `https://www.instagram.com/reel/${reel.id}/`;
    return `
    <div style="margin: 14px 0;">
      <p style="margin: 0 0 6px; font-size: 14px;"><strong>&#9654; ${reel.title}</strong> &mdash; ${reel.date}</p>
      <blockquote class="instagram-media" data-instgrm-permalink="${url}" data-instgrm-version="14" style="margin: 0 auto !important; max-width: 540px;">
        <a href="${url}" target="_blank" rel="noopener">Watch &ldquo;${reel.title}&rdquo; on Instagram</a>
      </blockquote>
    </div>`;
}

// Inner HTML of a reel thumbnail (button + caption), without the wrapper.
// `size` is the thumbnail's width/height in px (48 default); smaller rows
// (e.g. My World's Work with me row) pass a smaller size.
function thumbnailReelInner(reel, size = 48) {
    const thumb = thumbUrl(reel.id, "s");
    const play = size >= 48 ? 22 : 18;
    return `
      <button type="button" class="reel-thumb" data-reel-id="${reel.id}" title="${reel.title.replace(/"/g, "&quot;")} — ${reel.date}" style="display: block; width: 100%; padding: 0; border: 2px solid #808080; background: #000; cursor: pointer; position: relative;">
        <img src="${thumb}" alt="${reel.title.replace(/"/g, "&quot;")}" style="display: block; width: 100%; height: ${size}px; object-fit: cover; object-position: center 30%;" loading="lazy" />
        <span style="position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); width: ${play}px; height: ${play}px; line-height: ${play}px; text-align: center; font-size: 11px; color: #fff; background: rgba(0,0,0,0.55); border: 2px solid #fff; border-radius: 50%;">&#9654;</span>
      </button>
`;
}

// Small clickable thumbnail for a reel. Clicking expands it into the
// full Instagram embed; clicking again collapses it back to the thumbnail.
// `size` (px, 48 default) is stored on the wrap so a collapsed thumbnail
// re-renders at the same size.
export function thumbnailReelBlock(reel, size = 48) {
    return `
    <div class="reel-thumb-wrap" data-reel-id="${reel.id}" data-thumb-size="${size}" data-reel-title="${reel.title.replace(/"/g, "&quot;")}" data-reel-date="${reel.date}" style="margin: 1px; flex: 0 0 ${size}px; max-width: ${size}px;">
      ${thumbnailReelInner(reel, size)}
    </div>`;
}

// A row of small thumbnails for a list of reels. `size` (px, 48 default)
// applies to the whole row.
export function thumbnailReelRow(reels, size = 48) {
    return `<div class="reel-thumb-row" style="display: flex; flex-wrap: wrap; gap: 2px; justify-content: center; margin: 2px 0;">${reels.map((r) => thumbnailReelBlock(r, size)).join("")}</div>`;
}

// Inner HTML of a LARGE reel thumbnail: the full portrait poster at
// full width (9:16, like the reel itself), with a big play button.
// Used by the Partnerships stack and the Freelance grid.
function largeThumbnailReelInner(reel) {
    const thumb = thumbUrl(reel.id, "m");
    return `
      <button type="button" class="reel-thumb" data-reel-id="${reel.id}" title="${reel.title.replace(/"/g, "&quot;")} — ${reel.date}" style="display: block; width: 100%; padding: 0; border: 2px solid #808080; background: #000; cursor: pointer; position: relative;">
        <img src="${thumb}" alt="${reel.title.replace(/"/g, "&quot;")}" style="display: block; width: 100%; aspect-ratio: 9 / 16; object-fit: cover; object-position: center 30%;" loading="lazy" />
        <span style="position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); width: 44px; height: 44px; line-height: 44px; text-align: center; font-size: 18px; color: #fff; background: rgba(0,0,0,0.55); border: 2px solid #fff; border-radius: 50%;">&#9654;</span>
      </button>
`;
}

// A large thumbnail for a reel, stacked full-width with its title line
// above it. `data-layout="large"` tells the collapse handler to restore
// this shape (not the small row thumbnail).
export function largeThumbnailReelBlock(reel) {
    return `
    <div class="reel-thumb-wrap" data-layout="large" data-reel-id="${reel.id}" data-reel-title="${reel.title.replace(/"/g, "&quot;")}" data-reel-date="${reel.date}" style="margin: 0 0 16px;">
      <p style="margin: 0 0 6px; font-size: 14px;"><strong>&#9654; ${reel.title}</strong> &mdash; ${reel.date}</p>
      ${largeThumbnailReelInner(reel)}
    </div>`;
}

// The reels stacked vertically, one large poster after another.
export function largeThumbnailReelStack(reels) {
    return `<div class="reel-thumb-stack">${reels.map((r) => largeThumbnailReelBlock(r)).join("")}</div>`;
}

// A large thumbnail for a reel inside a grid cell (e.g. the Freelance
// window's two-across grid). No title line — the section heading above
// the cell names it. `data-layout="grid"` tells the expand handler to
// span the full grid width for the embed, and the collapse handler to
// restore this shape.
export function gridThumbnailReelBlock(reel) {
    return `
    <div class="reel-thumb-wrap" data-layout="grid" data-reel-id="${reel.id}" data-reel-title="${reel.title.replace(/"/g, "&quot;")}" data-reel-date="${reel.date}">
      ${largeThumbnailReelInner(reel)}
    </div>`;
}

// A medium thumbnail for a reel inside a 2x2 grid cell (the
// Partnerships window). Portrait poster at aspect-ratio 2:3 — sized
// to fill the tall portrait window in two rows of two, clearly
// bigger than the 48px thumbnails and clearly smaller than the old
// full-width stack. `data-layout="grid2x2"` tells the expand
// handler to span the full grid width for the embed, and the
// collapse handler to restore this shape.
function grid2x2ThumbnailReelInner(reel) {
    const thumb = thumbUrl(reel.id, "m");
    return `
      <button type="button" class="reel-thumb" data-reel-id="${reel.id}" title="${reel.title.replace(/"/g, "&quot;")} — ${reel.date}" style="display: block; width: 100%; padding: 0; border: 2px solid #808080; background: #000; cursor: pointer; position: relative;">
        <img src="${thumb}" alt="${reel.title.replace(/"/g, "&quot;")}" style="display: block; width: 100%; aspect-ratio: 2 / 3; object-fit: cover; object-position: center 30%;" loading="lazy" />
        <span style="position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); width: 36px; height: 36px; line-height: 36px; text-align: center; font-size: 15px; color: #fff; background: rgba(0,0,0,0.55); border: 2px solid #fff; border-radius: 50%;">&#9654;</span>
      </button>
`;
}

export function grid2x2ThumbnailReelBlock(reel) {
    return `
    <div class="reel-thumb-wrap" data-layout="grid2x2" data-reel-id="${reel.id}" data-reel-title="${reel.title.replace(/"/g, "&quot;")}" data-reel-date="${reel.date}">
      ${grid2x2ThumbnailReelInner(reel)}
    </div>`;
}

// The four reels in a 2x2 grid: two on top, two underneath.
export function thumbnailReelGrid2x2(reels) {
    return `<div class="reel-thumb-grid2x2" style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin: 2px 0;">${reels.map((r) => grid2x2ThumbnailReelBlock(r)).join("")}</div>`;
}

// Collapse an expanded reel wrap back to its thumbnail, restoring the
// shape its layout had (small row, large stack, or grid cell).
function restoreReelWrap(wrap) {
    const reel = {
        id: wrap.dataset.reelId,
        title: wrap.dataset.reelTitle,
        date: wrap.dataset.reelDate,
    };
    const layout = wrap.dataset.layout || "row";
    wrap.classList.remove("expanded");
    // Clear whatever the expand step set for this layout.
    wrap.style.flex = "";
    wrap.style.maxWidth = "";
    wrap.style.gridColumn = "";
    if (layout === "large") {
        wrap.innerHTML = `
      <p style="margin: 0 0 6px; font-size: 14px;"><strong>&#9654; ${reel.title}</strong> &mdash; ${reel.date}</p>
      ${largeThumbnailReelInner(reel)}`;
    } else if (layout === "grid") {
        wrap.innerHTML = largeThumbnailReelInner(reel);
    } else if (layout === "grid2x2") {
        wrap.innerHTML = grid2x2ThumbnailReelInner(reel);
    } else {
        const thumbSize = parseInt(wrap.dataset.thumbSize, 10) || 48;
        wrap.style.flex = `0 0 ${thumbSize}px`;
        wrap.style.maxWidth = `${thumbSize}px`;
        wrap.innerHTML = thumbnailReelInner(reel, thumbSize);
    }
}

// Wire up thumbnail expand/collapse inside a container element.
export function bindThumbnailReels(container) {
    if (!container) return;
    container.querySelectorAll(".reel-thumb").forEach((btn) => {
        btn.addEventListener("click", () => {
            const wrap = btn.closest(".reel-thumb-wrap");
            if (!wrap) return;
            const id = wrap.dataset.reelId;
            const reel = {
                id,
                title: wrap.dataset.reelTitle,
                date: wrap.dataset.reelDate,
            };
            const layout = wrap.dataset.layout || "row";
            if (wrap.classList.contains("expanded")) {
                restoreReelWrap(wrap);
                // Re-bind the fresh thumbnail button.
                bindThumbnailReels(wrap);
            } else {
                // Expand into the full embed. In a row it takes the whole
                // row width; in a grid it spans both columns; in the
                // large stack it is already full width.
                wrap.classList.add("expanded");
                if (layout === "grid" || layout === "grid2x2") {
                    wrap.style.gridColumn = "1 / -1";
                } else if (layout === "row") {
                    wrap.style.flex = "1 1 100%";
                    wrap.style.maxWidth = "100%";
                }
                wrap.innerHTML = reelBlock(reel) +
                    `<p style="text-align: center; margin: 4px 0 0;"><button type="button" class="reel-collapse" style="cursor: pointer;">Show less</button></p>`;
                loadInstagramEmbeds();
                wrap.querySelector(".reel-collapse").addEventListener("click", () => {
                    restoreReelWrap(wrap);
                    bindThumbnailReels(wrap);
                });
            }
        });
    });
}

// Load Instagram's embed script once, then render any embeds on the page.
export function loadInstagramEmbeds() {
    const processEmbeds = () => {
        if (window.instgrm && window.instgrm.Embeds) {
            window.instgrm.Embeds.process();
        }
    };
    if (!document.querySelector('script[src="https://www.instagram.com/embed.js"]')) {
        const script = document.createElement('script');
        script.async = true;
        script.src = 'https://www.instagram.com/embed.js';
        script.onload = () => {
            processEmbeds();
            setTimeout(processEmbeds, 1200);
        };
        document.head.appendChild(script);
    } else {
        processEmbeds();
        setTimeout(processEmbeds, 1200);
    }
}
