"use strict";

// Only the exported incident day is imported. Raw lines stay available for citations.
const incidentLogs=(()=>{
  const day="2026-11-17";
  function parse(name,raw){
    if(name==="vpn.log"){
      const {time,host,event,user,device,peer,ip,tunnel,cert}=JSON.parse(raw);
      return [time,host,"event="+event+" user="+user+" device="+device+" peer="+peer+" ip="+ip+" tunnel="+tunnel+" cert="+cert];
    }
    if(name==="access.log" || name==="revisions.csv"){
      // Both controlled exports use simple, unquoted columns.
      const [time,a,b,c,...rest]=raw.split(",");
      if(name==="access.log")return [time,"acs-sector-07","badge="+a+" reader="+b+" event="+c+" result="+rest.join(",")];
      return [time,"dms-01","doc="+a+" revision="+b+" editor="+c+" change="+rest.join(",")];
    }
    if(name==="auth.log"){
      const match=/^Nov 17 (\d\d:\d\d:\d\d) (\S+) (.+)$/.exec(raw);
      if(!match)return null;
      const [,time,host,message]=match;
      const ssh=/^sshd\[(\d+)\]: (Failed|Accepted) (password|publickey) for (\S+) from (\S+) port (\d+) ssh2$/.exec(message);
      if(ssh){
        const [,pid,status,method,user,src,port]=ssh;
        return [day+"T"+time+"Z",host,"service=sshd pid="+pid+" event="+status.toLowerCase()+" method="+method+" user="+user+" src="+src+" sport="+port];
      }
      const pam=/^(sshd|sudo)\[(\d+)\]: pam_unix\(.+?\): session (opened|closed) for user ([^ (]+)(?:\(uid=\d+\))?(?: by ([^ (]+))?/.exec(message);
      if(pam){
        const [,service,pid,event,user,actor]=pam;
        return [day+"T"+time+"Z",host,"service="+service+" pid="+pid+" event=session_"+event+" user="+user+(actor?" actor="+actor:"")];
      }
      return [day+"T"+time+"Z",host,message];
    }
    const match=/^(\S+) (\S+) (.+)$/.exec(raw);
    return match && match.slice(1);
  }
  function importFile(name,text){
    const rows=[];
    let skipped=0;
    for(const [index,raw] of text.split(/\r?\n/).entries()){
      if(!raw.trim() || (!index && /^(timestamp|UTC),/.test(raw)))continue;
      try{
        const parsed=parse(name,raw);
        if(!parsed || !parsed[0].startsWith(day+"T") || !Number.isFinite(Date.parse(parsed[0]))){
          skipped++;continue;
        }
        const [time,host,message]=parsed;
        const clock=time.slice(11,19);
        const label=clock+"  "+(name+":"+(index+1)).padEnd(19)+" "+host.padEnd(17)+" "+message;
        rows.push({name,clock,label,raw,search:(label+" "+raw).toLowerCase()});
      }catch{skipped++}
    }
    return {rows,skipped};
  }
  return {importFile};
})();
