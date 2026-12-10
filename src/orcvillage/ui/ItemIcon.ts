export function itemIcon(art: string) {
  const image = document.createElement('img');
  image.src = art;
  image.alt = '';
  image.draggable = false;
  return image;
}

export function fishIcon({x, y, w, h}: {x: number; y: number; w: number; h: number}, size = 32) {
  const icon = document.createElement('span');
  const scale = size / Math.max(w, h);
  icon.className = 'orc-fish-icon';
  icon.setAttribute('aria-hidden', 'true');
  Object.assign(icon.style, {
    width: `${w * scale}px`, height: `${h * scale}px`,
    backgroundImage: `url(${import.meta.env.BASE_URL}assets/orcvillage/fish/fish-atlas.png)`,
    backgroundSize: `${1024 * scale}px ${640 * scale}px`,
    backgroundPosition: `${-x * scale}px ${-y * scale}px`,
  });
  return icon;
}
