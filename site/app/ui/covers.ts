/** Cover images with a small tree-banner fallback. */
import { treeBannerSvg } from "./cover-banner";

export function treeBannerElement(): HTMLElement {
  const host = document.createElement("span");
  host.className = "tree-banner-wrap";
  host.innerHTML = treeBannerSvg();
  return (host.firstElementChild as HTMLElement | null) ?? host;
}

export function createCardCover(url: string): HTMLImageElement {
  const image = document.createElement("img");
  image.className = "card-cover";
  image.src = url;
  image.alt = "";
  image.loading = "lazy";
  image.decoding = "async";
  image.referrerPolicy = "no-referrer";
  image.dataset.coverImg = "";
  return image;
}

/** A small cover thumbnail for recent, related and pager links. */
export function coverThumb(url: string | undefined, alt = ""): HTMLElement {
  const wrap = document.createElement("span");
  wrap.className = "cover-thumb";
  wrap.dataset.coverWrap = "";
  const fallback = (): void => {
    wrap.replaceChildren(treeBannerElement());
    wrap.classList.add("is-fallback");
  };
  if (!url) {
    fallback();
    return wrap;
  }
  const image = document.createElement("img");
  image.src = url;
  image.alt = alt;
  image.loading = "lazy";
  image.decoding = "async";
  image.referrerPolicy = "no-referrer";
  image.addEventListener(
    "error",
    () => {
      fallback();
    },
    { once: true },
  );
  wrap.append(image);
  return wrap;
}

/** Replace failed server-rendered cover images with the tree banner. */
export function initCoverFallbacks(root: ParentNode = document): void {
  for (const image of root.querySelectorAll<HTMLImageElement>(
    "img[data-cover-img], img[data-cover-fallback]",
  )) {
    let replaced = false;
    const replace = (): void => {
      if (replaced) return;
      replaced = true;
      const wrap = image.closest<HTMLElement>("[data-cover-wrap]");
      if (wrap) {
        wrap.replaceChildren(treeBannerElement());
        wrap.classList.add("is-fallback");
      } else {
        image.remove();
      }
    };
    image.addEventListener("error", replace, { once: true });
    if (image.complete && image.naturalWidth === 0 && image.getAttribute("src")) replace();
  }
}
