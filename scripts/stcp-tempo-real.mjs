// (Daniel, 22 dez) posições reais dos autocarros da STCP para o site.
// O stcp.pt não deixa o browser de outro site ler as posições; este robô lê-as uma vez por minuto (um pedido) e deixa-as num ramo
// só de dados («dados-stcp»), num ficheiro por minuto: vivo/<minuto>.json (minuto = epoch/60). O nome muda sempre porque o
// raw.githubusercontent guarda cada ficheiro 5 minutos em memória.
//   {t: hora da leitura (epoch, s), v: [[linha do stcp.pt, sentido 0|1, partida em minutos, lat, lon, rumo], …]}
// horas.json guarda a partida de cada viagem ({id: minutos}); só se pede o horário de uma linha quando aparece uma viagem desconhecida.
// Uso: node scripts/stcp-tempo-real.mjs <pasta do ramo de dados>
import fs from 'node:fs';
import path from 'node:path';

const API='https://stcp.pt/api',GUARDA=12,REPETIR=6*3600e3;
const pasta=process.argv[2]||'.',vivo=path.join(pasta,'vivo'),fHoras=path.join(pasta,'horas.json');
const ler=(f,d)=>{try{return JSON.parse(fs.readFileSync(f,'utf8'))}catch{return d}};
const pedir=async u=>{const r=await fetch(API+u,{headers:{Accept:'application/json'},signal:AbortSignal.timeout(20000)});if(!r.ok)throw new Error(u+' '+r.status);return r.json()};

const horas=ler(fHoras,{ids:{},vistas:{}});
if(Object.keys(horas.ids).length>60000){horas.ids={};horas.vistas={}} // versões antigas dos horários
const minutos=t=>{const m=/^(\d+):(\d+)/.exec(t||'');return m?+m[1]*60+ +m[2]:null};
function guardarViagens(o){
  if(Array.isArray(o)){o.forEach(guardarViagens);return}
  if(!o||typeof o!=='object')return;
  if(o.trip_id&&Array.isArray(o.stops)){for(const s of o.stops){const m=minutos(s.departure_time||s.arrival_time);if(m!=null){horas.ids[o.trip_id]=m;break}}return}
  Object.values(o).forEach(guardarViagens);
}

const j=await pedir('/network/vehicles'),t=Math.floor(Date.now()/1000),V=j.vehicles||[];
const faltam=new Set(V.filter(v=>horas.ids[v.vehicle_id]==null).map(v=>v.route_id+'|'+v.direction_id));
let mudou=false,pedidos=0;
for(const k of faltam){
  if(pedidos>=20)break; // o resto fica para o minuto seguinte
  if(Date.now()-(horas.vistas[k]||0)<REPETIR)continue;
  const [r,d]=k.split('|');pedidos++;
  try{guardarViagens(await pedir(`/route/${encodeURIComponent(r)}/schedule?direction_id=${d}`));horas.vistas[k]=Date.now();mudou=true}catch(e){console.warn('horário',k,e.message)}
}
const num=x=>Math.round(x*1e5)/1e5;
const v=V.filter(x=>horas.ids[x.vehicle_id]!=null&&x.latitude&&x.longitude).map(x=>[String(x.route_id),+x.direction_id,horas.ids[x.vehicle_id],num(x.latitude),num(x.longitude),x.bearing??null]);
fs.mkdirSync(vivo,{recursive:true});
const m=Math.floor(t/60);
fs.writeFileSync(path.join(vivo,m+'.json'),JSON.stringify({t,v}));
for(const f of fs.readdirSync(vivo))if(parseInt(f)<m-GUARDA)fs.unlinkSync(path.join(vivo,f));
if(mudou)fs.writeFileSync(fHoras,JSON.stringify(horas));
console.log(new Date(t*1000).toISOString(),V.length+' autocarros,',v.length+' com partida,',pedidos+' horários pedidos');
