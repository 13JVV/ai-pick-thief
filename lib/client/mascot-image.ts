"use client";
// 화면에 그린 마스코트 SVG를 이미지로 바꾼다(Phaser 털이 장면에서 같은 캐릭터를 쓰려고).
// 마스코트는 layout 의 공용 <defs>(clipPath·그라데이션)를 url(#id)로 참조하므로, 참조된 정의를 복제해 함께 넣는다.

export function svgToDataUrl(svg: SVGSVGElement, size: number): string {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("width", String(size));
  clone.setAttribute("height", String(size));
  clone.removeAttribute("class");
  const ids = new Set<string>();
  for (const m of clone.outerHTML.matchAll(/url\(#([^)"']+)\)/g)) ids.add(m[1]);
  if (ids.size) {
    const defs = document.createElementNS("http://www.w3.org/2000/svg", "defs");
    for (const id of ids) {
      const el = document.getElementById(id);
      if (el) defs.appendChild(el.cloneNode(true));
    }
    clone.insertBefore(defs, clone.firstChild);
  }
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(clone))}`;
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}
