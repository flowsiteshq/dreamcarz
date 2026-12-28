import {useEffect, useRef, useState} from "react";
import {createPortal} from "react-dom";
import {Download, X} from "lucide-react";

type InstallEvent = Event & {
  prompt(): Promise<void>;
  userChoice: Promise<{outcome: "accepted" | "dismissed"}>;
};
let promptEvent: InstallEvent | undefined;
let installed = false;
const mode = () => window.matchMedia("(display-mode: standalone)");
const isApp = () => installed || mode().matches || (navigator as Navigator & {standalone?:boolean}).standalone === true;

export function listenForInstall() {
  window.addEventListener("beforeinstallprompt", e => {
    e.preventDefault();
    promptEvent = e as InstallEvent;
  });
  window.addEventListener("appinstalled", () => {
    installed = true;
    promptEvent = undefined;
  });
  if ("serviceWorker" in navigator && location.protocol === "https:") {
    void navigator.serviceWorker.register("/dreamcarz-sw.js",{updateViaCache:"none"}).catch(() => {});
  }
}

export function InstallDreamCarz() {
  const [hidden,setHidden] = useState(isApp);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const update = () => setHidden(isApp());
    const media = mode();
    media.addEventListener?.("change",update);
    window.addEventListener("appinstalled",update);
    return () => {
      media.removeEventListener?.("change",update);
      window.removeEventListener("appinstalled",update);
    };
  },[]);
  if (hidden) return null;
  async function install() {
    const event = promptEvent;
    if (event) {
      promptEvent = undefined;
      try {
        await event.prompt();
        if ((await event.userChoice).outcome === "accepted") setHidden(true);
        return;
      } catch { /* Show platform instructions instead. */ }
    }
    dialog.current?.showModal();
  }
  return <>
    <button type="button" onClick={install} style={{display:"inline-flex",alignItems:"center",justifyContent:"center",gap:8,background:"#10151f",color:"white",border:"1px solid #ad904b",padding:"10px 16px",minHeight:44,borderRadius:30,font:"600 14px system-ui",cursor:"pointer"}}>
      <Download size={17} color="#e4bd65" aria-hidden/>Install DreamCarz
    </button>
    {createPortal(<dialog ref={dialog} aria-label="Install DreamCarz" style={{margin:"auto",width:"min(92vw,400px)",maxHeight:"88dvh",background:"white",color:"#10151f",border:0,borderRadius:22,padding:24,font:"16px/1.5 system-ui",boxShadow:"0 16px 80px #0005"}} className="backdrop:bg-black/60">
      <button type="button" aria-label="Close" style={{float:"right",padding:10}} onClick={()=>dialog.current?.close()}><X size={22}/></button>
      <img src="/apple-touch-icon.png" width="48" height="48" alt=""/>
      <h2 style={{fontSize:23,fontWeight:700,margin:"12px 0"}}>Install DreamCarz</h2>
      <p>Open DreamCarz from your home screen. You’ll need an internet connection.</p>
      <h3 style={{fontWeight:700,marginTop:18}}>iPhone or iPad</h3>
      <p>Open dreamcarz.io in Safari. Tap Share, then Add to Home Screen. Turn on Open as Web App if shown, then tap Add.</p>
      <h3 style={{fontWeight:700,marginTop:18}}>Android</h3>
      <p>Open dreamcarz.io in Chrome. Tap ⋮ and choose Add to Home screen or Install app. Confirm Install or Add.</p>
      <p style={{marginTop:18,fontSize:14}}>Coming from Facebook or Instagram? Open this site in Safari or Chrome first.</p>
      <button type="button" style={{width:"100%",marginTop:20,padding:12,background:"#10151f",color:"white",borderRadius:28}} onClick={()=>dialog.current?.close()}>Done</button>
    </dialog>,document.body)}
  </>;
}
