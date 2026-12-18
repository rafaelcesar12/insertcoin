const { AccessToken } = require("livekit-server-sdk");
const {identity,base,sources} = require("../lib/platform");
module.exports = async function voice(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).end();
  const bearer = req.headers.authorization;
  if (!bearer?.startsWith("Bearer ")) return res.status(401).json({error:"Entre no InsertCoin."});
  const {randomBytes,createHmac,timingSafeEqual}=require("node:crypto");
  try {
    const uid=await identity(bearer);
    if(!uid) return res.status(401).json({error:"Entre novamente com e-mail e senha."});
    const claims=JSON.parse(Buffer.from(bearer.split('.')[1],"base64url").toString());
    if(claims.firebase?.sign_in_provider!=="password") return res.status(403).json({error:"Use e-mail e senha."});
    const profile=await fetch(base+"users/"+encodeURIComponent(uid),{headers:{Authorization:bearer},signal:AbortSignal.timeout(8000)});
    if(profile.status!==404 && (!profile.ok || (await profile.json()).fields?.banned?.booleanValue))
      return res.status(403).json({error:"Conta indisponível."});
    const {LIVEKIT_API_KEY:key,LIVEKIT_API_SECRET:secret,LIVEKIT_PUBLIC_URL:url}=process.env;
    if(!key||!secret||!url)return res.status(503).json({error:"Servidor de chamadas indisponível."});
    const sign=value=>createHmac("sha256",secret).update("insertcoin-invite-v1:"+value).digest("base64url").slice(0,22);
    if(req.body?.action==="create"){
      const value=(Math.floor(Date.now()/1000)+86400)+"."+randomBytes(12).toString("base64url");
      return res.json({code:value+"."+sign(value)});
    }
    const {code,name}=req.body||{};
    const invalid=()=>res.status(403).json({error:"Código inválido ou expirado."});
    if(typeof code!=="string"||!/^\d{10}\.[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]{22}$/.test(code))return invalid();
    const [expiry,id,mac]=code.split(".");
    if(+expiry*1000<=Date.now()||!timingSafeEqual(Buffer.from(mac),Buffer.from(sign(expiry+"."+id))))return invalid();
    if(typeof name!=="string"||!name.trim()||name.length>24)return res.status(400).json({error:"Informe seu apelido."});
    const token=new AccessToken(key,secret,{identity:uid,name:name.trim(),ttl:Math.min(120,+expiry-Math.floor(Date.now()/1000))});
    token.addGrant({roomJoin:true,room:"invite-"+id,canSubscribe:true,canPublish:true,canPublishData:false,canPublishSources:sources(true)});
    return res.json({url,camera:true,token:await token.toJwt()});
  } catch { return res.status(502).json({error:"Não foi possível validar o acesso. Tente novamente."}); }
};
