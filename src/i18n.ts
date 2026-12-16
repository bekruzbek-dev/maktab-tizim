import { useState } from "react";
export type Language = "uz" | "ru" | "en";
export function useLanguage() {
 const [language,setLanguageState]=useState<Language>(()=>{try{const v=localStorage.getItem("maktab-language");return v==="ru"||v==="en"?v:"uz"}catch{return "uz"}});
 const setLanguage=(v:Language)=>{setLanguageState(v);try{localStorage.setItem("maktab-language",v)}catch{/* storage unavailable */}};
 const tr=(uz:string,ru:string,en:string)=>language==="ru"?ru:language==="en"?en:uz;
 return {language,setLanguage,tr};
}
