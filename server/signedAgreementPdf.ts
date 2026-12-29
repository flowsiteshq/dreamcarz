import { createHash } from "node:crypto";
import { validDrawnSignature, type DrawnSignature } from "../shared/drawnSignature";

export const agreementContentToken=(content:string)=>createHash("sha256").update(content,"utf8").digest("hex");
export function drawnAgreementHash(input:{scope:string;userId:number;id:number;version:string;name:string;signedAt:Date;content:string;signature:DrawnSignature}){
  return createHash("sha256").update(JSON.stringify({...input,signedAt:input.signedAt.toISOString()}),"utf8").digest("hex");
}

// Letter-size PDF using the standard Helvetica fonts and vector ink. The
// approved terms remain selectable text. WinAnsi covers the source agreement;
// preserve other Unicode characters in ActualText and display their codepoints.
const extra="€\u0000‚ƒ„…†‡ˆ‰Š‹Œ\u0000Ž\u0000\u0000‘’“”•–—˜™š›œ\u0000žŸ";
function pdfString(str:string){
  let bytes="";
  for(const c of str){const n=c.codePointAt(0)!;const index=extra.indexOf(c);const b=n>=32&&n<=126||n>=160&&n<=255?n:index>=0&&c!=="\0"?128+index:63;bytes+="\\"+b.toString(8).padStart(3,"0")}
  return "("+bytes+")";
}
function visible(str:string){
  return Array.from(str).map(c=>{const n=c.codePointAt(0)!;return n>=32&&n<=126||n>=160&&n<=255||extra.includes(c)&&c!=="\0"?c:"[U+"+n.toString(16).toUpperCase()+"]"}).join("");
}
function actualText(str:string){return "<FEFF"+Buffer.from(str,"utf16le").swap16().toString("hex").toUpperCase()+">"}
function wrap(str:string,max=88){
  const lines:string[]=[];
  for(const para of str.replace(/\r/g,"").split("\n")){
    let line="";
    for(const word of para.split(/\s+/)){
      if(line&&line.length+word.length+1>max){lines.push(line);line=""}
      let rest=word;
      while(rest.length>max){if(line){lines.push(line);line=""}lines.push(rest.slice(0,max));rest=rest.slice(max)}
      if(rest)line+=(line?" ":"")+rest;
    }lines.push(line);
  }return lines;
}
export function makeSignedAgreementPdf(input:{reference:string;version:string;content:string;name:string;signedAt:Date;hash:string;signature:DrawnSignature}):Buffer {
  if(!validDrawnSignature(input.signature)||!input.content.trim())throw Error("A completed signature and agreement are required.");
  const pages:string[][]=[];let y=0,commands:string[]=[];
  const text=(value:string,x:number,at:number,size=10,font="F1")=>commands.push("/Span << /ActualText "+actualText(value)+" >> BDC BT /"+font+" "+size+" Tf "+x+" "+at+" Td "+pdfString(visible(value))+" Tj ET EMC");
  const start=()=>{commands=[];commands.push("0.17 0.08 0.10 rg");text("DREAM CARZ LLC",45,751,15,"F2");commands.push("0 0 0 rg");text("Signed agreement  |  "+input.reference,45,731,10);commands.push("0.68 0.06 0.17 RG 45 720 m 567 720 l S");y=702};
  const finish=()=>{text("DreamCarz • Private customer copy",45,36,9);text("Page "+(pages.length+1),512,36,9);pages.push(commands)};
  start();
  // Conservative width: up to 70 characters at 10 pt fits 522 pt even
  // for headings and mixed punctuation; body text is a plain-text source.
  for(const line of wrap(input.content,70)){if(y<63){finish();start()}if(line)text(line,45,y,10);y-=14}
  if(y<355){finish();start()}
  y-=12;text("ELECTRONIC SIGNATURE",45,y,13,"F2");y-=23;
  for(const line of wrap("Signer: "+input.name,65)){text(line,45,y,10);y-=14}
  text("Signed (UTC): "+input.signedAt.toISOString(),45,y);y-=17;
  for(const line of wrap("Agreement version: "+input.version,65)){text(line,45,y);y-=14}
  text("I reviewed this agreement and consented to electronic signature.",45,y);y-=16;
  const h=100,w=200,x=45,bottom=y-h;
  commands.push("0.8 0.8 0.8 RG "+x+" "+bottom+" "+w+" "+h+" re S","0.08 0.10 0.15 RG 1.2 w 1 J 1 j");
  for(const s of input.signature){if(!s.length)continue;const coords=s.map(([px,py])=>[(x+px/1000*w).toFixed(2),(bottom+h-py/500*h).toFixed(2)]);commands.push(coords[0].join(" ")+" m");if(coords.length===1)commands.push((+coords[0][0]+0.15).toFixed(2)+" "+coords[0][1]+" l");else for(const p of coords.slice(1))commands.push(p.join(" ")+" l");commands.push("S")}
  y=bottom-19;text("Integrity record (SHA-256):",45,y,9,"F2");y-=15;text(input.hash,45,y,8);finish();
  const objects:string[]=["<< /Type /Catalog /Pages 2 0 R >>","", "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>","<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>"];
  const kids:number[]=[];
  for(const page of pages){const pageId=objects.length+1,streamId=pageId+1;const stream=page.join("\n")+"\n";kids.push(pageId);objects.push("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents "+streamId+" 0 R >>","<< /Length "+Buffer.byteLength(stream)+" >>\nstream\n"+stream+"endstream")}
  objects[1]="<< /Type /Pages /Count "+kids.length+" /Kids ["+kids.map(id=>id+" 0 R").join(" ")+"] >>";
  let file="%PDF-1.4\n";const offsets=[0];
  objects.forEach((obj,i)=>{offsets.push(Buffer.byteLength(file));file+=(i+1)+" 0 obj\n"+obj+"\nendobj\n"});const xref=Buffer.byteLength(file);file+="xref\n0 "+offsets.length+"\n0000000000 65535 f \n"+offsets.slice(1).map(n=>String(n).padStart(10,"0")+" 00000 n \n").join("")+"trailer\n<< /Size "+offsets.length+" /Root 1 0 R >>\nstartxref\n"+xref+"\n%%EOF\n";return Buffer.from(file,"utf8");
}
