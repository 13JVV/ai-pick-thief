// 화면 색 모드: 자동(기기 설정)·밝게·어둡게. <html data-theme> 하나로 모든 색 변수가 바뀐다(globals.css).
export type ThemePref = "auto" | "light" | "dark";
export const THEME_KEY = "apt_theme";
export const PAGE_COLOR = { light: "#fff8ee", dark: "#0f1311" } as const;

/** 첫 그림이 그려지기 전에 <head>에서 실행한다. 늦게 바꾸면 어두운 기기에서 밝은 화면이 번쩍인다 */
export const THEME_SCRIPT = `(function(){var d=document.documentElement,m=matchMedia("(prefers-color-scheme: dark)");function a(){var p=null;try{p=localStorage.getItem("${THEME_KEY}")}catch(e){}var t=p==="light"||p==="dark"?p:m.matches?"dark":"light";d.dataset.theme=t;d.style.colorScheme=t;document.querySelectorAll('meta[name="theme-color"]').forEach(function(e){e.content=t==="dark"?"${PAGE_COLOR.dark}":"${PAGE_COLOR.light}"})}a();m.addEventListener("change",a);addEventListener("apt-theme",a);addEventListener("DOMContentLoaded",a)})()`;

export function getThemePref(): ThemePref {
  try {
    const v = localStorage.getItem(THEME_KEY);
    return v === "light" || v === "dark" ? v : "auto";
  } catch {
    return "auto"; // 저장소를 막은 브라우저는 기기 설정을 따른다
  }
}

export function setThemePref(v: ThemePref) {
  try {
    if (v === "auto") localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, v);
  } catch {
    // 저장하지 못해도 화면은 그대로 쓸 수 있다
  }
  window.dispatchEvent(new Event("apt-theme"));
}

export const onThemeChange = (cb: () => void) => {
  window.addEventListener("apt-theme", cb);
  return () => window.removeEventListener("apt-theme", cb);
};

export const isDark = () => document.documentElement.dataset.theme === "dark";
