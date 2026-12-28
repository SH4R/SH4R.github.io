// Rebuild the fictional 17 November exports offline. No network or live logs.
import { writeFile, readFile } from "node:fs/promises";
import { createHash } from "node:crypto";

const root=new URL("../system/",import.meta.url);
const logs="var/log/";
const vault="root/.classified/";
const date="2026-11-17";
const stamp=t=>date+"T"+t+"Z";
const clock=sec=>new Date(sec*1000).toISOString().slice(11,19);
const save=(path,rows)=>writeFile(new URL(path,root),rows.join("\n")+"\n","utf8");
const sources=new Map();
function record(path,time,line){
  if(!sources.has(path))sources.set(path,[]);
  sources.get(path).push({time,line});
}
const auth=(t,msg,host="srv-archive-01")=>record(logs+"auth.log",t,"Nov 17 "+t+" "+host+" "+msg);
const sys=(t,host,msg)=>record(logs+"syslog",t,stamp(t)+" "+host+" "+msg);
const badge=(t,id,reader,event,result="GRANTED")=>record(logs+"access.log",t,[stamp(t),id,reader,event,result].join(","));
const mirror=(t,msg)=>record(vault+"0xDEAD/original_audit.log",t,stamp(t)+" log-mirror-01 "+msg);
const revision=(t,doc,n,editor,change)=>record(logs+"incident/revisions.csv",t,[stamp(t),doc,n,editor,change].join(","));
function vpn(t,event,user,device,peer,ip,tunnel,cert){
  const line={time:stamp(t),host:"vpn-gw-01",event,user,device,peer,ip,tunnel,cert};
  record(logs+"vpn.log",t,JSON.stringify(line));
}
function flow(t,src,dst,sport,dport,out,inbound,duration,action="allow"){
  const msg=["fw-edge-01","action="+action,"proto=tcp","src="+src,"sport="+sport,
    "dst="+dst,"dport="+dport,"bytes_out="+out,"bytes_in="+inbound,"duration_s="+duration];
  record(logs+"firewall.log",t,stamp(t)+" "+msg.join(" "));
}

// Routine shifts: matched entry/exit, tunnel leases and SSH sessions.
const staff=["r.kowal","m.cho","k.wrona","d.lis","a.sowa","t.klein","n.ziel","v.maier","p.reed","s.jung","e.bell","j.ali","i.meyer","z.lin","t.adams","a.lee","f.silva","m.wilk"];
for(const [i,name] of staff.entries()){
  const start=7*3600+103+i*1487+(i*37)%95;
  const end=start+8*3600+124+i*23;
  const id=101+i, ip="10.8.0."+id;
  const args=[name,"NB-"+id,"192.0.2."+id,ip,"T"+(201+i),"EMP-"+id];
  badge(clock(start-165),"E-"+id,"GATE-NORTH","ENTRY");
  vpn(clock(start),"connected",...args);
  vpn(clock(end),"disconnected",...args);
  badge(clock(end+98),"E-"+id,"GATE-NORTH","EXIT");
  const pid=2300+17*i;
  const host=i%2?"srv-files-01":"srv-reports-01";
  auth(clock(start+135),"sshd["+pid+"]: Accepted publickey for "+name+" from "+ip+" port "+(49009+i)+" ssh2",host);
  auth(clock(start+136),"sshd["+pid+"]: pam_unix(sshd:session): session opened for user "+name+" by (uid=0)",host);
  auth(clock(end-28),"sshd["+pid+"]: pam_unix(sshd:session): session closed for user "+name,host);
  for(let j=0;j<5;j++){
    const when=start+245+j*5231+i*29;
    flow(clock(when),ip,["10.7.1.20","10.7.2.12","10.7.1.21","10.7.1.20","10.7.2.12"][j],
      50110+5*i+j,j===1?445:443,621+(i+7)*(j+3)*79,3480+(i+13)*(j+8)*181,2+(i*7+j)%49);
  }
}
for(let i=0;i<16;i++){
  const t=(7+i)*3600;
  sys(clock(t+49),"srv-archive-01","chronyd[618]: System clock offset "+((i*13)%31-15)+" ms source=10.7.1.10");
  sys(clock(t+301),"srv-backup-02","storage[511]: volume=data used_pct="+(67+i%4)+" health=OK");
  sys(clock(t+961),"srv-reports-01","systemd[1]: Started reporting rollup service.");
  sys(clock(t+974+i%7),"srv-reports-01","systemd[1]: reporting-rollup.service: Deactivated successfully.");
  mirror(clock(t+1198),"collector=relay sources=6 queue=0 dropped=0");
}
const day=["sh4r","A17","192.0.2.17","10.8.0.17","S1","SH-17"];
badge("07:54:24","SH-17","GATE-SOUTH","ENTRY");
vpn("08:01:00","connected",...day);
auth("08:02:36","sshd[12098]: Accepted publickey for sh4r from 10.8.0.17 port 50423 ssh2");
auth("08:02:37","sshd[12098]: pam_unix(sshd:session): session opened for user sh4r by (uid=0)");
auth("20:14:52","sshd[12098]: pam_unix(sshd:session): session closed for user sh4r");
vpn("20:14:59","disconnected",...day);
badge("20:15:00","SH-17","GATE-SOUTH","EXIT");

// Change tickets and helpdesk records provide alternative explanations.
for(const t of ["15:02:04","15:02:13","15:02:29"])
  auth(t,"sshd[9031]: Failed password for fin07 from 10.7.3.27 port 53009 ssh2","srv-reports-01");
auth("15:06:17","sshd[9043]: Accepted password for fin07 from 10.7.3.27 port 53021 ssh2","srv-reports-01");
auth("15:07:03","sshd[9043]: pam_unix(sshd:session): session closed for user fin07","srv-reports-01");
badge("18:08:00","VH-01","F09-EAST","ENTRY");
badge("22:26:10","VH-01","GATE-EAST","EXIT");
badge("20:47:03","SEC-18","LAB-07","ENTRY","DENIED");
badge("20:48:22","SEC-18","F09-EAST","ENTRY");
badge("20:51:50","SEC-18","F09-EAST","EXIT");
sys("20:48:11","srv-files-01","systemd[1]: Stopping file indexer...");
sys("20:49:29","srv-files-01","systemd[1]: Started file indexer.");
sys("20:49:42","srv-files-01","monitor[79]: index latency recovered");
sys("21:35:10","srv-backup-02","backup[603]: job=nightly started target=192.0.2.8");
flow("21:39:21","10.7.2.2","192.0.2.8",45016,443,2147483648,34155,251);
sys("21:39:22","srv-backup-02","backup[603]: job=nightly receipt=CH-71 status=OK");
flow("21:41:07","203.0.113.9","10.7.44.18",59921,443,0,0,0,"deny");
for(let i=0;i<8;i++)flow(clock(21*3600+i*395),"10.7.1.20","10.7.1.10",40473+i,443,1199+i,4312+i,1);

// The tunnel ID belongs only to the gateway. Other sources see the assigned IP.
const night=["sh4r","K44","198.51.100.77","10.8.0.44","S9","OP-44"];
badge("21:37:02","OP-44","F09-R913","ENTRY");
badge("21:54:08","OP-44","F09-R913","EXIT");
sys("21:38:40","srv-archive-01","configd[702]: policy=EX-44 PasswordAuthentication=yes scope=10.8.0.44/32 expires=22:00Z");
sys("21:38:42","srv-archive-01","sshd[849]: Received SIGHUP, restarting.");
vpn("21:40:58","connected",...night);
vpn("21:53:11","disconnected",...night);
for(const t of ["21:41:02","21:41:05"])
  auth(t,"sshd[18421]: Failed password for sh4r from 10.8.0.44 port 51842 ssh2");
auth("21:41:09","sshd[18421]: Accepted password for sh4r from 10.8.0.44 port 51842 ssh2");
auth("21:41:09","sshd[18421]: pam_unix(sshd:session): session opened for user sh4r(uid=1001) by (uid=0)");
auth("21:42:11","sudo[18511]: pam_unix(sudo:session): session opened for user root(uid=0) by sh4r(uid=1001)");
sys("21:44:32","srv-archive-01","systemd[1]: Stopped Security Auditing Service.");
flow("21:46:08","10.8.0.44","203.0.113.81",49321,443,882900992,18421,76);
sys("21:51:00","ws-exec-44","endpoint[872]: process=Backstage-Pass build=BP-7 target=archive-share");
sys("21:51:07","srv-archive-01","archive[881]: status=SEALED file=evidence.archive.enc");
auth("21:52:50","sudo[18511]: pam_unix(sudo:session): session closed for user root");
auth("21:52:54","sshd[18421]: pam_unix(sshd:session): session closed for user sh4r");
flow("21:52:54","10.8.0.44","10.7.2.11",51842,22,31923,118021,715);
sys("22:00:00","srv-archive-01","configd[702]: policy=EX-44 expired PasswordAuthentication=no");
sys("22:00:01","srv-archive-01","sshd[849]: Received SIGHUP, restarting.");
auth("22:10:00","iam[524]: account suspended user=sh4r ticket=IR-17","idp-01");
sys("22:15:33","srv-archive-01","systemd[1]: Started Security Auditing Service.");
mirror("16:24:09","source=files principal=sh4r path=/home/sh4r event=directory_read src=10.7.44.18");
mirror("19:42:00","source=changes request=CHG-2026-1174 approved_by=VH-01 assigned=OP-44");
mirror("21:37:03","source=console device=K44 operator=NULL cert=OP-44");
mirror("21:40:52","source=pam-vault operator=NULL credential=sh4r action=checkout approved_by=VH-01");
mirror("21:41:09","source=bastion device=K44 operator=NULL tunnel_ip=10.8.0.44 dst=10.7.2.11 principal=sh4r");
mirror("21:44:32","source=watchdog host=srv-archive-01 auditd=inactive");
mirror("21:46:08","source=proxy device=K44 operator=NULL principal=sh4r action=export bytes_out=882900992 dst=203.0.113.81");
mirror("21:51:00","source=edr device=K44 operator=NULL build=BP-7 action=access_lock target=evidence.archive.enc");
mirror("21:57:10","source=dms doc=IR-17 revision=2 editor=VH-01");
revision("13:04:44","IR-15",4,"IR-06","updated contact list");
revision("15:07:22","HD-392",2,"SD-03","reset confirmed");
revision("19:58:02","IR-17",1,"VH-01","finding=insider export / owner=sh4r / endpoint=A17");
revision("20:22:13","IR-16",1,"IR-04","initial triage");
revision("21:43:01","CH-72",3,"NET-02","attached edge denial");
revision("21:57:10","IR-17",2,"VH-01","removed VPN appendix and K44 reference");
revision("22:24:00","IR-17",3,"VH-01","signed CLOSED");
const headers={
  [logs+"access.log"]:"timestamp,badge_id,reader_id,event,result",
  [logs+"incident/revisions.csv"]:"UTC,doc,revision,editor,change"
};
for(const [path,events] of sources){
  events.sort((a,b)=>a.time.localeCompare(b.time));
  await save(path,[...(headers[path]?[headers[path]]:[]),...events.map(e=>e.line)]);
}

// This is the game's reference copy, regenerated only during authoring.
const translations="../data/incident/en/";
for(const language of ["pl","en"]){
  const manifest=[];
  for(const name of ["ARGUS/project_manifest.md","ARGUS/surveillance_database.enc","ARGUS/executive_approval.txt",
                     "0xDEAD/operation_order.txt","0xDEAD/original_audit.log","0xDEAD/identities.csv"]){
    const path=vault+name;
    const source=language==="en" && !/\.(log|csv)$/.test(name) ? translations+name.split("/").pop() : path;
    const content=(await readFile(new URL(source,root),"utf8")).replace(/\r\n/g,"\n");
    manifest.push(createHash("sha256").update(content).digest("hex")+"  /"+path);
  }
  await save((language==="en"?translations:vault+"0xDEAD/")+"evidence_hashes.sha256",manifest);
}
